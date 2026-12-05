"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { WeekBucket } from "@/lib/analytics";

function ChartTooltip({ active, payload }: { active?: boolean; payload?: { payload: WeekBucket }[] }) {
  if (!active || !payload?.length) return null;
  const w = payload[0].payload;
  return (
    <div className="rounded-md border border-line bg-surface-raised px-2.5 py-1.5 text-xs shadow-lift">
      <p className="text-ink-muted">Week of {w.label}</p>
      <p className="font-mono font-medium text-ink tabular">
        {w.count} applied
      </p>
    </div>
  );
}

export function WeeklyChart({ data }: { data: WeekBucket[] }) {
  const total = data.reduce((n, w) => n + w.count, 0);
  const peak = data.reduce<WeekBucket | null>((best, w) => (!best || w.count > best.count ? w : best), null);

  return (
    <figure>
      <div className="h-52" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
              interval="preserveStartEnd"
              minTickGap={16}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
              width={40}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--surface-sunken)" }} />
            <Bar dataKey="count" fill="var(--meridian)" radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-xs text-ink-muted">
        {total === 0
          ? "No applications sent in this period."
          : `${total} sent across ${data.length} week${data.length === 1 ? "" : "s"}${peak && peak.count > 0 ? `, busiest the week of ${peak.label} with ${peak.count}` : ""}.`}
      </figcaption>
      <table className="sr-only">
        <caption>Applications per week</caption>
        <thead>
          <tr>
            <th scope="col">Week of</th>
            <th scope="col">Applied</th>
          </tr>
        </thead>
        <tbody>
          {data.map((w) => (
            <tr key={w.weekStart}>
              <td>{w.label}</td>
              <td>{w.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
