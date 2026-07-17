"use client";

import { useEffect, useState } from "react";
import { getPresets, type CrawlRequest, type Preset } from "@/lib/api";

interface Props {
  onStart: (req: CrawlRequest) => void;
  running: boolean;
}

export default function CrawlForm({ onStart, running }: Props) {
  const [seed, setSeed] = useState("https://example.com");
  const [maxPages, setMaxPages] = useState(20);
  const [threads, setThreads] = useState(4);
  const [presets, setPresets] = useState<Preset[]>([]);

  useEffect(() => {
    getPresets()
      .then(setPresets)
      .catch(() => setPresets([]));
  }, []);

  const applyPreset = (p: Preset) => {
    setSeed(p.seed_url);
    setMaxPages(p.max_pages);
    setThreads(p.num_threads);
  };

  return (
    <form
      className="panel p-5 flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onStart({ seed_url: seed, max_pages: maxPages, num_threads: threads });
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label className="text-xs uppercase tracking-wide text-[var(--muted)]">Seed URL</label>
        <input
          className="mono bg-[var(--panel-2)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          value={seed}
          onChange={(e) => setSeed(e.target.value)}
          placeholder="https://example.com"
          spellCheck={false}
        />
      </div>

      {presets.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.seed_url}
              type="button"
              onClick={() => applyPreset(p)}
              className="text-xs px-2.5 py-1 rounded-full border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--accent)] transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs uppercase tracking-wide text-[var(--muted)]">
            Max pages · <span className="text-[var(--text)]">{maxPages}</span>
          </label>
          <input
            type="range"
            min={1}
            max={50}
            value={maxPages}
            onChange={(e) => setMaxPages(Number(e.target.value))}
            className="accent-[var(--accent)]"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs uppercase tracking-wide text-[var(--muted)]">
            Threads · <span className="text-[var(--text)]">{threads}</span>
          </label>
          <input
            type="range"
            min={1}
            max={8}
            value={threads}
            onChange={(e) => setThreads(Number(e.target.value))}
            className="accent-[var(--accent-2)]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={running}
        className="mt-1 rounded-lg px-4 py-2.5 font-medium text-sm bg-[var(--accent)] text-[#0a0b0f] hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition"
      >
        {running ? "Crawling…" : "Start crawl"}
      </button>
    </form>
  );
}
