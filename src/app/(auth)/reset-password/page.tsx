import { Suspense } from 'react';
import type { Metadata } from 'next';
import ResetPasswordForm from '@/components/auth/ResetPasswordForm';
import { PageLoading } from '@/components/common/SkeletonLoader';

export const metadata: Metadata = { title: 'Reset password' };

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
