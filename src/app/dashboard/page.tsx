'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PageLoading } from '@/components/common/SkeletonLoader';
import { useAuth } from '@/hooks/useAuth';

export default function DashboardIndexPage() {
  const router = useRouter();
  const { sessionUser, profile, isLoading, needsProfile, managerApprovalStatus, store, role } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!sessionUser) {
      router.replace('/login?callbackUrl=%2Fdashboard');
      return;
    }
    if (needsProfile) {
      router.replace('/register?complete=1');
      return;
    }
    if (!profile || !role) return;

    if (role === 'admin') {
      router.replace('/dashboard/admin');
    } else if (role === 'customer') {
      router.replace('/dashboard/customer');
    } else if (role === 'manager') {
      if (managerApprovalStatus !== 'approved') {
        router.replace('/dashboard/manager/pending-approval');
      } else if (!store) {
        router.replace('/dashboard/manager/store-setup');
      } else {
        router.replace('/dashboard/manager');
      }
    }
  }, [isLoading, sessionUser, needsProfile, profile, role, managerApprovalStatus, store, router]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <PageLoading />
      </div>
    </div>
  );
}
