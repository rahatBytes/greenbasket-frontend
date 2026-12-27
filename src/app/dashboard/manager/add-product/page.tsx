'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ImagePlus,
  Loader2,
  PackagePlus,
  ShieldAlert,
  Store as StoreIcon,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { CATEGORIES } from '@/lib/constants';
import { formatBDT } from '@/lib/format';
import {
  EMPTY_PRODUCT_FORM,
  buildProductFormData,
  getPricePreview,
  productFormSchema,
  validateImageFile,
  type ProductFormValues,
} from '@/lib/productForm';
import { useAuth } from '@/hooks/useAuth';
import PageHeader from '@/components/dashboard/PageHeader';
import { DetailSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ApiEnvelope, Product } from '@/types/api';

export default function AddProductPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { managerApprovalStatus, store } = useAuth();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  const storeApproved = managerApprovalStatus === 'approved' && store?.approvalStatus === 'approved';

  useEffect(() => {
    if (managerApprovalStatus !== 'approved') {
      router.replace('/dashboard/manager/pending-approval');
      return;
    }
    if (!store) {
      router.replace('/dashboard/manager/store-setup');
    }
  }, [managerApprovalStatus, store, router]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: EMPTY_PRODUCT_FORM,
  });

  const regularPriceWatched = useWatch({ control, name: 'regularPrice' });
  const discountWatched = useWatch({ control, name: 'discount' });
  const preview = getPricePreview(regularPriceWatched ?? '', discountWatched ?? '');

  const mutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      if (!imageFile) throw new Error('Product image is required');
      const form = buildProductFormData(values);
      form.append('image', imageFile);
      const response = await api.post<ApiEnvelope<Product>>('/products', form);
      return response.data.data;
    },
    onSuccess: (product) => {
      toast.success(`${product.name} added to your store`);
      queryClient.invalidateQueries({ queryKey: queryKeys.products });
      queryClient.invalidateQueries({ queryKey: queryKeys.analyticsManager });
      reset(EMPTY_PRODUCT_FORM);
      router.push('/dashboard/manager/my-store');
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not add this product'));
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) {
      setImageError(problem);
      toast.error(problem);
      event.target.value = '';
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setImageError(null);
  };

  const removeImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl(null);
    const input = document.getElementById('product-image') as HTMLInputElement | null;
    if (input) input.value = '';
  };

  const onSubmit = (values: ProductFormValues) => {
    if (!imageFile) {
      setImageError('Product image is required');
      toast.error('Please choose a product image');
      return;
    }
    mutation.mutate(values);
  };

  if (managerApprovalStatus !== 'approved' || !store) {
    return <DetailSkeleton />;
  }

  if (!storeApproved) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Add Product" description="Add a new product to your store." />
        <div className="rounded-3xl border border-border/80 bg-card p-6 text-center shadow-sm sm:p-8">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
            <ShieldAlert className="size-7" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-foreground">Your store must be approved first</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {store.approvalStatus === 'rejected'
              ? 'Your store was not approved. Edit and resubmit your store details to add products.'
              : 'Your store is waiting for admin approval. You can add products as soon as it is approved.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button asChild className="h-11 rounded-xl px-6">
              <Link href="/dashboard/manager">
                <StoreIcon className="size-4" aria-hidden="true" />
                Go to overview
              </Link>
            </Button>
            {store.approvalStatus === 'rejected' && (
              <Button asChild variant="outline" className="h-11 rounded-xl px-6">
                <Link href="/dashboard/manager/store-setup">Edit store</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const busy = isSubmitting || mutation.isPending;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Add Product"
        description="Fill in the details below. The product goes live on the storefront right away."
        action={
          <Button asChild variant="outline" className="h-10 rounded-xl">
            <Link href="/dashboard/manager/my-store">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to my store
            </Link>
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6"
      >
        <div className="grid gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
          <div>
            <Label htmlFor="product-image">Product image</Label>
            <div className="mt-1.5">
              {previewUrl ? (
                <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-border/80 bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt="Selected product preview" className="size-full object-cover" />
                  <button
                    type="button"
                    onClick={removeImage}
                    disabled={busy}
                    aria-label="Remove selected image"
                    className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-lg bg-background/90 text-destructive shadow-sm transition-colors hover:bg-destructive hover:text-white"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="product-image"
                  className="flex aspect-square w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-muted/40 px-4 text-center transition-colors hover:border-primary/50 hover:bg-secondary/50"
                >
                  <ImagePlus className="size-8 text-muted-foreground" aria-hidden="true" />
                  <span className="mt-2 text-sm font-semibold text-foreground">Upload image</span>
                  <span className="mt-0.5 text-[11px] text-muted-foreground">JPG, PNG or WebP · up to 5 MB</span>
                </label>
              )}
              <Input
                id="product-image"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={busy}
                aria-invalid={Boolean(imageError)}
                className="mt-2 h-9 cursor-pointer rounded-lg border-border/80 bg-background text-xs file:mr-2 file:rounded-md file:border-0 file:bg-secondary file:px-2 file:py-1 file:text-xs file:font-semibold file:text-primary"
              />
              {imageError && (
                <p role="alert" className="mt-1 text-xs font-medium text-destructive">
                  {imageError}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="product-store">Store name</Label>
                <Input
                  id="product-store"
                  value={store.name}
                  readOnly
                  aria-readonly="true"
                  className="h-10 cursor-not-allowed rounded-xl border-border/80 bg-muted/60 text-muted-foreground"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="product-category">Category</Label>
                <Controller
                  control={control}
                  name="category"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="product-category" className="h-10 w-full rounded-xl border-border/80 bg-background">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="product-name">Product name</Label>
              <Input
                id="product-name"
                placeholder="e.g. Organic Roma Tomatoes"
                aria-invalid={Boolean(errors.name)}
                className="h-10 rounded-xl border-border/80 bg-background"
                {...register('name')}
              />
              {errors.name && <p role="alert" className="text-xs font-medium text-destructive">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="product-description">
                Description <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id="product-description"
                rows={3}
                placeholder="Freshness, origin, how to use it…"
                aria-invalid={Boolean(errors.description)}
                className="rounded-xl border-border/80 bg-background"
                {...register('description')}
              />
              {errors.description && (
                <p role="alert" className="text-xs font-medium text-destructive">{errors.description.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="product-price">Regular price (৳)</Label>
                <Input
                  id="product-price"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  placeholder="e.g. 120"
                  aria-invalid={Boolean(errors.regularPrice)}
                  className="h-10 rounded-xl border-border/80 bg-background"
                  {...register('regularPrice')}
                />
                {errors.regularPrice && (
                  <p role="alert" className="text-xs font-medium text-destructive">{errors.regularPrice.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="product-unit">Unit</Label>
                <Input
                  id="product-unit"
                  placeholder="e.g. 1 kg, 500 g, 1 L, 12 pcs"
                  aria-invalid={Boolean(errors.unit)}
                  className="h-10 rounded-xl border-border/80 bg-background"
                  {...register('unit')}
                />
                {errors.unit && <p role="alert" className="text-xs font-medium text-destructive">{errors.unit.message}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="product-discount">Discount (%)</Label>
                <Input
                  id="product-discount"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={95}
                  step="1"
                  aria-invalid={Boolean(errors.discount)}
                  className="h-10 rounded-xl border-border/80 bg-background"
                  {...register('discount')}
                />
                {errors.discount ? (
                  <p role="alert" className="text-xs font-medium text-destructive">{errors.discount.message}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">Leave 0 for no discount.</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="product-stock">Stock quantity</Label>
                <Input
                  id="product-stock"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step="1"
                  placeholder="e.g. 50"
                  aria-invalid={Boolean(errors.stock)}
                  className="h-10 rounded-xl border-border/80 bg-background"
                  {...register('stock')}
                />
                {errors.stock && <p role="alert" className="text-xs font-medium text-destructive">{errors.stock.message}</p>}
              </div>
            </div>

            {preview.validPrice && preview.finalPrice != null && (
              <div className="rounded-xl border border-primary/15 bg-secondary/50 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Price preview — customer pays</span>
                  <span className="flex items-center gap-2">
                    {preview.savings > 0 && (
                      <span className="text-sm text-muted-foreground line-through">
                        {formatBDT(Number(regularPriceWatched))}
                      </span>
                    )}
                    <span className="text-lg font-extrabold tabular-nums text-primary">
                      {formatBDT(preview.finalPrice)}
                    </span>
                    {preview.savings > 0 && (
                      <span className="rounded-full bg-promo px-2 py-0.5 text-[10px] font-bold text-promo-foreground">
                        {preview.effectiveDiscount}% OFF
                      </span>
                    )}
                  </span>
                </div>
                {preview.savings > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Discounted price {formatBDT(preview.finalPrice)} · customer saves {formatBDT(preview.savings)} per unit.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-border/70 pt-5">
          <Button asChild type="button" variant="outline" disabled={busy} className="h-11 rounded-xl px-6">
            <Link href="/dashboard/manager/my-store">Cancel</Link>
          </Button>
          <Button type="submit" disabled={busy} className="h-11 rounded-xl px-6 text-sm font-semibold">
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <PackagePlus className="size-4" aria-hidden="true" />
            )}
            {busy ? 'Adding product…' : 'Add Product'}
          </Button>
        </div>
      </form>
    </div>
  );
}
