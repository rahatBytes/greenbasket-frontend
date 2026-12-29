'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import { Loader2, ShoppingCart, Store } from 'lucide-react';
import { toast } from 'sonner';
import ProductImage from '@/components/common/ProductImage';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT } from '@/lib/format';
import { buildLoginUrl } from '@/lib/safeRedirect';
import type { ApiEnvelope, Cart, Product } from '@/types/api';
import { cn } from '@/lib/utils';

type ProductCardProps = {
  product: Product;
  priority?: boolean;
  className?: string;
};

export default function ProductCard({ product, priority = false, className }: ProductCardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();
  const { sessionUser, role } = useAuth();

  const inStock = product.stock > 0;
  const hasDiscount = product.discountPercent > 0;
  const offerEnded = Boolean(product.offerEnded);

  const addMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post<ApiEnvelope<Cart>>('/cart/add', {
        productId: product._id,
        quantity: 1,
      });
      return response.data.data;
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast.success(`${product.name} added to cart`);
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not add this product to your cart'));
    },
  });

  const handleAdd = () => {
    if (!inStock || offerEnded || addMutation.isPending) return;
    if (!sessionUser) {
      toast.info('Please sign in to add items to your cart');
      router.push(buildLoginUrl(pathname));
      return;
    }
    if (role !== 'customer') {
      toast.error('Only customer accounts can add items to the cart');
      return;
    }
    addMutation.mutate();
  };

  return (
    <motion.article
      whileHover={reduceMotion ? undefined : { y: -4 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm transition-shadow duration-300 hover:shadow-lg hover:shadow-primary/10',
        className
      )}
    >
      <Link
        href={`/shop/${product._id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-muted"
        aria-label={`View ${product.name}`}
      >
        <ProductImage
          src={product.image}
          alt={product.name}
          priority={priority}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {hasDiscount && (
          <span className="absolute right-3 top-3 rounded-full bg-promo px-2.5 py-1 text-[11px] font-bold text-promo-foreground shadow-sm">
            {product.discountPercent}% OFF
          </span>
        )}
        {offerEnded ? (
          <span className="absolute left-3 top-3 rounded-full bg-foreground/80 px-2.5 py-1 text-[11px] font-semibold text-background">
            Offer ended
          </span>
        ) : !inStock ? (
          <span className="absolute left-3 top-3 rounded-full bg-foreground/80 px-2.5 py-1 text-[11px] font-semibold text-background">
            Out of stock
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold text-primary/80">{product.category}</p>
        <Link
          href={`/shop/${product._id}`}
          className="mt-0.5 line-clamp-1 text-[15px] font-semibold leading-snug text-foreground transition-colors hover:text-primary"
          title={product.name}
        >
          {product.name}
        </Link>
        <p className="mt-1 flex items-center gap-1 line-clamp-1 text-xs text-muted-foreground">
          <Store className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{product.storeName}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{product.unit}</span>
        </p>

        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-lg font-extrabold tracking-tight text-primary">
            {formatBDT(product.unitPrice)}
          </span>
          {hasDiscount && (
            <span className="text-xs font-medium text-muted-foreground line-through">
              {formatBDT(product.regularPrice)}
            </span>
          )}
          <span className="text-[11px] text-muted-foreground">/ {product.unit}</span>
        </div>

        <p
          className={cn(
            'mt-1 text-[11px] font-medium',
            inStock ? 'text-primary' : 'text-destructive'
          )}
        >
          {inStock ? `In Stock${product.stock <= 5 ? ` · only ${product.stock} left` : ''}` : 'Out of Stock'}
        </p>

        <Button
          type="button"
          onClick={handleAdd}
          disabled={!inStock || offerEnded || addMutation.isPending}
          size="lg"
          className="mt-3 h-10 w-full rounded-xl text-sm font-semibold"
        >
          {addMutation.isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <ShoppingCart className="size-4" aria-hidden="true" />
          )}
          {offerEnded ? 'Offer ended' : inStock ? 'Add to Cart' : 'Out of Stock'}
        </Button>
      </div>
    </motion.article>
  );
}
