"use client";

import { useEffect, useRef } from "react";
import type { LogLine } from "@/lib/crawlState";

const COLORS: Record<string, string> = {
  fetch_started: "#6ea8fe",
  fetch_completed: "#7ee787",
  fetch_failed: "#ff7b72",
  pagerank_iteration: "#a78bfa",
  pagerank_completed: "#a78bfa",
  merge_started: "#f2cc60",
  merge_completed: "#f2cc60",
  crawl_completed: "#7ee787",
  error: "#ff7b72",
};

export default function EventFeed({ log }: { log: LogLine[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [log]);

  return (
    <div ref={ref} className="scroll-thin h-[240px] overflow-y-auto flex flex-col gap-0.5">
      {log.length === 0 && (
        <p className="text-sm text-[var(--muted)]">Live pipeline events stream here.</p>
      )}
      {log.map((l) => (
        <div key={l.id} className="mono text-xs flex gap-2 leading-relaxed">
          {typeof l.thread === "number" && (
            <span className="text-[var(--muted)] shrink-0">T{l.thread}</span>
          )}
          <span style={{ color: COLORS[l.type] ?? "#8b90a0" }}>{l.text}</span>
        </div>
      ))}
    </div>
  );
}
