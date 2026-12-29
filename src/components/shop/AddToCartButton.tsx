'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { buildLoginUrl } from '@/lib/safeRedirect';
import type { ApiEnvelope, Cart, Product } from '@/types/api';

type AddToCartButtonProps = {
  product: Pick<Product, '_id' | 'name' | 'stock' | 'offerEnded'>;
  quantity?: number;
  label?: string;
  goToCart?: boolean;
  variant?: 'default' | 'outline';
  size?: 'default' | 'lg';
  className?: string;
};

export default function AddToCartButton({
  product,
  quantity = 1,
  label = 'Add to Cart',
  goToCart = false,
  variant = 'default',
  size = 'lg',
  className,
}: AddToCartButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { sessionUser, role } = useAuth();
  const inStock = product.stock > 0;
  const offerEnded = Boolean(product.offerEnded);

  const mutation = useMutation({
    mutationFn: async () => {
      const response = await api.post<ApiEnvelope<Cart>>('/cart/add', {
        productId: product._id,
        quantity,
      });
      return response.data.data;
    },
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast.success(`${product.name} added to cart`);
      if (goToCart) router.push('/dashboard/customer/cart');
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not add this product to your cart'));
    },
  });

  const handleClick = () => {
    if (!inStock || offerEnded || mutation.isPending) return;
    if (!sessionUser) {
      toast.info('Please sign in to add items to your cart');
      router.push(buildLoginUrl(pathname));
      return;
    }
    if (role !== 'customer') {
      toast.error('Only customer accounts can add items to the cart');
      return;
    }
    mutation.mutate();
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleClick}
      disabled={!inStock || offerEnded || mutation.isPending}
      className={className ?? 'h-12 rounded-xl px-6 text-sm font-semibold'}
    >
      {mutation.isPending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <ShoppingCart className="size-4" aria-hidden="true" />
      )}
      {offerEnded ? 'Offer ended' : !inStock ? 'Out of Stock' : mutation.isPending ? 'Adding…' : label}
    </Button>
  );
}
