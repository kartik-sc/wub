"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, Command } from "lucide-react";
import { CrawlProvider } from "@/lib/CrawlProvider";
import { AppSidebar } from "@/components/AppSidebar";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [drawer, setDrawer] = useState(false);

  return (
    <CrawlProvider>
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 overflow-y-auto border-r border-line lg:block">
          <AppSidebar />
        </aside>

        {/* Mobile drawer */}
        <AnimatePresence>
          {drawer && (
            <>
              <motion.div
                className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDrawer(false)}
              />
              <motion.aside
                className="fixed inset-y-0 left-0 z-50 w-72 overflow-y-auto border-r border-line bg-surface lg:hidden"
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", stiffness: 400, damping: 40 }}
              >
                <AppSidebar onNavigate={() => setDrawer(false)} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-base/70 px-4 py-3 backdrop-blur-md md:px-6">
            <button
              onClick={() => setDrawer(true)}
              aria-label="Open menu"
              className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface-2 text-muted lg:hidden"
            >
              <Menu size={16} />
            </button>
            <div className="lg:hidden text-sm font-semibold">
              Crawl<span className="text-gradient">Scope</span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <kbd className="mono hidden items-center gap-1 rounded-lg border border-line bg-surface-2 px-2 py-1.5 text-[11px] text-muted sm:flex">
                <Command size={11} /> K
              </kbd>
              <ThemeToggle />
            </div>
          </header>

          <main className="min-w-0 flex-1 px-4 py-6 md:px-6 lg:px-8">{children}</main>
        </div>
      </div>

      <CommandPalette />
      {drawer && (
        <button
          onClick={() => setDrawer(false)}
          aria-label="Close menu"
          className="fixed right-4 top-3 z-[60] grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface-2 text-muted lg:hidden"
        >
          <X size={16} />
        </button>
      )}
    </CrawlProvider>
  );
}
