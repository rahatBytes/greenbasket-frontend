'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, PackageOpen } from 'lucide-react';
import api from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import Reveal from '@/components/common/Reveal';
import SectionHeading from '@/components/common/SectionHeading';
import ProductCard from '@/components/common/ProductCard';
import EmptyState from '@/components/common/EmptyState';
import { ProductGridSkeleton } from '@/components/common/SkeletonLoader';
import type { ApiEnvelope, Product } from '@/types/api';

export default function FeaturedProducts() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: queryKeys.featured,
    queryFn: async () => (await api.get<ApiEnvelope<Product[]>>('/products/featured')).data.data,
  });

  const products = data ?? [];

  return (
    <section id="featured" className="py-14 sm:py-16">
      <div className="container-page">
        <Reveal>
          <SectionHeading
            title="Featured Products"
            subtitle="Handpicked fresh groceries from verified local stores."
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
          <ProductGridSkeleton count={8} />
        ) : isError ? (
          <EmptyState
            icon={PackageOpen}
            title="Could not load featured products"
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
        ) : products.length === 0 ? (
          <EmptyState
            icon={PackageOpen}
            title="No featured products yet"
            description="Local stores are stocking their shelves. Browse all products in the meantime."
            action={
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Browse shop
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product, index) => (
              <ProductCard key={product._id} product={product} priority={index < 4} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
