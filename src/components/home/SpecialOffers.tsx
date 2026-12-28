'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Tag } from 'lucide-react';
import api from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import Reveal from '@/components/common/Reveal';
import SectionHeading from '@/components/common/SectionHeading';
import ProductCard from '@/components/common/ProductCard';
import EmptyState from '@/components/common/EmptyState';
import { ProductGridSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import type { ApiEnvelope, Product } from '@/types/api';

function useEndOfDayCountdown() {
  const [left, setLeft] = useState<{ hours: number; minutes: number; seconds: number } | null>(null);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      const diff = Math.max(0, end.getTime() - now.getTime());
      setLeft({
        hours: Math.floor(diff / 3_600_000),
        minutes: Math.floor((diff % 3_600_000) / 60_000),
        seconds: Math.floor((diff % 60_000) / 1000),
      });
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return left;
}

function CountdownBox({ value, label }: { value: number | null; label: string }) {
  return (
    <div className="rounded-xl bg-white/10 px-3 py-2 text-center">
      <span className="block text-xl font-bold tabular-nums text-white">
        {value === null ? '--' : String(value).padStart(2, '0')}
      </span>
      <span className="block text-[10px] font-medium uppercase tracking-wide text-green-100/75">{label}</span>
    </div>
  );
}

export default function SpecialOffers() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.specialOffers,
    queryFn: async () => (await api.get<ApiEnvelope<Product[]>>('/products/special-offers')).data.data,
  });
  const countdown = useEndOfDayCountdown();
  const offers = data ?? [];

  return (
    <section id="special-offers" className="scroll-mt-20 border-y border-border/60 bg-secondary/30 py-14 sm:py-16">
      <div className="container-page">
        <Reveal>
          <SectionHeading
            title="Special Offers & Deals of the Week"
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
        ) : offers.length === 0 ? (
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
                    Limited time offer
                  </span>
                  <h3 className="mt-4 text-balance text-2xl font-extrabold leading-tight sm:text-3xl">
                    Up to 40% off on fresh picks
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-green-100/80">
                    Stock up on seasonal fruits, vegetables and pantry staples. Fresh deals from local stores,
                    only while stock lasts.
                  </p>
                </div>

                <div className="relative mt-6">
                  <p className="mb-2 text-xs font-medium text-green-100/75">Deals end in</p>
                  <div className="flex items-center gap-2">
                    <CountdownBox value={countdown?.hours ?? null} label="Hours" />
                    <span className="pb-4 text-lg font-bold text-lime">:</span>
                    <CountdownBox value={countdown?.minutes ?? null} label="Mins" />
                    <span className="pb-4 text-lg font-bold text-lime">:</span>
                    <CountdownBox value={countdown?.seconds ?? null} label="Secs" />
                  </div>
                  <Button
                    asChild
                    size="lg"
                    className="mt-5 h-11 rounded-xl bg-lime px-5 text-sm font-bold text-[#14532d] hover:bg-lime/90"
                  >
                    <Link href="/shop">
                      Shop Now
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
              {offers.slice(0, 6).map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
