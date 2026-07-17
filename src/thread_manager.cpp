#include "thread_manager.h"
#include "DumpUtils.h"
#include <iostream>
#include <chrono>
#include <thread>

void ThreadManager::start(int num_threads, int max_pages,
                          const std::string& seed_url,
                          StorageManager& storage_manager,
                          EventSink& event_sink) {
    max_pages_limit.store(max_pages);
    sink = &event_sink;

    sink->emit(CrawlEvent("config", {
        {"seed_url", seed_url},
        {"max_pages", max_pages},
        {"num_threads", num_threads},
    }));

    frontier.init(seed_url, num_threads);

    // Create worker threads
    for (int i = 0; i < num_threads; i++) {
        workers.emplace_back(&ThreadManager::worker_loop, this, i,
                           std::ref(storage_manager));
    }

    // Sample crawl progress ~4x/sec for the live visualization.
    progress_thread = std::thread([this]() {
        while (!stop_progress.load()) {
            std::this_thread::sleep_for(std::chrono::milliseconds(250));
            if (stop_progress.load()) {
                break;
            }
            sink->emit(CrawlEvent("queue_sample", {
                {"pages", pages_crawled.load()},
                {"max_pages", max_pages_limit.load()},
                {"queue", static_cast<long long>(frontier.queue_size())},
                {"visited", static_cast<long long>(frontier.visited_count())},
            }));
        }
    });
}

void ThreadManager::worker_loop(int thread_id, StorageManager& storage_manager) {
    Downloader downloader;
    Parser parser;

    sink->emit(CrawlEvent("thread_started", {}, thread_id));

    std::string url;

    while (true) {
        // Stop initiating work once the page budget is exhausted.
        if (pages_started.load() >= max_pages_limit.load()) {
            frontier.shutdown();
            break;
        }

        // Block until a URL is available. Returns false only when the crawl
        // is complete (frontier drained + all workers idle, or shutdown).
        if (!frontier.wait_and_dequeue(url)) {
            break;
        }

        // Atomically claim a download slot; bounds total work to max_pages.
        int slot = pages_started.fetch_add(1);
        if (slot >= max_pages_limit.load()) {
            frontier.shutdown();
            break;
        }

        sink->emit(CrawlEvent("fetch_started", {{"url", url}}, thread_id));

        std::string html = downloader.download(url);
        if (html.empty()) {
            sink->emit(CrawlEvent("fetch_failed", {{"url", url}}, thread_id));
            continue;
        }

        std::string domain = downloader.get_domain(url);
        std::vector<std::string> links = parser.extract_links(html, url);

        sink->emit(CrawlEvent("fetch_completed", {
            {"url", url},
            {"domain", domain},
            {"bytes", static_cast<long long>(html.size())},
            {"links", static_cast<long long>(links.size())},
        }, thread_id));

        // Store outgoing edges in this thread's private buffer (no locking).
        storage_manager.add_page(thread_id, domain, links);

        // Enqueue newly discovered URLs for other workers.
        frontier.batch_enqueue(links);

        pages_crawled.fetch_add(1);
    }

    sink->emit(CrawlEvent("thread_finished", {}, thread_id));
}

void ThreadManager::wait_completion() {
    for (auto& thread : workers) {
        if (thread.joinable()) {
            thread.join();
        }
    }

    // Stop and join the progress reporter (no detached threads left running).
    stop_progress.store(true);
    if (progress_thread.joinable()) {
        progress_thread.join();
    }

#if DEBUG_DUMP
    // Dump frontier and visited set (safe - worker threads have joined)
    DumpUtils::dump_frontier(frontier.copy_queue());
    DumpUtils::dump_visited(frontier.copy_visited());
#endif

    if (sink) {
        sink->emit(CrawlEvent("crawl_completed", {{"pages", pages_crawled.load()}}));
    }
}

void ThreadManager::dump_frontier_and_visited() {
#if DEBUG_DUMP
    DumpUtils::dump_frontier(frontier.copy_queue());
    DumpUtils::dump_visited(frontier.copy_visited());
#endif
}

int ThreadManager::get_pages_crawled() const {
    return pages_crawled.load();
}
