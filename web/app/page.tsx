"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  Cpu,
  Layers,
  Radio,
  Share2,
  Trophy,
  Zap,
  ArrowRight,
  Code2,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/Reveal";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { HeroVisual } from "@/components/home/HeroVisual";

interface Feature {
  icon: LucideIcon;
  title: string;
  body: string;
  span?: string;
  accent: string;
}

const FEATURES: Feature[] = [
  {
    icon: Cpu,
    title: "Multithreaded workers",
    body: "A configurable pool of worker threads fetches pages concurrently, scaling throughput with core count.",
    span: "sm:col-span-2",
    accent: "var(--accent)",
  },
  {
    icon: Layers,
    title: "Lock-free buffers",
    body: "Each worker accumulates its own domain graph in a thread-local buffer — the hot path takes no shared locks.",
    accent: "var(--violet)",
  },
  {
    icon: Radio,
    title: "Live pipeline (SSE)",
    body: "Every fetch, merge, and iteration streams to the browser over Server-Sent Events in real time.",
    accent: "var(--cyan)",
  },
  {
    icon: Share2,
    title: "Domain graph",
    body: "Inter-domain links form a force-directed graph — crawled domains glow, discovered ones stay dim.",
    accent: "var(--accent)",
  },
  {
    icon: Trophy,
    title: "PageRank",
    body: "Iterative PageRank with damping and dangling-mass redistribution ranks domain authority, converging to Σ = 1.",
    span: "sm:col-span-2",
    accent: "var(--violet)",
  },
];

const STEPS = ["Seed URL", "Fetch (parallel)", "Extract links", "Merge buffers", "PageRank", "Rank domains"];

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-6">
      {/* Nav */}
      <nav className="flex items-center justify-between">
        <span className="text-lg font-semibold tracking-tight">
          Crawl<span className="text-gradient">Scope</span>
        </span>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/dashboard">
            <Button size="sm" variant="ghost">
              Launch app <ArrowRight size={14} />
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
        <div>
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-3 py-1 text-xs text-muted"
          >
            <Zap size={12} className="text-accent" /> Lock-free · real-time · C++17
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl"
          >
            Watch a multithreaded crawler <span className="text-gradient">think</span>.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 max-w-md text-base text-muted"
          >
            CrawlScope is a live window into a lock-free C++ web crawler — worker threads fetching in
            parallel, a domain graph taking shape, and PageRank converging, all streamed to your browser.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22, duration: 0.6 }}
            className="mt-8 flex flex-wrap gap-3"
          >
            <Link href="/dashboard">
              <Button magnetic size="lg">
                Launch dashboard <ArrowRight size={16} />
              </Button>
            </Link>
            <Link href="/graph">
              <Button variant="ghost" size="lg">
                <Share2 size={16} /> Explore the graph
              </Button>
            </Link>
          </motion.div>
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <HeroVisual />
        </motion.div>
      </section>

      {/* Features */}
      <section className="py-10">
        <Reveal>
          <h2 className="text-2xl font-semibold tracking-tight">Built to be watched</h2>
          <p className="mt-2 max-w-lg text-sm text-muted">
            Every stage of the pipeline is instrumented and streamed. Nothing is a black box.
          </p>
        </Reveal>
        <Stagger className="mt-8 grid gap-4 sm:grid-cols-3" gap={0.08}>
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <StaggerItem key={f.title} className={f.span}>
                <motion.div
                  whileHover={{ y: -4 }}
                  transition={{ type: "spring", stiffness: 300, damping: 22 }}
                  className="group relative h-full overflow-hidden rounded-panel border border-line bg-surface p-5"
                >
                  <div
                    className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-30"
                    style={{ background: f.accent }}
                  />
                  <span
                    className="mb-4 grid h-10 w-10 place-items-center rounded-lg border border-line bg-surface-2"
                    style={{ color: f.accent }}
                  >
                    <Icon size={18} />
                  </span>
                  <h3 className="font-medium text-ink">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.body}</p>
                </motion.div>
              </StaggerItem>
            );
          })}
        </Stagger>
      </section>

      {/* How it works */}
      <section className="py-14">
        <Reveal>
          <h2 className="text-2xl font-semibold tracking-tight">How a crawl flows</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-3">
                <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">
                  <span className="mono mr-2 text-xs text-accent">{String(i + 1).padStart(2, "0")}</span>
                  {s}
                </div>
                {i < STEPS.length - 1 && <ArrowRight size={16} className="text-faint" />}
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* CTA */}
      <Reveal>
        <section className="relative my-10 overflow-hidden rounded-panel border border-line bg-surface p-10 text-center">
          <div
            className="absolute inset-0 opacity-20"
            style={{ background: "radial-gradient(ellipse 60% 80% at 50% 0%, var(--accent), transparent 70%)" }}
          />
          <div className="relative">
            <h2 className="text-3xl font-semibold tracking-tight">See it run</h2>
            <p className="mx-auto mt-3 max-w-md text-muted">
              Pick a seed, set your threads, and watch the pipeline light up in real time.
            </p>
            <Link href="/dashboard" className="mt-6 inline-block">
              <Button magnetic size="lg">
                Launch dashboard <ArrowRight size={16} />
              </Button>
            </Link>
          </div>
        </section>
      </Reveal>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-8 text-xs text-muted">
        <span>C++17 · libcurl · lock-free thread-local buffers · cpp-httplib · Next.js</span>
        <a
          href="https://github.com/kartik-sc/multithreaded-web-crawler"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 transition-colors hover:text-ink"
        >
          <Code2 size={14} /> Source
        </a>
      </footer>
    </div>
  );
}
