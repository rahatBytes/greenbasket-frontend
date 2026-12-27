'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  BadgeCheck,
  CircleAlert,
  Clock3,
  CreditCard,
  Loader2,
  LogIn,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import api, { getApiErrorStatus } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT, formatDateTime } from '@/lib/format';
import { buildLoginUrl } from '@/lib/safeRedirect';
import { useAuth } from '@/hooks/useAuth';
import Logo from '@/components/common/Logo';
import ThemeToggle from '@/components/common/ThemeToggle';
import StatusBadge from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ApiEnvelope, PaymentStatusResult } from '@/types/api';
import { cn } from '@/lib/utils';

const MAX_POLLS = 5;
const POLL_INTERVAL = 2000;

function ResultShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border/70 bg-background/85 backdrop-blur-md">
        <div className="container-page flex h-16 items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
      </header>
      <main className="container-page flex flex-1 items-start justify-center py-10 sm:items-center">
        <div className="w-full max-w-xl">{children}</div>
      </main>
      <footer className="border-t border-border/70 py-5">
        <p className="container-page text-center text-xs text-muted-foreground">
          © 2026 GreenBasket. Payments are processed securely through SSLCommerz.
        </p>
      </footer>
    </div>
  );
}

function StateCard({
  icon: Icon,
  tone,
  title,
  description,
  children,
}: {
  icon: typeof BadgeCheck;
  tone: 'success' | 'danger' | 'warning' | 'muted';
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  const toneClass = {
    success: 'bg-primary/10 text-primary',
    danger: 'bg-destructive/10 text-destructive',
    warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    muted: 'bg-muted text-muted-foreground',
  }[tone];

  return (
    <div className="rounded-3xl border border-border/80 bg-card p-6 text-center shadow-xl shadow-primary/5 sm:p-8">
      <span className={cn('mx-auto flex size-14 items-center justify-center rounded-2xl', toneClass)}>
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">{title}</h1>
      {description && <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>}
      {children}
    </div>
  );
}

export default function PaymentResult() {
  const searchParams = useSearchParams();
  const tranId = searchParams.get('tranId')?.trim() ?? '';
  const queryClient = useQueryClient();
  const { sessionUser, isLoading: authLoading } = useAuth();
  const [polls, setPolls] = useState(0);
  const invalidatedRef = useRef(false);

  const returnPath = tranId ? `/payment/result?tranId=${encodeURIComponent(tranId)}` : '/payment/result';

  const statusQuery = useQuery({
    queryKey: queryKeys.paymentStatus(tranId),
    queryFn: async () =>
      (await api.get<ApiEnvelope<PaymentStatusResult>>(`/payments/${encodeURIComponent(tranId)}/status`)).data.data,
    enabled: Boolean(tranId) && Boolean(sessionUser),
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });

  const { data: result, refetch, isFetching } = statusQuery;
  const isPendingStatus = result?.status === 'pending';

  // Limited polling while the gateway confirmation is still pending.
  useEffect(() => {
    if (!tranId || !isPendingStatus || polls >= MAX_POLLS) return;
    const timer = window.setTimeout(() => {
      setPolls((count) => count + 1);
      void refetch();
    }, POLL_INTERVAL);
    return () => window.clearTimeout(timer);
  }, [tranId, isPendingStatus, polls, refetch]);

  // Refresh cart, orders and analytics once the payment is verified as paid.
  useEffect(() => {
    if (result?.status === 'paid' && !invalidatedRef.current) {
      invalidatedRef.current = true;
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders });
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics });
    }
  }, [result?.status, queryClient]);

  if (!tranId) {
    return (
      <ResultShell>
        <StateCard
          icon={CircleAlert}
          tone="warning"
          title="Missing transaction reference"
          description="This payment result link is incomplete. Check your orders to see the latest status."
        >
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button asChild className="h-10 rounded-xl">
              <Link href="/dashboard/customer/orders">View orders</Link>
            </Button>
            <Button asChild variant="outline" className="h-10 rounded-xl">
              <Link href="/shop">Continue shopping</Link>
            </Button>
          </div>
        </StateCard>
      </ResultShell>
    );
  }

  if (authLoading) {
    return (
      <ResultShell>
        <div className="rounded-3xl border border-border/80 bg-card p-8 text-center shadow-xl shadow-primary/5">
          <Loader2 className="mx-auto size-8 animate-spin text-primary" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-bold text-foreground">Verifying payment…</h1>
          <p className="mt-1 text-sm text-muted-foreground">Checking your session, please wait.</p>
        </div>
      </ResultShell>
    );
  }

  const errorStatus = statusQuery.isError ? getApiErrorStatus(statusQuery.error) : undefined;

  if (!sessionUser || errorStatus === 401) {
    return (
      <ResultShell>
        <StateCard
          icon={LogIn}
          tone="muted"
          title="Please sign in to view your payment result"
          description="Sign in with the account you used to pay. You will come back to this page right after."
        >
          <div className="mt-6">
            <Button asChild className="h-11 rounded-xl px-6">
              <Link href={buildLoginUrl(returnPath)}>
                Sign in
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </StateCard>
      </ResultShell>
    );
  }

  if (statusQuery.isLoading) {
    return (
      <ResultShell>
        <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xl shadow-primary/5 sm:p-8" role="status" aria-live="polite">
          <div className="flex flex-col items-center text-center">
            <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold text-foreground">Verifying payment…</h1>
            <p className="mt-1 text-sm text-muted-foreground">Confirming your payment with SSLCommerz.</p>
          </div>
          <div className="mt-6 space-y-3">
            <Skeleton className="h-10 w-40 rounded-xl mx-auto" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4 mx-auto" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        </div>
      </ResultShell>
    );
  }

  if (statusQuery.isError) {
    if (errorStatus === 403 || errorStatus === 404) {
      return (
        <ResultShell>
          <StateCard
            icon={CircleAlert}
            tone="muted"
            title="We couldn't find this payment"
            description="The transaction may belong to another account or no longer exists. Check your orders for the latest status."
          >
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button asChild className="h-10 rounded-xl">
                <Link href="/dashboard/customer/orders">View orders</Link>
              </Button>
              <Button asChild variant="outline" className="h-10 rounded-xl">
                <Link href="/dashboard/customer/cart">Back to cart</Link>
              </Button>
            </div>
          </StateCard>
        </ResultShell>
      );
    }
    return (
      <ResultShell>
        <StateCard
          icon={CircleAlert}
          tone="danger"
          title="Could not verify your payment"
          description="We could not reach the payment service. Your payment status is unchanged — try again in a moment."
        >
          <div className="mt-6">
            <Button type="button" onClick={() => void refetch()} disabled={isFetching} className="h-11 rounded-xl px-6">
              <RefreshCw className={cn('size-4', isFetching && 'animate-spin')} aria-hidden="true" />
              Try again
            </Button>
          </div>
        </StateCard>
      </ResultShell>
    );
  }

  if (!result) return null;

  if (result.status === 'paid') {
    return (
      <ResultShell>
        <div className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-xl shadow-primary/5">
          <div className="bg-linear-to-br from-primary via-primary to-[#15803d] px-6 py-7 text-center text-primary-foreground dark:to-[#052e16]">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white/15">
              <BadgeCheck className="size-8" aria-hidden="true" />
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight">Payment successful</h1>
            <p className="mt-1 text-sm text-primary-foreground/85">Your payment was verified securely by SSLCommerz.</p>
            <p className="mt-4 text-4xl font-extrabold tabular-nums tracking-tight">{formatBDT(result.amount)}</p>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <dl className="grid gap-3 rounded-2xl border border-border/70 bg-secondary/30 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Transaction ID</dt>
                <dd className="mt-0.5 break-all font-mono text-xs font-semibold text-foreground">{result.transactionId}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Payment status</dt>
                <dd className="mt-1">
                  <StatusBadge value={result.status} kind="transaction" />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Paid at</dt>
                <dd className="mt-0.5 font-semibold text-foreground">{formatDateTime(result.paidAt ?? result.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted-foreground">Amount</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-foreground">
                  {formatBDT(result.amount)} ({result.currency})
                </dd>
              </div>
            </dl>

            {result.orders.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-foreground">Orders</h2>
                <ul className="mt-2 divide-y divide-border/60 rounded-2xl border border-border/70">
                  {result.orders.map((order) => (
                    <li key={order._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-semibold text-foreground">{order.orderNumber}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{formatBDT(order.totalAmount)}</p>
                      </div>
                      <StatusBadge value={order.orderStatus} kind="order" />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button asChild className="h-11 flex-1 rounded-xl">
                <Link href="/dashboard/customer/orders">
                  View Orders
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-11 flex-1 rounded-xl">
                <Link href="/shop">
                  <ShoppingBag className="size-4" aria-hidden="true" />
                  Continue shopping
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </ResultShell>
    );
  }

  if (result.status === 'failed' || result.status === 'cancelled') {
    const isFailed = result.status === 'failed';
    return (
      <ResultShell>
        <StateCard
          icon={isFailed ? XCircle : Clock3}
          tone={isFailed ? 'danger' : 'warning'}
          title={isFailed ? 'Payment failed' : 'Payment cancelled'}
          description={
            isFailed
              ? 'Your payment was not completed. No money was taken for this attempt and your cart is unchanged, so you can try again.'
              : 'You cancelled the payment before it was completed. Your cart is unchanged, so you can try again whenever you are ready.'
          }
        >
          <dl className="mx-auto mt-5 grid max-w-sm gap-2 rounded-2xl border border-border/70 bg-muted/40 p-4 text-left text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Transaction ID</dt>
              <dd className="break-all text-right font-mono text-xs font-semibold text-foreground">{result.transactionId}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Amount</dt>
              <dd className="font-semibold tabular-nums text-foreground">{formatBDT(result.amount)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <StatusBadge value={result.status} kind="transaction" />
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Button asChild className="h-11 rounded-xl px-6">
              <Link href="/dashboard/customer/cart">
                <RotateCcw className="size-4" aria-hidden="true" />
                Retry Payment
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-xl px-6">
              <Link href="/dashboard/customer/orders">View Orders</Link>
            </Button>
          </div>
          <p className="mt-4 inline-flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <CreditCard className="size-3.5" aria-hidden="true" />
            Payments are processed by SSLCommerz.
          </p>
        </StateCard>
      </ResultShell>
    );
  }

  // Pending status: keep showing the verifying state while polling, then offer a manual check.
  const stillPolling = polls < MAX_POLLS;

  if (stillPolling) {
    return (
      <ResultShell>
        <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xl shadow-primary/5 sm:p-8" role="status" aria-live="polite">
          <div className="flex flex-col items-center text-center">
            <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-bold text-foreground">Verifying payment…</h1>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              SSLCommerz has not confirmed the payment yet. We are checking again automatically — please keep this
              page open.
            </p>
          </div>
          <div className="mt-6 space-y-3">
            <Skeleton className="mx-auto h-10 w-40 rounded-xl" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="mx-auto h-4 w-2/3" />
          </div>
        </div>
      </ResultShell>
    );
  }

  return (
    <ResultShell>
      <StateCard
        icon={Clock3}
        tone="warning"
        title="Payment is still pending"
        description="We have not received a final confirmation from SSLCommerz yet. This can take a little longer for some banks. Check again in a moment — your orders will update as soon as the payment is confirmed."
      >
        <dl className="mx-auto mt-5 grid max-w-sm gap-2 rounded-2xl border border-border/70 bg-muted/40 p-4 text-left text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Transaction ID</dt>
            <dd className="break-all text-right font-mono text-xs font-semibold text-foreground">{result.transactionId}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="font-semibold tabular-nums text-foreground">{formatBDT(result.amount)}</dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button
            type="button"
            onClick={() => {
              setPolls(0);
              void refetch();
            }}
            disabled={isFetching}
            className="h-11 rounded-xl px-6"
          >
            <RefreshCw className={cn('size-4', isFetching && 'animate-spin')} aria-hidden="true" />
            Check again
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-xl px-6">
            <Link href="/dashboard/customer/orders">View Orders</Link>
          </Button>
        </div>
      </StateCard>
    </ResultShell>
  );
}
