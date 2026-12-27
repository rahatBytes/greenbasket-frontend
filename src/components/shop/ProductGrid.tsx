import ProductCard from '@/components/common/ProductCard';
import type { Product } from '@/types/api';
import { cn } from '@/lib/utils';

export default function ProductGrid({
  products,
  className,
}: {
  products: Product[];
  className?: string;
}) {
  return (
    <div className={cn('grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3', className)}>
      {products.map((product, index) => (
        <ProductCard key={product._id} product={product} priority={index < 4} />
      ))}
    </div>
  );
}
