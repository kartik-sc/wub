"use client";

import { FileText, ListOrdered, Eye, Globe, Gauge, Timer, type LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useCrawl } from "@/lib/CrawlProvider";
import { AnimatedNumber } from "./ui/AnimatedNumber";

interface Tile {
  label: string;
  value: number;
  icon: LucideIcon;
  decimals?: number;
  suffix?: string;
  accent?: string;
}

export default function StatGrid() {
  const { state, elapsed, throughput, domains } = useCrawl();
  const reduce = useReducedMotion();

  const tiles: Tile[] = [
    { label: "Pages", value: state.pages, icon: FileText, accent: "var(--accent)" },
    { label: "Queue", value: state.queue, icon: ListOrdered },
    { label: "Visited", value: state.visited, icon: Eye },
    { label: "Domains", value: domains, icon: Globe, accent: "var(--violet)" },
    { label: "Pages/sec", value: throughput, icon: Gauge, decimals: 1 },
    { label: "Elapsed", value: elapsed, icon: Timer, decimals: 1, suffix: "s" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {tiles.map((t, i) => {
        const Icon = t.icon;
        const color = t.accent ?? "var(--ink)";
        return (
          <motion.div
            key={t.label}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            whileHover={reduce ? undefined : { y: -3 }}
            className="group relative overflow-hidden rounded-lg border border-line bg-surface p-3"
          >
            <div
              className="absolute -right-4 -top-4 h-16 w-16 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-40"
              style={{ background: color }}
            />
            <div className="mb-2 flex items-center justify-between">
              <Icon size={14} className="text-faint" />
            </div>
            <div className="mono text-xl font-semibold tabular-nums" style={{ color }}>
              <AnimatedNumber value={t.value} decimals={t.decimals} suffix={t.suffix} />
            </div>
            <div className="mt-0.5 text-[10px] uppercase tracking-wide text-muted">{t.label}</div>
          </motion.div>
        );
      })}
    </div>
  );
}
