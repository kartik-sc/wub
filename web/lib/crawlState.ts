import type { CrawlEvent, CrawlResult } from "./api";

export type Phase = "idle" | "crawling" | "merging" | "pagerank" | "done" | "error";

export interface ThreadState {
  id: number;
  status: "idle" | "fetching" | "done";
  url?: string;
  fetched: number;
}

export interface SeriesPoint {
  t: number; // seconds since start
  queue: number;
  pages: number;
}

export interface LogLine {
  id: number;
  type: string;
  text: string;
  thread?: number;
}

export interface CrawlState {
  phase: Phase;
  config?: { seed_url: string; max_pages: number; num_threads: number };
  threads: Record<number, ThreadState>;
  pages: number;
  queue: number;
  visited: number;
  domains: number;
  series: SeriesPoint[];
  pagerank: { iter: number; iterations: number; maxDelta: number };
  log: LogLine[];
  logSeq: number;
  startTs?: number;
  endTs?: number;
  result?: CrawlResult;
  error?: string;
}

export const initialState: CrawlState = {
  phase: "idle",
  threads: {},
  pages: 0,
  queue: 0,
  visited: 0,
  domains: 0,
  series: [],
  pagerank: { iter: 0, iterations: 30, maxDelta: 0 },
  log: [],
  logSeq: 0,
};

type Action =
  | { kind: "reset" }
  | { kind: "event"; ev: CrawlEvent }
  | { kind: "result"; result: CrawlResult }
  | { kind: "error"; message: string };

const MAX_LOG = 120;
const num = (d: Record<string, unknown>, k: string): number =>
  typeof d[k] === "number" ? (d[k] as number) : 0;
const str = (d: Record<string, unknown>, k: string): string =>
  typeof d[k] === "string" ? (d[k] as string) : "";

function shortUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").slice(0, 60);
}

function logText(ev: CrawlEvent): string {
  const d = ev.data;
  switch (ev.type) {
    case "config":
      return `crawl ${str(d, "seed_url")} · ${num(d, "max_pages")} pages · ${num(d, "num_threads")} threads`;
    case "thread_started":
      return `worker ${ev.thread} started`;
    case "fetch_started":
      return `↓ ${shortUrl(str(d, "url"))}`;
    case "fetch_completed":
      return `✓ ${str(d, "domain")} · ${num(d, "bytes")}B · ${num(d, "links")} links`;
    case "fetch_failed":
      return `✗ ${shortUrl(str(d, "url"))}`;
    case "thread_finished":
      return `worker ${ev.thread} finished`;
    case "merge_started":
      return `merging ${num(d, "threads")} thread buffers`;
    case "merge_completed":
      return `merged → ${num(d, "domains")} domains`;
    case "pagerank_started":
      return `PageRank over ${num(d, "nodes")} nodes`;
    case "pagerank_iteration":
      return `iteration ${num(d, "iter")}/${num(d, "iterations")} · Δ=${num(d, "max_delta").toExponential(2)}`;
    case "pagerank_completed":
      return `PageRank converged (Σ=${num(d, "sum").toFixed(3)})`;
    case "crawl_completed":
      return `crawl complete · ${num(d, "pages")} pages`;
    case "error":
      return `error: ${str(d, "message")}`;
    default:
      return ev.type;
  }
}

export function crawlReducer(state: CrawlState, action: Action): CrawlState {
  if (action.kind === "reset") return { ...initialState };
  if (action.kind === "error") return { ...state, phase: "error", error: action.message };
  if (action.kind === "result") return { ...state, result: action.result, phase: "done" };

  const ev = action.ev;
  const d = ev.data;
  const startTs = state.startTs ?? ev.ts;
  const nextLog: LogLine[] = [
    ...state.log,
    { id: state.logSeq, type: ev.type, text: logText(ev), thread: ev.thread },
  ].slice(-MAX_LOG);

  const base = { ...state, startTs, log: nextLog, logSeq: state.logSeq + 1 };

  switch (ev.type) {
    case "config":
      return {
        ...base,
        phase: "crawling",
        config: {
          seed_url: str(d, "seed_url"),
          max_pages: num(d, "max_pages"),
          num_threads: num(d, "num_threads"),
        },
      };

    case "thread_started":
      return {
        ...base,
        threads: {
          ...state.threads,
          [ev.thread ?? -1]: { id: ev.thread ?? -1, status: "idle", fetched: 0 },
        },
      };

    case "fetch_started": {
      const id = ev.thread ?? -1;
      const prev = state.threads[id] ?? { id, status: "idle" as const, fetched: 0 };
      return {
        ...base,
        threads: { ...state.threads, [id]: { ...prev, status: "fetching", url: str(d, "url") } },
      };
    }

    case "fetch_completed":
    case "fetch_failed": {
      const id = ev.thread ?? -1;
      const prev = state.threads[id] ?? { id, status: "idle" as const, fetched: 0 };
      return {
        ...base,
        threads: {
          ...state.threads,
          [id]: { ...prev, status: "idle", url: undefined, fetched: prev.fetched + 1 },
        },
      };
    }

    case "queue_sample":
      return {
        ...base,
        pages: num(d, "pages"),
        queue: num(d, "queue"),
        visited: num(d, "visited"),
        series: [
          ...state.series,
          { t: (ev.ts - startTs) / 1000, queue: num(d, "queue"), pages: num(d, "pages") },
        ].slice(-240),
      };

    case "thread_finished": {
      const id = ev.thread ?? -1;
      const prev = state.threads[id] ?? { id, status: "idle" as const, fetched: 0 };
      return { ...base, threads: { ...state.threads, [id]: { ...prev, status: "done", url: undefined } } };
    }

    case "crawl_completed":
      return { ...base, pages: num(d, "pages") };

    case "merge_started":
      return { ...base, phase: "merging" };

    case "merge_completed":
      return { ...base, domains: num(d, "domains") };

    case "pagerank_started":
      return {
        ...base,
        phase: "pagerank",
        pagerank: { iter: 0, iterations: num(d, "iterations"), maxDelta: 0 },
      };

    case "pagerank_iteration":
      return {
        ...base,
        pagerank: {
          iter: num(d, "iter"),
          iterations: num(d, "iterations"),
          maxDelta: num(d, "max_delta"),
        },
      };

    case "pagerank_completed":
      return { ...base, endTs: ev.ts };

    case "error":
      return { ...base, phase: "error", error: str(d, "message") };

    default:
      return base;
  }
}
