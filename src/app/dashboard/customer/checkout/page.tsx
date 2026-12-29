'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT } from '@/lib/format';
import { useAuth } from '@/hooks/useAuth';
import EmptyState from '@/components/common/EmptyState';
import { DetailSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ApiEnvelope, Cart, CheckoutResponse, PaymentMethod } from '@/types/api';
import { cn } from '@/lib/utils';

const schema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(80, 'Name is too long'),
  contactNumber: z
    .string()
    .trim()
    .refine((value) => /^01[3-9]\d{8}$/.test(value.replace(/[\s-]/g, '')), {
      message: 'Enter a valid 11-digit mobile number (e.g. 01712345678)',
    }),
  deliveryAddress: z
    .string()
    .trim()
    .min(5, 'Address must be at least 5 characters')
    .max(300, 'Address is too long'),
});

type FormValues = z.infer<typeof schema>;

function makeKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

const STEPS = ['Cart', 'Checkout', 'Done'] as const;

export default function CheckoutPage() {
  const { profile } = useAuth();
  const [idempotencyKey, setIdempotencyKey] = useState(() => makeKey());
  const [redirecting, setRedirecting] = useState(false);

  const cartQuery = useQuery({
    queryKey: queryKeys.cart,
    queryFn: async () => (await api.get<ApiEnvelope<Cart>>('/cart')).data.data,
  });

  const methodsQuery = useQuery({
    queryKey: queryKeys.paymentMethods,
    queryFn: async () => (await api.get<ApiEnvelope<PaymentMethod[]>>('/payments/methods')).data.data,
    staleTime: 5 * 60_000,
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      customerName: profile?.name ?? '',
      contactNumber: profile?.phone ?? '',
      deliveryAddress: profile?.address ?? '',
    },
    // Sync profile prefill without reset(): reset() drops registered fields in
    // react-hook-form 7.94, which left typed values out of validation.
    values: {
      customerName: profile?.name ?? '',
      contactNumber: profile?.phone ?? '',
      deliveryAddress: profile?.address ?? '',
    },
  });

  const methods = methodsQuery.data ?? [];
  const selectedMethod =
    methods.find((method) => method.code === 'SSLCOMMERZ') ?? methods[0] ?? null;

  const checkoutMutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const response = await api.post<ApiEnvelope<CheckoutResponse>>('/orders/checkout', {
        deliveryInfo: {
          customerName: values.customerName.trim(),
          contactNumber: values.contactNumber.trim().replace(/[\s-]/g, ''),
          deliveryAddress: values.deliveryAddress.trim(),
        },
        idempotencyKey,
      });
      return response.data.data;
    },
    onSuccess: (data) => {
      setRedirecting(true);
      window.location.href = data.redirectUrl;
    },
    onError: (error) => {
      // A failed attempt may have created a transaction; use a fresh key for the next try.
      setIdempotencyKey(makeKey());
      setRedirecting(false);
      toast.error(getApiError(error, 'Could not start payment. Please try again.'));
    },
  });

  const onSubmit = (values: FormValues) => {
    if (!selectedMethod) {
      toast.error('Payment method is not available right now');
      return;
    }
    checkoutMutation.mutate(values);
  };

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
  const items = groups.flatMap((group) => group.items);
  const busy = isSubmitting || redirecting || checkoutMutation.isPending;
  const hasOfferEnded = items.some((item) => Boolean(item.offerEnded));

  if (groups.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">Checkout</h1>
        <div className="mt-6">
          <EmptyState
            icon={ShoppingCart}
            title="Your cart is empty"
            description="Add some fresh groceries to your cart before checking out."
            action={
              <Button asChild className="rounded-xl">
                <Link href="/shop">Browse Products</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">Checkout</h1>
          <p className="mt-1 text-sm text-muted-foreground">Add delivery details and pay securely with SSLCommerz.</p>
        </div>
        <ol className="flex items-center gap-1.5 text-xs font-semibold" aria-label="Checkout progress">
          {STEPS.map((step, index) => {
            const active = index === 1;
            const done = index === 0;
            return (
              <li key={step} className="flex items-center gap-1.5">
                {index > 0 && <span className="text-muted-foreground/60" aria-hidden="true">›</span>}
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-1',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : done
                        ? 'bg-secondary text-primary'
                        : 'bg-muted text-muted-foreground'
                  )}
                >
                  {done && <Check className="size-3" aria-hidden="true" />}
                  {step}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      {hasOfferEnded && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            An item in your cart is from an offer that has ended.{' '}
            <Link href="/dashboard/customer/cart" className="font-semibold underline underline-offset-4">
              Remove it from your cart
            </Link>{' '}
            to continue.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-foreground">Delivery Details</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              We pre-filled these from your profile. Edit them for this order if needed.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="customerName">Full name</Label>
                <Input
                  id="customerName"
                  autoComplete="name"
                  placeholder="e.g. Nusrat Jahan"
                  aria-invalid={Boolean(errors.customerName)}
                  className="h-11 rounded-xl border-border/80 bg-background"
                  {...register('customerName')}
                />
                {errors.customerName && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {errors.customerName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contactNumber">Contact number</Label>
                <Input
                  id="contactNumber"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="01XXXXXXXXX"
                  aria-invalid={Boolean(errors.contactNumber)}
                  aria-describedby="contactNumber-hint"
                  className="h-11 rounded-xl border-border/80 bg-background"
                  {...register('contactNumber')}
                />
                <p id="contactNumber-hint" className="text-xs text-muted-foreground">
                  11 digits, starting with 01. Example: 01712345678.
                </p>
                {errors.contactNumber && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {errors.contactNumber.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="deliveryAddress">Delivery address</Label>
                <Input
                  id="deliveryAddress"
                  autoComplete="street-address"
                  placeholder="House, road, area, city"
                  aria-invalid={Boolean(errors.deliveryAddress)}
                  aria-describedby="deliveryAddress-hint"
                  className="h-11 rounded-xl border-border/80 bg-background"
                  {...register('deliveryAddress')}
                />
                <p id="deliveryAddress-hint" className="text-xs text-muted-foreground">
                  Include house, road, area and city. At least 5 characters.
                </p>
                {errors.deliveryAddress && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {errors.deliveryAddress.message}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-foreground">Payment Method</h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Lock className="size-3.5" aria-hidden="true" />
                256-bit secure
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {methodsQuery.isLoading ? (
                <div className="space-y-3" aria-hidden="true">
                  <div className="h-[68px] animate-pulse rounded-xl bg-muted" />
                  <div className="h-[68px] animate-pulse rounded-xl bg-muted" />
                </div>
              ) : methodsQuery.isError ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-4">
                  <p className="text-sm text-destructive">Could not load payment methods.</p>
                  <Button type="button" variant="outline" size="sm" onClick={() => void methodsQuery.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : methods.length === 0 ? (
                <p className="rounded-xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
                  No payment method is available right now. Please try again later.
                </p>
              ) : (
                methods.map((method) => {
                  const selected = selectedMethod?.code === method.code;
                  return (
                    <label
                      key={method.code}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors',
                        selected
                          ? 'border-primary bg-secondary/50 ring-1 ring-primary/30'
                          : 'border-border/80 bg-background hover:border-primary/40'
                      )}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method.code}
                        checked={selected}
                        onChange={() => undefined}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                          selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background'
                        )}
                        aria-hidden="true"
                      >
                        {selected && <Check className="size-3" />}
                      </span>
                      <span className="flex-1">
                        <span className="flex items-center gap-2 text-sm font-bold text-foreground">
                          <CreditCard className="size-4 text-primary" aria-hidden="true" />
                          {method.name}
                        </span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                          {method.description}
                        </span>
                      </span>
                      <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    </label>
                  );
                })
              )}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              You will be redirected to SSLCommerz to complete the payment with a card, mobile banking or internet
              banking. Cash on delivery is not available.
            </p>
          </section>
        </div>

        <aside className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-foreground">Order Summary</h2>

          <ul className="mt-4 max-h-60 space-y-2.5 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item.productId} className="flex items-start justify-between gap-3 text-sm">
                <span className="min-w-0 text-muted-foreground">
                  <span className="block truncate font-medium text-foreground">{item.name}</span>
                  <span className="text-xs">
                    {item.quantity} × {formatBDT(item.unitPrice)}
                  </span>
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-foreground">
                  {formatBDT(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2.5 border-t border-border/70 pt-4 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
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

          <Button
            type="submit"
            size="lg"
            disabled={busy || !selectedMethod || hasOfferEnded}
            className="mt-4 h-11 w-full rounded-xl text-sm font-semibold"
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck className="size-4" aria-hidden="true" />
            )}
            {redirecting ? 'Redirecting to SSLCommerz…' : `Pay with SSLCommerz — ${formatBDT(summary.totalAmount)}`}
          </Button>

          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            If online payment fails or is cancelled, your cart is kept so you can try again.
          </p>

          <Link
            href="/dashboard/customer/cart"
            className="mt-4 flex items-center justify-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to cart
          </Link>
        </aside>
      </form>
    </div>
  );
}
