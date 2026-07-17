import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CrawlScope — watch a multithreaded crawler think",
  description:
    "A live window into a lock-free multithreaded web crawler: watch worker threads fetch in parallel, the domain graph form, and PageRank converge in real time.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
