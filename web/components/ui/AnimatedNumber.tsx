"use client";

import { useEffect } from "react";
import { animate, useMotionValue, useTransform, motion, useReducedMotion } from "motion/react";

interface Props {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}

/** Spring-animated counter. Numbers roll toward their target on change. */
export function AnimatedNumber({ value, decimals = 0, suffix = "", className }: Props) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) =>
    `${v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`,
  );

  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration: 0.6, ease: [0.16, 1, 0.3, 1] });
    return controls.stop;
  }, [value, mv, reduce]);

  return <motion.span className={className}>{rounded}</motion.span>;
}
