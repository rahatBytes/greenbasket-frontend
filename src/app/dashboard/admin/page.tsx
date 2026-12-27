'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  Hourglass,
  Package,
  ReceiptText,
  Store as StoreIcon,
  UserCheck,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT, formatDateTime, formatMonth, formatNumber } from '@/lib/format';
import { ORDER_STATUS_LABEL } from '@/lib/constants';
import PageHeader from '@/components/dashboard/PageHeader';
import StatsCard from '@/components/dashboard/StatsCard';
import ChartCard from '@/components/dashboard/ChartCard';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import { ChartSkeleton, StatsSkeleton, TableSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { AdminAnalytics, ApiEnvelope, Transaction } from '@/types/api';

type KpiTone = 'primary' | 'lime' | 'orange' | 'sky' | 'violet' | 'rose' | 'amber' | 'teal';

const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  fontSize: 12,
  color: 'var(--foreground)',
};

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  confirmed: '#0ea5e9',
  processing: '#6366f1',
  ready_for_delivery: '#8b5cf6',
  out_for_delivery: '#a855f7',
  delivered: '#16a34a',
  cancelled: '#94a3b8',
};

function customerName(tx: Transaction): string {
  if (typeof tx.customerId === 'string') return '—';
  return tx.customerId?.name ?? '—';
}

function customerEmail(tx: Transaction): string {
  if (typeof tx.customerId === 'string') return '';
  return tx.customerId?.email ?? '';
}

