import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Backdrop } from "@/components/ui/Backdrop";
import { ScrollProgress } from "@/components/ui/ScrollProgress";

export const metadata: Metadata = {
  title: "CrawlScope — watch a multithreaded crawler think",
  description:
    "A live window into a lock-free multithreaded web crawler: watch worker threads fetch in parallel, the domain graph form, and PageRank converge in real time.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <body>
        <Backdrop />
        <ScrollProgress />
        {children}
      </body>
    </html>
  );
}
