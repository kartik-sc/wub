"use client";

import { motion } from "motion/react";

/**
 * App Router `template.tsx` remounts on every navigation, giving each
 * route a fresh enter animation (page transition).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
