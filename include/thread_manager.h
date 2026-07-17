#ifndef THREAD_MANAGER_H
#define THREAD_MANAGER_H

#include <string>
#include <thread>
#include <vector>
#include <atomic>
#include "url_frontier.h"
#include "storage_manager.h"
#include "downloader.h"
#include "parser.h"
#include "event.h"

/**
 * Manages the worker thread pool. Workers pull URLs from the URLFrontier and
 * emit structured pipeline events into the provided EventSink.
 */
class ThreadManager {
public:
    /**
     * Start crawling with worker threads.
     * @param num_threads Number of worker threads
     * @param max_pages Maximum pages to crawl
     * @param seed_url Starting URL
     * @param storage_manager Storage manager instance
     * @param sink Sink that receives pipeline events (console or SSE queue)
     */
    void start(int num_threads, int max_pages,
               const std::string& seed_url,
               StorageManager& storage_manager,
               EventSink& sink);
    
    /**
     * Wait for all threads to complete
     */
    void wait_completion();
    
    /**
     * Dump frontier and visited snapshots for debugging (guarded by DEBUG_DUMP)
     */
    void dump_frontier_and_visited();

    /**
     * Get number of pages crawled so far
     */
    int get_pages_crawled() const;

private:
    std::vector<std::thread> workers;
    std::thread progress_thread;
    URLFrontier frontier;
    EventSink* sink = nullptr;
    std::atomic<int> pages_crawled{0};   // pages successfully downloaded (for reporting)
    std::atomic<int> pages_started{0};   // download slots claimed (bounds work to max_pages)
    std::atomic<int> max_pages_limit{0};
    std::atomic<bool> stop_progress{false};

    /**
     * Worker thread main loop
     * @param thread_id ID of this thread
     * @param storage_manager Reference to storage
     */
    void worker_loop(int thread_id, StorageManager& storage_manager);
};

#endif // THREAD_MANAGER_H
