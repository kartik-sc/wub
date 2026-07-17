"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { getResult, openEventStream, startCrawl, type CrawlRequest } from "./api";
import { crawlReducer, initialState, type CrawlState } from "./crawlState";

interface CrawlContextValue {
  state: CrawlState;
  running: boolean;
  /** Wall-clock seconds since the crawl started (ticks live while running). */
  elapsed: number;
  throughput: number;
  domains: number;
  selected?: string;
  setSelected: (domain?: string) => void;
  start: (req: CrawlRequest) => Promise<void>;
  lastRequest?: CrawlRequest;
}

const CrawlContext = createContext<CrawlContextValue | null>(null);

export function CrawlProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(crawlReducer, initialState);
  const [starting, setStarting] = useState(false);
  const [selected, setSelected] = useState<string | undefined>();
  const [tick, setTick] = useState(0);
  const [lastRequest, setLastRequest] = useState<CrawlRequest>();
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => () => esRef.current?.close(), []);

  const running = starting || ["crawling", "merging", "pagerank"].includes(state.phase);

  // Drive a lightweight tick so elapsed/throughput animate smoothly while running.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 200);
    return () => window.clearInterval(id);
  }, [running]);

  const start = useCallback(async (req: CrawlRequest) => {
    esRef.current?.close();
    dispatch({ kind: "reset" });
    setSelected(undefined);
    setStarting(true);
    setLastRequest(req);
    try {
      const { job_id } = await startCrawl(req);
      esRef.current = openEventStream(
        job_id,
        (ev) => dispatch({ kind: "event", ev }),
        async () => {
          try {
            const result = await getResult(job_id);
            dispatch({ kind: "result", result });
          } catch (e) {
            dispatch({ kind: "error", message: e instanceof Error ? e.message : String(e) });
          }
        },
        (err) => dispatch({ kind: "error", message: err }),
      );
    } catch (e) {
      dispatch({ kind: "error", message: e instanceof Error ? e.message : String(e) });
    } finally {
      setStarting(false);
    }
  }, []);

  const elapsed = useMemo(() => {
    if (!state.startTs) return 0;
    const end = state.endTs ?? Date.now();
    return Math.max(0, (end - state.startTs) / 1000);
    // tick forces recompute while running
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.startTs, state.endTs, tick]);

  const throughput = elapsed > 0 ? state.pages / elapsed : 0;
  const domains = state.domains || (state.result?.nodes.length ?? 0);

  const value: CrawlContextValue = {
    state,
    running,
    elapsed,
    throughput,
    domains,
    selected,
    setSelected,
    start,
    lastRequest,
  };

  return <CrawlContext.Provider value={value}>{children}</CrawlContext.Provider>;
}

export function useCrawl(): CrawlContextValue {
  const ctx = useContext(CrawlContext);
  if (!ctx) throw new Error("useCrawl must be used within <CrawlProvider>");
  return ctx;
}
