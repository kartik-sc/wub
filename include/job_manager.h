#ifndef JOB_MANAGER_H
#define JOB_MANAGER_H

#include <string>
#include <memory>
#include <unordered_map>
#include <mutex>
#include <atomic>
#include <nlohmann/json.hpp>
#include "event.h"

/** Parameters for one crawl, already validated/clamped by the safety layer. */
struct CrawlParams {
    std::string seed_url;
    int max_pages = 10;
    int num_threads = 4;
    std::string resolved_ip;  // optional pinned IP (SSRF hardening, Workstream C)
};

/** A single crawl job: its live event log, status, and final result. */
struct Job {
    std::string id;
    std::string status = "running";   // "running" | "done" | "error"
    std::string error;
    std::shared_ptr<EventLog> log = std::make_shared<EventLog>();
    nlohmann::json result;
    long long created_ms = 0;
};

/**
 * Owns all crawl jobs. Enforces a concurrency cap, runs each crawl on a
 * background thread wired to the job's EventLog, and purges old finished jobs.
 */
class JobManager {
public:
    explicit JobManager(int max_concurrent = 2);

    /** Start a crawl. Returns nullptr if the concurrency cap is reached. */
    std::shared_ptr<Job> create_and_run(const CrawlParams& params);

    /** Look up a job by id (nullptr if unknown or already purged). */
    std::shared_ptr<Job> get(const std::string& id);

    int active_count() const { return active.load(); }

private:
    void run_job(std::shared_ptr<Job> job, CrawlParams params);
    void purge_stale();  // caller must hold mtx

    mutable std::mutex mtx;
    std::unordered_map<std::string, std::shared_ptr<Job>> jobs;
    std::atomic<int> active{0};
    int max_concurrent;
};

#endif // JOB_MANAGER_H
