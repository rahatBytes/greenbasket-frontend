'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { useReducedMotion } from 'motion/react';
import { ArrowRight, BadgeCheck, ChevronLeft, ChevronRight, Clock, Leaf, Star } from 'lucide-react';
import HeroVisual, { type HeroVariant } from '@/components/home/HeroVisual';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Slide = {
  id: string;
  badge: string;
  titleTop: string;
  titleBottom: string;
  description: string;
  variant: HeroVariant;
  chips: string[];
  deliveryNote: string;
};

const SLIDES: Slide[] = [
  {
    id: 'fresh',
    badge: '100% fresh & organic grocery',
    titleTop: 'Fresh groceries',
    titleBottom: 'delivered to your doorstep',
    description:
      'Shop farm-fresh vegetables, organic fruits, dairy and daily essentials from trusted local stores — at your door in 30 minutes.',
    variant: 'veggies',
    chips: ['Vegetables', 'Fruits', 'Dairy & Eggs', 'Bakery'],
    deliveryNote: 'Straight to your door',
  },
  {
    id: 'offers',
    badge: 'Deals of the week',
    titleTop: 'Save more on',
    titleBottom: 'every basket you fill',
    description:
      'Fresh picks at honest prices. Grab up to 40% off seasonal fruits, vegetables and pantry staples from stores near you.',
    variant: 'fruits',
    chips: ['Fruits', 'Snacks', 'Beverages', 'Spices'],
    deliveryNote: 'Best price guaranteed',
  },
  {
    id: 'breakfast',
    badge: 'Breakfast made easy',
    titleTop: 'Farm-fresh dairy',
    titleBottom: 'for bright, easy mornings',
    description:
      'Milk, eggs, bread and everything for a wholesome breakfast, handpicked from local stores and delivered before your day begins.',
    variant: 'dairy',
    chips: ['Dairy & Eggs', 'Bakery', 'Beverages', 'Rice & Grains'],
    deliveryNote: 'Delivered before 9 AM',
  },
];

export default function HeroSlider() {
  const reduceMotion = useReducedMotion();
  const [autoplay] = useState(() =>
    Autoplay({ delay: 5200, stopOnInteraction: false, stopOnMouseEnter: true })
  );
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [autoplay]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback((api: NonNullable<typeof emblaApi>) => {
    setSelectedIndex(api.selectedScrollSnap());
  }, []);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect(emblaApi);
    emblaApi.on('select', onSelect).on('reInit', onSelect);
    return () => {
      emblaApi.off('select', onSelect).off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (!emblaApi) return;
    const plugin = emblaApi.plugins?.().autoplay as
      | { stop: () => void; play: () => void }
      | undefined;
    if (!plugin) return;
    if (reduceMotion) plugin.stop();
    else plugin.play();
  }, [emblaApi, reduceMotion]);

  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-linear-to-b from-secondary/70 via-background to-background">
      <div className="pointer-events-none absolute -right-24 top-10 size-80 rounded-full bg-lime/25 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-20 bottom-0 size-72 rounded-full bg-primary/10 blur-3xl" aria-hidden="true" />

      <div className="relative overflow-hidden" ref={emblaRef}>
        <div className="flex touch-pan-y">
          {SLIDES.map((slide) => (
            <div key={slide.id} className="min-w-0 flex-[0_0_100%]">
              <div className="container-page grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-16">
                <div className="max-w-xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-card/85 px-3 py-1.5 text-xs font-semibold text-primary shadow-sm">
                    <Leaf className="size-3.5" aria-hidden="true" />
                    {slide.badge}
                  </span>
                  <h1 className="mt-5 text-balance text-4xl font-extrabold leading-[1.08] tracking-tight text-foreground sm:text-5xl xl:text-[3.4rem]">
                    <span className="block text-primary">{slide.titleTop}</span>
                    <span className="block">{slide.titleBottom}</span>
                  </h1>
                  <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg">
                    {slide.description}
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <Button asChild size="lg" className="h-12 rounded-xl px-6 text-sm font-semibold">
                      <Link href="/shop">
                        Shop Now
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      size="lg"
                      className="h-12 rounded-xl border-border/80 bg-card/80 px-6 text-sm font-semibold"
                    >
                      <Link href="/#categories">Explore Stores</Link>
                    </Button>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-2">
                    {slide.chips.map((chip) => (
                      <Link
                        key={chip}
                        href={`/shop?category=${encodeURIComponent(chip)}`}
                        className="rounded-full border border-border/80 bg-card/70 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        {chip}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="relative mx-auto w-full max-w-[520px]">
                  <HeroVisual variant={slide.variant} className="aspect-[5/4] w-full" />

                  <div className="absolute left-3 top-4 inline-flex items-center gap-2.5 rounded-2xl border border-border/70 bg-card/95 px-3 py-2.5 shadow-lg backdrop-blur sm:left-5 sm:top-6">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-primary">
                      <Clock className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="leading-tight">
                      <span className="block text-xs font-semibold text-foreground">Fast 30-min delivery</span>
                      <span className="block text-[11px] text-muted-foreground">{slide.deliveryNote}</span>
                    </span>
                  </div>

                  <div className="absolute bottom-5 right-3 inline-flex items-center gap-2.5 rounded-2xl border border-border/70 bg-card/95 px-3 py-2.5 shadow-lg backdrop-blur sm:bottom-7 sm:right-5">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-primary">
                      <BadgeCheck className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="leading-tight">
                      <span className="block text-xs font-semibold text-foreground">Best price guaranteed</span>
                      <span className="block text-[11px] text-muted-foreground">Fresh from local stores</span>
                    </span>
                  </div>

                  <div className="absolute bottom-5 left-3 hidden items-center gap-2 rounded-full border border-border/70 bg-card/95 px-3 py-1.5 shadow-md backdrop-blur sm:left-5 sm:bottom-7 sm:inline-flex">
                    <Star className="size-3.5 fill-promo text-promo" aria-hidden="true" />
                    <span className="text-xs font-bold text-foreground">4.9/5</span>
                    <span className="text-[11px] text-muted-foreground">12,000+ happy customers</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="container-page relative flex items-center justify-between gap-4 pb-7">
        <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
          {SLIDES.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={selectedIndex === index}
              aria-label={`Show slide ${index + 1}: ${slide.titleTop}`}
              onClick={() => emblaApi?.scrollTo(index)}
              className={cn(
                'h-2 rounded-full transition-all duration-300',
                selectedIndex === index ? 'w-7 bg-primary' : 'w-2 bg-primary/25 hover:bg-primary/50'
              )}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9 rounded-full border-border/80 bg-card/80"
            onClick={() => emblaApi?.scrollPrev()}
            aria-label="Previous slide"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-9 rounded-full border-border/80 bg-card/80"
            onClick={() => emblaApi?.scrollNext()}
            aria-label="Next slide"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
