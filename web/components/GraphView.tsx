"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { forceCollide } from "d3-force";
import type { CrawlResult, GraphNode } from "@/lib/api";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

interface FGNode extends GraphNode {
  id: string;
  x?: number;
  y?: number;
}

const ACCENT = "#6ea8fe";
const VIOLET = "#a78bfa";
const DIM = "#5a6072";

export default function GraphView({
  result,
  selected,
  onSelect,
  height = 460,
  showControls = true,
}: {
  result: CrawlResult;
  selected?: string;
  onSelect: (domain?: string) => void;
  height?: number;
  showControls?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fgRef = useRef<any>(null);
  const [width, setWidth] = useState(600);
  const [hovered, setHovered] = useState<FGNode | null>(null);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [crawledOnly, setCrawledOnly] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const { data, maxPr, adjacency } = useMemo(() => {
    const visibleNodes = crawledOnly
      ? result.nodes.filter((n) => n.visit_count > 0)
      : result.nodes;
    const visibleSet = new Set(visibleNodes.map((n) => n.domain));
    const nodes: FGNode[] = visibleNodes.map((n) => ({ ...n, id: n.domain }));
    const links = result.edges
      .filter((e) => visibleSet.has(e.source) && visibleSet.has(e.target))
      .map((e) => ({ source: e.source, target: e.target }));
    const maxPr = result.nodes.reduce((m, n) => Math.max(m, n.pagerank), 0.0001);
    const adjacency = new Map<string, Set<string>>();
    for (const e of links) {
      if (!adjacency.has(e.source)) adjacency.set(e.source, new Set());
      if (!adjacency.has(e.target)) adjacency.set(e.target, new Set());
      adjacency.get(e.source)!.add(e.target);
      adjacency.get(e.target)!.add(e.source);
    }
    return { data: { nodes, links }, maxPr, adjacency };
  }, [result, crawledOnly]);

  const activeId = hovered?.id ?? selected;
  const inFocus = (id: string) =>
    !activeId || id === activeId || adjacency.get(activeId)?.has(id);

  const radius = (n: FGNode) => 3 + Math.sqrt(n.pagerank / maxPr) * 7;

  // Spread the graph out and forbid overlap with a collision force.
  useEffect(() => {
    const fg = fgRef.current;
    if (!fg) return;
    fg.d3Force("charge")?.strength(-260).distanceMax(500);
    fg.d3Force("link")?.distance(70);
    fg.d3Force("collide", forceCollide((n: FGNode) => radius(n) + 6));
    fg.d3ReheatSimulation?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  return (
    <div className="flex flex-col gap-3">
      {showControls && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: ACCENT, boxShadow: `0 0 8px ${ACCENT}` }} />
              Crawled
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: DIM }} />
              Discovered
            </span>
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <span className="h-2 w-2 rounded-full ring-1 ring-inset ring-faint" />
              size = PageRank
            </span>
          </div>
          <button
            onClick={() => setCrawledOnly((v) => !v)}
            className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
              crawledOnly ? "border-accent/40 bg-accent/10 text-accent" : "border-line text-muted hover:text-ink"
            }`}
          >
            {crawledOnly ? "Showing crawled only" : "Crawled only"}
          </button>
        </div>
      )}

      <div
        ref={wrapRef}
        className="relative w-full overflow-hidden rounded-lg border border-line"
        style={{ height }}
        onMouseMove={(e) => {
          const r = wrapRef.current?.getBoundingClientRect();
          if (r) setMouse({ x: e.clientX - r.left, y: e.clientY - r.top });
        }}
      >
        <ForceGraph2D
          ref={fgRef}
          graphData={data}
          width={width}
          height={height}
          backgroundColor="rgba(0,0,0,0)"
          cooldownTicks={140}
          nodeRelSize={4}
          onEngineStop={() => fgRef.current?.zoomToFit(500, 110)}
          linkCurvature={0.12}
          linkDirectionalArrowLength={3}
          linkDirectionalArrowRelPos={1}
          linkColor={(l: object) => {
            const link = l as { source: FGNode | string; target: FGNode | string };
            const s = typeof link.source === "object" ? link.source.id : link.source;
            const t = typeof link.target === "object" ? link.target.id : link.target;
            const focus = !activeId || s === activeId || t === activeId;
            return focus ? "rgba(110,168,254,0.5)" : "rgba(90,96,114,0.12)";
          }}
          linkDirectionalParticles={(l: object) => {
            if (!activeId) return 0;
            const link = l as { source: FGNode | string; target: FGNode | string };
            const s = typeof link.source === "object" ? link.source.id : link.source;
            const t = typeof link.target === "object" ? link.target.id : link.target;
            return s === activeId || t === activeId ? 3 : 0;
          }}
          linkDirectionalParticleWidth={2}
          linkDirectionalParticleColor={() => VIOLET}
          onNodeClick={(n: object) => onSelect((n as FGNode).id === selected ? undefined : (n as FGNode).id)}
          onNodeHover={(n: object | null) => setHovered((n as FGNode) ?? null)}
          onBackgroundClick={() => onSelect(undefined)}
          nodeCanvasObjectMode={() => "replace"}
          nodePointerAreaPaint={(node: object, color: string, ctx: CanvasRenderingContext2D) => {
            const n = node as FGNode;
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(n.x ?? 0, n.y ?? 0, radius(n) + 2, 0, 2 * Math.PI);
            ctx.fill();
          }}
          nodeCanvasObject={(node: object, ctx: CanvasRenderingContext2D, scale: number) => {
            const n = node as FGNode;
            const r = radius(n);
            const isSel = selected === n.id;
            const crawled = n.visit_count > 0;
            const focused = inFocus(n.id);
            const x = n.x ?? 0;
            const y = n.y ?? 0;

            ctx.globalAlpha = focused ? 1 : 0.15;
            const base = crawled ? ACCENT : DIM;
            const isActive = isSel || n.id === activeId;

            // Soft glow only on the active node — keeps the field crisp.
            if (isActive) {
              ctx.shadowColor = isSel ? VIOLET : ACCENT;
              ctx.shadowBlur = 16;
            }
            ctx.beginPath();
            ctx.arc(x, y, r, 0, 2 * Math.PI);
            ctx.fillStyle = isSel ? VIOLET : base;
            ctx.fill();
            ctx.shadowBlur = 0;

            // Crawled nodes get a bright rim so they read as "fetched".
            if (crawled && !isSel) {
              ctx.strokeStyle = ACCENT;
              ctx.lineWidth = 1.5 / scale;
              ctx.stroke();
            }
            if (isSel) {
              ctx.strokeStyle = "#e7e9f0";
              ctx.lineWidth = 2 / scale;
              ctx.stroke();
            }

            if (scale > 1.6 || isActive || r > 9) {
              ctx.globalAlpha = focused ? 0.9 : 0.25;
              ctx.font = `${Math.max(3, 9 / scale)}px ui-monospace, monospace`;
              ctx.fillStyle = "#c7ccda";
              ctx.textAlign = "center";
              ctx.fillText(n.id, x, y + r + 8 / scale);
            }
            ctx.globalAlpha = 1;
          }}
        />

        <AnimatePresence>
          {hovered && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.12 }}
              className="glass pointer-events-none absolute z-10 min-w-40 rounded-lg border border-line-strong p-3 text-xs shadow-[var(--shadow-2)]"
              style={{
                left: Math.min(mouse.x + 14, width - 170),
                top: Math.min(mouse.y + 14, height - 96),
              }}
            >
              <div className="mono mb-1 font-semibold text-ink">{hovered.id}</div>
              <div className="flex justify-between gap-4 text-muted">
                <span>PageRank</span>
                <span className="mono text-ink">{hovered.pagerank.toFixed(4)}</span>
              </div>
              <div className="flex justify-between gap-4 text-muted">
                <span>Visits</span>
                <span className="mono" style={{ color: hovered.visit_count > 0 ? ACCENT : DIM }}>
                  {hovered.visit_count > 0 ? hovered.visit_count : "discovered"}
                </span>
              </div>
              <div className="flex justify-between gap-4 text-muted">
                <span>Out-links</span>
                <span className="mono text-ink">{hovered.outdegree}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
