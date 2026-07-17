"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { LayoutDashboard, Radio, Share2, Trophy, Home, Play, Search } from "lucide-react";
import { useCrawl } from "@/lib/CrawlProvider";

interface Cmd {
  label: string;
  hint: string;
  icon: typeof Home;
  run: () => void;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const { start, lastRequest } = useCrawl();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => () => {
    router.push(href);
    setOpen(false);
  };

  const cmds: Cmd[] = [
    { label: "Home", hint: "Landing", icon: Home, run: go("/") },
    { label: "Overview", hint: "Live dashboard", icon: LayoutDashboard, run: go("/dashboard") },
    { label: "Pipeline events", hint: "Worker stream", icon: Radio, run: go("/pipeline") },
    { label: "Domain graph", hint: "Force graph", icon: Share2, run: go("/graph") },
    { label: "PageRank", hint: "Leaderboard", icon: Trophy, run: go("/pagerank") },
    {
      label: "Re-run last crawl",
      hint: lastRequest ? lastRequest.seed_url : "no crawl yet",
      icon: Play,
      run: () => {
        if (lastRequest) start(lastRequest);
        setOpen(false);
        router.push("/dashboard");
      },
    },
  ];

  const filtered = cmds.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-start justify-center bg-black/50 p-4 pt-[18vh] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            className="glass w-full max-w-lg overflow-hidden rounded-panel border border-line-strong shadow-[var(--shadow-2)]"
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-line px-4 py-3">
              <Search size={16} className="text-muted" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Jump to…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-faint"
              />
              <kbd className="mono rounded border border-line px-1.5 py-0.5 text-[10px] text-faint">ESC</kbd>
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {filtered.map((c) => {
                const Icon = c.icon;
                return (
                  <button
                    key={c.label}
                    onClick={c.run}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    <Icon size={16} />
                    <span className="flex-1">{c.label}</span>
                    <span className="mono text-[11px] text-faint">{c.hint}</span>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <p className="px-3 py-6 text-center text-sm text-faint">No matches</p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
