'use client';

import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Store as StoreIcon,
  Trash2,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT } from '@/lib/format';
import ProductImage from '@/components/common/ProductImage';
import EmptyState from '@/components/common/EmptyState';
import { DetailSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import type { ApiEnvelope, Cart, CartItem } from '@/types/api';

export default function CartPage() {
  const queryClient = useQueryClient();

  const cartQuery = useQuery({
    queryKey: queryKeys.cart,
    queryFn: async () => (await api.get<ApiEnvelope<Cart>>('/cart')).data.data,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) =>
      (await api.patch<ApiEnvelope<Cart>>(`/cart/item/${productId}`, { quantity })).data.data,
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not update the quantity'));
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (productId: string) =>
      (await api.delete<ApiEnvelope<Cart>>(`/cart/item/${productId}`)).data.data,
    onSuccess: (cart, productId) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast.success('Item removed from cart');
      void productId;
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not remove this item'));
    },
  });

  if (cartQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl">
        <DetailSkeleton />
      </div>
    );
  }

  if (cartQuery.isError) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title="Could not load your cart"
        description="Please check your connection and try again."
        action={
          <Button type="button" onClick={() => void cartQuery.refetch()} className="rounded-xl">
            Try again
          </Button>
        }
      />
    );
  }

  const cart = cartQuery.data;
  const groups = cart?.groups ?? [];
  const summary = cart?.summary ?? { subtotal: 0, deliveryCharge: 0, totalAmount: 0, storeCount: 0 };
  const itemCount = groups.reduce((sum, group) => sum + group.items.reduce((s, item) => s + item.quantity, 0), 0);
  const hasOfferEnded = groups.some((group) => group.items.some((item) => Boolean(item.offerEnded)));

  if (groups.length === 0) {
    return (
      <div>
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">My Cart</h1>
          <p className="mt-1 text-sm text-muted-foreground">Fresh picks you add will show up here.</p>
        </div>
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          description="Browse fresh vegetables, fruits, dairy and everyday essentials from local stores."
          action={
            <Button asChild className="rounded-xl">
              <Link href="/shop">
                Browse Products
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  const pendingProductId = updateMutation.isPending
    ? updateMutation.variables?.productId
    : removeMutation.isPending
      ? removeMutation.variables
      : null;

  const renderItem = (item: CartItem) => {
    const pending = pendingProductId === item.productId;
    const linePending = pending;
    const offerEnded = Boolean(item.offerEnded);
    return (
      <div key={item.productId} className="flex gap-3 p-4 sm:gap-4">
        <Link
          href={`/shop/${item.productId}`}
          className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted sm:size-24"
        >
          <ProductImage src={item.image} alt={item.name} sizes="96px" className="object-cover" />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                href={`/shop/${item.productId}`}
                className="block truncate text-[15px] font-semibold text-foreground transition-colors hover:text-primary"
              >
                {item.name}
              </Link>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {item.unit} · {formatBDT(item.unitPrice)} / {item.unit}
                {item.discountedPrice != null && item.discountedPrice < item.regularPrice && (
                  <span className="ml-1.5 line-through">{formatBDT(item.regularPrice)}</span>
                )}
              </p>
              {offerEnded ? (
                <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
                  <AlertTriangle className="size-3" aria-hidden="true" />
                  Offer ended — remove this item to checkout
                </p>
              ) : !item.available ? (
                <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
                  <AlertTriangle className="size-3" aria-hidden="true" />
                  Only {item.stock} left — reduce quantity to checkout
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => removeMutation.mutate(item.productId)}
              disabled={pending}
              aria-label={`Remove ${item.name}`}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
            >
              {removeMutation.isPending && removeMutation.variables === item.productId ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex h-9 items-center rounded-xl border border-border/80 bg-background">
              <button
                type="button"
                onClick={() => updateMutation.mutate({ productId: item.productId, quantity: item.quantity - 1 })}
                disabled={linePending || offerEnded || item.quantity <= 1}
                aria-label={`Decrease ${item.name} quantity`}
                className="flex size-8 items-center justify-center rounded-l-xl text-foreground transition-colors hover:bg-muted disabled:opacity-40"
              >
                <Minus className="size-3.5" aria-hidden="true" />
              </button>
              <span className="w-8 text-center text-sm font-bold tabular-nums" aria-live="polite">
                {linePending ? <Loader2 className="mx-auto size-3.5 animate-spin text-muted-foreground" aria-hidden="true" /> : item.quantity}
              </span>
              <button
                type="button"
                onClick={() => updateMutation.mutate({ productId: item.productId, quantity: item.quantity + 1 })}
                disabled={linePending || offerEnded || item.quantity >= item.stock || item.quantity >= 999}
                aria-label={`Increase ${item.name} quantity`}
                className="flex size-8 items-center justify-center rounded-r-xl text-foreground transition-colors hover:bg-muted disabled:opacity-40"
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            <p className="text-base font-extrabold tabular-nums tracking-tight text-primary">
              {formatBDT(item.lineTotal)}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">My Cart</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {itemCount} {itemCount === 1 ? 'item' : 'items'} from {groups.length} {groups.length === 1 ? 'store' : 'stores'} · prices and stock update live.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          {groups.map((group) => (
            <div key={group.storeId} className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-secondary text-primary">
                    <StoreIcon className="size-3.5" aria-hidden="true" />
                  </span>
                  {group.storeName}
                </h2>
                <span className="text-xs font-medium text-muted-foreground">
                  Store subtotal: <span className="font-semibold text-foreground">{formatBDT(group.subtotal)}</span>
                </span>
              </div>
              <div className="divide-y divide-border/60">
                {group.items.map(renderItem)}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-3">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Continue shopping
                </Link>
                <Link
                  href={`/shop?search=${encodeURIComponent(group.storeName)}`}
                  className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                >
                  More from this store
                </Link>
              </div>
            </div>
          ))}

          <div className="flex items-center gap-3 rounded-2xl border border-primary/15 bg-secondary/60 p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
              <Truck className="size-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Standard delivery in 30 minutes</p>
              <p className="text-xs text-muted-foreground">
                Flat ৳60 delivery charge per order · Secure payment through SSLCommerz.
              </p>
            </div>
          </div>
        </div>

        <aside className="min-w-0 rounded-2xl border border-border/80 bg-card p-5 shadow-sm lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-foreground">Order Summary</h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">
                Subtotal ({itemCount} {itemCount === 1 ? 'item' : 'items'})
              </dt>
              <dd className="font-semibold tabular-nums text-foreground">{formatBDT(summary.subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Delivery charge</dt>
              <dd className="font-semibold tabular-nums text-foreground">{formatBDT(summary.deliveryCharge)}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-border/70 pt-3">
              <dt className="text-base font-bold text-foreground">Total payable</dt>
              <dd className="text-xl font-extrabold tabular-nums tracking-tight text-primary">
                {formatBDT(summary.totalAmount)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            Final total is confirmed by the server at checkout.
          </p>

          {hasOfferEnded ? (
            <>
              <Button
                type="button"
                size="lg"
                disabled
                className="mt-4 h-11 w-full rounded-xl text-sm font-semibold"
              >
                Proceed to Checkout
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
              <p className="mt-2 text-xs font-medium text-destructive">
                Remove items with an ended offer to continue.
              </p>
            </>
          ) : (
            <Button asChild size="lg" className="mt-4 h-11 w-full rounded-xl text-sm font-semibold">
              <Link href="/dashboard/customer/checkout">
                Proceed to Checkout
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}

          <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
            Secure checkout with SSLCommerz. Your cart is kept if payment fails or is cancelled.
          </p>
        </aside>
      </div>
    </div>
  );
}
