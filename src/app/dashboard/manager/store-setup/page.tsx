'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Loader2, Store as StoreIcon } from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError, getApiErrorStatus } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/hooks/useAuth';
import PageHeader from '@/components/dashboard/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import { DetailSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ApiEnvelope, Store } from '@/types/api';

const schema = z.object({
  name: z.string().trim().min(2, 'Store name must be at least 2 characters').max(120, 'Store name is too long'),
  description: z.string().trim().max(1000, 'Description is too long'),
  address: z.string().trim().max(300, 'Address is too long'),
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || /^[0-9+\-\s]{6,20}$/.test(value), {
      message: 'Use digits, spaces, + or - only (6–20 characters)',
    }),
  coverImage: z
    .string()
    .trim()
    .refine((value) => value === '' || /^https?:\/\/.+/i.test(value), {
      message: 'Enter a valid image URL starting with http:// or https://',
    })
    .refine((value) => value.length <= 1000, { message: 'URL is too long' }),
});

type FormValues = z.infer<typeof schema>;

export default function StoreSetupPage() {
  const router = useRouter();
  const { managerApprovalStatus, refetchProfile } = useAuth();

  const storeQuery = useQuery({
    queryKey: queryKeys.myStore,
    queryFn: async () => {
      try {
        return (await api.get<ApiEnvelope<Store>>('/stores/my-store')).data.data;
      } catch (error) {
        if (getApiErrorStatus(error) === 404) return null;
        throw error;
      }
    },
    enabled: managerApprovalStatus === 'approved',
    retry: false,
  });

  const store = storeQuery.data ?? null;
  const rejected = store?.approvalStatus === 'rejected';

  useEffect(() => {
    if (managerApprovalStatus !== 'approved') {
      router.replace('/dashboard/manager/pending-approval');
      return;
    }
    // Pending or approved stores can continue from the overview page.
    if (store && store.approvalStatus !== 'rejected') {
      router.replace('/dashboard/manager');
    }
  }, [managerApprovalStatus, store, router]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '', address: '', phone: '', coverImage: '' },
  });

  useEffect(() => {
    if (store && store.approvalStatus === 'rejected') {
      reset({
        name: store.name ?? '',
        description: store.description ?? '',
        address: store.address ?? '',
        phone: store.phone ?? '',
        coverImage: store.coverImage ?? '',
      });
    }
  }, [store, reset]);

  const onSubmit = async (values: FormValues) => {
    const payload = {
      name: values.name.trim(),
      description: values.description.trim(),
      address: values.address.trim(),
      phone: values.phone.trim(),
      coverImage: values.coverImage.trim(),
    };
    try {
      if (rejected) {
        await api.patch<ApiEnvelope<Store>>('/stores/my-store', payload);
        toast.success('Store resubmitted for approval');
      } else {
        await api.post<ApiEnvelope<Store>>('/stores/my-store', payload);
        toast.success('Store submitted for approval');
      }
      await refetchProfile();
      router.replace('/dashboard/manager');
    } catch (error) {
      toast.error(getApiError(error, 'Could not save your store. Please try again.'));
    }
  };

  if (managerApprovalStatus !== 'approved') {
    return <DetailSkeleton />;
  }

  if (storeQuery.isLoading) {
    return (
      <div className="mx-auto max-w-2xl">
        <DetailSkeleton />
      </div>
    );
  }

  if (storeQuery.isError) {
    return (
      <EmptyState
        icon={StoreIcon}
        title="Could not load your store"
        description="Please check your connection and try again."
        action={
          <Button type="button" onClick={() => void storeQuery.refetch()} className="rounded-xl">
            Try again
          </Button>
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={rejected ? 'Resubmit your store' : 'Set up your store'}
        description="Tell customers about your store. An admin reviews it before it goes live on the storefront."
      />

      {rejected && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 p-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-destructive">Your store was rejected</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {store?.rejectionReason?.trim() || 'No reason was provided.'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Update your details below and submit again. The store goes back to review once you resubmit.
            </p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="store-name">Store name</Label>
            <Input
              id="store-name"
              placeholder="e.g. Valley Fresh Farm"
              aria-invalid={Boolean(errors.name)}
              className="h-11 rounded-xl border-border/80 bg-background"
              {...register('name')}
            />
            {errors.name && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="store-description">Description</Label>
            <Textarea
              id="store-description"
              rows={4}
              placeholder="What does your store sell? Where do you source your products?"
              aria-invalid={Boolean(errors.description)}
              className="rounded-xl border-border/80 bg-background"
              {...register('description')}
            />
            {errors.description && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="store-address">Address</Label>
              <Input
                id="store-address"
                placeholder="Shop address or area"
                aria-invalid={Boolean(errors.address)}
                className="h-11 rounded-xl border-border/80 bg-background"
                {...register('address')}
              />
              {errors.address && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {errors.address.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="store-phone">Phone</Label>
              <Input
                id="store-phone"
                type="tel"
                inputMode="tel"
                placeholder="01XXXXXXXXX"
                aria-invalid={Boolean(errors.phone)}
                className="h-11 rounded-xl border-border/80 bg-background"
                {...register('phone')}
              />
              {errors.phone && (
                <p role="alert" className="text-xs font-medium text-destructive">
                  {errors.phone.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="store-cover">Cover image URL (optional)</Label>
            <Input
              id="store-cover"
              type="url"
              placeholder="https://example.com/store-cover.jpg"
              aria-invalid={Boolean(errors.coverImage)}
              className="h-11 rounded-xl border-border/80 bg-background"
              {...register('coverImage')}
            />
            {errors.coverImage ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.coverImage.message}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Paste a direct image link. Leave it empty to use the default cover.
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-5">
          <p className="max-w-xs text-xs text-muted-foreground">
            After you submit, an admin reviews your store. You can add products once it is approved.
          </p>
          <Button type="submit" disabled={isSubmitting} className="h-11 rounded-xl px-6 text-sm font-semibold">
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <StoreIcon className="size-4" aria-hidden="true" />
            )}
            {isSubmitting ? 'Submitting…' : rejected ? 'Resubmit Store' : 'Submit Store for Approval'}
          </Button>
        </div>
      </form>
    </div>
  );
}
