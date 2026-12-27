'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/hooks/useAuth';
import type { ApiEnvelope, Cart } from '@/types/api';

export function useCartCount() {
  const { sessionUser, role } = useAuth();
  const enabled = Boolean(sessionUser) && role === 'customer';

  const query = useQuery({
    queryKey: queryKeys.cart,
    queryFn: async () => (await api.get<ApiEnvelope<Cart>>('/cart')).data.data,
    enabled,
    staleTime: 15_000,
  });

  const count =
    query.data?.groups.reduce(
      (sum, group) => sum + group.items.reduce((groupSum, item) => groupSum + item.quantity, 0),
      0
    ) ?? 0;

  return { count, cart: query.data ?? null, isLoading: query.isLoading };
}

export default useCartCount;
