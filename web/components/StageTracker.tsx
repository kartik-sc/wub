"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";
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
    <div className="flex items-center">
      {STAGES.map((s, i) => {
        const stageIdx = order.indexOf(s.key);
        const done = activeIdx > stageIdx;
        const active = activeIdx === stageIdx;
        return (
          <div key={s.key} className="flex flex-1 items-center gap-2 last:flex-none">
            <div className="flex items-center gap-2">
              <span className="relative grid h-6 w-6 place-items-center">
                {active && (
                  <motion.span
                    className="absolute inset-0 rounded-full"
                    style={{ background: "var(--accent)" }}
                    animate={{ scale: [1, 1.5], opacity: [0.5, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
                  />
                )}
                <motion.span
                  className="relative grid h-5 w-5 place-items-center rounded-full text-base-2"
                  animate={{
                    background: done
                      ? "var(--violet)"
                      : active
                        ? "var(--accent)"
                        : "var(--surface-3)",
                    scale: active ? 1.1 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                >
                  {done ? (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
                      <Check size={12} strokeWidth={3} />
                    </motion.span>
                  ) : (
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: active ? "var(--base-2)" : "var(--faint)" }}
                    />
                  )}
                </motion.span>
              </span>
              <span
                className="text-sm transition-colors"
                style={{ color: active ? "var(--ink)" : done ? "var(--muted)" : "var(--faint)" }}
              >
                {s.label}
              </span>
            </div>
            {i < STAGES.length - 1 && (
              <div className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{ background: "linear-gradient(90deg, var(--violet), var(--accent))" }}
                  initial={{ width: "0%" }}
                  animate={{ width: done ? "100%" : "0%" }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
