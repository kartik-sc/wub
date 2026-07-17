"use client";

import type { CrawlState } from "@/lib/crawlState";

function Stat({ label, value, accent }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className="panel px-3 py-2.5">
      <div className="text-lg font-semibold mono" style={{ color: accent ? "var(--accent)" : "var(--text)" }}>
        {value}
      </div>
      <div className="text-[10px] uppercase tracking-wide text-[var(--muted)]">{label}</div>
    </div>
  );
}

export default function StatGrid({ state }: { state: CrawlState }) {
  const elapsed =
    state.startTs && (state.endTs ?? Date.now())
      ? ((state.endTs ?? Date.now()) - state.startTs) / 1000
      : 0;
  const throughput = elapsed > 0 ? state.pages / elapsed : 0;

  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
      <Stat label="Pages" value={state.pages} accent />
      <Stat label="Queue" value={state.queue} />
      <Stat label="Visited" value={state.visited} />
      <Stat label="Domains" value={state.domains || (state.result?.nodes.length ?? 0)} />
      <Stat label="Pages/sec" value={throughput.toFixed(1)} />
      <Stat label="Elapsed" value={`${elapsed.toFixed(1)}s`} />
    </div>
  );
}
