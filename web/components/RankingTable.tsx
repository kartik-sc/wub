"use client";

import { useMemo } from "react";
import type { GraphNode } from "@/lib/api";

export default function RankingTable({
  nodes,
  selected,
  onSelect,
}: {
  nodes: GraphNode[];
  selected?: string;
  onSelect: (domain: string) => void;
}) {
  const ranked = useMemo(
    () => [...nodes].sort((a, b) => b.pagerank - a.pagerank),
    [nodes],
  );
  const max = ranked[0]?.pagerank ?? 1;

  return (
    <div className="scroll-thin overflow-y-auto max-h-[420px]">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-[var(--panel)]">
          <tr className="text-[var(--muted)] text-xs uppercase tracking-wide">
            <th className="text-left font-medium py-2 pl-1">#</th>
            <th className="text-left font-medium py-2">Domain</th>
            <th className="text-right font-medium py-2">PageRank</th>
            <th className="text-right font-medium py-2 pr-1">Visits</th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((n, i) => (
            <tr
              key={n.domain}
              onClick={() => onSelect(n.domain)}
              className={`cursor-pointer border-t border-[var(--border)] hover:bg-[var(--panel-2)] ${
                selected === n.domain ? "bg-[var(--panel-2)]" : ""
              }`}
            >
              <td className="py-1.5 pl-1 text-[var(--muted)] mono text-xs">{i + 1}</td>
              <td className="py-1.5 mono text-xs truncate max-w-[220px]">{n.domain}</td>
              <td className="py-1.5 text-right mono text-xs">
                <div className="flex items-center justify-end gap-2">
                  <div className="h-1 rounded-full bg-[var(--accent)]" style={{ width: `${(n.pagerank / max) * 48}px` }} />
                  {n.pagerank.toFixed(4)}
                </div>
              </td>
              <td className="py-1.5 pr-1 text-right mono text-xs text-[var(--muted)]">{n.visit_count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
