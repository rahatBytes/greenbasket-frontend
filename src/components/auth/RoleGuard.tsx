'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { buildLoginUrl } from '@/lib/safeRedirect';
import type { Role } from '@/types/api';

function GuardSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

export default function RoleGuard({ role, children }: { role: Role; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    sessionUser,
    profile,
    isLoading,
    needsProfile,
    profileError,
    role: currentRole,
    refetchProfile,
    refetchSession,
  } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!sessionUser) {
      router.replace(buildLoginUrl(pathname));
      return;
    }
    if (needsProfile) {
      router.replace('/register?complete=1');
      return;
    }
    if (profile && currentRole !== role) {
      router.replace('/dashboard');
    }
  }, [isLoading, sessionUser, needsProfile, profile, currentRole, role, router, pathname]);

  if (isLoading) return <GuardSkeleton />;

  if (!sessionUser || needsProfile || !profile) {
    if (profileError) {
      return (
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold">We could not load your account</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Check your connection and try again. If this keeps happening, sign in again.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button type="button" onClick={() => void refetchProfile()} className="rounded-xl">
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
            <Button asChild variant="outline" className="rounded-xl">
              <Link href={buildLoginUrl(pathname)}>Sign in again</Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="rounded-xl"
              onClick={() => void refetchSession()}
            >
              Refresh session
            </Button>
          </div>
        </div>
      );
    }
    return <GuardSkeleton />;
  }

  if (currentRole !== role) return <GuardSkeleton />;

  return <>{children}</>;
}
