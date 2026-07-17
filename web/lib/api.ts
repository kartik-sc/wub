export interface CrawlEvent {
  type: string;
  ts: number;
  thread?: number;
  data: Record<string, unknown>;
}

export interface Preset {
  label: string;
  seed_url: string;
  max_pages: number;
  num_threads: number;
}

export interface CrawlRequest {
  seed_url: string;
  max_pages: number;
  num_threads: number;
}

export interface GraphNode {
  domain: string;
  pagerank: number;
  visit_count: number;
  outdegree: number;
}

export interface GraphEdge {
  source: string;
  target: string;
}

export interface CrawlResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
  pages_crawled: number;
}

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8080";

export async function getPresets(): Promise<Preset[]> {
  const res = await fetch(`${API_BASE}/api/presets`);
  if (!res.ok) throw new Error(`presets failed: ${res.status}`);
  return res.json();
}

export async function startCrawl(req: CrawlRequest): Promise<{ job_id: string }> {
  const res = await fetch(`${API_BASE}/api/crawl`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body?.error || `crawl failed: ${res.status}`);
  }
  return body;
}

export async function getResult(jobId: string): Promise<CrawlResult> {
  const res = await fetch(`${API_BASE}/api/crawl/${jobId}/result`);
  if (!res.ok) throw new Error(`result failed: ${res.status}`);
  return res.json();
}

/**
 * Open the SSE pipeline stream. Returns the EventSource so the caller can close
 * it. `onEvent` receives every pipeline event; `onEnd` fires once the stream
 * signals completion.
 */
export function openEventStream(
  jobId: string,
  onEvent: (ev: CrawlEvent) => void,
  onEnd: () => void,
  onError: (err: string) => void,
): EventSource {
  const es = new EventSource(`${API_BASE}/api/crawl/${jobId}/events`);

  es.onmessage = (e) => {
    try {
      onEvent(JSON.parse(e.data) as CrawlEvent);
    } catch {
      /* ignore malformed frame */
    }
  };

  es.addEventListener("end", () => {
    es.close();
    onEnd();
  });

  es.onerror = () => {
    // EventSource auto-reconnects; treat a closed stream as terminal.
    if (es.readyState === EventSource.CLOSED) {
      onError("stream closed unexpectedly");
    }
  };

  return es;
}
