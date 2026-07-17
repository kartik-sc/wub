"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import type { ThreadState } from "@/lib/crawlState";
import { THREAD_COLOR } from "@/lib/theme";
import { shortUrl } from "@/lib/utils";

export default function ThreadLanes({ threads }: { threads: Record<number, ThreadState> }) {
  const list = Object.values(threads).sort((a, b) => a.id - b.id);

  if (list.length === 0) {
    return (
      <div className="flex h-[200px] flex-col items-center justify-center gap-2 text-center">
        <div className="flex gap-1.5">
          {[0, 1, 2, 3].map((i) => (
            <motion.span
              key={i}
              className="h-2 w-2 rounded-full bg-faint"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.15 }}
            />
          ))}
        </div>
        <p className="text-sm text-muted">Worker threads appear here once the crawl starts.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {list.map((t) => {
        const color = THREAD_COLOR[t.status];
        const fetching = t.status === "fetching";
        return (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <span className="mono w-8 shrink-0 text-xs text-muted">T{t.id}</span>
            <span className="relative flex h-2.5 w-2.5 shrink-0 items-center justify-center">
              {fetching && (
                <span className="ping-ring absolute inset-0 rounded-full" style={{ background: color }} />
              )}
              <span className="relative h-2.5 w-2.5 rounded-full" style={{ background: color }} />
            </span>
            <div className="relative min-w-0 flex-1 overflow-hidden rounded-md border border-line bg-surface-2 px-2.5 py-1.5">
              {fetching && (
                <motion.div
                  className="absolute inset-y-0 left-0 w-1/3 opacity-20"
                  style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }}
                  animate={{ x: ["-100%", "300%"] }}
                  transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}
                />
              )}
              <span className="mono relative block truncate text-xs" style={{ color }}>
                {fetching ? shortUrl(t.url ?? "") : t.status === "done" ? "finished" : "idle"}
              </span>
            </div>
            <div className="mono flex w-14 shrink-0 items-center justify-end gap-1 text-xs text-muted">
              <AnimatePresence>
                {t.status === "done" && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-success">
                    <Check size={12} />
                  </motion.span>
                )}
              </AnimatePresence>
              {t.fetched} pgs
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
