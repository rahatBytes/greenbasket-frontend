'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Loader2,
  Power,
  PowerOff,
  Search,
  UserCheck,
  UserCog,
  UserX,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatDate } from '@/lib/format';
import { getInitials } from '@/lib/utils';
import PageHeader from '@/components/dashboard/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { TableSkeleton } from '@/components/common/SkeletonLoader';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { ApiEnvelope, ManagerRow, Meta } from '@/types/api';

const LIMIT = 10;
type StatusTab = 'pending' | 'approved' | 'rejected' | 'all';

const TABS: { value: StatusTab; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];

export default function AdminManagersPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<StatusTab>('pending');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [rejectTarget, setRejectTarget] = useState<ManagerRow | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<ManagerRow | null>(null);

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

  const managersQuery = useQuery({
    queryKey: queryKeys.managers(params),
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<ManagerRow[]>>('/users/managers', { params });
      const meta: Meta = response.data.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 };
      return { items: response.data.data ?? [], meta };
    },
  });

  const invalidateRelated = () => {
    queryClient.invalidateQueries({ queryKey: ['managers'] });
    queryClient.invalidateQueries({ queryKey: queryKeys.analyticsAdmin });
  };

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
        await api.patch<ApiEnvelope<ManagerRow>>(`/users/managers/${id}/approval`, {
          decision,
          ...(reason ? { reason } : {}),
        })
      ).data.data,
    onSuccess: (_data, variables) => {
      if (variables.decision === 'approved') {
        toast.success('Manager approved');
      } else {
        toast.success('Manager rejected');
      }
      setRejectTarget(null);
      setRejectReason('');
      setRejectError(null);
      invalidateRelated();
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not update this manager'));
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, accountStatus }: { id: string; accountStatus: 'active' | 'suspended' }) =>
      (
        await api.patch<ApiEnvelope<ManagerRow>>(`/users/managers/${id}/status`, { accountStatus })
      ).data.data,
    onSuccess: (_data, variables) => {
      toast.success(variables.accountStatus === 'active' ? 'Manager activated' : 'Manager deactivated');
      setDeactivateTarget(null);
      invalidateRelated();
    },
    onError: (error) => {
      toast.error(getApiError(error, 'Could not update this manager account'));
    },
  });

  const managers = managersQuery.data?.items ?? [];
  const meta = managersQuery.data?.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 };

  const handleTabChange = (value: string) => {
    setTab(value as StatusTab);
    setPage(1);
  };

  const openRejectDialog = (manager: ManagerRow) => {
    setRejectTarget(manager);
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

  const emptyTitle =
    tab === 'pending'
      ? 'No pending manager requests'
      : tab === 'approved'
        ? 'No approved managers yet'
        : tab === 'rejected'
          ? 'No rejected managers'
          : 'No managers found';

  return (
    <div>
      <PageHeader
        title="Managers"
        description="Approve store manager applications and manage their account access."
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
            placeholder="Search name, email, phone…"
            aria-label="Search managers"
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

      {managersQuery.isLoading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : managersQuery.isError ? (
        <EmptyState
          icon={UserCog}
          title="Could not load managers"
          description="Please check your connection and try again."
          action={
            <Button type="button" onClick={() => void managersQuery.refetch()} className="rounded-xl">
              Try again
            </Button>
          }
        />
      ) : managers.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title={emptyTitle}
          description={
            search
              ? `No managers match "${search}". Try a different search.`
              : tab === 'pending'
                ? 'New store manager applications will show up here for review.'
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
          <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Manager</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Store</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {managers.map((manager) => {
                    const approvingThis =
                      approvalMutation.isPending && approvalMutation.variables?.id === manager._id;
                    const statusBusyThis =
                      statusMutation.isPending && statusMutation.variables?.id === manager._id;
                    const busyThis = approvingThis || statusBusyThis;
                    return (
                      <TableRow key={manager._id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9 shrink-0">
                              {manager.photoURL && (
                                <AvatarImage src={manager.photoURL} alt={manager.name} referrerPolicy="no-referrer" />
                              )}
                              <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
                                {getInitials(manager.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="max-w-[200px] truncate text-sm font-semibold text-foreground">
                                {manager.name}
                              </p>
                              <p className="max-w-[220px] truncate text-xs text-muted-foreground">{manager.email}</p>
                              {manager.phone && (
                                <p className="text-xs text-muted-foreground">{manager.phone}</p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col items-start gap-1.5">
                            <StatusBadge value={manager.managerApprovalStatus} kind="manager" />
                            {manager.managerApprovalStatus === 'approved' && (
                              <StatusBadge value={manager.accountStatus} kind="account" />
                            )}
                            {manager.managerApprovalStatus === 'rejected' && manager.rejectionReason && (
                              <p className="max-w-[200px] text-[11px] leading-snug text-muted-foreground">
                                Reason: {manager.rejectionReason}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {manager.storeId ? (
                            <div>
                              <p className="max-w-[160px] truncate text-sm font-medium text-foreground">
                                {manager.storeId.name}
                              </p>
                              <div className="mt-1">
                                <StatusBadge value={manager.storeId.approvalStatus} kind="store" />
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">No store yet</span>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {formatDate(manager.createdAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {manager.managerApprovalStatus !== 'approved' && (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={busyThis}
                                  onClick={() =>
                                    approvalMutation.mutate({ id: manager._id, decision: 'approved' })
                                  }
                                  className="rounded-lg bg-primary text-primary-foreground"
                                >
                                  {approvingThis ? (
                                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                                  ) : (
                                    <Check className="size-3.5" aria-hidden="true" />
                                  )}
                                  Approve
                                </Button>
                                {manager.managerApprovalStatus !== 'rejected' && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="destructive"
                                    disabled={busyThis}
                                    onClick={() => openRejectDialog(manager)}
                                    className="rounded-lg"
                                  >
                                    <X className="size-3.5" aria-hidden="true" />
                                    Reject
                                  </Button>
                                )}
                              </>
                            )}

                            {manager.managerApprovalStatus === 'approved' &&
                              (manager.accountStatus === 'active' ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive"
                                  disabled={busyThis}
                                  onClick={() => setDeactivateTarget(manager)}
                                  className="rounded-lg"
                                >
                                  <PowerOff className="size-3.5" aria-hidden="true" />
                                  Deactivate
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={busyThis}
                                  onClick={() =>
                                    statusMutation.mutate({ id: manager._id, accountStatus: 'active' })
                                  }
                                  className="rounded-lg"
                                >
                                  {statusBusyThis ? (
                                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                                  ) : (
                                    <Power className="size-3.5" aria-hidden="true" />
                                  )}
                                  Activate
                                </Button>
                              ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-muted-foreground">
              {meta.total} {meta.total === 1 ? 'manager' : 'managers'}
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
        title="Reject this manager application?"
        description={
          rejectTarget
            ? `${rejectTarget.name} (${rejectTarget.email}) will be marked as rejected. They will see your reason on their dashboard.`
            : undefined
        }
        confirmLabel="Reject Manager"
        cancelLabel="Cancel"
        destructive
        loading={approvalMutation.isPending}
        onConfirm={confirmReject}
      >
        <div className="space-y-1.5">
          <Label htmlFor="manager-reject-reason" className="text-xs font-medium text-muted-foreground">
            Reason (required)
          </Label>
          <Textarea
            id="manager-reject-reason"
            value={rejectReason}
            onChange={(event) => {
              setRejectReason(event.target.value);
              if (rejectError) setRejectError(null);
            }}
            maxLength={300}
            rows={3}
            placeholder="e.g. Incomplete business details. Please contact support."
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

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => (!open && !statusMutation.isPending ? setDeactivateTarget(null) : undefined)}
        title="Deactivate this manager?"
        description={
          deactivateTarget
            ? `${deactivateTarget.name} will not be able to access the manager dashboard or manage their store until you activate the account again.`
            : undefined
        }
        confirmLabel="Deactivate"
        cancelLabel="Cancel"
        destructive
        loading={statusMutation.isPending}
        onConfirm={() =>
          deactivateTarget
            ? statusMutation.mutate({ id: deactivateTarget._id, accountStatus: 'suspended' })
            : undefined
        }
      />
    </div>
  );
}
