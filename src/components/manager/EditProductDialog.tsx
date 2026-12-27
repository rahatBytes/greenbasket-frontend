'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Save, Upload } from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { CATEGORIES } from '@/lib/constants';
import { discountFromPrices, formatBDT } from '@/lib/format';
import {
  buildProductFormData,
  getPricePreview,
  productFormSchema,
  validateImageFile,
  type ProductFormValues,
} from '@/lib/productForm';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ApiEnvelope, Product } from '@/types/api';

type EditProductDialogProps = {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function EditProductDialog({ product, open, onOpenChange }: EditProductDialogProps) {
  const queryClient = useQueryClient();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      category: 'Vegetables',
      description: '',
      unit: '',
      regularPrice: '',
      discount: '0',
      stock: '',
    },
  });

  useEffect(() => {
    if (open && product) {
      setImageFile(null);
      setPreviewUrl(null);
      reset({
        name: product.name ?? '',
        category: (CATEGORIES as readonly string[]).includes(product.category)
          ? (product.category as ProductFormValues['category'])
          : 'Others',
        description: product.description ?? '',
        unit: product.unit ?? '',
        regularPrice: String(product.regularPrice ?? ''),
        discount: String(discountFromPrices(product.regularPrice, product.discountedPrice)),
        stock: String(product.stock ?? ''),
      });
    }
  }, [open, product, reset]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const regularPriceWatched = useWatch({ control, name: 'regularPrice' });
  const discountWatched = useWatch({ control, name: 'discount' });
  const preview = getPricePreview(regularPriceWatched ?? '', discountWatched ?? '');

  const mutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      if (!product) throw new Error('No product selected');
      const form = buildProductFormData(values);
      if (imageFile) form.append('image', imageFile);
      const response = await api.patch<ApiEnvelope<Product>>(`/products/${product._id}`, form);
      return response.data.data;
    },
    onSuccess: () => {
      toast.success('Product updated');
      queryClient.invalidateQueries({ queryKey: queryKeys.products });
      queryClient.invalidateQueries({ queryKey: queryKeys.analyticsManager });
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not update this product'));
    },
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) {
      toast.error(problem);
      event.target.value = '';
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const shownImage = previewUrl ?? product?.image ?? null;
  const busy = isSubmitting || mutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(next) => (!busy ? onOpenChange(next) : undefined)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit product</DialogTitle>
          <DialogDescription>Update product details, price, stock or image.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate className="space-y-4 py-1">
          <div className="flex items-center gap-3">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-border/80 bg-muted">
              {shownImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={shownImage} alt={product?.name ?? 'Product preview'} className="size-full object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-[11px] text-muted-foreground">No image</span>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <Label htmlFor="edit-product-image" className="text-xs">
                Product image <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="edit-product-image"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={busy}
                className="h-9 cursor-pointer rounded-lg border-border/80 bg-background text-xs file:mr-2 file:rounded-md file:border-0 file:bg-secondary file:px-2 file:py-1 file:text-xs file:font-semibold file:text-primary"
              />
              <p className="text-[11px] text-muted-foreground">
                {imageFile ? `Selected: ${imageFile.name}` : 'Leave empty to keep the current image.'}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-name">Product name</Label>
            <Input
              id="edit-name"
              aria-invalid={Boolean(errors.name)}
              className="h-10 rounded-xl border-border/80 bg-background"
              {...register('name')}
            />
            {errors.name && <p role="alert" className="text-xs font-medium text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-category">Category</Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="edit-category" className="h-10 w-full rounded-xl border-border/80 bg-background">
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
            <div className="space-y-1.5">
              <Label htmlFor="edit-unit">Unit</Label>
              <Input
                id="edit-unit"
                placeholder="e.g. 1 kg, 500 g, 1 L"
                aria-invalid={Boolean(errors.unit)}
                className="h-10 rounded-xl border-border/80 bg-background"
                {...register('unit')}
              />
              {errors.unit && <p role="alert" className="text-xs font-medium text-destructive">{errors.unit.message}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-description" className="text-xs font-medium text-muted-foreground">
              Description <span className="font-normal">(optional)</span>
            </Label>
            <Textarea
              id="edit-description"
              rows={3}
              aria-invalid={Boolean(errors.description)}
              className="rounded-xl border-border/80 bg-background"
              {...register('description')}
            />
            {errors.description && (
              <p role="alert" className="text-xs font-medium text-destructive">{errors.description.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-regular-price">Regular price (৳)</Label>
              <Input
                id="edit-regular-price"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                aria-invalid={Boolean(errors.regularPrice)}
                className="h-10 rounded-xl border-border/80 bg-background"
                {...register('regularPrice')}
              />
              {errors.regularPrice && (
                <p role="alert" className="text-xs font-medium text-destructive">{errors.regularPrice.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-discount">Discount (%)</Label>
              <Input
                id="edit-discount"
                type="number"
                inputMode="numeric"
                min={0}
                max={95}
                step="1"
                aria-invalid={Boolean(errors.discount)}
                className="h-10 rounded-xl border-border/80 bg-background"
                {...register('discount')}
              />
              {errors.discount && (
                <p role="alert" className="text-xs font-medium text-destructive">{errors.discount.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-stock">Stock</Label>
              <Input
                id="edit-stock"
                type="number"
                inputMode="numeric"
                min={0}
                step="1"
                aria-invalid={Boolean(errors.stock)}
                className="h-10 rounded-xl border-border/80 bg-background"
                {...register('stock')}
              />
              {errors.stock && <p role="alert" className="text-xs font-medium text-destructive">{errors.stock.message}</p>}
            </div>
          </div>

          {preview.validPrice && preview.finalPrice != null && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/15 bg-secondary/50 px-3.5 py-2.5 text-xs">
              <span className="text-muted-foreground">Customer pays</span>
              <span className="flex items-center gap-2">
                {preview.savings > 0 && (
                  <span className="text-muted-foreground line-through">{formatBDT(Number(regularPriceWatched))}</span>
                )}
                <span className="text-sm font-bold text-primary">{formatBDT(preview.finalPrice)}</span>
                {preview.savings > 0 && (
                  <span className="rounded-full bg-promo px-2 py-0.5 text-[10px] font-bold text-promo-foreground">
                    {preview.effectiveDiscount}% OFF
                  </span>
                )}
              </span>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy} className="rounded-xl">
              Cancel
            </Button>
            <Button type="submit" disabled={busy} className="rounded-xl">
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
              {busy ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
