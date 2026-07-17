#include "safety.h"

#include <algorithm>
#include <atomic>
#include <chrono>
#include <cstdint>
#include <cstring>

#include <netdb.h>
#include <arpa/inet.h>
#include <netinet/in.h>
#include <sys/socket.h>

namespace {

bool starts_with(const std::string& s, const std::string& p) {
    return s.size() >= p.size() && s.compare(0, p.size(), p) == 0;
}

long long now_ms() {
    return std::chrono::duration_cast<std::chrono::milliseconds>(
               std::chrono::steady_clock::now().time_since_epoch())
        .count();
}

// IPv4 address given in host byte order.
bool is_private_ipv4(uint32_t addr) {
    uint8_t a = (addr >> 24) & 0xFF;
    uint8_t b = (addr >> 16) & 0xFF;
    if (a == 0 || a == 127 || a == 10) return true;           // this-network, loopback, private
    if (a == 169 && b == 254) return true;                    // link-local
    if (a == 172 && b >= 16 && b <= 31) return true;          // private
    if (a == 192 && b == 168) return true;                    // private
    if (a == 100 && b >= 64 && b <= 127) return true;         // CGNAT
    if (a >= 224) return true;                                // multicast / reserved
    return false;
}

bool is_private_ipv6(const in6_addr& a) {
    // Loopback ::1
    static const uint8_t loop[16] = {0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1};
    if (std::memcmp(a.s6_addr, loop, 16) == 0) return true;
    // Unspecified ::
    static const uint8_t zero[16] = {0};
    if (std::memcmp(a.s6_addr, zero, 16) == 0) return true;
    // Unique local fc00::/7
    if ((a.s6_addr[0] & 0xFE) == 0xFC) return true;
    // Link-local fe80::/10
    if (a.s6_addr[0] == 0xFE && (a.s6_addr[1] & 0xC0) == 0x80) return true;
    // IPv4-mapped ::ffff:a.b.c.d -> check embedded v4
    static const uint8_t mapped_prefix[12] = {0,0,0,0,0,0,0,0,0,0,0xFF,0xFF};
    if (std::memcmp(a.s6_addr, mapped_prefix, 12) == 0) {
        uint32_t v4 = (uint32_t(a.s6_addr[12]) << 24) | (uint32_t(a.s6_addr[13]) << 16) |
                      (uint32_t(a.s6_addr[14]) << 8) | uint32_t(a.s6_addr[15]);
        return is_private_ipv4(v4);
    }
    return false;
}

std::atomic<bool> g_allow_private{true};

} // namespace

void set_allow_private(bool value) { g_allow_private.store(value); }
bool allow_private_enabled() { return g_allow_private.load(); }

bool ip_literal_is_private(const std::string& ip) {
    in_addr v4;
    if (inet_pton(AF_INET, ip.c_str(), &v4) == 1) {
        return is_private_ipv4(ntohl(v4.s_addr));
    }
    in6_addr v6;
    if (inet_pton(AF_INET6, ip.c_str(), &v6) == 1) {
        return is_private_ipv6(v6);
    }
    return true;  // unparseable -> treat as disallowed
}

std::string extract_host(const std::string& url) {
    size_t scheme = url.find("://");
    if (scheme == std::string::npos) return "";
    size_t start = scheme + 3;
    size_t end = url.find_first_of("/?#", start);
    std::string authority = url.substr(start, end == std::string::npos ? std::string::npos : end - start);

    // Strip userinfo.
    size_t at = authority.rfind('@');
    if (at != std::string::npos) {
        authority = authority.substr(at + 1);
    }

    // IPv6 literal [::1]:port
    if (!authority.empty() && authority.front() == '[') {
        size_t close = authority.find(']');
        if (close != std::string::npos) {
            return authority.substr(1, close - 1);
        }
        return "";
    }

    // Strip :port
    size_t colon = authority.find(':');
    if (colon != std::string::npos) {
        authority = authority.substr(0, colon);
    }
    return authority;
}

bool host_is_disallowed(const std::string& host) {
    if (host.empty()) return true;

    struct addrinfo hints;
    std::memset(&hints, 0, sizeof(hints));
    hints.ai_family = AF_UNSPEC;
    hints.ai_socktype = SOCK_STREAM;

    struct addrinfo* res = nullptr;
    if (getaddrinfo(host.c_str(), nullptr, &hints, &res) != 0 || !res) {
        return true;  // unresolvable -> treat as disallowed
    }

    bool disallowed = false;
    for (struct addrinfo* p = res; p != nullptr; p = p->ai_next) {
        if (p->ai_family == AF_INET) {
            auto* sin = reinterpret_cast<sockaddr_in*>(p->ai_addr);
            uint32_t addr = ntohl(sin->sin_addr.s_addr);
            if (is_private_ipv4(addr)) { disallowed = true; break; }
        } else if (p->ai_family == AF_INET6) {
            auto* sin6 = reinterpret_cast<sockaddr_in6*>(p->ai_addr);
            if (is_private_ipv6(sin6->sin6_addr)) { disallowed = true; break; }
        }
    }

    freeaddrinfo(res);
    return disallowed;
}

bool validate_and_clamp(CrawlParams& params, const SafetyConfig& cfg, std::string& reason) {
    const std::string& url = params.seed_url;

    if (!starts_with(url, "http://") && !starts_with(url, "https://")) {
        reason = "seed_url must start with http:// or https://";
        return false;
    }
    if (url.size() > 2000) {
        reason = "seed_url is too long";
        return false;
    }

    std::string host = extract_host(url);
    if (host.empty()) {
        reason = "could not parse host from seed_url";
        return false;
    }
    // Reject embedded credentials (userinfo before '@' in the authority).
    size_t authority_start = url.find("://") + 3;
    size_t authority_end = url.find_first_of("/?#", authority_start);
    std::string authority = url.substr(authority_start,
        authority_end == std::string::npos ? std::string::npos : authority_end - authority_start);
    if (authority.find('@') != std::string::npos) {
        reason = "credentials in URL are not allowed";
        return false;
    }

    if (!cfg.allow_private && host_is_disallowed(host)) {
        reason = "host is not allowed (private, reserved, or unresolvable)";
        return false;
    }

    params.max_pages = std::max(1, std::min(params.max_pages, cfg.max_pages_limit));
    params.num_threads = std::max(1, std::min(params.num_threads, cfg.max_threads_limit));
    return true;
}

bool RateLimiter::allow(const std::string& ip) {
    std::lock_guard<std::mutex> lock(mtx);
    long long cutoff = now_ms() - 60000;
    auto& q = hits[ip];
    while (!q.empty() && q.front() < cutoff) {
        q.pop_front();
    }
    if (static_cast<int>(q.size()) >= limit) {
        return false;
    }
    q.push_back(now_ms());
    return true;
}
