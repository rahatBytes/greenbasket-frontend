'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  Clock3,
  Eye,
  MapPin,
  Package,
  Phone,
  ReceiptText,
  ShoppingBag,
  Store as StoreIcon,
  User as UserIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT, formatDateTime } from '@/lib/format';
import { ORDER_STATUSES, ORDER_STATUS_LABEL } from '@/lib/constants';
import PageHeader from '@/components/dashboard/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ProductImage from '@/components/common/ProductImage';
import { TableSkeleton } from '@/components/common/SkeletonLoader';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { ApiEnvelope, Meta, Order, OrderStatus } from '@/types/api';
import { cn } from '@/lib/utils';

const LIMIT = 8;

function getStoreName(order: Order): string {
  if (typeof order.storeId === 'string') return '—';
  return order.storeId?.name ?? '—';
}

export default function CustomerOrdersPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const params = {
    page,
    limit: LIMIT,
    ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
  };

  const ordersQuery = useQuery({
    queryKey: queryKeys.myOrders(params),
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<Order[]>>('/orders/my-orders', { params });
      const meta: Meta = response.data.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 };
      return { items: response.data.data ?? [], meta };
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) =>
      (await api.patch<ApiEnvelope<Order>>(`/orders/${id}/cancel`, reason ? { reason } : {})).data.data,
    onSuccess: () => {
      toast.success('Order cancelled');
      setCancelTarget(null);
      setCancelReason('');
      setSelectedOrder(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: queryKeys.analyticsCustomer });
      queryClient.invalidateQueries({ queryKey: queryKeys.recentOrders });
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not cancel this order'));
    },
  });

  const orders = ordersQuery.data?.items ?? [];
  const meta = ordersQuery.data?.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 };

  const handleFilterChange = (value: string) => {
    setStatusFilter(value as 'all' | OrderStatus);
    setPage(1);
  };

  const confirmCancel = () => {
    if (!cancelTarget) return;
    cancelMutation.mutate({ id: cancelTarget._id, reason: cancelReason.trim() || undefined });
  };

  return (
    <div>
      <PageHeader
        title="My Orders"
        description="Track every order, view its details and cancel pending orders."
        action={
          <Button asChild variant="outline" className="h-10 rounded-xl">
            <Link href="/shop">
              <ShoppingBag className="size-4" aria-hidden="true" />
              Continue shopping
            </Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Label htmlFor="order-status-filter" className="text-xs font-medium text-muted-foreground">
            Status
          </Label>
          <Select value={statusFilter} onValueChange={handleFilterChange}>
            <SelectTrigger id="order-status-filter" className="h-10 w-[190px] rounded-xl border-border/80 bg-card text-sm">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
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
        <TableSkeleton rows={6} cols={6} />
      ) : ordersQuery.isError ? (
        <EmptyState
          icon={Package}
          title="Could not load your orders"
          description="Please check your connection and try again."
          action={
            <Button type="button" onClick={() => void ordersQuery.refetch()} className="rounded-xl">
              Try again
            </Button>
          }
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title={statusFilter === 'all' ? 'No orders yet' : `No ${ORDER_STATUS_LABEL[statusFilter].toLowerCase()} orders`}
          description={
            statusFilter === 'all'
              ? 'When you place your first order, it will show up here with live status updates.'
              : 'Try a different status filter to see your other orders.'
          }
          action={
            statusFilter === 'all' ? (
              <Button asChild className="rounded-xl">
                <Link href="/shop">Browse Products</Link>
              </Button>
            ) : (
              <Button type="button" variant="outline" onClick={() => handleFilterChange('all')} className="rounded-xl">
                Show all orders
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm md:block">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Store</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order._id}>
                      <TableCell>
                        <p className="font-mono text-xs font-semibold text-foreground">{order.orderNumber}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(order.createdAt)}</p>
                      </TableCell>
                      <TableCell className="max-w-[180px] truncate text-muted-foreground">{getStoreName(order)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {order.items.reduce((sum, item) => sum + item.quantity, 0)}
                      </TableCell>
                      <TableCell className="font-semibold tabular-nums text-foreground">
                        {formatBDT(order.totalAmount)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={order.paymentStatus} kind="payment" />
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={order.orderStatus} kind="order" />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedOrder(order)}
                          className="rounded-lg"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {orders.map((order) => (
              <div key={order._id} className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-foreground">{order.orderNumber}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{getStoreName(order)}</p>
                  </div>
                  <StatusBadge value={order.orderStatus} kind="order" />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-base font-extrabold tabular-nums text-primary">{formatBDT(order.totalAmount)}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {order.items.reduce((sum, item) => sum + item.quantity, 0)} items · {formatDateTime(order.createdAt)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedOrder(order)}
                    className="rounded-lg"
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    View
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} className="mt-6" />
        </>
      )}

      <Dialog open={Boolean(selectedOrder)} onOpenChange={(open) => (!open ? setSelectedOrder(null) : undefined)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-lg">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-base">{selectedOrder.orderNumber}</span>
                  <StatusBadge value={selectedOrder.orderStatus} kind="order" />
                </DialogTitle>
                <DialogDescription>
                  Placed {formatDateTime(selectedOrder.createdAt)} · {getStoreName(selectedOrder)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 py-1">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge value={selectedOrder.paymentStatus} kind="payment" />
                  <span className="text-xs text-muted-foreground">
                    Payment via SSLCommerz · Txn{' '}
                    <span className="break-all font-mono font-semibold text-foreground">{selectedOrder.transactionId}</span>
                  </span>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Items</h3>
                  <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                    {selectedOrder.items.map((item) => (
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
                    <dd className="font-semibold tabular-nums">{formatBDT(selectedOrder.subtotal)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted-foreground">Delivery charge</dt>
                    <dd className="font-semibold tabular-nums">{formatBDT(selectedOrder.deliveryCharge)}</dd>
                  </div>
                  {selectedOrder.discount > 0 && (
                    <div className="flex items-center justify-between">
                      <dt className="text-muted-foreground">Discount</dt>
                      <dd className="font-semibold tabular-nums text-primary">−{formatBDT(selectedOrder.discount)}</dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-border/70 pt-2">
                    <dt className="font-bold text-foreground">Total</dt>
                    <dd className="text-base font-extrabold tabular-nums text-primary">
                      {formatBDT(selectedOrder.totalAmount)}
                    </dd>
                  </div>
                </dl>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Delivery details</h3>
                  <ul className="space-y-2 rounded-xl border border-border/70 p-4 text-sm">
                    <li className="flex items-start gap-2">
                      <UserIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="font-medium text-foreground">{selectedOrder.deliveryInfo.customerName}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Phone className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="text-foreground">{selectedOrder.deliveryInfo.contactNumber}</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="text-muted-foreground">{selectedOrder.deliveryInfo.deliveryAddress}</span>
                    </li>
                  </ul>
                </div>

                {selectedOrder.cancelReason && (
                  <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-sm">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-destructive">
                      <Ban className="size-3.5" aria-hidden="true" />
                      Cancellation reason
                    </p>
                    <p className="mt-1 text-muted-foreground">{selectedOrder.cancelReason}</p>
                  </div>
                )}

                <div>
                  <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    <ReceiptText className="size-3.5" aria-hidden="true" />
                    Status history
                  </h3>
                  <ol className="space-y-3 border-l-2 border-border/70 pl-4">
                    {selectedOrder.statusHistory.map((entry, index) => (
                      <li key={`${entry.status}-${entry.changedAt}-${index}`} className="relative">
                        <span
                          className={cn(
                            'absolute -left-[21px] top-1 size-2.5 rounded-full border-2 border-card',
                            index === selectedOrder.statusHistory.length - 1 ? 'bg-primary' : 'bg-muted-foreground/50'
                          )}
                          aria-hidden="true"
                        />
                        <p className="text-sm font-semibold text-foreground">{ORDER_STATUS_LABEL[entry.status] ?? entry.status}</p>
                        <p className="text-xs text-muted-foreground">{formatDateTime(entry.changedAt)}</p>
                        {entry.note && <p className="mt-0.5 text-xs text-muted-foreground">{entry.note}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <DialogFooter className="gap-2 sm:justify-between">
                <Button type="button" variant="outline" onClick={() => setSelectedOrder(null)} className="rounded-xl">
                  Close
                </Button>
                {selectedOrder.orderStatus === 'pending' && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      setCancelReason('');
                      setCancelTarget(selectedOrder);
                    }}
                    className="rounded-xl"
                  >
                    <Ban className="size-4" aria-hidden="true" />
                    Cancel Order
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open && !cancelMutation.isPending) {
            setCancelTarget(null);
            setCancelReason('');
          }
        }}
        title="Cancel this order?"
        description={
          cancelTarget
            ? `Order ${cancelTarget.orderNumber} will be cancelled and the items will be released back to stock. This cannot be undone.`
            : undefined
        }
        confirmLabel="Cancel Order"
        cancelLabel="Keep Order"
        destructive
        loading={cancelMutation.isPending}
        onConfirm={confirmCancel}
      >
        <div className="space-y-1.5">
          <Label htmlFor="cancel-reason" className="text-xs font-medium text-muted-foreground">
            Reason (optional)
          </Label>
          <Textarea
            id="cancel-reason"
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Tell us why you are cancelling (optional)"
            disabled={cancelMutation.isPending}
            className="rounded-xl border-border/80 bg-background"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
