"use client";

import type { ThreadState } from "@/lib/crawlState";

export default function ThreadLanes({ threads }: { threads: Record<number, ThreadState> }) {
  const list = Object.values(threads).sort((a, b) => a.id - b.id);

  if (list.length === 0) {
    return <p className="text-sm text-[var(--muted)]">Worker threads will appear here once the crawl starts.</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      {list.map((t) => {
        const color =
          t.status === "fetching" ? "var(--accent)" : t.status === "done" ? "var(--accent-2)" : "var(--muted)";
        return (
          <div key={t.id} className="flex items-center gap-3">
            <span className="mono text-xs w-10 shrink-0 text-[var(--muted)]">T{t.id}</span>
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${t.status === "fetching" ? "pulse" : ""}`}
              style={{ background: color }}
            />
            <div className="flex-1 min-w-0 bg-[var(--panel-2)] border border-[var(--border)] rounded-md px-2.5 py-1.5">
              <span className="mono text-xs truncate block" style={{ color }}>
                {t.status === "fetching"
                  ? t.url?.replace(/^https?:\/\//, "")
                  : t.status === "done"
                    ? "finished"
                    : "idle"}
              </span>
            </div>
            <span className="mono text-xs w-14 text-right text-[var(--muted)]">{t.fetched} pgs</span>
          </div>
        );
      })}
    </div>
  );
}
