"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { LayoutDashboard, Cpu, Activity, Radio, ArrowRight, CheckCircle2 } from "lucide-react";
import { useCrawl } from "@/lib/CrawlProvider";
import { Panel } from "@/components/ui/Panel";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusPill } from "@/components/ui/StatusPill";
import StatGrid from "@/components/StatGrid";
import StageTracker from "@/components/StageTracker";
import ThreadLanes from "@/components/ThreadLanes";
import LiveCharts from "@/components/LiveCharts";
import EventFeed from "@/components/EventFeed";

export default function DashboardPage() {
  const { state } = useCrawl();
  const pr = state.pagerank;
  const prPct = pr.iterations > 0 ? (pr.iter / pr.iterations) * 100 : 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={LayoutDashboard}
        title="Overview"
        subtitle="Live mission control for the crawl pipeline."
        right={<StatusPill phase={state.phase} />}
      />

      <StatGrid />

      <Panel delay={0.05}>
        <SectionHeader title="Pipeline stage" icon={Activity} />
        <StageTracker phase={state.phase} />
        <AnimatePresence>
          {state.phase === "pagerank" && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-4 flex flex-col gap-1.5"
            >
              <div className="mono flex justify-between text-xs text-muted">
                <span>iteration {pr.iter}/{pr.iterations}</span>
                <span>Δ {pr.maxDelta.toExponential(1)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-violet to-accent"
                  animate={{ width: `${prPct}%` }}
                  transition={{ ease: "easeOut" }}
                />
              </div>
            </motion.div>
          )}
          {state.phase === "done" && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm text-success"
            >
              <CheckCircle2 size={16} />
              PageRank converged · {state.pages} pages · {state.result?.nodes.length ?? 0} domains ranked
            </motion.div>
          )}
        </AnimatePresence>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel delay={0.1} spotlight>
          <SectionHeader title="Worker threads" icon={Cpu} />
          <ThreadLanes threads={state.threads} />
        </Panel>
        <Panel delay={0.15} spotlight>
          <SectionHeader title="Frontier & progress" icon={Activity} />
          <LiveCharts series={state.series} />
        </Panel>
      </div>

      <Panel delay={0.2}>
        <SectionHeader
          title="Pipeline events"
          icon={Radio}
          right={
            <Link href="/pipeline" className="inline-flex items-center gap-1 text-xs text-muted transition-colors hover:text-accent">
              View all <ArrowRight size={12} />
            </Link>
          }
        />
        <EventFeed log={state.log} height={200} />
      </Panel>
    </div>
  );
}
