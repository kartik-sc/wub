"use client";

import { motion } from "motion/react";
import type { Phase } from "@/lib/crawlState";

const LABEL: Record<Phase, string> = {
  idle: "Idle",
  crawling: "Crawling",
  merging: "Merging",
  pagerank: "Ranking",
  done: "Complete",
  error: "Error",
};

const COLOR: Record<Phase, string> = {
  idle: "var(--faint)",
  crawling: "var(--accent)",
  merging: "var(--warn)",
  pagerank: "var(--violet)",
  done: "var(--success)",
  error: "var(--danger)",
};

export function StatusPill({ phase }: { phase: Phase }) {
  const color = COLOR[phase];
  const live = phase === "crawling" || phase === "merging" || phase === "pagerank";
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium"
      style={{
        color,
        borderColor: `color-mix(in oklab, ${color} 40%, transparent)`,
        background: `color-mix(in oklab, ${color} 10%, transparent)`,
      }}
    >
      <span className="relative flex h-2 w-2">
        {live && (
          <motion.span
            className="absolute inset-0 rounded-full"
            style={{ background: color }}
            animate={{ scale: [1, 2.4], opacity: [0.6, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <span className="relative h-2 w-2 rounded-full" style={{ background: color }} />
      </span>
      {LABEL[phase]}
    </span>
  );
}
