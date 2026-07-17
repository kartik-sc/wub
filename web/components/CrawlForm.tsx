"use client";

import { useEffect, useState } from "react";
import { Play, Loader2, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { getPresets, type Preset } from "@/lib/api";
import { useCrawl } from "@/lib/CrawlProvider";
import { Slider } from "./ui/Slider";
import { Button } from "./ui/Button";
import { cn } from "@/lib/utils";

export default function CrawlForm({ compact = false }: { compact?: boolean }) {
  const { start, running } = useCrawl();
  const [seed, setSeed] = useState("https://example.com");
  const [maxPages, setMaxPages] = useState(20);
  const [threads, setThreads] = useState(4);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [active, setActive] = useState<string>();

  useEffect(() => {
    getPresets().then(setPresets).catch(() => setPresets([]));
  }, []);

  function applyPreset(p: Preset) {
    setSeed(p.seed_url);
    setMaxPages(p.max_pages);
    setThreads(p.num_threads);
    setActive(p.seed_url);
  }

  return (
    <form
      className={cn("flex flex-col gap-4", !compact && "panel p-5")}
      onSubmit={(e) => {
        e.preventDefault();
        start({ seed_url: seed, max_pages: maxPages, num_threads: threads });
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="seed" className="text-xs uppercase tracking-wide text-muted">
          Seed URL
        </label>
        <input
          id="seed"
          className="mono rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm outline-none transition-colors focus:border-accent focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--accent)_20%,transparent)]"
          value={seed}
          onChange={(e) => {
            setSeed(e.target.value);
            setActive(undefined);
          }}
          placeholder="https://example.com"
          spellCheck={false}
        />
      </div>

      {presets.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => {
            const on = active === p.seed_url;
            return (
              <button
                key={p.seed_url}
                type="button"
                onClick={() => applyPreset(p)}
                className={cn(
                  "relative rounded-full border px-2.5 py-1 text-xs transition-colors",
                  on
                    ? "border-transparent text-ink"
                    : "border-line text-muted hover:border-accent hover:text-ink",
                )}
              >
                {on && (
                  <motion.span
                    layoutId="preset-pill"
                    className="absolute inset-0 -z-0 rounded-full bg-accent/15 ring-1 ring-accent/40"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1">
                  <Sparkles size={11} className="opacity-60" />
                  {p.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Slider id="max-pages" label="Max pages" value={maxPages} min={1} max={50} onChange={setMaxPages} />
        <Slider
          id="threads"
          label="Threads"
          value={threads}
          min={1}
          max={8}
          onChange={setThreads}
          accent="var(--violet)"
        />
      </div>

      <Button type="submit" magnetic disabled={running} className="mt-1 w-full">
        {running ? (
          <>
            <Loader2 size={15} className="animate-spin" />
            Crawling…
          </>
        ) : (
          <>
            <Play size={15} />
            Start crawl
          </>
        )}
      </Button>
    </form>
  );
}