export default function AdminOverviewPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.analyticsAdmin,
    queryFn: async () => (await api.get<ApiEnvelope<AdminAnalytics>>('/analytics/admin')).data.data,
  });

  const kpis = data?.kpis;
  const cards: { label: string; value: string; icon: LucideIcon; tone: KpiTone; hint?: string }[] = [
    { label: 'Total Revenue', value: formatBDT(kpis?.totalRevenue ?? 0), icon: Wallet, tone: 'primary', hint: 'Paid transactions' },
    { label: 'Total Orders', value: formatNumber(kpis?.totalOrders ?? 0), icon: ClipboardList, tone: 'sky', hint: 'Excluding cancelled' },
    { label: 'Total Customers', value: formatNumber(kpis?.totalCustomers ?? 0), icon: Users, tone: 'teal' },
    { label: 'Total Managers', value: formatNumber(kpis?.totalManagers ?? 0), icon: UserCog, tone: 'violet', hint: 'Approved managers' },
    { label: 'Pending Manager Requests', value: formatNumber(kpis?.pendingManagerRequests ?? 0), icon: UserCheck, tone: 'amber', hint: 'Waiting for review' },
    { label: 'Total Stores', value: formatNumber(kpis?.totalStores ?? 0), icon: StoreIcon, tone: 'lime', hint: 'Approved stores' },
    { label: 'Pending Stores', value: formatNumber(kpis?.pendingStores ?? 0), icon: Hourglass, tone: 'orange', hint: 'Waiting for review' },
    { label: 'Total Products', value: formatNumber(kpis?.totalProducts ?? 0), icon: Package, tone: 'rose', hint: 'Active products' },
  ];

  const monthlyRevenue = (data?.charts.monthlyRevenue ?? []).map((row) => ({
    month: formatMonth(row.month),
    revenue: row.revenue,
  }));
  const breakdown = (data?.charts.orderStatusBreakdown ?? []).map((row) => ({
    status: row.status,
    label: ORDER_STATUS_LABEL[row.status] ?? row.status,
    count: row.count,
  }));
  const breakdownTotal = breakdown.reduce((sum, row) => sum + row.count, 0);
  const recentTransactions = data?.charts.recentTransactions ?? [];

  const pendingManagers = kpis?.pendingManagerRequests ?? 0;
  const pendingStores = kpis?.pendingStores ?? 0;

  return (
    <div>
      <PageHeader
        title="Admin Overview"
        description="Revenue, orders, stores and the review queue across GreenBasket."
        action={
          <Button asChild variant="outline" className="h-10 rounded-xl">
            <Link href="/dashboard/admin/managers">
              <UserCheck className="size-4" aria-hidden="true" />
              Review managers
            </Link>
          </Button>
        }
      />

      {!isLoading && !isError && (pendingManagers > 0 || pendingStores > 0) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3">
          <p className="text-sm font-medium text-foreground">
            <span className="font-bold">{pendingManagers + pendingStores}</span>{' '}
            {pendingManagers + pendingStores === 1 ? 'request is' : 'requests are'} waiting for review
            {pendingManagers > 0 && ` · ${pendingManagers} manager ${pendingManagers === 1 ? 'request' : 'requests'}`}
            {pendingStores > 0 && ` · ${pendingStores} ${pendingStores === 1 ? 'store' : 'stores'}`}
          </p>
          <div className="flex flex-wrap gap-2">
            {pendingManagers > 0 && (
              <Button asChild size="sm" className="rounded-lg">
                <Link href="/dashboard/admin/managers">Review managers</Link>
              </Button>
            )}
            {pendingStores > 0 && (
              <Button asChild size="sm" variant="outline" className="rounded-lg">
                <Link href="/dashboard/admin/stores">Review stores</Link>
              </Button>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <StatsSkeleton count={8} />
      ) : isError ? (
        <EmptyState
          icon={BarChart3}
          title="Could not load analytics"
          description="Please check your connection and try again."
          action={
            <Button type="button" onClick={() => void refetch()} className="rounded-xl">
              Try again
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {cards.map((card) => (
            <StatsCard
              key={card.label}
              label={card.label}
              value={card.value}
              icon={card.icon}
              tone={card.tone}
              hint={card.hint}
            />
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        {isLoading ? (
          <ChartSkeleton />
        ) : (
          <ChartCard title="Monthly Revenue" subtitle="Paid transaction revenue over the last 6 months">
            {monthlyRevenue.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-4 text-center">
                <Wallet className="size-8 text-muted-foreground/60" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-foreground">No revenue data yet</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Paid transactions will appear in this chart.</p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyRevenue} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                      tickFormatter={(value: number) => `৳${value}`}
                    />
                    <Tooltip
                      cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value) => [formatBDT(Number(value)), 'Revenue']}
                      labelStyle={{ color: 'var(--foreground)', fontWeight: 600 }}
                    />
                    <Bar dataKey="revenue" fill="var(--primary)" radius={[8, 8, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </ChartCard>
        )}

        {isLoading ? (
          <ChartSkeleton />
        ) : (
          <ChartCard title="Order Status Breakdown" subtitle="All orders grouped by current status">
            {breakdown.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-4 text-center">
                <ClipboardList className="size-8 text-muted-foreground/60" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-foreground">No orders yet</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Order statuses will be shown here.</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <div className="relative h-48 w-48 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={breakdown}
                        dataKey="count"
                        nameKey="label"
                        innerRadius={54}
                        outerRadius={82}
                        paddingAngle={2}
                        strokeWidth={0}
                      >
                        {breakdown.map((entry) => (
                          <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? '#94a3b8'} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={CHART_TOOLTIP_STYLE}
                        formatter={(value, name) => [`${Number(value)} orders`, String(name)]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-extrabold tabular-nums text-foreground">{breakdownTotal}</span>
                    <span className="text-[11px] font-medium text-muted-foreground">orders</span>
                  </div>
                </div>
                <ul className="w-full flex-1 space-y-2">
                  {breakdown.map((row) => (
                    <li key={row.status} className="flex items-center justify-between gap-2 text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: STATUS_COLORS[row.status] ?? '#94a3b8' }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-muted-foreground">{row.label}</span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-foreground">{row.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </ChartCard>
        )}
      </div>

      <section className="mt-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Recent Transactions</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">The latest 5 payment transactions.</p>
          </div>
          <Link
            href="/dashboard/admin/transactions"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
          >
            View all transactions
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : recentTransactions.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No transactions yet"
            description="Card, mobile banking and internet banking payments through SSLCommerz will show up here."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Transaction ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentTransactions.map((tx) => (
                    <TableRow key={tx._id}>
                      <TableCell className="font-mono text-xs font-semibold text-foreground">
                        {tx.transactionId}
                      </TableCell>
                      <TableCell>
                        <p className="max-w-[200px] truncate text-sm font-medium text-foreground">
                          {customerName(tx)}
                        </p>
                        {customerEmail(tx) && (
                          <p className="max-w-[200px] truncate text-xs text-muted-foreground">{customerEmail(tx)}</p>
                        )}
                      </TableCell>
                      <TableCell className="font-semibold tabular-nums text-foreground">
                        {formatBDT(tx.amount)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={tx.status} kind="transaction" />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDateTime(tx.paidAt ?? tx.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
