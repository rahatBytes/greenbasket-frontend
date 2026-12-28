'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Tag } from 'lucide-react';
import api from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import Reveal from '@/components/common/Reveal';
import SectionHeading from '@/components/common/SectionHeading';
import ProductCard from '@/components/common/ProductCard';
import EmptyState from '@/components/common/EmptyState';
import { ProductGridSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import type { ApiEnvelope, Offer } from '@/types/api';

function useCountdown(endsAt: string | undefined) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!endsAt) {
      setRemaining(null);
      return;
    }
    const tick = () => setRemaining(Math.max(0, new Date(endsAt).getTime() - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  return remaining;
}

function CountdownBox({ value, label }: { value: number | null; label: string }) {
  return (
    <div className="min-w-12 rounded-xl bg-white/10 px-2.5 py-2 text-center">
      <span className="block text-lg font-bold tabular-nums text-white">
        {value === null ? '--' : String(value).padStart(2, '0')}
      </span>
      <span className="block text-[10px] font-medium uppercase tracking-wide text-green-100/75">{label}</span>
    </div>
  );
}

const SEPARATOR = <span className="pb-4 text-lg font-bold text-lime">:</span>;

export default function SpecialOffers() {
  const queryClient = useQueryClient();
  const refetchedForRef = useRef<string | null>(null);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.offerCurrent,
    queryFn: async () => (await api.get<ApiEnvelope<Offer | null>>('/offers/current')).data.data,
  });

  const offer = data ?? null;
  const endsAt = offer && offer.status !== 'upcoming' ? offer.endsAt : undefined;
  const remaining = useCountdown(endsAt);

  // When the countdown reaches zero, refresh once so products receive offerEnded from the server.
  useEffect(() => {
    if (!offer || offer.status !== 'active' || remaining !== 0) return;
    if (refetchedForRef.current === offer.endsAt) return;
    refetchedForRef.current = offer.endsAt;
    void queryClient.invalidateQueries({ queryKey: queryKeys.offerCurrent });
  }, [offer, remaining, queryClient]);

  const activeOffer = offer && offer.status !== 'upcoming' && offer.products.length > 0 ? offer : null;
  const ended = activeOffer ? activeOffer.status === 'ended' || remaining === 0 : false;
  const total = ended ? 0 : remaining;
  const days = total === null ? null : Math.floor(total / 86_400_000);
  const hours = total === null ? null : Math.floor((total % 86_400_000) / 3_600_000);
  const minutes = total === null ? null : Math.floor((total % 3_600_000) / 60_000);
  const seconds = total === null ? null : Math.floor((total % 60_000) / 1000);

  return (
    <section id="special-offers" className="scroll-mt-20 border-y border-border/60 bg-secondary/30 py-14 sm:py-16">
      <div className="container-page">
        <Reveal>
          <SectionHeading
            title="Special Offers & Deals"
            subtitle="Fresh picks at prices worth celebrating. Limited-time savings from local stores."
            action={
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
              >
                View all offers
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            }
          />
        </Reveal>

        {isLoading ? (
          <div className="grid gap-5 lg:grid-cols-[0.85fr_2fr]">
            <div className="min-h-[280px] animate-pulse rounded-3xl bg-primary/20" aria-hidden="true" />
            <ProductGridSkeleton count={6} className="lg:grid-cols-3" />
          </div>
        ) : isError ? (
          <EmptyState
            icon={Tag}
            title="Could not load special offers"
            description="Please check your connection and try again."
            action={
              <button
                type="button"
                onClick={() => void refetch()}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
              >
                Try again
              </button>
            }
          />
        ) : !activeOffer ? (
          <EmptyState
            icon={Tag}
            title="No special offers right now"
            description="New deals drop every week. Browse the shop for fresh picks at regular prices."
            action={
              <Button asChild className="rounded-xl">
                <Link href="/shop">Browse shop</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[0.85fr_2fr]">
            <Reveal className="lg:sticky lg:top-24 lg:self-start">
              <div className="relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-3xl bg-[#14532d] p-7 text-green-50 shadow-lg shadow-primary/15 dark:bg-[#0c2517]">
                <div className="pointer-events-none absolute -right-16 -top-16 size-52 rounded-full bg-lime/25 blur-2xl" aria-hidden="true" />
                <div className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-promo/25 blur-2xl" aria-hidden="true" />

                <div className="relative">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-xs font-bold text-[#14532d]">
                    <Tag className="size-3.5" aria-hidden="true" />
                    {ended ? 'Offer ended' : 'Limited time offer'}
                  </span>
                  <h3 className="mt-4 text-balance text-2xl font-extrabold leading-tight sm:text-3xl">
                    {activeOffer.title}
                  </h3>
                  {!ended && (activeOffer.badgeText || activeOffer.maxDiscountPercent > 0) && (
                    <p className="mt-1.5 text-sm font-bold text-lime">
                      {activeOffer.badgeText || `Up to ${activeOffer.maxDiscountPercent}% off`}
                    </p>
                  )}
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-green-100/80">
                    {activeOffer.description || 'Fresh deals from local stores, only while the offer lasts.'}
                  </p>
                </div>

                <div className="relative mt-6">
                  <p className="mb-2 text-xs font-medium text-green-100/75">
                    {ended ? 'Offer ended' : 'Deals end in'}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <CountdownBox value={days} label="Days" />
                    {SEPARATOR}
                    <CountdownBox value={hours} label="Hours" />
                    {SEPARATOR}
                    <CountdownBox value={minutes} label="Mins" />
                    {SEPARATOR}
                    <CountdownBox value={seconds} label="Secs" />
                  </div>
                  <Button
                    asChild
                    size="lg"
                    className="mt-5 h-11 rounded-xl bg-lime px-5 text-sm font-bold text-[#14532d] hover:bg-lime/90"
                  >
                    <Link href="/shop">
                      {ended ? 'Browse shop' : 'Shop Now'}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
              {activeOffer.products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
