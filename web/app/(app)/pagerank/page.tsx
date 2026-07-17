"use client";

import { useMemo } from "react";
import { Trophy, Info, Sigma } from "lucide-react";
import { useCrawl } from "@/lib/CrawlProvider";
import { Panel } from "@/components/ui/Panel";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { PageHeader } from "@/components/ui/PageHeader";
import RankingTable from "@/components/RankingTable";
import { EmptyState } from "@/components/EmptyState";

export default function PageRankPage() {
  const { state, selected, setSelected } = useCrawl();
  const result = state.result;

  const { crawled, discovered } = useMemo(() => {
    const nodes = result?.nodes ?? [];
    const crawled = nodes.filter((n) => n.visit_count > 0).length;
    return { crawled, discovered: nodes.length - crawled };
  }, [result]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={Trophy}
        title="PageRank"
        subtitle="Domain authority computed from the inter-domain link graph."
      />

      {result ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <Panel>
            <SectionHeader title="Leaderboard" icon={Trophy} right={<span className="mono text-xs text-faint">{result.nodes.length} domains</span>} />
            <RankingTable nodes={result.nodes} selected={selected} onSelect={setSelected} maxHeight={560} />
          </Panel>

          <div className="flex flex-col gap-6">
            <Panel delay={0.08} spotlight>
              <SectionHeader title="Crawl coverage" icon={Info} />
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-line bg-surface-2 p-3">
                  <div className="mono text-2xl font-semibold text-accent">{crawled}</div>
                  <div className="text-[11px] uppercase tracking-wide text-muted">crawled</div>
                </div>
                <div className="rounded-lg border border-line bg-surface-2 p-3">
                  <div className="mono text-2xl font-semibold text-faint">{discovered}</div>
                  <div className="text-[11px] uppercase tracking-wide text-muted">discovered</div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                <span className="text-ink">Visits = 0 is expected.</span> Only fetched pages increment a
                domain&apos;s visit count. Domains found as link targets but never fetched (the crawl hit its
                page budget) still appear here and receive PageRank authority — raise <em>Max pages</em> to
                crawl more of them.
              </p>
            </Panel>

            <Panel delay={0.14}>
              <SectionHeader title="Algorithm" icon={Sigma} />
              <ul className="flex flex-col gap-2 text-xs text-muted">
                {[
                  ["Damping factor", "0.85"],
                  ["Iterations", "30"],
                  ["Dangling mass", "redistributed uniformly"],
                  ["Convergence", "Σ scores = 1.000"],
                ].map(([k, v]) => (
                  <li key={k} className="flex justify-between border-b border-line pb-2">
                    <span>{k}</span>
                    <span className="mono text-ink">{v}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Trophy}
          title="No ranking yet"
          hint="Start a crawl from the sidebar. PageRank runs once the domain graph is built."
          skeleton="rows"
        />
      )}
    </div>
  );
}
