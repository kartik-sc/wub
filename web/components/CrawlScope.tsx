"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { getResult, openEventStream, startCrawl, type CrawlRequest } from "@/lib/api";
import { crawlReducer, initialState } from "@/lib/crawlState";
import CrawlForm from "./CrawlForm";
import StageTracker from "./StageTracker";
import ThreadLanes from "./ThreadLanes";
import LiveCharts from "./LiveCharts";
import EventFeed from "./EventFeed";
import StatGrid from "./StatGrid";
import RankingTable from "./RankingTable";
import GraphView from "./GraphView";

function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="panel p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs uppercase tracking-wide text-[var(--muted)]">{title}</h2>
        {right}
      </div>
      {children}
    </div>
  );
}

export default function CrawlScope() {
  const [state, dispatch] = useReducer(crawlReducer, initialState);
  const [starting, setStarting] = useState(false);
  const [selected, setSelected] = useState<string | undefined>();
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => () => esRef.current?.close(), []);

  const running = starting || ["crawling", "merging", "pagerank"].includes(state.phase);

  async function handleStart(req: CrawlRequest) {
    esRef.current?.close();
    dispatch({ kind: "reset" });
    setSelected(undefined);
    setStarting(true);
    try {
      const { job_id } = await startCrawl(req);
      esRef.current = openEventStream(
        job_id,
        (ev) => dispatch({ kind: "event", ev }),
        async () => {
          try {
            const result = await getResult(job_id);
            dispatch({ kind: "result", result });
          } catch (e) {
            dispatch({ kind: "error", message: e instanceof Error ? e.message : String(e) });
          }
        },
        (err) => dispatch({ kind: "error", message: err }),
      );
    } catch (e) {
      dispatch({ kind: "error", message: e instanceof Error ? e.message : String(e) });
    } finally {
      setStarting(false);
    }
  }

  const pr = state.pagerank;
  const prPct = pr.iterations > 0 ? (pr.iter / pr.iterations) * 100 : 0;

  return (
    <main className="min-h-screen max-w-6xl mx-auto px-5 py-8 flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Crawl<span className="text-[var(--accent)]">Scope</span>
        </h1>
        <p className="text-sm text-[var(--muted)] max-w-2xl">
          A live window into a lock-free multithreaded web crawler. Watch worker threads fetch in
          parallel, the domain graph take shape, and PageRank converge — in real time.
        </p>
      </header>

      {state.phase === "error" && (
        <div className="panel border-[#ff7b72] p-3 text-sm text-[#ff7b72]">{state.error}</div>
      )}

      <div className="grid lg:grid-cols-[320px_1fr] gap-6 items-start">
        <div className="flex flex-col gap-6">
          <CrawlForm onStart={handleStart} running={running} />
          {state.config && (
            <Section title="Pipeline">
              <StageTracker phase={state.phase} />
              {state.phase === "pagerank" && (
                <div className="flex flex-col gap-1 mt-1">
                  <div className="flex justify-between text-xs text-[var(--muted)] mono">
                    <span>iteration {pr.iter}/{pr.iterations}</span>
                    <span>Δ {pr.maxDelta.toExponential(1)}</span>
                  </div>
                  <div className="h-1.5 bg-[var(--panel-2)] rounded-full overflow-hidden">
                    <div className="h-full bg-[var(--accent-2)]" style={{ width: `${prPct}%` }} />
                  </div>
                </div>
              )}
            </Section>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <StatGrid state={state} />

          <div className="grid md:grid-cols-2 gap-6">
            <Section title="Worker threads">
              <ThreadLanes threads={state.threads} />
            </Section>
            <Section title="Frontier &amp; progress">
              <LiveCharts series={state.series} />
            </Section>
          </div>

          <Section title="Pipeline events">
            <EventFeed log={state.log} />
          </Section>

          {state.result && (
            <div className="grid lg:grid-cols-[1fr_360px] gap-6">
              <Section
                title="Domain graph"
                right={
                  <span className="text-xs text-[var(--muted)]">
                    {state.result.nodes.length} domains · {state.result.edges.length} edges
                  </span>
                }
              >
                <GraphView result={state.result} selected={selected} onSelect={setSelected} />
                {selected && (
                  <p className="text-xs text-[var(--muted)] mono">
                    selected: <span className="text-[var(--text)]">{selected}</span>
                  </p>
                )}
              </Section>
              <Section title="PageRank leaderboard">
                <RankingTable nodes={state.result.nodes} selected={selected} onSelect={setSelected} />
              </Section>
            </div>
          )}
        </div>
      </div>

      <footer className="text-xs text-[var(--muted)] pt-4 border-t border-[var(--border)]">
        C++17 · libcurl · lock-free thread-local buffers · cpp-httplib · Next.js
      </footer>
    </main>
  );
}
