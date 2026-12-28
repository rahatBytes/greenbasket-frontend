'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, BadgePercent, Loader2, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT, formatDateTime } from '@/lib/format';
import PageHeader from '@/components/dashboard/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ProductImage from '@/components/common/ProductImage';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { AdminOffer, ApiEnvelope, Product } from '@/types/api';
import { cn } from '@/lib/utils';

const MAX_PRODUCTS = 6;

const schema = z
  .object({
    title: z.string().trim().min(2, 'Title must be at least 2 characters').max(80, 'Title is too long'),
    description: z.string().trim().max(300, 'Description is too long').optional(),
    badgeText: z.string().trim().max(60, 'Badge text is too long').optional(),
    startsAt: z.string().min(1, 'Start time is required'),
    endsAt: z.string().min(1, 'End time is required'),
    productIds: z
      .array(z.string())
      .min(1, 'Select at least one product')
      .max(MAX_PRODUCTS, `Select up to ${MAX_PRODUCTS} products`),
  })
  .refine((data) => new Date(data.endsAt).getTime() > new Date(data.startsAt).getTime(), {
    path: ['endsAt'],
    message: 'End time must be after start time',
  });

type FormValues = z.infer<typeof schema>;

const pad = (value: number) => String(value).padStart(2, '0');

