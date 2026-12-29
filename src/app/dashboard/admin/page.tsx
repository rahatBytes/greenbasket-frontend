'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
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
import api from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT, formatDateTime, formatMonth, formatNumber } from '@/lib/format';
import { LOW_STOCK_MAX, ORDER_STATUS_LABEL } from '@/lib/constants';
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

const CHART_LOADING = () => <div className="h-64 w-full animate-pulse rounded-xl bg-muted" aria-hidden="true" />;
const RevenueBarChart = dynamic(() => import('@/components/dashboard/RevenueBarChart'), {
  ssr: false,
  loading: CHART_LOADING,
});
const OrderStatusPieChart = dynamic(() => import('@/components/dashboard/OrderStatusPieChart'), {
  ssr: false,
  loading: CHART_LOADING,
});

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
    {
      label: 'Low Stock Products',
      value: formatNumber(kpis?.lowStockProducts ?? 0),
      icon: AlertTriangle,
      tone: 'amber',
      hint: `${LOW_STOCK_MAX} or fewer left`,
    },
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
  const lowStockProducts = data?.charts.lowStockProducts ?? [];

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
        <StatsSkeleton count={9} />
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
              <RevenueBarChart data={monthlyRevenue} xKey="month" yKey="revenue" valueLabel="Revenue" />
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
              <OrderStatusPieChart rows={breakdown} colors={STATUS_COLORS} total={breakdownTotal} />
            )}
          </ChartCard>
        )}
      </div>

      <section className="mt-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Low Stock Products</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Active products with {LOW_STOCK_MAX} or fewer units left. Out of stock products are shown first.
            </p>
          </div>
        </div>

        {isLoading ? (
          <TableSkeleton rows={3} cols={4} />
        ) : lowStockProducts.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-primary/15 bg-secondary/50 p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
              <Package className="size-4.5" aria-hidden="true" />
            </span>
            <p className="text-sm text-muted-foreground">All active products are well stocked.</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
            <ul className="divide-y divide-border/60">
              {lowStockProducts.map((product) => (
                <li key={product._id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{product.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {product.storeName} · {product.category} · per {product.unit}
                    </p>
                  </div>
                  {product.stock === 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/25 bg-destructive/10 px-2.5 py-0.5 text-[11px] font-semibold text-destructive">
                      <AlertTriangle className="size-3" aria-hidden="true" />
                      Out of stock
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="size-3" aria-hidden="true" />
                      Only {product.stock} left
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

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
