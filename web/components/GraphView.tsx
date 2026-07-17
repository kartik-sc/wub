"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CrawlResult, GraphNode } from "@/lib/api";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

interface FGNode extends GraphNode {
  id: string;
  x?: number;
  y?: number;
}

export default function GraphView({
  result,
  selected,
  onSelect,
}: {
  result: CrawlResult;
  selected?: string;
  onSelect: (domain: string) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const { data, maxPr } = useMemo(() => {
    const nodes: FGNode[] = result.nodes.map((n) => ({ ...n, id: n.domain }));
    const links = result.edges.map((e) => ({ source: e.source, target: e.target }));
    const maxPr = result.nodes.reduce((m, n) => Math.max(m, n.pagerank), 0.0001);
    return { data: { nodes, links }, maxPr };
  }, [result]);

  const radius = (n: FGNode) => 3 + Math.sqrt(n.pagerank / maxPr) * 9;

  return (
    <div ref={wrapRef} className="w-full h-[420px] rounded-lg overflow-hidden">
      <ForceGraph2D
        graphData={data}
        width={width}
        height={420}
        backgroundColor="#0a0b0f"
        cooldownTicks={80}
        linkColor={() => "#2a2f3d"}
        linkDirectionalArrowLength={2.5}
        linkDirectionalArrowRelPos={1}
        onNodeClick={(n: object) => onSelect((n as FGNode).id)}
        nodeCanvasObject={(node: object, ctx: CanvasRenderingContext2D, scale: number) => {
          const n = node as FGNode;
          const r = radius(n);
          const isSel = selected === n.id;
          ctx.beginPath();
          ctx.arc(n.x ?? 0, n.y ?? 0, r, 0, 2 * Math.PI);
          ctx.fillStyle = isSel ? "#a78bfa" : `rgba(110,168,254,${0.35 + (n.pagerank / maxPr) * 0.65})`;
          ctx.fill();
          if (isSel) {
            ctx.strokeStyle = "#e6e8ee";
            ctx.lineWidth = 1.5 / scale;
            ctx.stroke();
          }
          if (scale > 1.4 || isSel || r > 7) {
            ctx.font = `${Math.max(3, 10 / scale)}px ui-monospace, monospace`;
            ctx.fillStyle = "#8b90a0";
            ctx.textAlign = "center";
            ctx.fillText(n.id, n.x ?? 0, (n.y ?? 0) + r + 8 / scale);
          }
        }}
      />
    </div>
  );
}
