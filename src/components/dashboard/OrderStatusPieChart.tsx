'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  fontSize: 12,
  color: 'var(--foreground)',
};

export default function OrderStatusPieChart({
  rows,
  colors,
  total,
}: {
  rows: { status: string; label: string; count: number }[];
  colors: Record<string, string>;
  total: number;
}) {
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-48 w-48 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={rows}
              dataKey="count"
              nameKey="label"
              innerRadius={54}
              outerRadius={82}
              paddingAngle={2}
              strokeWidth={0}
            >
              {rows.map((entry) => (
                <Cell key={entry.status} fill={colors[entry.status] ?? '#94a3b8'} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(value, name) => [`${Number(value)} orders`, String(name)]}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold tabular-nums text-foreground">{total}</span>
          <span className="text-[11px] font-medium text-muted-foreground">orders</span>
        </div>
      </div>
      <ul className="w-full flex-1 space-y-2">
        {rows.map((row) => (
          <li key={row.status} className="flex items-center justify-between gap-2 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: colors[row.status] ?? '#94a3b8' }}
                aria-hidden="true"
              />
              <span className="truncate text-muted-foreground">{row.label}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-foreground">{row.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
