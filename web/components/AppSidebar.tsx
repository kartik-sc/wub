"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { LayoutDashboard, Radio, Share2, Trophy, Home, type LucideIcon } from "lucide-react";
import { useCrawl } from "@/lib/CrawlProvider";
import CrawlForm from "./CrawlForm";
import { StatusPill } from "./ui/StatusPill";
import { cn } from "@/lib/utils";

interface Nav {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV: Nav[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/pipeline", label: "Pipeline", icon: Radio },
  { href: "/graph", label: "Domain graph", icon: Share2 },
  { href: "/pagerank", label: "PageRank", icon: Trophy },
];

export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { state, running } = useCrawl();

  return (
    <div className="flex h-full flex-col gap-6 p-5">
      <Link href="/" onClick={onNavigate} className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-accent to-violet text-base-2">
          <Home size={16} />
        </span>
        <span className="text-lg font-semibold tracking-tight">
          Crawl<span className="text-gradient">Scope</span>
        </span>
      </Link>

      <nav className="flex flex-col gap-1">
        {NAV.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                active ? "text-ink" : "text-muted hover:text-ink",
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-lg border border-line bg-surface-2"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <Icon size={16} className="relative z-10" />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line pt-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs uppercase tracking-[0.14em] text-muted">Configure</span>
          <StatusPill phase={state.phase} />
        </div>
        <CrawlForm compact />
      </div>

      <div className="mt-auto text-[11px] leading-relaxed text-faint">
        C++17 · libcurl · lock-free buffers
        <br />
        cpp-httplib · Next.js{running ? " · streaming…" : ""}
      </div>
    </div>
  );
}
