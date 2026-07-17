"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import type { GraphNode } from "@/lib/api";
import { cn } from "@/lib/utils";

const MEDAL = ["#f2cc60", "#c0c6d4", "#cd9a6a"];

export default function RankingTable({
  nodes,
  selected,
  onSelect,
  maxHeight = 460,
}: {
  nodes: GraphNode[];
  selected?: string;
  onSelect: (domain?: string) => void;
  maxHeight?: number;
}) {
  const ranked = useMemo(() => [...nodes].sort((a, b) => b.pagerank - a.pagerank), [nodes]);
  const max = ranked[0]?.pagerank ?? 1;

  function onKey(e: React.KeyboardEvent<HTMLTableRowElement>, domain: string) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(domain === selected ? undefined : domain);
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      (e.currentTarget.previousElementSibling as HTMLElement | null)?.focus();
    }
  }

  return (
    <div className="scroll-thin overflow-y-auto" style={{ maxHeight }}>
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead className="sticky top-0 z-10">
          <tr className="text-[11px] uppercase tracking-wide text-muted">
            <th className="border-b border-line bg-surface/90 py-2 pl-2 text-left font-medium backdrop-blur">#</th>
            <th className="border-b border-line bg-surface/90 py-2 text-left font-medium backdrop-blur">Domain</th>
            <th className="border-b border-line bg-surface/90 py-2 text-right font-medium backdrop-blur">PageRank</th>
            <th className="border-b border-line bg-surface/90 py-2 pr-2 text-right font-medium backdrop-blur">Visits</th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((n, i) => {
            const on = selected === n.domain;
            const crawled = n.visit_count > 0;
            return (
              <tr
                key={n.domain}
                tabIndex={0}
                role="button"
                aria-pressed={on}
                onClick={() => onSelect(on ? undefined : n.domain)}
                onKeyDown={(e) => onKey(e, n.domain)}
                className={cn(
                  "cursor-pointer outline-none transition-colors",
                  on ? "bg-surface-2" : "hover:bg-surface-2/60",
                )}
              >
                <td className="relative py-2 pl-2">
                  {on && <span className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-accent" />}
                  {i < 3 ? (
                    <span
                      className="mono grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold text-base-2"
                      style={{ background: MEDAL[i] }}
                    >
                      {i + 1}
                    </span>
                  ) : (
                    <span className="mono text-xs text-faint">{i + 1}</span>
                  )}
                </td>
                <td className="mono max-w-[200px] truncate py-2 text-xs text-ink">{n.domain}</td>
                <td className="py-2">
                  <div className="flex items-center justify-end gap-2">
                    <div className="h-1.5 w-14 overflow-hidden rounded-full bg-surface-3">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: "linear-gradient(90deg, var(--violet), var(--accent))" }}
                        initial={{ width: 0 }}
                        animate={{ width: `${(n.pagerank / max) * 100}%` }}
                        transition={{ duration: 0.6, delay: Math.min(i * 0.02, 0.4), ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                    <span className="mono text-xs tabular-nums text-ink">{n.pagerank.toFixed(4)}</span>
                  </div>
                </td>
                <td className="py-2 pr-2 text-right">
                  {crawled ? (
                    <span className="mono text-xs text-accent">{n.visit_count}</span>
                  ) : (
                    <span className="rounded-full border border-line px-1.5 py-0.5 text-[10px] text-faint">
                      discovered
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
