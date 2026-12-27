import { Loader2 } from 'lucide-react';

export default function GlobalLoading() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background" role="status" aria-live="polite">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
        <Loader2 className="size-7 animate-spin" aria-hidden="true" />
      </span>
      <p className="text-sm font-medium text-muted-foreground">Loading GreenBasket…</p>
    </div>
  );
}
