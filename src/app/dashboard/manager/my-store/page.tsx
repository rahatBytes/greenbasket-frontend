'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertTriangle,
  Loader2,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  Plus,
  Save,
  Store as StoreIcon,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { LOW_STOCK_MAX } from '@/lib/constants';
import { formatBDT } from '@/lib/format';
import { useAuth } from '@/hooks/useAuth';
import PageHeader from '@/components/dashboard/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ProductImage from '@/components/common/ProductImage';
import Pagination from '@/components/common/Pagination';
import EditProductDialog from '@/components/manager/EditProductDialog';
import { DetailSkeleton, TableSkeleton } from '@/components/common/SkeletonLoader';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { ApiEnvelope, Meta, Product, Store } from '@/types/api';
import { cn } from '@/lib/utils';

const LIMIT = 12;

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
  coverImage: z
    .string()
    .trim()
    .refine((value) => value === '' || /^https?:\/\/.+/i.test(value), {
      message: 'Enter a valid image URL starting with http:// or https://',
    }),
});

type StoreFormValues = z.infer<typeof storeSchema>;

export default function MyStorePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { managerApprovalStatus, store, refetchProfile } = useAuth();
  const [page, setPage] = useState(1);
  const [storeDialogOpen, setStoreDialogOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const storeRef = store;
  const storeApproved = managerApprovalStatus === 'approved' && storeRef?.approvalStatus === 'approved';

  useEffect(() => {
    if (managerApprovalStatus !== 'approved') {
      router.replace('/dashboard/manager/pending-approval');
      return;
    }
    if (!storeRef) {
      router.replace('/dashboard/manager/store-setup');
      return;
    }
    if (storeRef.approvalStatus !== 'approved') {
      router.replace('/dashboard/manager');
    }
  }, [managerApprovalStatus, storeRef, router]);

  const storeQuery = useQuery({
    queryKey: queryKeys.myStore,
    queryFn: async () => (await api.get<ApiEnvelope<Store>>('/stores/my-store')).data.data,
    enabled: storeApproved,
  });

  const productsParams = { storeId: storeRef?._id, page, limit: LIMIT, sort: 'newest', scope: 'manager' };

  const productsQuery = useQuery({
    queryKey: queryKeys.productList(productsParams),
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<Product[]>>('/products', {
        params: { storeId: storeRef?._id, page, limit: LIMIT, sort: 'newest' },
      });
      return {
        items: response.data.data ?? [],
        meta: response.data.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 },
      };
    },
    enabled: storeApproved && Boolean(storeRef?._id),
  });

  const storeDetails = storeQuery.data ?? null;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<StoreFormValues>({
    resolver: zodResolver(storeSchema),
    defaultValues: { name: '', description: '', address: '', phone: '', coverImage: '' },
  });

  const openStoreDialog = () => {
    const current = storeDetails;
    reset({
      name: current?.name ?? '',
      description: current?.description ?? '',
      address: current?.address ?? '',
      phone: current?.phone ?? '',
      coverImage: current?.coverImage ?? '',
    });
    setStoreDialogOpen(true);
  };

  const updateStoreMutation = useMutation({
    mutationFn: async (values: StoreFormValues) =>
      (
        await api.patch<ApiEnvelope<Store>>('/stores/my-store', {
          name: values.name.trim(),
          description: values.description.trim(),
          address: values.address.trim(),
          phone: values.phone.trim(),
          coverImage: values.coverImage.trim(),
        })
      ).data.data,
    onSuccess: async () => {
      toast.success('Store updated');
      setStoreDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: queryKeys.myStore });
      await refetchProfile();
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not update your store'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (productId: string) =>
      (await api.delete<ApiEnvelope<Product>>(`/products/${productId}`)).data.data,
    onSuccess: () => {
      toast.success('Product deleted');
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.products });
      queryClient.invalidateQueries({ queryKey: queryKeys.analyticsManager });
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not delete this product'));
    },
  });

  if (!storeApproved) {
    return <DetailSkeleton />;
  }

  const products = productsQuery.data?.items ?? [];
  const meta: Meta = productsQuery.data?.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 };
  const shownStore = storeDetails;
  const storeBusy = isSubmitting || updateStoreMutation.isPending;

  return (
    <div>
      <PageHeader
        title="My Store"
        description="Manage your store information and the products you sell."
        action={
          <Button asChild className="h-10 rounded-xl">
            <Link href="/dashboard/manager/add-product">
              <Plus className="size-4" aria-hidden="true" />
              Add Product
            </Link>
          </Button>
        }
      />

      {storeQuery.isLoading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-muted" aria-hidden="true" />
      ) : storeQuery.isError || !shownStore ? (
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
      ) : (
        <section className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
          <div className="relative h-36 bg-linear-to-br from-primary via-primary to-[#15803d] sm:h-44">
            {shownStore.coverImage ? (
              <ProductImage
                src={shownStore.coverImage}
                alt={`${shownStore.name} cover`}
                sizes="(max-width: 1024px) 100vw, 900px"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center">
                <StoreIcon className="size-14 text-white/25" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-foreground">{shownStore.name}</h2>
                  <StatusBadge value={shownStore.approvalStatus} kind="store" />
                </div>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {shownStore.description?.trim() || 'No store description yet. Add one so customers know what you sell.'}
                </p>
              </div>
              <Button type="button" variant="outline" onClick={openStoreDialog} className="h-10 rounded-xl">
                <Pencil className="size-4" aria-hidden="true" />
                Edit Store
              </Button>
            </div>

            <dl className="mt-4 grid gap-3 border-t border-border/70 pt-4 text-sm sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-muted-foreground">Address</dt>
                  <dd className="font-medium text-foreground">{shownStore.address?.trim() || 'Not added'}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-muted-foreground">Phone</dt>
                  <dd className="font-medium text-foreground">{shownStore.phone?.trim() || 'Not added'}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <dt className="text-xs text-muted-foreground">Store status</dt>
                  <dd className="font-medium text-foreground">Live on GreenBasket</dd>
                </div>
              </div>
            </dl>
          </div>
        </section>
      )}

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Your Products</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {productsQuery.isLoading ? 'Loading products…' : `${meta.total} ${meta.total === 1 ? 'product' : 'products'} in your store`}
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="rounded-lg">
            <Link href="/dashboard/manager/add-product">
              <Plus className="size-3.5" aria-hidden="true" />
              Add Product
            </Link>
          </Button>
        </div>

        {productsQuery.isLoading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : productsQuery.isError ? (
          <EmptyState
            icon={Package}
            title="Could not load your products"
            description="Please check your connection and try again."
            action={
              <Button type="button" onClick={() => void productsQuery.refetch()} className="rounded-xl">
                Try again
              </Button>
            }
          />
        ) : products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products yet"
            description="Add your first product so customers can find it on the storefront."
            action={
              <Button asChild className="rounded-xl">
                <Link href="/dashboard/manager/add-product">
                  <Plus className="size-4" aria-hidden="true" />
                  Add Product
                </Link>
              </Button>
            }
          />
        ) : (
          <>
            <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((product) => {
                      const lowStock = product.stock > 0 && product.stock <= LOW_STOCK_MAX;
                      return (
                        <TableRow key={product._id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                                <ProductImage src={product.image} alt={product.name} sizes="48px" className="object-cover" />
                              </div>
                              <div className="min-w-0">
                                <p className="max-w-[220px] truncate text-sm font-semibold text-foreground">{product.name}</p>
                                <p className="text-xs text-muted-foreground">{product.unit}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{product.category}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            <span className="text-sm font-semibold tabular-nums text-foreground">
                              {formatBDT(product.unitPrice)}
                            </span>
                            {product.discountPercent > 0 && (
                              <span className="ml-1.5 text-xs text-muted-foreground line-through">
                                {formatBDT(product.regularPrice)}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {product.stock === 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-destructive/25 bg-destructive/10 px-2.5 py-0.5 text-[11px] font-semibold text-destructive">
                                Out of stock
                              </span>
                            ) : lowStock ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                <AlertTriangle className="size-3" aria-hidden="true" />
                                {product.stock} left
                              </span>
                            ) : (
                              <span className="text-sm tabular-nums text-foreground">{product.stock}</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setEditProduct(product)}
                                className="rounded-lg"
                              >
                                <Pencil className="size-3.5" aria-hidden="true" />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => setDeleteTarget(product)}
                                className="rounded-lg"
                              >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                                Delete
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
            <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} className="mt-6" />
          </>
        )}
      </section>

      <Dialog open={storeDialogOpen} onOpenChange={(open) => (!storeBusy ? setStoreDialogOpen(open) : undefined)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit store</DialogTitle>
            <DialogDescription>Update your store details shown to customers.</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleSubmit((values) => updateStoreMutation.mutate(values))}
            noValidate
            className="space-y-4 py-1"
          >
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
              <Label htmlFor="my-store-cover">Cover image URL</Label>
              <Input
                id="my-store-cover"
                type="url"
                placeholder="https://example.com/store-cover.jpg"
                className="h-10 rounded-xl border-border/80 bg-background"
                {...register('coverImage')}
              />
              {errors.coverImage ? (
                <p role="alert" className="text-xs font-medium text-destructive">{errors.coverImage.message}</p>
              ) : (
                <p className="text-xs text-muted-foreground">Paste a direct image link. Leave empty to remove the cover.</p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStoreDialogOpen(false)}
                disabled={storeBusy}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={storeBusy} className="rounded-xl">
                {storeBusy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Save className="size-4" aria-hidden="true" />}
                {storeBusy ? 'Saving…' : 'Save changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <EditProductDialog
        product={editProduct}
        open={Boolean(editProduct)}
        onOpenChange={(open) => (!open ? setEditProduct(null) : undefined)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => (!open && !deleteMutation.isPending ? setDeleteTarget(null) : undefined)}
        title="Delete this product?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" will be removed from your store and the storefront. Existing orders keep their records.`
            : undefined
        }
        confirmLabel="Delete Product"
        cancelLabel="Keep Product"
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => (deleteTarget ? deleteMutation.mutate(deleteTarget._id) : undefined)}
      />
    </div>
  );
}
