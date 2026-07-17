#ifndef SAFETY_H
#define SAFETY_H

#include <string>
#include <mutex>
#include <unordered_map>
#include <deque>
#include "job_manager.h"

/** Server-side crawl limits and SSRF policy. */
struct SafetyConfig {
    int max_pages_limit = 50;
    int max_threads_limit = 8;
    bool allow_private = false;  // when true, private/loopback hosts are permitted (dev/test)
};

/**
 * Validate and clamp a crawl request in place.
 * - rejects non-http(s) schemes, embedded credentials, oversized URLs
 * - rejects hosts that resolve into private/reserved ranges (unless allow_private)
 * - clamps max_pages / num_threads to the configured limits
 * @return false with `reason` set when the request must be rejected.
 */
bool validate_and_clamp(CrawlParams& params, const SafetyConfig& cfg, std::string& reason);

/**
 * True if the host resolves (only) into disallowed private/reserved address
 * space. Shared with the Downloader so discovered URLs are guarded too.
 */
bool host_is_disallowed(const std::string& host);

/** Extract the host (no port, no brackets) from an http(s) URL. Empty on failure. */
std::string extract_host(const std::string& url);

/**
 * Process-wide SSRF policy for the Downloader's per-connection guard.
 * Default is permissive (true) so the CLI is unaffected; the server sets it to
 * false so worker fetches (including redirects to discovered URLs) are checked.
 */
void set_allow_private(bool value);
bool allow_private_enabled();

/** True if an IP literal (v4 or v6) is in private/reserved space. */
bool ip_literal_is_private(const std::string& ip);

/** Simple per-IP fixed-window (60s) rate limiter. */
class RateLimiter {
public:
    explicit RateLimiter(int per_minute) : limit(per_minute) {}
    bool allow(const std::string& ip);

private:
    int limit;
    std::mutex mtx;
    std::unordered_map<std::string, std::deque<long long>> hits;
};

#endif // SAFETY_H
