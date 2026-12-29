'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, ImagePlus, Loader2, Store as StoreIcon, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError, getApiErrorStatus } from '@/lib/axiosInstance';
import { validateImageFile } from '@/lib/imageUpload';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/hooks/useAuth';
import PageHeader from '@/components/dashboard/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ProductImage from '@/components/common/ProductImage';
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
});

type FormValues = z.infer<typeof schema>;

export default function StoreSetupPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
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
    <StoreSetupForm
      key={store?._id ?? 'new-store'}
      store={store}
      rejected={rejected}
      onSaved={async () => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.myStore });
        await refetchProfile();
        router.replace('/dashboard/manager');
      }}
    />
  );
}

function StoreSetupForm({
  store,
  rejected,
  onSaved,
}: {
  store: Store | null;
  rejected: boolean;
  onSaved: () => Promise<void>;
}) {
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: store?.name ?? '',
      description: store?.description ?? '',
      address: store?.address ?? '',
      phone: store?.phone ?? '',
    },
  });

  const clearCover = () => {
    setCoverFile(null);
    setCoverPreview(null);
    setRemoveCover(false);
    setCoverError(null);
    if (coverInputRef.current) coverInputRef.current.value = '';
  };

  const handleCoverChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) {
      setCoverError(problem);
      toast.error(problem);
      event.target.value = '';
      return;
    }
    setCoverError(null);
    setRemoveCover(false);
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleRemoveCover = () => {
    clearCover();
    setRemoveCover(true);
  };

  const shownCover = coverPreview ?? (removeCover ? '' : (store?.coverImage ?? ''));

  const onSubmit = async (values: FormValues) => {
    const form = new FormData();
    form.append('name', values.name.trim());
    form.append('description', values.description.trim());
    form.append('address', values.address.trim());
    form.append('phone', values.phone.trim());
    if (coverFile) form.append('image', coverFile);
    else if (removeCover) form.append('coverImage', '');

    try {
      if (rejected) {
        await api.patch<ApiEnvelope<Store>>('/stores/my-store', form);
        toast.success('Store resubmitted for approval');
      } else {
        await api.post<ApiEnvelope<Store>>('/stores/my-store', form);
        toast.success('Store submitted for approval');
      }
      await onSaved();
    } catch (error) {
      toast.error(getApiError(error, 'Could not save your store. Please try again.'));
    }
  };

  const busy = isSubmitting;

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
            <Label htmlFor="store-cover">Cover image (optional)</Label>
            <input
              ref={coverInputRef}
              id="store-cover"
              type="file"
              accept="image/*"
              onChange={handleCoverChange}
              disabled={busy}
              className="sr-only"
            />
            <div className="overflow-hidden rounded-xl border border-border/80 bg-muted/40">
              {shownCover ? (
                <div className="relative h-36 w-full">
                  <ProductImage
                    src={shownCover}
                    alt="Store cover preview"
                    sizes="(max-width: 768px) 100vw, 640px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={busy}
                  className="flex h-36 w-full flex-col items-center justify-center gap-1 border-2 border-dashed border-transparent text-center transition-colors hover:border-primary/40 hover:bg-secondary/40"
                >
                  <ImagePlus className="size-7 text-muted-foreground" aria-hidden="true" />
                  <span className="text-sm font-semibold text-foreground">Upload cover image</span>
                  <span className="text-[11px] text-muted-foreground">JPG, PNG or WebP · up to 5 MB</span>
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => coverInputRef.current?.click()}
                className="h-9 rounded-lg"
              >
                <Upload className="size-3.5" aria-hidden="true" />
                {shownCover ? 'Change cover' : 'Choose image'}
              </Button>
              {shownCover && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={handleRemoveCover}
                  className="h-9 rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Remove
                </Button>
              )}
              <span className="text-xs text-muted-foreground">
                {coverFile ? `Selected: ${coverFile.name}` : 'Optional. Leave empty to use the default cover.'}
              </span>
            </div>
            {coverError && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {coverError}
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
