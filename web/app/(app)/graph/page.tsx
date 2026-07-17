"use client";

import { Share2, MousePointerClick } from "lucide-react";
import { useCrawl } from "@/lib/CrawlProvider";
import { Panel } from "@/components/ui/Panel";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { PieChart } from "lucide-react";
import GraphView from "@/components/GraphView";
import { EmptyState } from "@/components/EmptyState";

export default function GraphPage() {
  const { state, selected, setSelected } = useCrawl();
  const result = state.result;
  const node = result?.nodes.find((n) => n.domain === selected);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        icon={Share2}
        title="Domain graph"
        subtitle="Inter-domain link topology. Node size is PageRank; colour is crawl status."
        right={
          result && (
            <div className="flex gap-2">
              <Badge color="var(--accent)" dot>
                {result.nodes.length} domains
              </Badge>
              <Badge color="var(--violet)" dot>
                {result.edges.length} edges
              </Badge>
            </div>
          )
        }
      />

      {result ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <Panel>
            <GraphView result={result} selected={selected} onSelect={setSelected} height={560} />
          </Panel>
          <Panel delay={0.1} spotlight>
            <SectionHeader title="Inspector" icon={MousePointerClick} />
            {node ? (
              <div className="flex flex-col gap-4">
                <div>
                  <div className="mono break-all text-sm font-semibold text-ink">{node.domain}</div>
                  <div className="mt-1">
                    {node.visit_count > 0 ? (
                      <Badge color="var(--accent)" dot>crawled · {node.visit_count} visits</Badge>
                    ) : (
                      <Badge color="var(--faint)" dot>discovered only</Badge>
                    )}
                  </div>
                </div>
                <dl className="flex flex-col gap-2 text-sm">
                  {[
                    ["PageRank", node.pagerank.toFixed(5)],
                    ["Out-links", String(node.outdegree)],
                    ["Visits", String(node.visit_count)],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-line pb-2 text-muted">
                      <dt>{k}</dt>
                      <dd className="mono text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-xs leading-relaxed text-faint">
                  {node.visit_count > 0
                    ? "This domain was actually fetched during the crawl."
                    : "Discovered as a link target but never fetched — the crawl hit its page budget first. It still receives PageRank authority."}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted">Click any node to inspect its PageRank, out-links, and crawl status.</p>
            )}
          </Panel>
        </div>
      ) : (
        <EmptyState
          icon={PieChart}
          title="No graph yet"
          hint="Start a crawl from the sidebar. The domain graph builds itself as workers discover links."
          skeleton="none"
        />
      )}
    </div>
  );
}
