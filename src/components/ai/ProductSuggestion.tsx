'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Loader2, ShoppingCart, Zap } from 'lucide-react';
import { toast } from 'sonner';
import ProductImage from '@/components/common/ProductImage';
import { useAuth } from '@/hooks/useAuth';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT } from '@/lib/format';
import type { AiProduct, ApiEnvelope, Cart } from '@/types/api';

export default function ProductSuggestion({
  product,
  onNavigate,
}: {
  product: AiProduct;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { sessionUser, role } = useAuth();
  const [buying, setBuying] = useState(false);
  const canAddToCart = Boolean(sessionUser) && role === 'customer';
  const inStock = product.stock > 0;
  const offerEnded = Boolean(product.offerEnded);
  const discountPercent =
    product.discountPercent && product.discountPercent > 0
      ? product.discountPercent
      : product.regularPrice && product.regularPrice > product.price
        ? Math.round(((product.regularPrice - product.price) / product.regularPrice) * 100)
        : 0;
  const showOldPrice = discountPercent > 0 && product.regularPrice && product.regularPrice > product.price;
  const lowStock = inStock && product.stock <= 10;

  const addMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<ApiEnvelope<Cart>>('/cart/add', {
          productId: product.productId,
          quantity: 1,
        })
      ).data.data,
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast.success(`${product.name} added to cart`);
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not add this product to your cart'));
    },
  });

  const buyNow = async () => {
    if (!inStock || offerEnded || !canAddToCart || buying || addMutation.isPending) return;
    setBuying(true);
    try {
      const cart = await addMutation.mutateAsync();
      queryClient.setQueryData(queryKeys.cart, cart);
      onNavigate?.();
      router.push('/dashboard/customer/checkout');
    } catch {
      // Error toast is shown by the mutation.
    } finally {
      setBuying(false);
    }
  };

  const productHref = product.url || `/shop/${product.productId}`;
  const busy = addMutation.isPending || buying;

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-2.5 shadow-sm transition-colors hover:border-primary/40">
      <div className="flex gap-2.5">
        <Link
          href={productHref}
          onClick={onNavigate}
          className="relative block size-16 shrink-0 overflow-hidden rounded-xl bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <ProductImage src={product.image} alt={product.name} sizes="64px" className="object-cover" />
          {discountPercent > 0 && (
            <span className="absolute left-1 top-1 rounded-md bg-[#f97316] px-1.5 py-0.5 text-[9px] font-bold leading-none text-white">
              {discountPercent}% OFF
            </span>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            {product.category ? (
              <span className="truncate rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-primary dark:bg-primary/15">
                {product.category}
              </span>
            ) : (
              <span />
            )}
            <span
              className={
                inStock
                  ? 'shrink-0 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400'
                  : 'shrink-0 text-[10px] font-semibold text-destructive'
              }
            >
              {inStock ? (lowStock ? `Only ${product.stock} left` : 'In stock') : 'Out of stock'}
            </span>
          </div>

          <Link
            href={productHref}
            onClick={onNavigate}
            className="mt-1 block truncate text-[13px] font-bold leading-snug text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {product.name}
          </Link>

          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {product.storeName} · {product.unit}
          </p>

          <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
            <span className="text-sm font-extrabold text-primary">
              {formatBDT(product.price)}
            </span>
            {showOldPrice && product.regularPrice != null && (
              <span className="text-[11px] text-muted-foreground line-through">
                {formatBDT(product.regularPrice)}
              </span>
            )}
            <span className="text-[10px] text-muted-foreground">/ {product.unit}</span>
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-1.5">
        {offerEnded ? (
          <button
            type="button"
            disabled
            className="inline-flex h-8 flex-1 cursor-not-allowed items-center justify-center rounded-lg border border-border/80 bg-muted px-2 text-[11px] font-semibold text-muted-foreground opacity-70"
          >
            Offer ended
          </button>
        ) : canAddToCart ? (
          <>
            <button
              type="button"
              onClick={() => addMutation.mutate()}
              disabled={!inStock || busy}
              aria-label={`Add ${product.name} to cart`}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border/80 bg-background px-2 text-[11px] font-semibold text-primary transition-colors hover:border-primary/50 hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {addMutation.isPending && !buying ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ShoppingCart className="size-3.5" aria-hidden="true" />
              )}
              Add to cart
            </button>
            <button
              type="button"
              onClick={() => void buyNow()}
              disabled={!inStock || busy}
              aria-label={`Buy ${product.name} now`}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#14532d] px-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
            >
              {buying ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Zap className="size-3.5" aria-hidden="true" />
              )}
              Buy now
            </button>
          </>
        ) : (
          <Link
            href={sessionUser ? productHref : `/login?callbackUrl=${encodeURIComponent(productHref)}`}
            onClick={onNavigate}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#14532d] px-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#166534] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
          >
            {sessionUser ? 'View product' : 'Sign in to buy'}
          </Link>
        )}
        <Link
          href={productHref}
          onClick={onNavigate}
          aria-label={`View ${product.name} details`}
          title="View details"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/80 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
