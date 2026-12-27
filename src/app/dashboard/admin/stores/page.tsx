'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Clock3,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  Store as StoreIcon,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatDate } from '@/lib/format';
import PageHeader from '@/components/dashboard/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ProductImage from '@/components/common/ProductImage';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { ApiEnvelope, Meta, Store } from '@/types/api';

const LIMIT = 9;
type StatusTab = 'pending' | 'approved' | 'rejected' | 'all';

const TABS: { value: StatusTab; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];

export default function AdminStoresPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<StatusTab>('pending');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [rejectTarget, setRejectTarget] = useState<Store | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = searchInput.trim();
      setSearch((previous) => {
        if (previous !== trimmed) setPage(1);
        return trimmed;
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const params = {
    page,
    limit: LIMIT,
    ...(tab !== 'all' ? { status: tab } : {}),
    ...(search ? { search } : {}),
  };

  const storesQuery = useQuery({
    queryKey: queryKeys.adminStores(params),
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<Store[]>>('/stores/admin', { params });
      const meta: Meta = response.data.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 };
      return { items: response.data.data ?? [], meta };
    },
  });

  const approvalMutation = useMutation({
    mutationFn: async ({
      id,
      decision,
      reason,
    }: {
      id: string;
      decision: 'approved' | 'rejected';
      reason?: string;
    }) =>
      (
        await api.patch<ApiEnvelope<Store>>(`/stores/${id}/approval`, {
          decision,
          ...(reason ? { reason } : {}),
        })
      ).data.data,
    onSuccess: (_data, variables) => {
      toast.success(variables.decision === 'approved' ? 'Store approved' : 'Store rejected');
      setRejectTarget(null);
      setRejectReason('');
      setRejectError(null);
      queryClient.invalidateQueries({ queryKey: ['stores'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.analyticsAdmin });
      queryClient.invalidateQueries({ queryKey: queryKeys.products });
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not update this store'));
    },
  });

  const stores = storesQuery.data?.items ?? [];
  const meta = storesQuery.data?.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 };

  const handleTabChange = (value: string) => {
    setTab(value as StatusTab);
    setPage(1);
  };

  const openRejectDialog = (store: Store) => {
    setRejectTarget(store);
    setRejectReason('');
    setRejectError(null);
  };

  const confirmReject = () => {
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 3) {
      setRejectError('Please give a short reason (at least 3 characters).');
      return;
    }
    setRejectError(null);
    approvalMutation.mutate({ id: rejectTarget._id, decision: 'rejected', reason: rejectReason.trim() });
  };

  const revoking = rejectTarget?.approvalStatus === 'approved';
  const emptyTitle =
    tab === 'pending'
      ? 'No pending stores'
      : tab === 'approved'
        ? 'No approved stores yet'
        : tab === 'rejected'
          ? 'No rejected stores'
          : 'No stores found';

  return (
    <div>
      <PageHeader
        title="Stores"
        description="Review new stores and decide which ones go live on the storefront."
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onValueChange={handleTabChange}>
          <TabsList>
            {TABS.map((item) => (
              <TabsTrigger key={item.value} value={item.value}>
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search store name, address…"
            aria-label="Search stores"
            className="h-10 w-full rounded-xl border-border/80 bg-card pl-9 pr-8 text-sm"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {storesQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-2xl border border-border/80 bg-card">
              <Skeleton className="h-36 w-full rounded-none" />
              <div className="space-y-3 p-4">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3.5 w-56" />
                <Skeleton className="h-3.5 w-44" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : storesQuery.isError ? (
        <EmptyState
          icon={StoreIcon}
          title="Could not load stores"
          description="Please check your connection and try again."
          action={
            <Button type="button" onClick={() => void storesQuery.refetch()} className="rounded-xl">
              Try again
            </Button>
          }
        />
      ) : stores.length === 0 ? (
        <EmptyState
          icon={StoreIcon}
          title={emptyTitle}
          description={
            search
              ? `No stores match "${search}". Try a different search.`
              : tab === 'pending'
                ? 'New stores submitted by approved managers will show up here for review.'
                : 'Nothing to show in this list yet.'
          }
          action={
            search ? (
              <Button type="button" variant="outline" onClick={() => setSearchInput('')} className="rounded-xl">
                Clear search
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {stores.map((store) => {
              const approvingThis =
                approvalMutation.isPending &&
                approvalMutation.variables?.id === store._id &&
                approvalMutation.variables?.decision === 'approved';
              return (
                <article
                  key={store._id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm"
                >
                  <div className="relative h-36 shrink-0 bg-linear-to-br from-primary via-primary to-[#15803d]">
                    {store.coverImage ? (
                      <ProductImage
                        src={store.coverImage}
                        alt={`${store.name} cover`}
                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center">
                        <StoreIcon className="size-12 text-white/25" aria-hidden="true" />
                      </div>
                    )}
                    <span className="absolute left-3 top-3">
                      <StatusBadge value={store.approvalStatus} kind="store" />
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="text-base font-bold tracking-tight text-foreground">{store.name}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {store.manager ? `${store.manager.name} · ${store.manager.email}` : 'No manager linked'}
                      </span>
                    </p>
                    {store.description && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {store.description}
                      </p>
                    )}

                    <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                      <li className="flex items-start gap-1.5">
                        <Phone className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        <span>{store.phone?.trim() || 'No phone added'}</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        <span className="line-clamp-2">{store.address?.trim() || 'No address added'}</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <Clock3 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        <span>Submitted {formatDate(store.createdAt)}</span>
                      </li>
                    </ul>

                    {store.approvalStatus === 'rejected' && store.rejectionReason && (
                      <div className="mt-3 rounded-xl border border-destructive/25 bg-destructive/5 p-2.5 text-xs">
                        <p className="font-bold text-destructive">Rejection reason</p>
                        <p className="mt-0.5 text-muted-foreground">{store.rejectionReason}</p>
                      </div>
                    )}

                    {store.approvalStatus !== 'rejected' && (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-border/70 pt-3">
                        {store.approvalStatus === 'pending' && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={approvalMutation.isPending && approvalMutation.variables?.id === store._id}
                            onClick={() =>
                              approvalMutation.mutate({ id: store._id, decision: 'approved' })
                            }
                            className="h-9 flex-1 rounded-lg bg-primary text-primary-foreground"
                          >
                            {approvingThis ? (
                              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <Check className="size-3.5" aria-hidden="true" />
                            )}
                            Approve
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={approvalMutation.isPending && approvalMutation.variables?.id === store._id}
                          onClick={() => openRejectDialog(store)}
                          className="h-9 flex-1 rounded-lg"
                        >
                          <X className="size-3.5" aria-hidden="true" />
                          {store.approvalStatus === 'approved' ? 'Revoke Approval' : 'Reject'}
                        </Button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-muted-foreground">
              {meta.total} {meta.total === 1 ? 'store' : 'stores'}
            </p>
            <Pagination page={page} totalPages={meta.totalPages} onPageChange={setPage} />
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open && !approvalMutation.isPending) {
            setRejectTarget(null);
            setRejectReason('');
            setRejectError(null);
          }
        }}
        title={revoking ? 'Revoke this store approval?' : 'Reject this store?'}
        description={
          rejectTarget
            ? revoking
              ? `${rejectTarget.name} will be taken off the storefront and the manager will see your reason on their dashboard.`
              : `${rejectTarget.name} will be marked as rejected. The manager will see your reason and can edit and resubmit the store.`
            : undefined
        }
        confirmLabel={revoking ? 'Revoke Approval' : 'Reject Store'}
        cancelLabel="Cancel"
        destructive
        loading={approvalMutation.isPending}
        onConfirm={confirmReject}
      >
        <div className="space-y-1.5">
          <Label htmlFor="store-reject-reason" className="text-xs font-medium text-muted-foreground">
            Reason (required)
          </Label>
          <Textarea
            id="store-reject-reason"
            value={rejectReason}
            onChange={(event) => {
              setRejectReason(event.target.value);
              if (rejectError) setRejectError(null);
            }}
            maxLength={300}
            rows={3}
            placeholder="e.g. Store address could not be verified. Add a full street address."
            disabled={approvalMutation.isPending}
            aria-invalid={Boolean(rejectError)}
            className="rounded-xl border-border/80 bg-background"
          />
          {rejectError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {rejectError}
            </p>
          )}
        </div>
      </ConfirmDialog>
    </div>
  );
}
