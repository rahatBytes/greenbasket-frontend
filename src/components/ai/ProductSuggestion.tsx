'use client';

import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, Loader2, ShoppingCart } from 'lucide-react';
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
  const queryClient = useQueryClient();
  const { sessionUser, role } = useAuth();
  const canAddToCart = Boolean(sessionUser) && role === 'customer';
  const inStock = product.stock > 0;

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

  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-border/70 bg-card p-2 shadow-sm transition-colors hover:border-primary/40">
      <Link
        href={`/shop/${product.productId}`}
        onClick={onNavigate}
        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <span className="relative block size-11 shrink-0 overflow-hidden rounded-lg bg-muted">
          <ProductImage src={product.image} alt={product.name} sizes="44px" className="object-cover" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold leading-snug text-foreground">
            {product.name}
          </span>
          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
            {formatBDT(product.price)} / {product.unit} · {inStock ? 'In stock' : 'Out of stock'}
          </span>
        </span>
      </Link>

      {canAddToCart && (
        <button
          type="button"
          onClick={() => addMutation.mutate()}
          disabled={!inStock || addMutation.isPending}
          aria-label={`Add ${product.name} to cart`}
          title={inStock ? 'Add to cart' : 'Out of stock'}
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
        >
          {addMutation.isPending ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <ShoppingCart className="size-3.5" aria-hidden="true" />
          )}
        </button>
      )}

      <Link
        href={`/shop/${product.productId}`}
        onClick={onNavigate}
        aria-label={`View ${product.name}`}
        className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <ChevronRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
