'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Clock3,
  Package,
  PackageCheck,
  ShoppingBag,
  Wallet,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import api from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT, formatDate } from '@/lib/format';
import PageHeader from '@/components/dashboard/PageHeader';
import StatsCard from '@/components/dashboard/StatsCard';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import { StatsSkeleton, TableSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';
import type { ApiEnvelope, CustomerAnalytics, Meta, Order } from '@/types/api';

function storeName(order: Order): string {
  if (typeof order.storeId === 'string') return '—';
  return order.storeId?.name ?? '—';
}

export default function CustomerOverviewPage() {
  const { profile } = useAuth();

  const analyticsQuery = useQuery({
    queryKey: queryKeys.analyticsCustomer,
    queryFn: async () => (await api.get<ApiEnvelope<CustomerAnalytics>>('/analytics/customer')).data.data,
  });

  const recentQuery = useQuery({
    queryKey: queryKeys.recentOrders,
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<Order[]>>('/orders/my-orders', {
        params: { page: 1, limit: 5 },
      });
      return { items: response.data.data ?? [], meta: response.data.meta as Meta | undefined };
    },
  });

  const kpis = analyticsQuery.data?.kpis;

  const cards: { label: string; value: string; icon: LucideIcon; tone: 'primary' | 'amber' | 'teal' | 'rose' | 'lime'; hint?: string }[] = [
    { label: 'Total Orders', value: String(kpis?.totalOrders ?? 0), icon: Package, tone: 'primary' },
    { label: 'Active Orders', value: String(kpis?.activeOrders ?? 0), icon: Clock3, tone: 'amber', hint: 'In progress right now' },
    { label: 'Delivered Orders', value: String(kpis?.deliveredOrders ?? 0), icon: PackageCheck, tone: 'teal' },
    { label: 'Cancelled Orders', value: String(kpis?.cancelledOrders ?? 0), icon: XCircle, tone: 'rose' },
    { label: 'Total Spent', value: formatBDT(kpis?.totalSpent ?? 0), icon: Wallet, tone: 'lime', hint: 'Paid orders only' },
  ];

  const recentOrders = recentQuery.data?.items ?? [];

  return (
    <div>
      <PageHeader
        title={`Welcome back${profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}`}
        description="Track your orders, manage your basket and keep your delivery details up to date."
        action={
          <Button asChild className="h-10 rounded-xl">
            <Link href="/shop">
              <ShoppingBag className="size-4" aria-hidden="true" />
              Continue shopping
            </Link>
          </Button>
        }
      />

      {analyticsQuery.isLoading ? (
        <StatsSkeleton count={5} />
      ) : analyticsQuery.isError ? (
        <EmptyState
          icon={Package}
          title="Could not load your overview"
          description="Please check your connection and try again."
          action={
            <Button type="button" onClick={() => void analyticsQuery.refetch()} className="rounded-xl">
              Try again
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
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

      <section className="mt-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Recent Orders</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Your last 5 orders across all stores.</p>
          </div>
          <Link
            href="/dashboard/customer/orders"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
          >
            View all orders
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {recentQuery.isLoading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : recentQuery.isError ? (
          <EmptyState
            icon={Package}
            title="Could not load recent orders"
            description="Please try again in a moment."
            action={
              <Button type="button" variant="outline" onClick={() => void recentQuery.refetch()} className="rounded-xl">
                Try again
              </Button>
            }
          />
        ) : recentOrders.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="No orders yet"
            description="Fill your basket with fresh groceries and place your first order."
            action={
              <Button asChild className="rounded-xl">
                <Link href="/shop">Browse products</Link>
              </Button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order Number</TableHead>
                    <TableHead>Store</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.map((order) => (
                    <TableRow key={order._id}>
                      <TableCell className="font-mono text-xs font-semibold text-foreground">
                        {order.orderNumber}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-muted-foreground">{storeName(order)}</TableCell>
                      <TableCell className="font-semibold tabular-nums text-foreground">
                        {formatBDT(order.totalAmount)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={order.orderStatus} kind="order" />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(order.createdAt)}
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
