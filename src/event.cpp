#include "event.h"

#include <iostream>

namespace {

std::string field(const nlohmann::json& data, const char* key) {
    auto it = data.find(key);
    return (it != data.end() && it->is_string()) ? it->get<std::string>() : std::string();
}

long long num(const nlohmann::json& data, const char* key) {
    auto it = data.find(key);
    return (it != data.end() && it->is_number()) ? it->get<long long>() : 0;
}

} // namespace

void ConsoleEventSink::emit(const CrawlEvent& ev) {
    const auto& d = ev.data;
    const std::string t = "[T" + std::to_string(ev.thread_id) + "] ";

    if (ev.type == "config") {
        std::cout << "\n[CONFIG] seed=" << field(d, "seed_url")
                  << " max_pages=" << num(d, "max_pages")
                  << " threads=" << num(d, "num_threads") << std::endl;
    } else if (ev.type == "fetch_started") {
        std::cout << t << "Downloading: " << field(d, "url") << std::endl;
    } else if (ev.type == "fetch_completed") {
        std::cout << t << "Downloaded (" << num(d, "bytes") << " bytes) from "
                  << field(d, "domain") << " | " << num(d, "links") << " links" << std::endl;
    } else if (ev.type == "fetch_failed") {
        std::cout << t << "Failed to download: " << field(d, "url") << std::endl;
    } else if (ev.type == "thread_finished") {
        std::cout << t << "Thread finished" << std::endl;
    } else if (ev.type == "queue_sample") {
        std::cout << "[PROGRESS] Pages: " << num(d, "pages") << "/" << num(d, "max_pages")
                  << " | Queue: " << num(d, "queue") << " | Visited: " << num(d, "visited")
                  << std::endl;
    } else if (ev.type == "merge_started") {
        std::cout << "\n[INFO] Merging thread-local buffers..." << std::endl;
    } else if (ev.type == "merge_completed") {
        std::cout << "[INFO] Merged " << num(d, "domains") << " unique domains" << std::endl;
    } else if (ev.type == "pagerank_started") {
        std::cout << "\n[INFO] Computing PageRank (" << num(d, "iterations")
                  << " iterations, " << num(d, "nodes") << " nodes)..." << std::endl;
    } else if (ev.type == "pagerank_completed") {
        std::cout << "[INFO] PageRank complete (sum=" << d.value("sum", 0.0) << ")" << std::endl;
    } else if (ev.type == "crawl_completed") {
        std::cout << "\n[CRAWL COMPLETE] Total pages crawled: " << num(d, "pages") << std::endl;
    }
    // Other event types (thread_started, pagerank_iteration) are intentionally
    // quiet on the console to avoid noise; they still stream to the web UI.
}

void EventLog::emit(const CrawlEvent& ev) {
    {
        std::lock_guard<std::mutex> lock(mtx);
        if (closed) {
            return;
        }
        events.push_back(ev);
    }
    cv.notify_all();
}

bool EventLog::wait_since(size_t from, std::vector<CrawlEvent>& out, int timeout_ms) {
    std::unique_lock<std::mutex> lock(mtx);
    cv.wait_for(lock, std::chrono::milliseconds(timeout_ms),
                [this, from] { return events.size() > from || closed; });

    if (from >= events.size()) {
        // No new events. Finished only if the producer has closed.
        return !closed;
    }
    for (size_t i = from; i < events.size(); ++i) {
        out.push_back(events[i]);
    }
    return true;
}

void EventLog::close() {
    {
        std::lock_guard<std::mutex> lock(mtx);
        closed = true;
    }
    cv.notify_all();
}

size_t EventLog::size() const {
    std::lock_guard<std::mutex> lock(mtx);
    return events.size();
}

bool EventLog::is_closed() const {
    std::lock_guard<std::mutex> lock(mtx);
    return closed;
}
