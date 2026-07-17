"use client";

import type { Phase } from "@/lib/crawlState";

const STAGES: { key: Phase; label: string }[] = [
  { key: "crawling", label: "Crawl" },
  { key: "merging", label: "Merge" },
  { key: "pagerank", label: "PageRank" },
  { key: "done", label: "Done" },
];

const order: Phase[] = ["idle", "crawling", "merging", "pagerank", "done"];

export default function StageTracker({ phase }: { phase: Phase }) {
  const activeIdx = order.indexOf(phase === "error" ? "idle" : phase);

  return (
    <div className="flex items-center gap-2">
      {STAGES.map((s, i) => {
        const stageIdx = order.indexOf(s.key);
        const done = activeIdx > stageIdx;
        const active = activeIdx === stageIdx;
        return (
          <div key={s.key} className="flex items-center gap-2 flex-1">
            <div className="flex items-center gap-2 w-full">
              <span
                className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                  active ? "bg-[var(--accent)] pulse" : done ? "bg-[var(--accent-2)]" : "bg-[var(--border)]"
                }`}
              />
              <span
                className={`text-sm ${active ? "text-[var(--text)]" : done ? "text-[var(--muted)]" : "text-[var(--border)]"}`}
              >
                {s.label}
              </span>
            </div>
            {i < STAGES.length - 1 && (
              <div className={`h-px flex-1 ${done ? "bg-[var(--accent-2)]" : "bg-[var(--border)]"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
