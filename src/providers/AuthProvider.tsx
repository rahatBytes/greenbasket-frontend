'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { authClient } from '@/lib/authClient';
import api, { getApiErrorStatus } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { AuthContext, type AuthContextValue } from '@/hooks/useAuth';
import type { ApiEnvelope, UserProfile } from '@/types/api';

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: sessionData, isPending: sessionPending, refetch: refetchSession } = authClient.useSession();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const sessionUser = useMemo(() => {
    const user = sessionData?.user;
    if (!user) return null;
    return {
      id: user.id,
      name: user.name ?? '',
      email: user.email ?? '',
      image: user.image ?? null,
    };
  }, [sessionData]);

  const profileQuery = useQuery<UserProfile | null>({
    queryKey: queryKeys.profile,
    queryFn: async () => {
      try {
        const response = await api.get<ApiEnvelope<UserProfile>>('/users/me');
        return response.data.data;
      } catch (error) {
        // 401 here means the Better Auth identity exists but the app profile was not completed yet.
        if (getApiErrorStatus(error) === 401) return null;
        throw error;
      }
    },
    enabled: Boolean(sessionUser),
    retry: false,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!sessionPending && !sessionUser) {
      queryClient.removeQueries({ queryKey: queryKeys.profile });
    }
  }, [sessionPending, sessionUser, queryClient]);

  const profile = sessionUser ? (profileQuery.data ?? null) : null;
  const isLoading = sessionPending || (Boolean(sessionUser) && profileQuery.isLoading);
  const needsProfile = Boolean(sessionUser) && !profileQuery.isLoading && !profileQuery.isError && profile === null;

  const { refetch: refetchProfileQuery } = profileQuery;
  const refetchProfile = useCallback(async () => {
    return refetchProfileQuery();
  }, [refetchProfileQuery]);
  const refetchSessionSafe = useCallback(async () => {
    return refetchSession();
  }, [refetchSession]);

  const signOut = useCallback(async () => {
    setIsSigningOut(true);
    try {
      await authClient.signOut();
    } catch {
      // Sign out locally even if the network call fails.
    }
    queryClient.removeQueries({ queryKey: queryKeys.profile });
    queryClient.removeQueries({ queryKey: queryKeys.cart });
    queryClient.removeQueries({ queryKey: queryKeys.orders });
    queryClient.removeQueries({ queryKey: ['analytics'] });
    queryClient.removeQueries({ queryKey: queryKeys.managers({}) });
    queryClient.removeQueries({ queryKey: ['transactions'] });
    await queryClient.cancelQueries();
    await refetchSession();
    setIsSigningOut(false);
    toast.success('Signed out');
    router.push('/');
  }, [queryClient, refetchSession, router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      sessionUser,
      profile,
      isLoading,
      needsProfile,
      profileError: profileQuery.isError ? profileQuery.error : null,
      role: profile?.role ?? null,
      managerApprovalStatus: profile?.managerApprovalStatus ?? null,
      store: profile?.storeId ?? null,
      isSigningOut,
      refetchProfile,
      refetchSession: refetchSessionSafe,
      signOut,
    }),
    [
      sessionUser,
      profile,
      isLoading,
      needsProfile,
      profileQuery.isError,
      profileQuery.error,
      isSigningOut,
      refetchProfile,
      refetchSessionSafe,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
