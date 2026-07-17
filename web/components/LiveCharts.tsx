"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SeriesPoint } from "@/lib/crawlState";

export default function LiveCharts({ series }: { series: SeriesPoint[] }) {
  if (series.length === 0) {
    return (
      <div className="h-[160px] flex items-center justify-center text-sm text-[var(--muted)]">
        Queue depth &amp; progress will chart here in real time.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={160}>
      <LineChart data={series} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <XAxis
          dataKey="t"
          tickFormatter={(v: number) => `${v.toFixed(0)}s`}
          stroke="#4b5163"
          fontSize={11}
        />
        <YAxis stroke="#4b5163" fontSize={11} allowDecimals={false} />
        <Tooltip
          contentStyle={{
            background: "#12141c",
            border: "1px solid #232734",
            borderRadius: 8,
            fontSize: 12,
          }}
          labelFormatter={(v: number) => `t = ${v.toFixed(1)}s`}
        />
        <Line
          type="monotone"
          dataKey="queue"
          name="Frontier queue"
          stroke="#6ea8fe"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="pages"
          name="Pages crawled"
          stroke="#a78bfa"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
