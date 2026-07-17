"use client";

import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { Skeleton } from "./ui/Skeleton";

export function EmptyState({
  icon: Icon,
  title,
  hint,
  skeleton = "grid",
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  skeleton?: "grid" | "rows" | "none";
}) {
  return (
    <div className="relative overflow-hidden rounded-panel border border-dashed border-line bg-surface/40 p-10">
      {skeleton === "grid" && (
        <div className="absolute inset-0 grid grid-cols-3 gap-3 p-6 opacity-30">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      )}
      {skeleton === "rows" && (
        <div className="absolute inset-0 flex flex-col gap-2 p-6 opacity-30">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-8" />
          ))}
        </div>
      )}
      <div className="relative z-10 flex flex-col items-center justify-center gap-3 py-10 text-center">
        <motion.span
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-surface-2 text-accent"
        >
          <Icon size={24} />
        </motion.span>
        <h3 className="text-base font-medium text-ink">{title}</h3>
        <p className="max-w-sm text-sm text-muted">{hint}</p>
      </div>
    </div>
  );
}
