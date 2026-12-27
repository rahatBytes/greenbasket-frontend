'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Clock3, Mail, RefreshCw, ShieldX } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { PageLoading } from '@/components/common/SkeletonLoader';
import { cn } from '@/lib/utils';

const STEPS = [
  { title: 'Application submitted', text: 'Your manager account was created successfully.' },
  { title: 'Admin review', text: 'Our team checks your details and approves your account.' },
  { title: 'Set up your store', text: 'Once approved, create your store and add products.' },
];

export default function PendingApprovalPage() {
  const router = useRouter();
  const { managerApprovalStatus, profile, store, refetchProfile } = useAuth();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (managerApprovalStatus === 'approved') {
      router.replace(store ? '/dashboard/manager' : '/dashboard/manager/store-setup');
    }
  }, [managerApprovalStatus, store, router]);

  if (managerApprovalStatus === 'approved') {
    return <PageLoading />;
  }

  const rejected = managerApprovalStatus === 'rejected';
  const reason = profile?.rejectionReason;

  const handleCheck = async () => {
    setChecking(true);
    try {
      await refetchProfile();
      toast.success('Status refreshed');
    } catch {
      toast.error('Could not refresh your status. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-3xl border border-border/80 bg-card p-6 text-center shadow-sm sm:p-8">
        <span
          className={cn(
            'mx-auto flex size-14 items-center justify-center rounded-2xl',
            rejected ? 'bg-destructive/10 text-destructive' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
          )}
        >
          {rejected ? <ShieldX className="size-7" aria-hidden="true" /> : <Clock3 className="size-7" aria-hidden="true" />}
        </span>

        <span
          className={cn(
            'mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide',
            rejected ? 'bg-destructive/10 text-destructive' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
          )}
        >
          {rejected ? 'Application rejected' : 'Application pending'}
        </span>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {rejected ? 'Your manager application was not approved' : 'Your manager application is under review'}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {rejected
            ? 'An admin reviewed your application and did not approve it at this time. If you think this is a mistake, contact support with your account email.'
            : 'Your application is waiting for admin approval. You will be able to set up your store and start selling as soon as it is approved.'}
        </p>

        {rejected && (
          <div className="mx-auto mt-5 max-w-md rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-left">
            <p className="text-xs font-bold uppercase tracking-wide text-destructive">Reason from admin</p>
            <p className="mt-1 text-sm text-foreground">{reason?.trim() || 'No reason was provided.'}</p>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button type="button" onClick={handleCheck} disabled={checking} className="h-11 rounded-xl px-6">
            <RefreshCw className={cn('size-4', checking && 'animate-spin')} aria-hidden="true" />
            {checking ? 'Checking…' : 'Check Status Again'}
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-xl px-6">
            <a href="mailto:support@greenbasket.com">
              <Mail className="size-4" aria-hidden="true" />
              Contact support
            </a>
          </Button>
        </div>
      </div>

      <ol className="mt-6 grid gap-3 sm:grid-cols-3">
        {STEPS.map((step, index) => {
          const done = rejected ? index === 0 : index === 0;
          const active = !rejected && index === 1;
          return (
            <li key={step.title} className="rounded-2xl border border-border/80 bg-card p-4 shadow-sm">
              <span
                className={cn(
                  'flex size-8 items-center justify-center rounded-xl text-xs font-bold',
                  done
                    ? 'bg-primary text-primary-foreground'
                    : active
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-muted text-muted-foreground'
                )}
              >
                {done ? <CheckCircle2 className="size-4" aria-hidden="true" /> : index + 1}
              </span>
              <h2 className="mt-3 text-sm font-semibold text-foreground">{step.title}</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
