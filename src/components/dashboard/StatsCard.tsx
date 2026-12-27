import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type Tone = 'primary' | 'lime' | 'orange' | 'sky' | 'violet' | 'rose' | 'amber' | 'teal';

const TONE_CLASS: Record<Tone, string> = {
  primary: 'bg-primary/10 text-primary',
  lime: 'bg-lime/25 text-[#3f6212] dark:text-lime',
  orange: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
  sky: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  violet: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  rose: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  teal: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
};

type StatsCardProps = {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  tone?: Tone;
  className?: string;
};

export default function StatsCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = 'primary',
  className,
}: StatsCardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:p-5',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</p>
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', TONE_CLASS[tone])}>
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2.5 text-2xl font-bold tabular-nums tracking-tight text-foreground sm:text-[28px]">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
