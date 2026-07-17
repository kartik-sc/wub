"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import type { LogLine } from "@/lib/crawlState";
import { eventStyle } from "@/lib/theme";

export default function EventFeed({ log, height = 240 }: { log: LogLine[]; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [log]);

  if (log.length === 0) {
    return (
      <div className="flex items-center justify-center text-sm text-muted" style={{ height }}>
        Live pipeline events stream here.
      </div>
    );
  }

  return (
    <div
      ref={ref}
      role="log"
      aria-live="polite"
      aria-label="Pipeline events"
      className="scroll-thin overflow-y-auto"
      style={{
        height,
        maskImage: "linear-gradient(to bottom, transparent, black 12px, black calc(100% - 12px), transparent)",
        WebkitMaskImage:
          "linear-gradient(to bottom, transparent, black 12px, black calc(100% - 12px), transparent)",
      }}
    >
      <div className="flex flex-col gap-0.5 py-2">
        {log.map((l) => {
          const { color, icon: Icon } = eventStyle(l.type);
          return (
            <motion.div
              key={l.id}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25 }}
              className="mono flex items-center gap-2 rounded px-1 py-0.5 text-xs leading-relaxed"
            >
              <Icon size={12} className="shrink-0" style={{ color }} />
              {typeof l.thread === "number" && (
                <span className="shrink-0 text-faint">T{l.thread}</span>
              )}
              <span className="truncate" style={{ color }}>
                {l.text}
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