function toLocalInput(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const STATUS_META: Record<AdminOffer['status'] | 'none', { label: string; className: string }> = {
  active: { label: 'Active', className: 'bg-primary/10 text-primary border-primary/20' },
  upcoming: {
    label: 'Starts soon',
    className: 'bg-amber-500/15 text-amber-700 border-amber-500/25 dark:text-amber-300',
  },
  ended: { label: 'Ended', className: 'bg-destructive/10 text-destructive border-destructive/25' },
  none: { label: 'No offer', className: 'bg-muted text-muted-foreground border-border' },
};

export default function AdminOffersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);

  const offerQuery = useQuery({
    queryKey: queryKeys.offerAdmin,
    queryFn: async () => (await api.get<ApiEnvelope<AdminOffer | null>>('/offers/admin/current')).data.data,
  });

  const eligibleQuery = useQuery({
    queryKey: queryKeys.offerEligibleProducts,
    queryFn: async () => (await api.get<ApiEnvelope<Product[]>>('/offers/admin/eligible-products')).data.data,
  });

  const eligibleProducts = useMemo(() => eligibleQuery.data ?? [], [eligibleQuery.data]);
  const eligibleIds = useMemo(
    () => new Set(eligibleProducts.map((product) => product._id)),
    [eligibleProducts]
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      title: '',
      description: '',
      badgeText: '',
      startsAt: toLocalInput(new Date()),
      endsAt: toLocalInput(new Date(Date.now() + 86_400_000)),
      productIds: [],
    },
  });

  useEffect(() => {
    if (offerQuery.isLoading) return;
    const offer = offerQuery.data;
    if (offer) {
      reset({
        title: offer.title,
        description: offer.description ?? '',
        badgeText: offer.badgeText ?? '',
        startsAt: toLocalInput(offer.startsAt),
        endsAt: toLocalInput(offer.endsAt),
        productIds: offer.productIds,
      });
      return;
    }
    reset({
      title: '',
      description: '',
      badgeText: '',
      startsAt: toLocalInput(new Date()),
      endsAt: toLocalInput(new Date(Date.now() + 86_400_000)),
      productIds: [],
    });
  }, [offerQuery.data, offerQuery.isLoading, reset]);

  const invalidateOffers = () => {
    queryClient.invalidateQueries({ queryKey: ['offers'] });
    queryClient.invalidateQueries({ queryKey: queryKeys.products });
    queryClient.invalidateQueries({ queryKey: queryKeys.featured });
  };

  const saveMutation = useMutation({
    mutationFn: async (values: FormValues) =>
      (
        await api.put<ApiEnvelope<AdminOffer>>('/offers/admin/current', {
          title: values.title.trim(),
          description: values.description?.trim() || undefined,
          badgeText: values.badgeText?.trim() || undefined,
          startsAt: fromLocalInput(values.startsAt),
          endsAt: fromLocalInput(values.endsAt),
          productIds: values.productIds.filter((id) => eligibleIds.has(id)),
        })
      ).data.data,
    onSuccess: () => {
      toast.success('Offer saved');
      invalidateOffers();
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not save the offer'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () =>
      (await api.delete<ApiEnvelope<{ _id: string }>>('/offers/admin/current')).data.data,
    onSuccess: () => {
      toast.success('Offer deleted');
      setDeleteOpen(false);
      invalidateOffers();
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not delete the offer'));
    },
  });

  const selectedIds = watch('productIds') ?? [];
  const unavailableSelected = selectedIds.filter((id) => !eligibleIds.has(id));

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return eligibleProducts;
    return eligibleProducts.filter((product) =>
      `${product.name} ${product.storeName} ${product.category}`.toLowerCase().includes(term)
    );
  }, [eligibleProducts, search]);

  const toggleProduct = (id: string) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((value) => value !== id)
      : selectedIds.length >= MAX_PRODUCTS
        ? selectedIds
        : [...selectedIds, id];
    setValue('productIds', next, { shouldValidate: true, shouldDirty: true });
  };

  const onSubmit = (values: FormValues) => {
    const productIds = values.productIds.filter((id) => eligibleIds.has(id));
    if (productIds.length === 0) {
      setError('productIds', { message: 'Select at least one discounted product' });
      return;
    }
    saveMutation.mutate({ ...values, productIds });
  };

  const savedOffer = offerQuery.data ?? null;
  const statusMeta = STATUS_META[savedOffer ? savedOffer.status : 'none'];

  return (
    <div>
      <PageHeader
        title="Offers"
        description="Create a limited-time Special Offer for any occasion. Set the start and end time and choose which discounted products appear."
      />

      {offerQuery.isLoading ? (
        <div className="space-y-4" aria-hidden="true">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      ) : offerQuery.isError ? (
        <EmptyState
          icon={BadgePercent}
          title="Could not load the offer"
          description="Please check your connection and try again."
          action={
            <Button type="button" onClick={() => void offerQuery.refetch()} className="rounded-xl">
              Try again
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-sm">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-foreground">
                <BadgePercent className="size-4 text-primary" aria-hidden="true" />
                {savedOffer ? savedOffer.title : 'No offer is set right now'}
                <span
                  className={cn(
                    'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                    statusMeta.className
                  )}
                >
                  {statusMeta.label}
                </span>
              </p>
              {savedOffer && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatDateTime(savedOffer.startsAt)} → {formatDateTime(savedOffer.endsAt)}
                </p>
              )}
            </div>
            <p className="max-w-md text-xs text-muted-foreground">
              {savedOffer?.status === 'ended'
                ? 'Ended-offer products are blocked from buying and AI cart adds until you extend or edit this offer.'
                : savedOffer
                  ? 'Saving replaces the current offer. Products stay buyable while the offer is live.'
                  : 'Saving creates the offer shown on the home page.'}
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold text-foreground">Offer details</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="offer-title">Occasion / title</Label>
                  <Input
                    id="offer-title"
                    placeholder="e.g. Eid Special, New Year Deals"
                    aria-invalid={Boolean(errors.title)}
                    className="h-11 rounded-xl border-border/80 bg-background"
                    {...register('title')}
                  />
                  {errors.title && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {errors.title.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="offer-badge">Discount badge text (optional)</Label>
                  <Input
                    id="offer-badge"
                    maxLength={60}
                    placeholder="e.g. Up to 50% off"
                    aria-invalid={Boolean(errors.badgeText)}
                    aria-describedby="offer-badge-hint"
                    className="h-11 rounded-xl border-border/80 bg-background"
                    {...register('badgeText')}
                  />
                  <p id="offer-badge-hint" className="text-xs text-muted-foreground">
                    Shown on the home promo card under the title. Leave empty to auto-calculate from the
                    selected products&apos; discounts.
                  </p>
                  {errors.badgeText && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {errors.badgeText.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="offer-description">Short description (optional)</Label>
                  <Textarea
                    id="offer-description"
                    rows={2}
                    maxLength={300}
                    placeholder="Shown on the promo card under the title."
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

                <div className="space-y-1.5">
                  <Label htmlFor="offer-starts">Starts at</Label>
                  <Input
                    id="offer-starts"
                    type="datetime-local"
                    aria-invalid={Boolean(errors.startsAt)}
                    className="h-11 rounded-xl border-border/80 bg-background"
                    {...register('startsAt')}
                  />
                  {errors.startsAt && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {errors.startsAt.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="offer-ends">Ends at</Label>
                  <Input
                    id="offer-ends"
                    type="datetime-local"
                    aria-invalid={Boolean(errors.endsAt)}
                    className="h-11 rounded-xl border-border/80 bg-background"
                    {...register('endsAt')}
                  />
                  {errors.endsAt && (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {errors.endsAt.message}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-foreground">Offer products</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Choose up to {MAX_PRODUCTS} discounted products. Prices come from each store manager&apos;s
                    discount.
                  </p>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold text-primary">
                  {selectedIds.length}/{MAX_PRODUCTS} selected
                </span>
              </div>

              <div className="relative mt-4">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search product, store or category…"
                  aria-label="Search discounted products"
                  className="h-10 rounded-xl border-border/80 bg-background pl-9 pr-8 text-sm"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {errors.productIds && (
                <p role="alert" className="mt-2 text-xs font-medium text-destructive">
                  {errors.productIds.message}
                </p>
              )}

              {unavailableSelected.length > 0 && (
                <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {unavailableSelected.length} selected product
                  {unavailableSelected.length === 1 ? ' no longer has' : 's no longer have'} a manager discount or{' '}
                  {unavailableSelected.length === 1 ? 'is' : 'are'} unavailable. They will be removed when you save.
                </p>
              )}

              {eligibleQuery.isLoading ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2" aria-hidden="true">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <Skeleton key={index} className="h-[74px] w-full rounded-xl" />
                  ))}
                </div>
              ) : eligibleQuery.isError ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">
                  Could not load discounted products.
                  <Button type="button" variant="outline" size="sm" onClick={() => void eligibleQuery.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : eligibleProducts.length === 0 ? (
                <p className="mt-4 rounded-xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
                  No discounted products yet. Managers need to add a discount to a product first.
                </p>
              ) : filteredProducts.length === 0 ? (
                <p className="mt-4 rounded-xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
                  No discounted products match &quot;{search}&quot;.
                </p>
              ) : (
                <div className="mt-4 grid max-h-[420px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filteredProducts.map((product) => {
                    const checked = selectedIds.includes(product._id);
                    const full = !checked && selectedIds.length >= MAX_PRODUCTS;
                    return (
                      <label
                        key={product._id}
                        className={cn(
                          'flex items-center gap-3 rounded-xl border p-3 transition-colors',
                          checked
                            ? 'border-primary bg-secondary/50'
                            : 'border-border/80 bg-background hover:border-primary/40',
                          full ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                        )}
                      >
                        <input
                          type="checkbox"
                          className="size-4 shrink-0 accent-primary"
                          checked={checked}
                          disabled={full}
                          onChange={() => toggleProduct(product._id)}
                        />
                        <span className="relative block size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                          <ProductImage
                            src={product.image}
                            alt={product.name}
                            sizes="48px"
                            className="object-cover"
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-foreground">
                            {product.name}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {product.storeName} · {product.unit}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-sm font-bold text-primary">
                            {formatBDT(product.unitPrice)}
                          </span>
                          <span className="block text-[11px] font-semibold text-[#f97316]">
                            {product.discountPercent}% off
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                size="lg"
                disabled={saveMutation.isPending}
                className="h-11 rounded-xl px-6 text-sm font-semibold"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <BadgePercent className="size-4" aria-hidden="true" />
                )}
                Save offer
              </Button>
              {savedOffer && (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setDeleteOpen(true)}
                  disabled={deleteMutation.isPending}
                  className="h-11 rounded-xl px-5 text-sm font-semibold text-destructive hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Delete offer
                </Button>
              )}
            </div>
          </form>

          <ConfirmDialog
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            title="Delete this offer?"
            description="The offer will be removed from the home page and its products will be buyable again at their normal discounted price."
            confirmLabel="Delete offer"
            destructive
            loading={deleteMutation.isPending}
            onConfirm={() => deleteMutation.mutate()}
          />
        </>
      )}
    </div>
  );
}
