"use client";

import { motion, useReducedMotion } from "motion/react";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PanelProps {
  children: ReactNode;
  className?: string;
  /** Pointer-following spotlight glow on hover. */
  spotlight?: boolean;
  glass?: boolean;
  /** Stagger delay for mount reveal. */
  delay?: number;
  interactive?: boolean;
}

export function Panel({
  children,
  className,
  spotlight = false,
  glass = false,
  delay = 0,
  interactive = false,
}: PanelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!spotlight || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--mx", `${e.clientX - r.left}px`);
    ref.current.style.setProperty("--my", `${e.clientY - r.top}px`);
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={interactive && !reduce ? { y: -3 } : undefined}
      className={cn(
        "group relative overflow-hidden rounded-panel border border-line p-5",
        glass ? "glass" : "bg-surface",
        "shadow-[var(--shadow-2)]",
        className,
      )}
    >
      {spotlight && (
        <div
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(320px circle at var(--mx,50%) var(--my,50%), color-mix(in oklab, var(--accent) 12%, transparent), transparent 70%)",
          }}
        />
      )}
      <div className="relative">{children}</div>
    </motion.div>
  );
}
