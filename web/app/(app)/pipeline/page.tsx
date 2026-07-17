"use client";

import { Radio, Cpu, Activity } from "lucide-react";
import { useCrawl } from "@/lib/CrawlProvider";
import { Panel } from "@/components/ui/Panel";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusPill } from "@/components/ui/StatusPill";
import StageTracker from "@/components/StageTracker";
import ThreadLanes from "@/components/ThreadLanes";
import EventFeed from "@/components/EventFeed";

export default function PipelinePage() {
  const { state } = useCrawl();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={Radio}
        title="Pipeline events"
        subtitle="Every worker fetch, merge, and PageRank iteration as it streams in."
        right={<StatusPill phase={state.phase} />}
      />

      <Panel>
        <SectionHeader title="Pipeline stage" icon={Activity} />
        <StageTracker phase={state.phase} />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Panel delay={0.05}>
          <SectionHeader
            title="Event stream"
            icon={Radio}
            right={<span className="mono text-xs text-faint">{state.log.length} events</span>}
          />
          <EventFeed log={state.log} height={520} />
        </Panel>
        <Panel delay={0.1} spotlight>
          <SectionHeader title="Worker threads" icon={Cpu} />
          <ThreadLanes threads={state.threads} />
        </Panel>
      </div>
    </div>
  );
}
