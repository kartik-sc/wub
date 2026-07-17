/**
 * Shared visual maps for pipeline event types and thread states.
 * Extracted so EventFeed, the pipeline page, and thread lanes stay in sync.
 */
import {
  ArrowDownToLine,
  CheckCircle2,
  XCircle,
  GitMerge,
  Sigma,
  Flag,
  Play,
  AlertTriangle,
  Circle,
  type LucideIcon,
} from "lucide-react";

export interface EventStyle {
  color: string;
  icon: LucideIcon;
}

const DEFAULT: EventStyle = { color: "var(--muted)", icon: Circle };

export const EVENT_STYLES: Record<string, EventStyle> = {
  config: { color: "var(--muted)", icon: Play },
  thread_started: { color: "var(--accent)", icon: Play },
  fetch_started: { color: "var(--accent)", icon: ArrowDownToLine },
  fetch_completed: { color: "var(--success)", icon: CheckCircle2 },
  fetch_failed: { color: "var(--danger)", icon: XCircle },
  thread_finished: { color: "var(--violet)", icon: Flag },
  merge_started: { color: "var(--warn)", icon: GitMerge },
  merge_completed: { color: "var(--warn)", icon: GitMerge },
  pagerank_started: { color: "var(--violet)", icon: Sigma },
  pagerank_iteration: { color: "var(--violet)", icon: Sigma },
  pagerank_completed: { color: "var(--success)", icon: CheckCircle2 },
  crawl_completed: { color: "var(--success)", icon: CheckCircle2 },
  error: { color: "var(--danger)", icon: AlertTriangle },
};

export function eventStyle(type: string): EventStyle {
  return EVENT_STYLES[type] ?? DEFAULT;
}

export type ThreadStatus = "idle" | "fetching" | "done";

export const THREAD_COLOR: Record<ThreadStatus, string> = {
  fetching: "var(--accent)",
  done: "var(--violet)",
  idle: "var(--faint)",
};
