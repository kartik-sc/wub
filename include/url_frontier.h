#ifndef URL_FRONTIER_H
#define URL_FRONTIER_H

#include <string>
#include <queue>
#include <unordered_set>
#include <mutex>
#include <condition_variable>

/**
 * Thread-safe URL frontier with proper termination detection.
 *
 * A single mutex guards the queue and visited set. Workers block in
 * wait_and_dequeue() instead of busy-waiting; the frontier detects when the
 * crawl is finished (queue drained AND every worker simultaneously idle) and
 * releases all workers cleanly. This removes the previous infinite-hang bug
 * that occurred whenever the reachable frontier was smaller than max_pages.
 */
class URLFrontier {
public:
    /**
     * Initialize frontier with the seed URL.
     * @param seed_url Starting URL
     * @param num_workers Number of worker threads that will pull from this frontier
     */
    void init(const std::string& seed_url, int num_workers);

    /**
     * Block until a URL is available, then dequeue it.
     * @param url Output parameter for the dequeued URL
     * @return true if a URL was produced; false only when the crawl is complete
     *         (frontier drained with all workers idle, or shutdown() was called)
     */
    bool wait_and_dequeue(std::string& url);

    /**
     * Add a URL if it has not been seen before.
     * @param url URL to add
     * @return true if added, false if already visited or invalid
     */
    bool add_if_not_visited(const std::string& url);

    /**
     * Batch enqueue multiple URLs (called from workers after parsing).
     * @param urls URLs to enqueue
     * @return Number of URLs actually added
     */
    int batch_enqueue(const std::vector<std::string>& urls);

    /**
     * Force the crawl to finish and wake all blocked workers.
     * Used when the page limit is reached.
     */
    void shutdown();

    /** Current queue size (thread-safe, for stats). */
    size_t queue_size() const;

    /** Number of visited URLs (thread-safe, for stats). */
    size_t visited_count() const;

    /** Read-only snapshot copies for debug dumping (safe any time). */
    std::queue<std::string> copy_queue() const;
    std::unordered_set<std::string> copy_visited() const;

private:
    std::queue<std::string> to_visit;
    std::unordered_set<std::string> visited;

    int total_workers = 0;
    int waiting_workers = 0;
    bool done = false;

    mutable std::mutex mtx;
    std::condition_variable cv;
};

#endif // URL_FRONTIER_H
