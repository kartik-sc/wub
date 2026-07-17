#include "job_manager.h"

#include "thread_manager.h"
#include "storage_manager.h"

#include <chrono>
#include <random>
#include <thread>

namespace {

long long now_ms() {
    return std::chrono::duration_cast<std::chrono::milliseconds>(
               std::chrono::system_clock::now().time_since_epoch())
        .count();
}

std::string generate_id() {
    static std::mutex m;
    static std::mt19937_64 rng(std::random_device{}());
    std::lock_guard<std::mutex> lock(m);
    std::uniform_int_distribution<int> hex(0, 15);
    const char* digits = "0123456789abcdef";
    std::string id;
    id.reserve(24);
    for (int i = 0; i < 24; ++i) {
        id += digits[hex(rng)];
    }
    return id;
}

constexpr long long JOB_TTL_MS = 10 * 60 * 1000;  // purge finished jobs after 10 min

} // namespace

JobManager::JobManager(int max_concurrent_) : max_concurrent(max_concurrent_) {}

std::shared_ptr<Job> JobManager::create_and_run(const CrawlParams& params) {
    std::lock_guard<std::mutex> lock(mtx);
    purge_stale();

    if (active.load() >= max_concurrent) {
        return nullptr;
    }

    auto job = std::make_shared<Job>();
    job->id = generate_id();
    job->created_ms = now_ms();
    jobs[job->id] = job;
    active.fetch_add(1);

    std::thread(&JobManager::run_job, this, job, params).detach();
    return job;
}

std::shared_ptr<Job> JobManager::get(const std::string& id) {
    std::lock_guard<std::mutex> lock(mtx);
    auto it = jobs.find(id);
    return (it != jobs.end()) ? it->second : nullptr;
}

void JobManager::run_job(std::shared_ptr<Job> job, CrawlParams params) {
    try {
        StorageManager storage;
        storage.init(params.num_threads);

        ThreadManager crawler;
        crawler.start(params.num_threads, params.max_pages, params.seed_url,
                      storage, *job->log);
        crawler.wait_completion();

        storage.merge_all_buffers(*job->log);
        storage.compute_pagerank(*job->log, 30);

        job->result = storage.export_result_json();
        job->result["pages_crawled"] = crawler.get_pages_crawled();
        job->status = "done";
    } catch (const std::exception& e) {
        job->status = "error";
        job->error = e.what();
        job->log->emit(CrawlEvent("error", {{"message", job->error}}));
    } catch (...) {
        job->status = "error";
        job->error = "unknown error";
        job->log->emit(CrawlEvent("error", {{"message", job->error}}));
    }

    job->log->close();
    active.fetch_sub(1);
}

void JobManager::purge_stale() {
    long long cutoff = now_ms() - JOB_TTL_MS;
    for (auto it = jobs.begin(); it != jobs.end();) {
        if (it->second->status != "running" && it->second->created_ms < cutoff) {
            it = jobs.erase(it);
        } else {
            ++it;
        }
    }
}
