#include "storage_manager.h"
#include "utils.h"
#include "DumpUtils.h"
#include <fstream>
#include <iostream>
#include <cmath>
#include <iomanip>
#include <algorithm>

void StorageManager::init(int num_threads)
{
    thread_buffers.resize(num_threads);
}

ThreadLocalBuffer &StorageManager::get_thread_buffer(int thread_id)
{
    return thread_buffers[thread_id];
}

void StorageManager::add_page(int thread_id, const std::string &domain,
                              const std::vector<std::string> &outgoing_links)
{
    auto &buffer = thread_buffers[thread_id];

    // Accumulate outgoing edges for this domain. Using set-union (not assignment)
    // means visiting multiple pages of the same domain adds their links instead
    // of overwriting the previous page's links.
    auto &edges = buffer.local_graph[domain];
    for (const auto &link : outgoing_links)
    {
        // Extract domain from URL
        std::string domain_from_link = link;
        size_t proto_end = domain_from_link.find("://");
        if (proto_end != std::string::npos)
        {
            domain_from_link = domain_from_link.substr(proto_end + 3);
        }

        // Remove path
        size_t path_start = domain_from_link.find('/');
        if (path_start != std::string::npos)
        {
            domain_from_link = domain_from_link.substr(0, path_start);
        }

        // Remove www. prefix
        if (Utils::starts_with(domain_from_link, "www."))
        {
            domain_from_link = domain_from_link.substr(4);
        }

        domain_from_link = Utils::to_lowercase(domain_from_link);

        // Skip empties and self-loops (domain linking to itself adds no
        // inter-domain authority signal at domain granularity).
        if (!domain_from_link.empty() && domain_from_link != domain)
        {
            edges.insert(domain_from_link);
        }
    }

    buffer.local_visit_count[domain]++;
    buffer.local_domains.insert(domain);
}

void StorageManager::merge_all_buffers(EventSink &sink)
{
    sink.emit(CrawlEvent("merge_started", {{"threads", static_cast<long long>(thread_buffers.size())}}));

    for (const auto &buffer : thread_buffers)
    {
        // Merge graph by set-union so edges from different threads that crawled
        // the same domain are combined instead of overwriting each other.
        for (const auto &[domain, links] : buffer.local_graph)
        {
            link_graph[domain].insert(links.begin(), links.end());
        }

        // Merge visit counts
        for (const auto &[domain, count] : buffer.local_visit_count)
        {
            visit_count[domain] += count;
        }
    }

    sink.emit(CrawlEvent("merge_completed", {{"domains", static_cast<long long>(link_graph.size())}}));

#if DEBUG_DUMP
    // Dump per-thread local buffers (one file per thread)
    for (size_t i = 0; i < thread_buffers.size(); ++i)
    {
        std::vector<std::pair<std::string, std::string>> edges;
        for (const auto &kv : thread_buffers[i].local_graph)
        {
            const auto &src = kv.first;
            for (const auto &dst : kv.second)
            {
                edges.emplace_back(src, dst);
            }
        }
        DumpUtils::dump_thread_local_buffer(edges, static_cast<int>(i));
    }

    // Dump unified graph
    DumpUtils::dump_edge_list(link_graph);

    // Build outgoing links map and dump domain stats
    std::unordered_map<std::string, size_t> outgoing;
    for (const auto &kv : link_graph)
        outgoing[kv.first] = kv.second.size();

    std::unordered_map<std::string, size_t> visits;
    for (const auto &kv : visit_count)
        visits[kv.first] = kv.second;

    DumpUtils::dump_domain_stats(visits, outgoing);
#endif
}

void StorageManager::compute_pagerank(EventSink &sink, int iterations /*= 30*/)
{
    // 1) Build the full node set (keys + all destinations)
    std::unordered_set<std::string> nodes;
    nodes.reserve(link_graph.size() * 2);
    for (const auto &kv : link_graph)
    {
        nodes.insert(kv.first);
        for (const auto &dst : kv.second)
        {
            nodes.insert(dst);
        }
    }

    size_t N = nodes.size();
    if (N == 0)
    {
        sink.emit(CrawlEvent("pagerank_completed", {{"nodes", 0}, {"sum", 0.0}}));
        return;
    }

    sink.emit(CrawlEvent("pagerank_started", {
        {"nodes", static_cast<long long>(N)},
        {"iterations", iterations},
    }));

    // 2) Initialize pagerank for every node
    pagerank.clear();
    pagerank.reserve(N);
    for (const auto &n : nodes)
    {
        pagerank[n] = 1.0 / static_cast<double>(N);
    }

    const double damping = 0.85;
    const double teleport = (1.0 - damping) / static_cast<double>(N);

    for (int iter = 0; iter < iterations; ++iter)
    {
        std::unordered_map<std::string, double> new_pr;
        new_pr.reserve(N * 2);

        // Initialize with teleport term
        for (const auto &n : nodes)
        {
            new_pr[n] = teleport;
        }

        // Compute dangling mass (sources with zero outgoing links)
        double dangling_mass = 0.0;
        for (const auto &n : nodes)
        {
            auto it = link_graph.find(n);
            if (it == link_graph.end() || it->second.empty())
            {
                dangling_mass += pagerank[n];
            }
        }

        // Distribute contributions by iterating sources and their outgoing edges (O(E))
        for (const auto &n : nodes)
        {
            auto it = link_graph.find(n);
            if (it == link_graph.end() || it->second.empty())
            {
                continue;
            }

            const auto &outgoing = it->second;
            double outdeg = static_cast<double>(outgoing.size());
            double contribution = damping * (pagerank[n] / outdeg);

            for (const auto &dst : outgoing)
            {
                // dst must exist in `nodes` (we built nodes from all outgoing)
                new_pr[dst] += contribution;
            }
        }

        // Distribute dangling mass uniformly
        double dangling_share = damping * (dangling_mass / static_cast<double>(N));
        for (auto &kv : new_pr)
        {
            kv.second += dangling_share;
        }

        // Normalize to force numerical conservation = 1.0
        double sum = 0.0;
        for (const auto &kv : new_pr)
        {
            sum += kv.second;
        }
        if (sum > 0.0)
        {
            double inv_sum = 1.0 / sum;
            for (auto &kv : new_pr)
            {
                kv.second *= inv_sum;
            }
        }

        // Measure convergence: largest rank change this iteration.
        double max_delta = 0.0;
        for (const auto &kv : new_pr)
        {
            double prev = pagerank.count(kv.first) ? pagerank[kv.first] : 0.0;
            max_delta = std::max(max_delta, std::fabs(kv.second - prev));
        }

        // Commit
        pagerank.swap(new_pr);

        sink.emit(CrawlEvent("pagerank_iteration", {
            {"iter", iter + 1},
            {"iterations", iterations},
            {"max_delta", max_delta},
        }));
    }

    double total = 0.0;
    for (const auto &kv : pagerank)
    {
        total += kv.second;
    }
    sink.emit(CrawlEvent("pagerank_completed", {
        {"nodes", static_cast<long long>(N)},
        {"sum", total},
    }));

#if DEBUG_DUMP
    DumpUtils::dump_pagerank(pagerank);
#endif
}

