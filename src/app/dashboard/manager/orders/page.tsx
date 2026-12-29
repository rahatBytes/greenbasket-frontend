'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Ban,
  ClipboardList,
  Eye,
  MapPin,
  Phone,
  RefreshCw,
  User as UserIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT, formatDateTime } from '@/lib/format';
import { ALLOWED_TRANSITIONS, ORDER_STATUSES, ORDER_STATUS_LABEL } from '@/lib/constants';
import { useAuth } from '@/hooks/useAuth';
import PageHeader from '@/components/dashboard/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ProductImage from '@/components/common/ProductImage';
import { DetailSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ApiEnvelope, Meta, Order, OrderStatus } from '@/types/api';
import { cn } from '@/lib/utils';

const LIMIT = 8;

export default function ManagerOrdersPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { managerApprovalStatus, store } = useAuth();
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid_pending' | OrderStatus>('all');
  const [page, setPage] = useState(1);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [selectedNext, setSelectedNext] = useState<{ orderId: string; value: OrderStatus } | null>(null);
  const [pendingUpdate, setPendingUpdate] = useState<{ order: Order; nextStatus: OrderStatus } | null>(null);
  const [note, setNote] = useState('');

  const storeApproved = managerApprovalStatus === 'approved' && store?.approvalStatus === 'approved';

  useEffect(() => {
    if (managerApprovalStatus !== 'approved') {
      router.replace('/dashboard/manager/pending-approval');
      return;
    }
    if (!store) {
      router.replace('/dashboard/manager/store-setup');
      return;
    }
    if (store.approvalStatus !== 'approved') {
      router.replace('/dashboard/manager');
    }
  }, [managerApprovalStatus, store, router]);

  const params = {
    page,
    limit: LIMIT,
    ...(statusFilter === 'paid_pending'
      ? { needsConfirmation: 'true' }
      : statusFilter !== 'all'
        ? { status: statusFilter }
        : {}),
  };

  const paidPendingQuery = useQuery({
    queryKey: queryKeys.storeOrders({ page: 1, limit: 1, needsConfirmation: 'true', scope: 'count' }),
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<Order[]>>('/orders/store-orders', {
        params: { page: 1, limit: 1, needsConfirmation: 'true' },
      });
      return response.data.meta?.total ?? 0;
    },
    enabled: storeApproved,
  });

  const ordersQuery = useQuery({
    queryKey: queryKeys.storeOrders(params),
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<Order[]>>('/orders/store-orders', { params });
      const meta: Meta = response.data.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 };
      return { items: response.data.data ?? [], meta };
    },
    enabled: storeApproved,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, status, orderNote }: { id: string; status: OrderStatus; orderNote?: string }) =>
      (
        await api.patch<ApiEnvelope<Order>>(`/orders/${id}/status`, {
          status,
          ...(orderNote ? { note: orderNote } : {}),
        })
      ).data.data,
    onSuccess: (order) => {
      toast.success(`Order ${order.orderNumber} marked as ${ORDER_STATUS_LABEL[order.orderStatus]}`);
      setPendingUpdate(null);
      setSelectedNext(null);
      setNote('');
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: queryKeys.analyticsManager });
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not update the order status'));
    },
  });

  if (!storeApproved) {
    return <DetailSkeleton />;
  }

  const orders = ordersQuery.data?.items ?? [];
  const meta = ordersQuery.data?.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 };

  const handleFilterChange = (value: string) => {
    setStatusFilter(value as 'all' | 'paid_pending' | OrderStatus);
    setPage(1);
  };

  const handleSelectNext = (order: Order, value: string) => {
    if (!value) return;
    setSelectedNext({ orderId: order._id, value: value as OrderStatus });
    setNote('');
    setPendingUpdate({ order, nextStatus: value as OrderStatus });
  };

  const closeUpdateDialog = () => {
    if (updateMutation.isPending) return;
    setPendingUpdate(null);
    setSelectedNext(null);
    setNote('');
  };

  return (
    <div>
      <PageHeader
        title="Store Orders"
        description="Confirm paid orders, update their progress and keep customers informed."
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void ordersQuery.refetch();
              void paidPendingQuery.refetch();
            }}
            disabled={ordersQuery.isFetching || paidPendingQuery.isFetching}
            className="h-10 rounded-xl"
          >
            <RefreshCw
              className={cn('size-4', (ordersQuery.isFetching || paidPendingQuery.isFetching) && 'animate-spin')}
              aria-hidden="true"
            />
            Refresh
          </Button>
        }
      />

      {(paidPendingQuery.data ?? 0) > 0 && statusFilter !== 'paid_pending' && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
          <p className="text-sm font-medium text-foreground">
            <span className="font-bold">{paidPendingQuery.data}</span> paid{' '}
            {(paidPendingQuery.data ?? 0) === 1 ? 'order needs' : 'orders need'} confirmation.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleFilterChange('paid_pending')}
            className="rounded-lg"
          >
            Show paid orders
          </Button>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Label htmlFor="manager-order-status" className="text-xs font-medium text-muted-foreground">
            Status
          </Label>
          <Select value={statusFilter} onValueChange={handleFilterChange}>
            <SelectTrigger id="manager-order-status" className="h-10 w-[200px] rounded-xl border-border/80 bg-card text-sm">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="paid_pending">Paid — needs confirmation</SelectItem>
              {ORDER_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {ORDER_STATUS_LABEL[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {!ordersQuery.isLoading && (
          <p className="text-xs font-medium text-muted-foreground">
            {meta.total} {meta.total === 1 ? 'order' : 'orders'}
          </p>
        )}
      </div>

      {ordersQuery.isLoading ? (
        <div className="space-y-3" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-40 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : ordersQuery.isError ? (
        <EmptyState
          icon={ClipboardList}
          title="Could not load store orders"
          description="Please check your connection and try again."
          action={
            <Button type="button" onClick={() => void ordersQuery.refetch()} className="rounded-xl">
              Try again
            </Button>
          }
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={
            statusFilter === 'all'
              ? 'No orders yet'
              : statusFilter === 'paid_pending'
                ? 'No paid orders need confirmation'
                : `No ${ORDER_STATUS_LABEL[statusFilter].toLowerCase()} orders`
          }
          description={
            statusFilter === 'all'
              ? 'When customers buy your products, their orders will show up here.'
              : statusFilter === 'paid_pending'
                ? 'Every paid order has been confirmed or moved forward.'
                : 'Try a different status filter to see your other orders.'
          }
          action={
            statusFilter === 'all' ? undefined : (
              <Button type="button" variant="outline" onClick={() => handleFilterChange('all')} className="rounded-xl">
                Show all orders
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {orders.map((order) => {
              const transitions = ALLOWED_TRANSITIONS[order.orderStatus] ?? [];
              const needsPayment = transitions.includes('confirmed') && order.paymentStatus !== 'Paid';
              const needsConfirmation = order.orderStatus === 'pending' && order.paymentStatus === 'Paid';
              const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
              const selectValue = selectedNext?.orderId === order._id ? selectedNext.value : '';
              return (
                <article
                  key={order._id}
                  className={cn(
                    'rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5',
                    needsConfirmation && 'border-amber-500/50 ring-1 ring-amber-500/25'
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-mono text-sm font-bold text-foreground">{order.orderNumber}</h2>
                        <StatusBadge value={order.orderStatus} kind="order" />
                        <StatusBadge value={order.paymentStatus} kind="payment" />
                        {needsConfirmation && (
                          <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                            Paid — needs confirmation
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Placed {formatDateTime(order.createdAt)} · Txn{' '}
                        <span className="break-all font-mono">{order.transactionId}</span>
                      </p>
                    </div>
                    <p className="text-lg font-extrabold tabular-nums tracking-tight text-primary">
                      {formatBDT(order.totalAmount)}
                    </p>
                  </div>

                  <div className="mt-3 grid gap-3 border-t border-border/60 pt-3 sm:grid-cols-[1fr_auto] sm:items-center">
                    <div className="space-y-1.5 text-sm">
                      <p className="flex items-start gap-1.5 text-foreground">
                        <UserIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="font-medium">{order.deliveryInfo.customerName}</span>
                        <span className="text-muted-foreground">· {order.deliveryInfo.contactNumber}</span>
                      </p>
                      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        <span className="line-clamp-2">{order.deliveryInfo.deliveryAddress}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'} ·{' '}
                        <span className="line-clamp-1 inline align-bottom">
                          {order.items.map((item) => `${item.name} × ${item.quantity}`).join(', ')}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDetailOrder(order)}
                        className="h-9 rounded-lg"
                      >
                        <Eye className="size-3.5" aria-hidden="true" />
                        Details
                      </Button>

                      {transitions.length === 0 ? (
                        <span className="text-xs font-medium text-muted-foreground">
                          {order.orderStatus === 'delivered' ? 'Order completed' : 'No actions left'}
                        </span>
                      ) : (
                        <div className="min-w-[170px]">
                          <Select value={selectValue} onValueChange={(value) => handleSelectNext(order, value)}>
                            <SelectTrigger
                              className="h-9 rounded-lg border-border/80 bg-background text-xs font-semibold"
                              aria-label={`Update status for order ${order.orderNumber}`}
                            >
                              <SelectValue placeholder="Update status…" />
                            </SelectTrigger>
                            <SelectContent>
                              {transitions.map((next) => {
                                const blocked = next === 'confirmed' && order.paymentStatus !== 'Paid';
                                return (
                                  <SelectItem key={next} value={next} disabled={blocked}>
                                    {ORDER_STATUS_LABEL[next]}
                                    {blocked ? ' (payment not paid)' : ''}
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                          {needsPayment && (
                            <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                              Confirm unlocks once payment is paid.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} className="mt-6" />
        </>
      )}

      {/* Order details dialog */}
      <Dialog open={Boolean(detailOrder)} onOpenChange={(open) => (!open ? setDetailOrder(null) : undefined)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-lg">
          {detailOrder && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-base">{detailOrder.orderNumber}</span>
                  <StatusBadge value={detailOrder.orderStatus} kind="order" />
                </DialogTitle>
                <DialogDescription>Placed {formatDateTime(detailOrder.createdAt)}</DialogDescription>
              </DialogHeader>

              <div className="space-y-5 py-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge value={detailOrder.paymentStatus} kind="payment" />
                  <span className="text-xs text-muted-foreground">
                    SSLCommerz · Txn{' '}
                    <span className="break-all font-mono font-semibold text-foreground">{detailOrder.transactionId}</span>
                  </span>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Items</h3>
                  <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                    {detailOrder.items.map((item) => (
                      <li key={item.productId} className="flex items-center gap-3 p-3">
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                          <ProductImage src={item.image} alt={item.name} sizes="48px" className="object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.quantity} × {formatBDT(item.unitPrice)} · {item.unit}
                          </p>
                        </div>
                        <p className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                          {formatBDT(item.lineTotal)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>

                <dl className="space-y-2 rounded-xl border border-border/70 bg-secondary/30 p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">Subtotal</dt>
                    <dd className="font-semibold tabular-nums">{formatBDT(detailOrder.subtotal)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">Delivery charge</dt>
                    <dd className="font-semibold tabular-nums">{formatBDT(detailOrder.deliveryCharge)}</dd>
                  </div>
                  <div className="flex items-center justify-between border-t border-border/70 pt-2">
                    <dt className="font-bold text-foreground">Total</dt>
                    <dd className="text-base font-extrabold tabular-nums text-primary">
                      {formatBDT(detailOrder.totalAmount)}
                    </dd>
                  </div>
                </dl>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Customer &amp; delivery
                  </h3>
                  <ul className="space-y-2 rounded-xl border border-border/70 p-4 text-sm">
                    <li className="flex items-start gap-2">
                      <UserIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="font-medium text-foreground">{detailOrder.deliveryInfo.customerName}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Phone className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="text-foreground">{detailOrder.deliveryInfo.contactNumber}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="text-muted-foreground">{detailOrder.deliveryInfo.deliveryAddress}</span>
                    </li>
                  </ul>
                </div>

                {detailOrder.cancelReason && (
                  <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-sm">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-destructive">
                      <Ban className="size-3.5" aria-hidden="true" />
                      Cancellation reason
                    </p>
                    <p className="mt-1 text-muted-foreground">{detailOrder.cancelReason}</p>
                  </div>
                )}

                <div>
                  <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                    Status history
                  </h3>
                  <ol className="ml-1 space-y-3 border-l-2 border-border/70 pl-4">
                    {detailOrder.statusHistory.map((entry, index) => (
                      <li key={`${entry.status}-${entry.changedAt}-${index}`} className="relative">
                        <span
                          className={cn(
                            'absolute -left-[21px] top-1 size-2.5 rounded-full border-2 border-card',
                            index === detailOrder.statusHistory.length - 1 ? 'bg-primary' : 'bg-muted-foreground/50'
                          )}
                          aria-hidden="true"
                        />
                        <p className="text-sm font-semibold text-foreground">
                          {ORDER_STATUS_LABEL[entry.status] ?? entry.status}
                        </p>
                        <p className="text-xs text-muted-foreground">{formatDateTime(entry.changedAt)}</p>
                        {entry.note && <p className="mt-0.5 text-xs text-muted-foreground">{entry.note}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDetailOrder(null)} className="rounded-xl">
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Status update confirm dialog */}
      <ConfirmDialog
        open={Boolean(pendingUpdate)}
        onOpenChange={(open) => (!open ? closeUpdateDialog() : undefined)}
        title={
          pendingUpdate
            ? `Mark as ${ORDER_STATUS_LABEL[pendingUpdate.nextStatus]}?`
            : 'Update order status'
        }
        description={
          pendingUpdate
            ? `Order ${pendingUpdate.order.orderNumber} will move from ${ORDER_STATUS_LABEL[pendingUpdate.order.orderStatus]} to ${ORDER_STATUS_LABEL[pendingUpdate.nextStatus]}.`
            : undefined
        }
        confirmLabel={
          pendingUpdate ? `Mark as ${ORDER_STATUS_LABEL[pendingUpdate.nextStatus]}` : 'Update Status'
        }
        cancelLabel="Cancel"
        loading={updateMutation.isPending}
        onConfirm={() => {
          if (!pendingUpdate) return;
          updateMutation.mutate({
            id: pendingUpdate.order._id,
            status: pendingUpdate.nextStatus,
            orderNote: note.trim() || undefined,
          });
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="status-note" className="text-xs font-medium text-muted-foreground">
            Note for the customer (optional)
          </Label>
          <Textarea
            id="status-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={300}
            rows={3}
            placeholder="e.g. Packed and ready, rider will pick it up soon."
            disabled={updateMutation.isPending}
            className="rounded-xl border-border/80 bg-background"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
