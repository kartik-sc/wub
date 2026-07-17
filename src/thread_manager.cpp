#include "thread_manager.h"
#include "DumpUtils.h"
#include <iostream>
#include <chrono>
#include <thread>

void ThreadManager::start(int num_threads, int max_pages,
                          const std::string& seed_url,
                          StorageManager& storage_manager) {
    max_pages_limit.store(max_pages);
    
    std::cout << "\n╔════════════════════════════════════════════════════════╗" << std::endl;
    std::cout << "║      MULTITHREADED WEB CRAWLER (Lock-Free)            ║" << std::endl;
    std::cout << "╚════════════════════════════════════════════════════════╝" << std::endl;
    std::cout << "\n[CONFIG]" << std::endl;
    std::cout << "  Seed URL:     " << seed_url << std::endl;
    std::cout << "  Max Pages:    " << max_pages << std::endl;
    std::cout << "  Threads:      " << num_threads << std::endl;
    std::cout << "  Mode:         Thread-local buffers + minimal locking" << std::endl;
    std::cout << "\n[STARTING CRAWL]" << std::endl;

    frontier.init(seed_url, num_threads);

    // Create worker threads
    for (int i = 0; i < num_threads; i++) {
        workers.emplace_back(&ThreadManager::worker_loop, this, i,
                           std::ref(storage_manager));
    }

    // Print progress every second until the crawl finishes.
    progress_thread = std::thread([this]() {
        while (!stop_progress.load()) {
            std::this_thread::sleep_for(std::chrono::milliseconds(1000));
            if (stop_progress.load()) {
                break;
            }
            std::cout << "[PROGRESS] Pages: " << pages_crawled.load()
                      << "/" << max_pages_limit.load()
                      << " | Queue: " << frontier.queue_size()
                      << " | Visited: " << frontier.visited_count() << std::endl;
        }
    });
}

void ThreadManager::worker_loop(int thread_id, StorageManager& storage_manager) {
    Downloader downloader;
    Parser parser;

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

        std::cout << "[T" << thread_id << "] Downloading: " << url << std::endl;

        std::string html = downloader.download(url);
        if (html.empty()) {
            std::cout << "[T" << thread_id << "] Failed to download: " << url << std::endl;
            continue;
        }

        std::string domain = downloader.get_domain(url);
        std::cout << "[T" << thread_id << "] Downloaded (" << html.size()
                  << " bytes) from domain: " << domain << std::endl;

        std::vector<std::string> links = parser.extract_links(html, url);

        // Store outgoing edges in this thread's private buffer (no locking).
        storage_manager.add_page(thread_id, domain, links);

        // Enqueue newly discovered URLs for other workers.
        frontier.batch_enqueue(links);

        pages_crawled.fetch_add(1);
    }

    std::cout << "[T" << thread_id << "] Thread finished" << std::endl;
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

    std::cout << "\n[CRAWL COMPLETE]" << std::endl;
    std::cout << "Total pages crawled: " << pages_crawled.load() << std::endl;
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
