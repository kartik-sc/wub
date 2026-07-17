"use client";

import { motion, useReducedMotion } from "motion/react";

/** Animated crawl motif: a seed node radiating to orbiting domain nodes. */
export function HeroVisual() {
  const reduce = useReducedMotion();
  const rings = [
    { r: 70, count: 6, dur: 34, dir: 1, size: 5 },
    { r: 118, count: 9, dur: 48, dir: -1, size: 4 },
    { r: 164, count: 12, dur: 64, dir: 1, size: 3 },
  ];

  return (
    <div className="relative mx-auto aspect-square w-full max-w-md">
      <div
        className="absolute inset-0 rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--accent), transparent 60%)" }}
      />
      <svg viewBox="-200 -200 400 400" className="relative h-full w-full">
        {rings.map((ring, ri) => (
          <motion.g
            key={ri}
            animate={reduce ? undefined : { rotate: 360 * ring.dir }}
            transition={{ duration: ring.dur, repeat: Infinity, ease: "linear" }}
            style={{ originX: "0px", originY: "0px" }}
          >
            <circle r={ring.r} fill="none" stroke="var(--line)" strokeWidth={1} strokeDasharray="2 6" opacity={0.5} />
            {Array.from({ length: ring.count }).map((_, i) => {
              const a = (i / ring.count) * Math.PI * 2;
              const x = Math.round(Math.cos(a) * ring.r * 100) / 100;
              const y = Math.round(Math.sin(a) * ring.r * 100) / 100;
              const crawled = (i + ri) % 3 === 0;
              return (
                <g key={i}>
                  <line x1={0} y1={0} x2={x} y2={y} stroke="var(--line)" strokeWidth={0.6} opacity={0.25} />
                  <motion.circle
                    cx={x}
                    cy={y}
                    r={ring.size}
                    fill={crawled ? "var(--accent)" : "var(--faint)"}
                    animate={reduce ? undefined : { opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 2 + i * 0.1, repeat: Infinity, delay: i * 0.12 }}
                    style={crawled ? { filter: "drop-shadow(0 0 6px var(--accent))" } : undefined}
                  />
                </g>
              );
            })}
          </motion.g>
        ))}
        {/* seed */}
        <motion.circle
          r={12}
          fill="var(--violet)"
          animate={reduce ? undefined : { scale: [1, 1.12, 1] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          style={{ filter: "drop-shadow(0 0 14px var(--violet))" }}
        />
      </svg>
    </div>
  );
}
