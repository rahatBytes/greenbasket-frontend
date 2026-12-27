import { Suspense } from 'react';
import type { Metadata } from 'next';
import ShopClient from '@/components/shop/ShopClient';
import { ProductGridSkeleton } from '@/components/common/SkeletonLoader';

export const metadata: Metadata = {
  title: 'Shop fresh groceries',
  description: 'Browse fresh vegetables, fruits, dairy and daily essentials from trusted local stores.',
};

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10">
          <ProductGridSkeleton count={12} />
        </div>
      }
    >
      <ShopClient />
    </Suspense>
  );
}
