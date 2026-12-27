import type { OrderStatus } from '@/types/api';
import {
  MANAGER_STATUS_LABEL,
  ORDER_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
  STORE_STATUS_LABEL,
  TRANSACTION_STATUS_LABEL,
} from '@/lib/constants';
import { cn } from '@/lib/utils';

type BadgeTone = 'success' | 'warning' | 'info' | 'danger' | 'muted' | 'violet';

const TONE_CLASS: Record<BadgeTone, string> = {
  success: 'bg-primary/10 text-primary border-primary/20 dark:bg-primary/15',
  warning: 'bg-amber-500/15 text-amber-700 border-amber-500/25 dark:text-amber-300',
  info: 'bg-sky-500/15 text-sky-700 border-sky-500/25 dark:text-sky-300',
  violet: 'bg-violet-500/15 text-violet-700 border-violet-500/25 dark:text-violet-300',
  danger: 'bg-destructive/10 text-destructive border-destructive/25',
  muted: 'bg-muted text-muted-foreground border-border',
};

const ORDER_TONE: Record<OrderStatus, BadgeTone> = {
  pending: 'warning',
  confirmed: 'info',
  processing: 'info',
  ready_for_delivery: 'violet',
  out_for_delivery: 'violet',
  delivered: 'success',
  cancelled: 'muted',
};

export default function StatusBadge({
  value,
  kind = 'order',
  className,
}: {
  value: string;
  kind?: 'order' | 'payment' | 'transaction' | 'manager' | 'store' | 'account';
  className?: string;
}) {
  let label = value;
  let tone: BadgeTone = 'muted';

  if (kind === 'order') {
    label = ORDER_STATUS_LABEL[value as OrderStatus] ?? value;
    tone = ORDER_TONE[value as OrderStatus] ?? 'muted';
  } else if (kind === 'payment') {
    label = PAYMENT_STATUS_LABEL[value] ?? value;
    tone = value === 'Paid' ? 'success' : value === 'Unpaid' ? 'warning' : value === 'Failed' ? 'danger' : 'muted';
  } else if (kind === 'transaction') {
    label = TRANSACTION_STATUS_LABEL[value] ?? value;
    tone = value === 'paid' ? 'success' : value === 'pending' ? 'warning' : value === 'failed' ? 'danger' : 'muted';
  } else if (kind === 'manager') {
    label = MANAGER_STATUS_LABEL[value] ?? value;
    tone = value === 'approved' ? 'success' : value === 'pending' ? 'warning' : value === 'rejected' ? 'danger' : 'muted';
  } else if (kind === 'store') {
    label = STORE_STATUS_LABEL[value] ?? value;
    tone = value === 'approved' ? 'success' : value === 'pending' ? 'warning' : value === 'rejected' ? 'danger' : 'muted';
  } else if (kind === 'account') {
    label = value === 'active' ? 'Active' : 'Suspended';
    tone = value === 'active' ? 'success' : 'danger';
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap',
        TONE_CLASS[tone],
        className
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {label}
    </span>
  );
}
