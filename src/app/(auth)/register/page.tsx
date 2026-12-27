import { Suspense } from 'react';
import type { Metadata } from 'next';
import RegisterForm from '@/components/auth/RegisterForm';
import { PageLoading } from '@/components/common/SkeletonLoader';

export const metadata: Metadata = { title: 'Create account' };

export default function RegisterPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RegisterForm />
    </Suspense>
  );
}
