"use client";

import { motion, useMotionValue, useSpring, useReducedMotion } from "motion/react";
import { useEffect } from "react";

/** Fixed animated aurora + grid backdrop with subtle mouse parallax. */
export function Backdrop() {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 40, damping: 20 });
  const sy = useSpring(my, { stiffness: 40, damping: 20 });

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: MouseEvent) => {
      mx.set((e.clientX / window.innerWidth - 0.5) * 40);
      my.set((e.clientY / window.innerHeight - 0.5) * 40);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [mx, my, reduce]);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* base wash */}
      <div className="absolute inset-0 bg-base" />
      {/* aurora blobs */}
      <motion.div style={{ x: sx, y: sy }} className="absolute inset-0">
        <div
          className="aurora absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full opacity-[0.22] blur-[110px]"
          style={{ background: "radial-gradient(circle, var(--accent), transparent 70%)" }}
        />
        <div
          className="aurora absolute right-[-10%] top-[10%] h-[480px] w-[480px] rounded-full opacity-[0.18] blur-[120px]"
          style={{ background: "radial-gradient(circle, var(--violet), transparent 70%)", animationDelay: "-8s" }}
        />
        <div
          className="aurora absolute bottom-[-15%] left-[25%] h-[440px] w-[440px] rounded-full opacity-[0.12] blur-[120px]"
          style={{ background: "radial-gradient(circle, var(--cyan), transparent 70%)", animationDelay: "-16s" }}
        />
      </motion.div>
      {/* grid */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, color-mix(in oklab, var(--line) 60%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklab, var(--line) 60%, transparent) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black 40%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 60% at 50% 0%, black 40%, transparent 100%)",
        }}
      />
    </div>
  );
}
