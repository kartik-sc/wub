#ifndef EVENT_H
#define EVENT_H

#include <string>
#include <vector>
#include <mutex>
#include <condition_variable>
#include <chrono>
#include <nlohmann/json.hpp>

/**
 * A single structured pipeline event.
 *
 * Events are the one mechanism that powers both the CLI console output and the
 * live web visualization. The engine emits CrawlEvents into an EventSink; the
 * sink decides what to do with them (print, or queue for SSE streaming).
 */
struct CrawlEvent {
    std::string type;       // e.g. "fetch_started", "pagerank_iteration"
    long long ts_ms;        // wall-clock millis since epoch
    int thread_id;          // originating worker, or -1 if not thread-specific
    nlohmann::json data;    // event-specific payload

    explicit CrawlEvent(std::string type_,
                        nlohmann::json data_ = nlohmann::json::object(),
                        int thread_id_ = -1)
        : type(std::move(type_)),
          ts_ms(std::chrono::duration_cast<std::chrono::milliseconds>(
                    std::chrono::system_clock::now().time_since_epoch())
                    .count()),
          thread_id(thread_id_),
          data(std::move(data_)) {}

    nlohmann::json to_json() const {
        nlohmann::json j;
        j["type"] = type;
        j["ts"] = ts_ms;
        if (thread_id >= 0) {
            j["thread"] = thread_id;
        }
        j["data"] = data;
        return j;
    }
};

/**
 * Abstract sink the engine emits into. Implementations must be thread-safe:
 * multiple worker threads call emit() concurrently.
 */
class EventSink {
public:
    virtual ~EventSink() = default;
    virtual void emit(const CrawlEvent& ev) = 0;
};

/**
 * Prints events to stdout in a human-friendly form, preserving the original
 * CLI experience.
 */
class ConsoleEventSink : public EventSink {
public:
    void emit(const CrawlEvent& ev) override;
};

/**
 * Thread-safe, replayable event log for Server-Sent-Events streaming.
 *
 * All events are retained (not destructively popped), so an SSE client that
 * connects slightly after a crawl begins can still replay the pipeline from the
 * very first event. Producers (worker threads) call emit(); the SSE handler
 * pulls new events via wait_since() using a running index.
 */
class EventLog : public EventSink {
public:
    void emit(const CrawlEvent& ev) override;

    /**
     * Wait up to timeout_ms for events at or after index `from`, appending any
     * found to `out`.
     * @return false when the stream is finished (closed and nothing remains
     *         after `from`); true otherwise (including empty-on-timeout, so the
     *         caller can send an SSE heartbeat).
     */
    bool wait_since(size_t from, std::vector<CrawlEvent>& out, int timeout_ms);

    /** Signal that no more events will be produced. */
    void close();

    size_t size() const;
    bool is_closed() const;

private:
    mutable std::mutex mtx;
    std::condition_variable cv;
    std::vector<CrawlEvent> events;
    bool closed = false;
};

#endif // EVENT_H