void StorageManager::export_to_csv(const std::string &crawled_file,
                                   const std::string &ranking_file)
{
    // Export crawled pages
    std::ofstream crawled_csv(crawled_file);
    crawled_csv << "domain,outgoing_links,visit_count\n";

    for (const auto &[domain, links] : link_graph)
    {
        int count = visit_count[domain];
        crawled_csv << domain << "," << links.size() << "," << count << "\n";
    }

    crawled_csv.close();
    std::cout << "[INFO] Exported crawled pages to: " << crawled_file << std::endl;

    // Export PageRank results (includes destination-only nodes now)
    std::ofstream ranking_csv(ranking_file);
    ranking_csv << "domain,pagerank_score\n";
    ranking_csv << std::fixed << std::setprecision(6);

    for (const auto &[domain, score] : pagerank)
    {
        ranking_csv << domain << "," << score << "\n";
    }

    ranking_csv.close();
    std::cout << "[INFO] Exported PageRank results to: " << ranking_file << std::endl;
}

std::vector<std::string> StorageManager::get_all_domains() const
{
    std::vector<std::string> domains;
    for (const auto &[domain, _] : link_graph)
    {
        domains.push_back(domain);
    }
    return domains;
}

double StorageManager::get_pagerank(const std::string &domain) const
{
    auto it = pagerank.find(domain);
    return (it != pagerank.end()) ? it->second : 0.0;
}

int StorageManager::get_visit_count(const std::string &domain) const
{
    auto it = visit_count.find(domain);
    return (it != visit_count.end()) ? it->second : 0;
}

nlohmann::json StorageManager::export_result_json() const
{
    nlohmann::json result;
    result["nodes"] = nlohmann::json::array();
    result["edges"] = nlohmann::json::array();

    // pagerank holds every node (keys + destination-only nodes). If PageRank
    // was never run, fall back to the link_graph keys so the graph still renders.
    if (!pagerank.empty())
    {
        for (const auto &[domain, score] : pagerank)
        {
            auto lg = link_graph.find(domain);
            long long outdeg = (lg != link_graph.end()) ? static_cast<long long>(lg->second.size()) : 0;
            auto vc = visit_count.find(domain);
            result["nodes"].push_back({
                {"domain", domain},
                {"pagerank", score},
                {"visit_count", vc != visit_count.end() ? vc->second : 0},
                {"outdegree", outdeg},
            });
        }
    }
    else
    {
        for (const auto &[domain, links] : link_graph)
        {
            auto vc = visit_count.find(domain);
            result["nodes"].push_back({
                {"domain", domain},
                {"pagerank", 0.0},
                {"visit_count", vc != visit_count.end() ? vc->second : 0},
                {"outdegree", static_cast<long long>(links.size())},
            });
        }
    }

    for (const auto &[source, targets] : link_graph)
    {
        for (const auto &target : targets)
        {
            result["edges"].push_back({{"source", source}, {"target", target}});
        }
    }

    return result;
}

void StorageManager::dump_debug_outputs()
{
#if DEBUG_DUMP
    // 1) Dump thread-local buffers
    for (size_t tid = 0; tid < thread_buffers.size(); ++tid)
    {
        const auto &buf = thread_buffers[tid];
        // Convert local_graph (map -> vector) into vector of pairs
        std::vector<std::pair<std::string, std::string>> edges;
        for (const auto &[src, dests] : buf.local_graph)
        {
            for (const auto &dst : dests)
            {
                edges.emplace_back(src, dst);
            }
        }
        DumpUtils::dump_thread_local_buffer(edges, static_cast<int>(tid));
    }

    // 2) Dump merged edge list
    DumpUtils::dump_edge_list(link_graph);

    // 3) Prepare domain stats: visit_count (size_t) and outgoing link counts
    std::unordered_map<std::string, size_t> visits_sz;
    std::unordered_map<std::string, size_t> outgoing_sz;

    for (const auto &[domain, cnt] : visit_count)
    {
        visits_sz[domain] = static_cast<size_t>(cnt);
    }

    for (const auto &[domain, dests] : link_graph)
    {
        outgoing_sz[domain] = dests.size();
    }

    DumpUtils::dump_domain_stats(visits_sz, outgoing_sz);

    // 4) Dump PageRank
    DumpUtils::dump_pagerank(pagerank);
#endif
}