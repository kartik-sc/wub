#include "http_server.h"
#include "job_manager.h"
#include "safety.h"

#include <httplib.h>
#include <nlohmann/json.hpp>

#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <string>

using json = nlohmann::json;

namespace {

std::string env_str(const char* key, const std::string& def) {
    const char* v = std::getenv(key);
    return v ? std::string(v) : def;
}

int env_int(const char* key, int def) {
    const char* v = std::getenv(key);
    if (!v) return def;
    try {
        return std::stoi(v);
    } catch (...) {
        return def;
    }
}

} // namespace

int run_server(int port) {
    const std::string allowed_origin = env_str("ALLOWED_ORIGIN", "*");

    SafetyConfig safety;
    safety.max_pages_limit = env_int("MAX_PAGES_LIMIT", 50);
    safety.max_threads_limit = env_int("MAX_THREADS_LIMIT", 8);
    safety.allow_private = env_str("CRAWLSCOPE_ALLOW_PRIVATE", "0") == "1";
    // Propagate the SSRF policy to the Downloader's per-connection guard.
    set_allow_private(safety.allow_private);
    RateLimiter rate_limiter(env_int("RATE_LIMIT_PER_MIN", 10));

    JobManager jobs(env_int("MAX_CONCURRENT_JOBS", 2));
    httplib::Server svr;

    // CORS on every response.
    svr.set_post_routing_handler([&](const httplib::Request&, httplib::Response& res) {
        res.set_header("Access-Control-Allow-Origin", allowed_origin);
        res.set_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.set_header("Access-Control-Allow-Headers", "Content-Type");
    });
    svr.Options(R"(/.*)", [](const httplib::Request&, httplib::Response& res) {
        res.status = 204;
    });

    svr.Get("/api/health", [](const httplib::Request&, httplib::Response& res) {
        res.set_content(json{{"status", "ok"}}.dump(), "application/json");
    });

    svr.Get("/api/presets", [](const httplib::Request&, httplib::Response& res) {
        json presets = json::array();
        presets.push_back({{"label", "example.com (tiny)"},
                           {"seed_url", "https://example.com"},
                           {"max_pages", 10}, {"num_threads", 4}});
        presets.push_back({{"label", "Wikipedia: Web crawler"},
                           {"seed_url", "https://en.wikipedia.org/wiki/Web_crawler"},
                           {"max_pages", 30}, {"num_threads", 6}});
        presets.push_back({{"label", "Hacker News"},
                           {"seed_url", "https://news.ycombinator.com"},
                           {"max_pages", 25}, {"num_threads", 6}});
        res.set_content(presets.dump(), "application/json");
    });

    svr.Post("/api/crawl", [&](const httplib::Request& req, httplib::Response& res) {
        json body;
        try {
            body = json::parse(req.body);
        } catch (...) {
            res.status = 400;
            res.set_content(json{{"error", "invalid JSON body"}}.dump(), "application/json");
            return;
        }

        if (!rate_limiter.allow(req.remote_addr)) {
            res.status = 429;
            res.set_content(json{{"error", "rate limit exceeded, slow down"}}.dump(),
                            "application/json");
            return;
        }

        CrawlParams params;
        params.seed_url = body.value("seed_url", std::string());
        params.max_pages = body.value("max_pages", 10);
        params.num_threads = body.value("num_threads", 4);

        std::string reject_reason;
        if (!validate_and_clamp(params, safety, reject_reason)) {
            res.status = 400;
            res.set_content(json{{"error", reject_reason}}.dump(), "application/json");
            return;
        }

        auto job = jobs.create_and_run(params);
        if (!job) {
            res.status = 429;
            res.set_content(json{{"error", "server busy, try again shortly"}}.dump(),
                            "application/json");
            return;
        }
        res.set_content(json{{"job_id", job->id}}.dump(), "application/json");
    });

    // SSE stream of pipeline events, replayable from the first event.
    svr.Get(R"(/api/crawl/([^/]+)/events)", [&](const httplib::Request& req,
                                                httplib::Response& res) {
        std::string id = req.matches[1];
        auto job = jobs.get(id);
        if (!job) {
            res.status = 404;
            return;
        }
        // CORS is applied globally by set_post_routing_handler; setting it here
        // too would emit a duplicate Access-Control-Allow-Origin header, which
        // browsers reject ("contains multiple values '*, *'").
        res.set_header("Cache-Control", "no-cache");

        auto idx = std::make_shared<size_t>(0);
        res.set_chunked_content_provider(
            "text/event-stream",
            [job, idx](size_t, httplib::DataSink& sink) -> bool {
                std::vector<CrawlEvent> batch;
                bool more = job->log->wait_since(*idx, batch, 1000);

                for (const auto& ev : batch) {
                    std::string line = "data: " + ev.to_json().dump() + "\n\n";
                    if (!sink.write(line.data(), line.size())) {
                        return false;
                    }
                    (*idx)++;
                }

                if (batch.empty()) {
                    std::string heartbeat = ": ping\n\n";  // keep the connection warm
                    if (!sink.write(heartbeat.data(), heartbeat.size())) {
                        return false;
                    }
                }

                if (!more) {
                    std::string end = "event: end\ndata: {}\n\n";
                    sink.write(end.data(), end.size());
                    sink.done();
                    return false;
                }
                return true;
            });
    });

    svr.Get(R"(/api/crawl/([^/]+)/result)", [&](const httplib::Request& req,
                                                httplib::Response& res) {
        std::string id = req.matches[1];
        auto job = jobs.get(id);
        if (!job) {
            res.status = 404;
            res.set_content(json{{"error", "job not found"}}.dump(), "application/json");
            return;
        }
        if (job->status == "running") {
            res.status = 202;
            res.set_content(json{{"status", "running"}}.dump(), "application/json");
            return;
        }
        if (job->status == "error") {
            res.status = 500;
            res.set_content(json{{"status", "error"}, {"error", job->error}}.dump(),
                            "application/json");
            return;
        }
        res.set_content(job->result.dump(), "application/json");
    });

    std::cout << "[SERVER] CrawlScope API listening on 0.0.0.0:" << port << std::endl;
    if (!svr.listen("0.0.0.0", port)) {
        std::cerr << "[ERROR] Failed to bind port " << port << std::endl;
        return 1;
    }
    return 0;
}
