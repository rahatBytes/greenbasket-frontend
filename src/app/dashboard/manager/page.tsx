'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Cog,
  Hourglass,
  Package,
  PackageCheck,
  PackageX,
  RefreshCw,
  Store as StoreIcon,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import api from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT, formatMonth, formatNumber } from '@/lib/format';
import { LOW_STOCK_MAX } from '@/lib/constants';
import { useAuth } from '@/hooks/useAuth';
import PageHeader from '@/components/dashboard/PageHeader';
import StatsCard from '@/components/dashboard/StatsCard';
import ChartCard from '@/components/dashboard/ChartCard';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import { ChartSkeleton, StatsSkeleton, TableSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ApiEnvelope, ManagerAnalytics, Meta, Product } from '@/types/api';
import { cn } from '@/lib/utils';

type KpiTone = 'primary' | 'lime' | 'orange' | 'sky' | 'violet' | 'rose' | 'amber' | 'teal';

const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  fontSize: 12,
  color: 'var(--foreground)',
};

export default function ManagerOverviewPage() {
  const router = useRouter();
  const { managerApprovalStatus, store, refetchProfile } = useAuth();
  const [checking, setChecking] = useState(false);

  const storeApproved = managerApprovalStatus === 'approved' && store?.approvalStatus === 'approved';

  useEffect(() => {
    if (managerApprovalStatus === 'pending' || managerApprovalStatus === 'rejected') {
      router.replace('/dashboard/manager/pending-approval');
      return;
    }
    if (managerApprovalStatus === 'approved' && !store) {
      router.replace('/dashboard/manager/store-setup');
    }
  }, [managerApprovalStatus, store, router]);

  const analyticsQuery = useQuery({
    queryKey: queryKeys.analyticsManager,
    queryFn: async () => (await api.get<ApiEnvelope<ManagerAnalytics>>('/analytics/manager')).data.data,
    enabled: storeApproved,
    retry: false,
  });

  const productsQuery = useQuery({
    queryKey: queryKeys.productList({ storeId: store?._id, page: 1, limit: 50, scope: 'manager' }),
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<Product[]>>('/products', {
        params: { storeId: store?._id, page: 1, limit: 50, sort: 'name_asc' },
      });
      return { items: response.data.data ?? [], meta: response.data.meta as Meta | undefined };
    },
    enabled: storeApproved && Boolean(store?._id),
  });

  const handleCheck = async () => {
    setChecking(true);
    try {
      await refetchProfile();
      toast.success('Status refreshed');
    } catch {
      toast.error('Could not refresh your status. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  if (managerApprovalStatus !== 'approved' || !store) {
    return (
      <div className="space-y-6" aria-hidden="true">
        <Skeleton className="h-8 w-48" />
        <StatsSkeleton count={4} />
        <ChartSkeleton />
      </div>
    );
  }

  // Store is not approved yet: show a clear status card.
  if (store.approvalStatus !== 'approved') {
    const rejected = store.approvalStatus === 'rejected';
    return (
      <div>
        <PageHeader title="Overview" description="Your store dashboard will unlock as soon as your store is approved." />
        <div className="mx-auto max-w-2xl rounded-3xl border border-border/80 bg-card p-6 text-center shadow-sm sm:p-8">
          <span
            className={cn(
              'mx-auto flex size-14 items-center justify-center rounded-2xl',
              rejected ? 'bg-destructive/10 text-destructive' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            )}
          >
            {rejected ? <AlertTriangle className="size-7" aria-hidden="true" /> : <Hourglass className="size-7" aria-hidden="true" />}
          </span>
          <span
            className={cn(
              'mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide',
              rejected ? 'bg-destructive/10 text-destructive' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            )}
          >
            {rejected ? 'Store rejected' : 'Store pending approval'}
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-foreground">
            {rejected ? `${store.name} was not approved` : `${store.name} is waiting for admin approval`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {rejected
              ? 'An admin reviewed your store and asked for changes. Edit your store details and resubmit it for another review.'
              : 'Your store details were submitted successfully. An admin will review them shortly — then you can add products and start receiving orders.'}
          </p>

          {rejected && store.rejectionReason && (
            <div className="mx-auto mt-5 max-w-md rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-left">
              <p className="text-xs font-bold uppercase tracking-wide text-destructive">Reason from admin</p>
              <p className="mt-1 text-sm text-foreground">{store.rejectionReason}</p>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <Button type="button" onClick={handleCheck} disabled={checking} className="h-11 rounded-xl px-6">
              <RefreshCw className={cn('size-4', checking && 'animate-spin')} aria-hidden="true" />
              {checking ? 'Checking…' : 'Check Status Again'}
            </Button>
            {rejected && (
              <Button asChild variant="outline" className="h-11 rounded-xl px-6">
                <Link href="/dashboard/manager/store-setup">Edit &amp; Resubmit Store</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const data = analyticsQuery.data;
  const kpis = data?.kpis;
  const monthlySales = (data?.charts.monthlySales ?? []).map((row) => ({
    month: formatMonth(row.month),
    sales: row.sales,
  }));
  const topProducts = data?.charts.topProducts ?? [];
  const maxUnits = Math.max(1, ...topProducts.map((item) => item.unitsSold));
  const lowStock = (productsQuery.data?.items ?? [])
    .filter((product) => product.stock > 0 && product.stock <= LOW_STOCK_MAX)
    .slice(0, 8);

  const cards: { label: string; value: string; icon: LucideIcon; tone: KpiTone; hint?: string }[] = [
    { label: 'Total Sales', value: formatBDT(kpis?.totalSales ?? 0), icon: Wallet, tone: 'primary', hint: 'Delivered orders' },
    { label: 'Total Orders', value: formatNumber(kpis?.totalOrders ?? 0), icon: ClipboardList, tone: 'sky' },
    { label: 'Pending Orders', value: formatNumber(kpis?.pendingOrders ?? 0), icon: Clock3, tone: 'amber', hint: 'Paid, ready to confirm' },
    { label: 'Processing Orders', value: formatNumber(kpis?.processingOrders ?? 0), icon: Package, tone: 'violet' },
    { label: 'Delivered Orders', value: formatNumber(kpis?.deliveredOrders ?? 0), icon: PackageCheck, tone: 'teal' },
    { label: 'Cancelled Orders', value: formatNumber(kpis?.cancelledOrders ?? 0), icon: PackageX, tone: 'rose' },
    { label: 'Total Products', value: formatNumber(kpis?.totalProducts ?? 0), icon: StoreIcon, tone: 'lime' },
    { label: 'Low Stock Products', value: formatNumber(kpis?.lowStockProducts ?? 0), icon: AlertTriangle, tone: 'orange', hint: `${LOW_STOCK_MAX} or fewer left` },
  ];

  return (
    <div>
      <PageHeader
        title="Store Overview"
        description="Live sales, orders and inventory for your store."
        action={
          <Button asChild className="h-10 rounded-xl">
            <Link href="/dashboard/manager/add-product">Add Product</Link>
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-secondary/60 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-card text-primary">
            <StoreIcon className="size-4.5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">{store.name}</p>
            <p className="text-xs text-muted-foreground">Your store is approved and live on the storefront.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge value={store.approvalStatus} kind="store" />
          <Button asChild variant="outline" size="sm" className="rounded-lg">
            <Link href="/dashboard/manager/my-store">Manage store</Link>
          </Button>
        </div>
      </div>

      {analyticsQuery.isLoading ? (
        <StatsSkeleton count={8} />
      ) : analyticsQuery.isError ? (
        <EmptyState
          icon={BarChart3}
          title="Could not load your analytics"
          description="Please check your connection and try again."
          action={
            <Button type="button" onClick={() => void analyticsQuery.refetch()} className="rounded-xl">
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
        {analyticsQuery.isLoading ? (
          <ChartSkeleton />
        ) : (
          <ChartCard title="Monthly Sales" subtitle="Delivered order revenue over the last 6 months">
            {monthlySales.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-4 text-center">
                <TrendingUp className="size-8 text-muted-foreground/60" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-foreground">No sales data yet</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Your chart will appear after your first delivered order.</p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlySales} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} tickFormatter={(value: number) => `৳${value}`} />
                    <Tooltip
                      cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
                      contentStyle={CHART_TOOLTIP_STYLE}
                      formatter={(value) => [formatBDT(Number(value)), 'Sales']}
                      labelStyle={{ color: 'var(--foreground)', fontWeight: 600 }}
                    />
                    <Bar dataKey="sales" fill="var(--primary)" radius={[8, 8, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </ChartCard>
        )}

        {analyticsQuery.isLoading ? (
          <ChartSkeleton />
        ) : (
          <ChartCard title="Top Products" subtitle="Best sellers among delivered orders">
            {topProducts.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-4 text-center">
                <Package className="size-8 text-muted-foreground/60" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-foreground">No product sales yet</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Top selling products will be listed here.</p>
              </div>
            ) : (
              <ul className="space-y-3.5">
                {topProducts.map((item, index) => (
                  <li key={`${item.productId}-${item.name}`}>
                    <div className="flex items-start justify-between gap-3 text-sm">
                      <p className="min-w-0 truncate font-medium text-foreground">
                        <span className="mr-1.5 text-xs font-bold text-muted-foreground">#{index + 1}</span>
                        {item.name}
                      </p>
                      <p className="shrink-0 font-semibold tabular-nums text-foreground">{formatBDT(item.revenue)}</p>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${Math.max(6, Math.round((item.unitsSold / maxUnits) * 100))}%` }}
                        />
                      </div>
                      <span className="w-16 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                        {item.unitsSold} sold
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
        )}
      </div>

      <section className="mt-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Low Stock Alert</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Products with {LOW_STOCK_MAX} or fewer units left.</p>
          </div>
          <Button asChild variant="outline" size="sm" className="rounded-lg">
            <Link href="/dashboard/manager/my-store">
              <Cog className="size-3.5" aria-hidden="true" />
              Manage products
            </Link>
          </Button>
        </div>

        {productsQuery.isLoading ? (
          <TableSkeleton rows={4} cols={4} />
        ) : productsQuery.isError ? (
          <EmptyState
            icon={Package}
            title="Could not load products"
            description="Please try again in a moment."
            action={
              <Button type="button" variant="outline" onClick={() => void productsQuery.refetch()} className="rounded-xl">
                Try again
              </Button>
            }
          />
        ) : lowStock.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-primary/15 bg-secondary/50 p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
              <CheckCircle2 className="size-4.5" aria-hidden="true" />
            </span>
            <p className="text-sm text-muted-foreground">
              {productsQuery.data?.items.length === 0
                ? 'No products yet. Add your first product to start selling.'
                : 'All of your products are well stocked.'}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
            <div className="overflow-x-auto">
              <ul className="divide-y divide-border/60">
                {lowStock.map((product) => (
                  <li key={product._id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{product.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {product.category} · {formatBDT(product.unitPrice)} / {product.unit}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/25 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="size-3" aria-hidden="true" />
                      Only {product.stock} left
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
