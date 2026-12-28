'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ChevronRight,
  Clock,
  Home,
  Minus,
  PackageSearch,
  Plus,
  ShieldCheck,
  Store as StoreIcon,
  Tag,
  Truck,
} from 'lucide-react';
import api, { getApiErrorStatus } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT } from '@/lib/format';
import { buildLoginUrl } from '@/lib/safeRedirect';
import { useAuth } from '@/hooks/useAuth';
import ProductImage from '@/components/common/ProductImage';
import EmptyState from '@/components/common/EmptyState';
import { DetailSkeleton } from '@/components/common/SkeletonLoader';
import AddToCartButton from '@/components/shop/AddToCartButton';
import { Button } from '@/components/ui/button';
import type { ApiEnvelope, Product } from '@/types/api';
import { cn } from '@/lib/utils';

export default function ProductDetails({ productId }: { productId: string }) {
  const router = useRouter();
  const { sessionUser, profile, isLoading: authLoading, needsProfile } = useAuth();
  const [quantity, setQuantity] = useState(1);

  const pagePath = `/shop/${productId}`;

  useEffect(() => {
    if (authLoading) return;
    if (!sessionUser) {
      router.replace(buildLoginUrl(pagePath));
      return;
    }
    if (needsProfile) {
      router.replace(`/register?complete=1&callbackUrl=${encodeURIComponent(pagePath)}`);
    }
  }, [authLoading, sessionUser, needsProfile, router, pagePath]);

  const canFetch = Boolean(sessionUser) && Boolean(profile) && !needsProfile;

  const productQuery = useQuery({
    queryKey: queryKeys.product(productId),
    queryFn: async () => (await api.get<ApiEnvelope<Product>>(`/products/${productId}`)).data.data,
    enabled: canFetch,
    retry: false,
  });

  if (authLoading || !sessionUser || needsProfile || productQuery.isLoading) {
    return (
      <div className="container-page py-8">
        <DetailSkeleton />
      </div>
    );
  }

  if (productQuery.isError) {
    const status = getApiErrorStatus(productQuery.error);
    if (status === 404) {
      return (
        <div className="container-page py-14">
          <EmptyState
            icon={PackageSearch}
            title="Product not found"
            description="This product may have been removed or is no longer available."
            action={
              <Button asChild className="rounded-xl">
                <Link href="/shop">Browse shop</Link>
              </Button>
            }
          />
        </div>
      );
    }
    return (
      <div className="container-page py-14">
        <EmptyState
          icon={PackageSearch}
          title="Could not load this product"
          description="Please check your connection and try again."
          action={
            <Button type="button" onClick={() => void productQuery.refetch()} className="rounded-xl">
              Try again
            </Button>
          }
        />
      </div>
    );
  }

  const product = productQuery.data;
  if (!product) return null;

  const inStock = product.stock > 0;
  const hasDiscount = product.discountPercent > 0;
  const offerEnded = Boolean(product.offerEnded);
  const maxQuantity = Math.max(1, Math.min(product.stock, 999));
  const lowStock = inStock && product.stock <= 5;

  const changeQuantity = (next: number) => {
    setQuantity(Math.min(maxQuantity, Math.max(1, next)));
  };

  return (
    <div className="container-page py-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="inline-flex items-center gap-1 transition-colors hover:text-primary">
          <Home className="size-3.5" aria-hidden="true" />
          Home
        </Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        <Link href="/shop" className="transition-colors hover:text-primary">
          Shop
        </Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="transition-colors hover:text-primary">
          {product.category}
        </Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        <span className="line-clamp-1 font-medium text-foreground">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-3xl border border-border/70 bg-muted shadow-sm">
            <ProductImage
              src={product.image}
              alt={product.name}
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
            {hasDiscount && (
              <span className="absolute right-4 top-4 rounded-full bg-promo px-3 py-1 text-xs font-bold text-promo-foreground shadow-sm">
                {product.discountPercent}% OFF
              </span>
            )}
            {offerEnded ? (
              <span className="absolute left-4 top-4 rounded-full bg-foreground/85 px-3 py-1 text-xs font-semibold text-background">
                Offer Ended
              </span>
            ) : !inStock ? (
              <span className="absolute left-4 top-4 rounded-full bg-foreground/85 px-3 py-1 text-xs font-semibold text-background">
                Out of Stock
              </span>
            ) : null}
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wide',
                inStock
                  ? 'border-primary/20 bg-primary/10 text-primary'
                  : 'border-destructive/25 bg-destructive/10 text-destructive'
              )}
            >
              <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
              {inStock ? (lowStock ? `In Stock · Only ${product.stock} left` : `In Stock · ${product.stock} left`) : 'Out of Stock'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <StoreIcon className="size-4" aria-hidden="true" />
              {product.storeName}
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-1">
            <span className="text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">
              {formatBDT(product.unitPrice)}
            </span>
            {hasDiscount && (
              <span className="text-lg font-medium text-muted-foreground line-through">
                {formatBDT(product.regularPrice)}
              </span>
            )}
            {hasDiscount && (
              <span className="rounded-full bg-promo px-2.5 py-1 text-xs font-bold text-promo-foreground">
                {product.discountPercent}% OFF
              </span>
            )}
            <span className="text-sm text-muted-foreground">/ {product.unit}</span>
          </div>

          {product.description ? (
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">{product.description}</p>
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Fresh {product.name.toLowerCase()} from {product.storeName}, handpicked for your kitchen.
            </p>
          )}

          <div className="my-6 border-t border-border/70" />

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex h-12 items-center rounded-xl border border-border/80 bg-card">
              <button
                type="button"
                onClick={() => changeQuantity(quantity - 1)}
                disabled={!inStock || offerEnded || quantity <= 1}
                aria-label="Decrease quantity"
                className="flex size-11 items-center justify-center rounded-l-xl text-foreground transition-colors hover:bg-muted disabled:opacity-40"
              >
                <Minus className="size-4" aria-hidden="true" />
              </button>
              <span className="w-9 text-center text-sm font-bold tabular-nums" aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => changeQuantity(quantity + 1)}
                disabled={!inStock || offerEnded || quantity >= maxQuantity}
                aria-label="Increase quantity"
                className="flex size-11 items-center justify-center rounded-r-xl text-foreground transition-colors hover:bg-muted disabled:opacity-40"
              >
                <Plus className="size-4" aria-hidden="true" />
              </button>
            </div>

            <AddToCartButton product={product} quantity={quantity} />
            <AddToCartButton
              product={product}
              quantity={quantity}
              label="Buy Now"
              goToCart
              variant="outline"
            />
          </div>

          {offerEnded && (
            <p className="mt-3 inline-flex items-start gap-1.5 text-xs font-medium text-destructive">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              This product was part of an offer that has ended, so it cannot be bought right now.
            </p>
          )}

          {!offerEnded && inStock && quantity > 1 && (
            <p className="mt-3 text-xs text-muted-foreground">
              Line total: <span className="font-semibold text-foreground">{formatBDT(product.unitPrice * quantity)}</span>{' '}
              for {quantity} × {product.unit}
            </p>
          )}

          <div className="my-6 border-t border-border/70" />

          <dl className="space-y-2.5 text-sm">
            <div className="flex gap-2">
              <dt className="flex w-24 shrink-0 items-center gap-1.5 text-muted-foreground">
                <Tag className="size-4" aria-hidden="true" />
                Category
              </dt>
              <dd className="font-medium text-foreground">
                <Link
                  href={`/shop?category=${encodeURIComponent(product.category)}`}
                  className="transition-colors hover:text-primary"
                >
                  {product.category}
                </Link>
              </dd>
            </div>
            <div className="flex gap-2">
              <dt className="flex w-24 shrink-0 items-center gap-1.5 text-muted-foreground">
                <StoreIcon className="size-4" aria-hidden="true" />
                Store
              </dt>
              <dd className="font-medium text-foreground">{product.storeName}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="flex w-24 shrink-0 items-center gap-1.5 text-muted-foreground">
                <Clock className="size-4" aria-hidden="true" />
                Delivery
              </dt>
              <dd className="font-medium text-foreground">Within 30 minutes in your area</dd>
            </div>
          </dl>

          <div className="mt-6 grid gap-3 rounded-2xl border border-border/70 bg-secondary/40 p-4 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <Truck className="mt-0.5 size-4.5 shrink-0 text-primary" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-muted-foreground">
                <span className="block font-semibold text-foreground">Flat ৳60 delivery charge</span>
                Added at checkout for all stores in your basket.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 size-4.5 shrink-0 text-primary" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-muted-foreground">
                <span className="block font-semibold text-foreground">Secure SSLCommerz payment</span>
                Cards, mobile banking and internet banking supported.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
