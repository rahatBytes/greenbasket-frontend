'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Apple,
  ArrowRight,
  Carrot,
  Cookie,
  Croissant,
  CupSoda,
  Egg,
  Fish,
  ShoppingBasket,
  Soup,
  Wheat,
  type LucideIcon,
} from 'lucide-react';
import api from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { CATEGORIES } from '@/lib/constants';
import Reveal from '@/components/common/Reveal';
import SectionHeading from '@/components/common/SectionHeading';
import { Skeleton } from '@/components/ui/skeleton';
import type { ApiEnvelope, CategorySummary } from '@/types/api';
import { cn } from '@/lib/utils';

const CATEGORY_META: Record<string, { icon: LucideIcon; tile: string }> = {
  Vegetables: { icon: Carrot, tile: 'bg-green-500/15 text-green-700 dark:text-green-300' },
  Fruits: { icon: Apple, tile: 'bg-red-500/15 text-red-600 dark:text-red-300' },
  'Dairy & Eggs': { icon: Egg, tile: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
  'Meat & Fish': { icon: Fish, tile: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
  'Rice & Grains': { icon: Wheat, tile: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  Snacks: { icon: Cookie, tile: 'bg-orange-500/15 text-orange-700 dark:text-orange-300' },
  Beverages: { icon: CupSoda, tile: 'bg-teal-500/15 text-teal-700 dark:text-teal-300' },
  Spices: { icon: Soup, tile: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-300' },
  Bakery: { icon: Croissant, tile: 'bg-amber-600/15 text-amber-800 dark:text-amber-300' },
  Others: { icon: ShoppingBasket, tile: 'bg-primary/10 text-primary' },
};

const STEPS = [
  {
    title: 'Browse & add to cart',
    description: 'Search fresh picks from local stores, check live prices and fill your basket.',
  },
  {
    title: 'Choose delivery & pay',
    description: 'Add your delivery address and pay securely through SSLCommerz.',
  },
  {
    title: 'Get it delivered fresh',
    description: 'Each store packs your order and a rider brings it to your door.',
  },
];

export default function AdditionalSections() {
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: async () => (await api.get<ApiEnvelope<CategorySummary[]>>('/products/categories')).data.data,
  });

  const categories: CategorySummary[] =
    data && data.length > 0 ? data : CATEGORIES.map((category) => ({ category, count: 0 }));

  return (
    <>
      <section id="categories" className="scroll-mt-20 border-t border-border/60 bg-card/50 py-14 sm:py-16">
        <div className="container-page">
          <Reveal>
            <SectionHeading
              title="Browse by Categories"
              subtitle="Everything you need, sorted for your kitchen."
              action={
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary transition-colors hover:text-primary/80"
                >
                  View all products
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              }
            />
          </Reveal>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-hidden="true">
              {Array.from({ length: 10 }).map((_, index) => (
                <Skeleton key={index} className="h-[76px] rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {categories.map((item) => {
                const meta = CATEGORY_META[item.category] ?? CATEGORY_META.Others;
                const Icon = meta.icon;
                return (
                  <Link
                    key={item.category}
                    href={`/shop?category=${encodeURIComponent(item.category)}`}
                    className="group flex items-center gap-3 rounded-2xl border border-border/80 bg-card p-3.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md motion-reduce:hover:translate-y-0"
                  >
                    <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-xl', meta.tile)}>
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-foreground group-hover:text-primary">
                        {item.category}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {item.count > 0 ? `${item.count} product${item.count === 1 ? '' : 's'}` : 'Explore'}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 py-14 sm:py-16">
        <div className="container-page">
          <Reveal>
            <SectionHeading
              title="How GreenBasket Works"
              subtitle="Three simple steps from basket to doorstep."
            />
          </Reveal>

          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <Reveal key={step.title} delay={index * 0.08} className="h-full">
                <div className="relative h-full overflow-hidden rounded-2xl border border-border/80 bg-card p-6 shadow-sm">
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground dark:bg-lime dark:text-[#052e16]">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                  <span
                    className="pointer-events-none absolute -bottom-8 -right-8 size-28 rounded-full bg-accent/70"
                    aria-hidden="true"
                  />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
