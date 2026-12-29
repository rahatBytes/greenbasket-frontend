'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ImagePlus, Loader2, Save, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { validateImageFile } from '@/lib/imageUpload';
import ProductImage from '@/components/common/ProductImage';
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
import type { ApiEnvelope, Store } from '@/types/api';

const storeSchema = z.object({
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

type StoreFormValues = z.infer<typeof storeSchema>;

type StoreEditDialogProps = {
  open: boolean;
  store: Store;
  onOpenChange: (open: boolean) => void;
  onRefetchProfile: () => Promise<unknown>;
};

export default function StoreEditDialog({ open, store, onOpenChange, onRefetchProfile }: StoreEditDialogProps) {
  if (!open) return null;
  return <StoreEditForm store={store} onClose={() => onOpenChange(false)} onRefetchProfile={onRefetchProfile} />;
}

function StoreEditForm({
  store,
  onClose,
  onRefetchProfile,
}: {
  store: Store;
  onClose: () => void;
  onRefetchProfile: () => Promise<unknown>;
}) {
  const queryClient = useQueryClient();
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<StoreFormValues>({
    resolver: zodResolver(storeSchema),
    defaultValues: {
      name: store.name ?? '',
      description: store.description ?? '',
      address: store.address ?? '',
      phone: store.phone ?? '',
    },
  });

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  const mutation = useMutation({
    mutationFn: async (values: StoreFormValues) => {
      const form = new FormData();
      form.append('name', values.name.trim());
      form.append('description', values.description.trim());
      form.append('address', values.address.trim());
      form.append('phone', values.phone.trim());
      if (coverFile) form.append('image', coverFile);
      else if (removeCover) form.append('coverImage', '');
      return (await api.patch<ApiEnvelope<Store>>('/stores/my-store', form)).data.data;
    },
    onSuccess: async () => {
      toast.success('Store updated');
      onClose();
      queryClient.invalidateQueries({ queryKey: queryKeys.myStore });
      await onRefetchProfile();
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not update your store'));
    },
  });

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
    setCoverFile(null);
    setCoverPreview(null);
    setRemoveCover(true);
    setCoverError(null);
    if (coverInputRef.current) coverInputRef.current.value = '';
  };

  const dialogCover = coverPreview ?? (removeCover ? '' : (store.coverImage ?? ''));
  const busy = isSubmitting || mutation.isPending;

  return (
    <Dialog open onOpenChange={(next) => (!busy ? (next ? undefined : onClose()) : undefined)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit store</DialogTitle>
          <DialogDescription>Update your store details shown to customers.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="my-store-name">Store name</Label>
            <Input
              id="my-store-name"
              aria-invalid={Boolean(errors.name)}
              className="h-10 rounded-xl border-border/80 bg-background"
              {...register('name')}
            />
            {errors.name && <p role="alert" className="text-xs font-medium text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="my-store-description">Description</Label>
            <Textarea
              id="my-store-description"
              rows={3}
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
              <Label htmlFor="my-store-address">Address</Label>
              <Input
                id="my-store-address"
                className="h-10 rounded-xl border-border/80 bg-background"
                {...register('address')}
              />
              {errors.address && <p role="alert" className="text-xs font-medium text-destructive">{errors.address.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="my-store-phone">Phone</Label>
              <Input
                id="my-store-phone"
                type="tel"
                className="h-10 rounded-xl border-border/80 bg-background"
                {...register('phone')}
              />
              {errors.phone && <p role="alert" className="text-xs font-medium text-destructive">{errors.phone.message}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="my-store-cover">Cover image</Label>
            <input
              ref={coverInputRef}
              id="my-store-cover"
              type="file"
              accept="image/*"
              onChange={handleCoverChange}
              disabled={busy}
              className="sr-only"
            />
            <div className="overflow-hidden rounded-xl border border-border/80 bg-muted/40">
              {dialogCover ? (
                <div className="relative h-32 w-full">
                  <ProductImage
                    src={dialogCover}
                    alt="Store cover preview"
                    sizes="(max-width: 640px) 100vw, 512px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={busy}
                  className="flex h-32 w-full flex-col items-center justify-center gap-1 border-2 border-dashed border-transparent text-center transition-colors hover:border-primary/40 hover:bg-secondary/40"
                >
                  <ImagePlus className="size-6 text-muted-foreground" aria-hidden="true" />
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
                {dialogCover ? 'Change cover' : 'Choose image'}
              </Button>
              {dialogCover && (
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
            </div>
            {coverError ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {coverError}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {coverFile
                  ? `Selected: ${coverFile.name} — save changes to upload it.`
                  : 'Upload a cover image customers see on your store. Leave empty to use the default cover.'}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy} className="rounded-xl">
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
