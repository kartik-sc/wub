#include "url_frontier.h"

void URLFrontier::init(const std::string& seed_url, int num_workers) {
    std::lock_guard<std::mutex> lock(mtx);
    std::queue<std::string> empty;
    to_visit.swap(empty);
    visited.clear();
    to_visit.push(seed_url);
    visited.insert(seed_url);
    total_workers = num_workers;
    waiting_workers = 0;
    done = false;
}

bool URLFrontier::wait_and_dequeue(std::string& url) {
    std::unique_lock<std::mutex> lock(mtx);

    while (true) {
        if (done) {
            return false;
        }

        if (!to_visit.empty()) {
            url = to_visit.front();
            to_visit.pop();
            return true;
        }

        // Queue is empty: this worker goes idle. If every worker is now idle,
        // no thread can produce more work, so the crawl is complete.
        if (++waiting_workers == total_workers) {
            done = true;
            cv.notify_all();
            --waiting_workers;
            return false;
        }

        cv.wait(lock, [this] { return done || !to_visit.empty(); });
        --waiting_workers;
        // Loop re-checks done / dequeues the newly available URL.
    }
}

bool URLFrontier::add_if_not_visited(const std::string& url) {
    if (url.empty() || url.length() > 10000) {
        return false;
    }

    std::lock_guard<std::mutex> lock(mtx);

    if (visited.find(url) != visited.end()) {
        return false;
    }

    visited.insert(url);
    to_visit.push(url);
    cv.notify_one();
    return true;
}

int URLFrontier::batch_enqueue(const std::vector<std::string>& urls) {
    int added = 0;
    for (const auto& url : urls) {
        if (add_if_not_visited(url)) {
            added++;
        }
    }
    return added;
}

void URLFrontier::shutdown() {
    std::lock_guard<std::mutex> lock(mtx);
    done = true;
    cv.notify_all();
}

size_t URLFrontier::queue_size() const {
    std::lock_guard<std::mutex> lock(mtx);
    return to_visit.size();
}

size_t URLFrontier::visited_count() const {
    std::lock_guard<std::mutex> lock(mtx);
    return visited.size();
}

std::queue<std::string> URLFrontier::copy_queue() const {
    std::lock_guard<std::mutex> lock(mtx);
    return to_visit;
}

std::unordered_set<std::string> URLFrontier::copy_visited() const {
    std::lock_guard<std::mutex> lock(mtx);
    return visited;
}
