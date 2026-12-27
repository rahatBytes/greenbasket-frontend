'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ReceiptText, Search, X } from 'lucide-react';
import api from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { formatBDT, formatDateTime } from '@/lib/format';
import PageHeader from '@/components/dashboard/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import { TableSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { ApiEnvelope, Meta, Transaction } from '@/types/api';

const LIMIT = 10;
type StatusTab = 'all' | 'pending' | 'paid' | 'failed' | 'cancelled';

const TABS: { value: StatusTab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
];

function customerInfo(tx: Transaction): { name: string; email: string } {
  if (typeof tx.customerId === 'string') return { name: '—', email: '' };
  return { name: tx.customerId?.name ?? '—', email: tx.customerId?.email ?? '' };
}

export default function AdminTransactionsPage() {
  const [tab, setTab] = useState<StatusTab>('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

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

  const transactionsQuery = useQuery({
    queryKey: queryKeys.transactions(params),
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<Transaction[]>>('/payments/transactions', { params });
      return {
        items: response.data.data ?? [],
        meta: response.data.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 },
      };
    },
  });

  const transactions = transactionsQuery.data?.items ?? [];
  const meta: Meta = transactionsQuery.data?.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 };
  const totalPages = meta.totalPages ?? 1;

  const handleTabChange = (value: string) => {
    setTab(value as StatusTab);
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Transactions"
        description="Every SSLCommerz payment attempt, verified by the backend."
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

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search transaction ID or order…"
            aria-label="Search transactions"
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

      {transactionsQuery.isLoading ? (
        <TableSkeleton rows={7} cols={7} />
      ) : transactionsQuery.isError ? (
        <EmptyState
          icon={ReceiptText}
          title="Could not load transactions"
          description="Please check your connection and try again."
          action={
            <Button type="button" onClick={() => void transactionsQuery.refetch()} className="rounded-xl">
              Try again
            </Button>
          }
        />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No transactions found"
          description={
            search
              ? `No transactions match "${search}". Check the transaction ID and try again.`
              : tab === 'all'
                ? 'When customers pay through SSLCommerz, their transactions will show up here.'
                : `There are no ${tab} transactions right now.`
          }
          action={
            search ? (
              <Button type="button" variant="outline" onClick={() => setSearchInput('')} className="rounded-xl">
                Clear search
              </Button>
            ) : tab !== 'all' ? (
              <Button type="button" variant="outline" onClick={() => handleTabChange('all')} className="rounded-xl">
                Show all transactions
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
                    <TableHead>Transaction ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Orders</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx) => {
                    const customer = customerInfo(tx);
                    const shownOrders = tx.orderNumbers.slice(0, 2);
                    const extraOrders = tx.orderNumbers.length - shownOrders.length;
                    return (
                      <TableRow key={tx._id}>
                        <TableCell>
                          <p className="font-mono text-xs font-semibold text-foreground">{tx.transactionId}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{tx.checkoutGroupId}</p>
                        </TableCell>
                        <TableCell>
                          <p className="max-w-[170px] truncate text-sm font-medium text-foreground">{customer.name}</p>
                          {customer.email && (
                            <p className="max-w-[190px] truncate text-xs text-muted-foreground">{customer.email}</p>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-semibold tabular-nums text-foreground">
                          {formatBDT(tx.amount)}{' '}
                          <span className="text-[11px] font-normal text-muted-foreground">{tx.currency}</span>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {tx.method === 'SSLCOMMERZ' ? 'SSLCommerz' : tx.method}
                        </TableCell>
                        <TableCell>
                          <StatusBadge value={tx.status} kind="transaction" />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                          <p className="font-medium text-foreground">{formatDateTime(tx.paidAt ?? tx.createdAt)}</p>
                          {tx.paidAt && <p className="mt-0.5">Paid</p>}
                        </TableCell>
                        <TableCell>
                          {tx.orderNumbers.length === 0 ? (
                            <span className="text-xs text-muted-foreground">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {shownOrders.map((orderNumber) => (
                                <span
                                  key={orderNumber}
                                  className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground"
                                >
                                  {orderNumber}
                                </span>
                              ))}
                              {extraOrders > 0 && (
                                <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                                  +{extraOrders}
                                </span>
                              )}
                            </div>
                          )}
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
              {meta.total} {meta.total === 1 ? 'transaction' : 'transactions'}
            </p>
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </>
      )}
    </div>
  );
}
