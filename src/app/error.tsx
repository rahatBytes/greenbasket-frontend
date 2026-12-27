'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Home, RefreshCw, TriangleAlert } from 'lucide-react';
import Logo from '@/components/common/Logo';
import ThemeToggle from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border/70">
        <div className="container-page flex h-16 items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
      </header>

      <main className="container-page flex flex-1 items-center justify-center py-14">
        <div className="max-w-lg text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <TriangleAlert className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Something went wrong</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            An unexpected error stopped this page from loading. Try again — if it keeps happening, go back to the home
            page.
          </p>
          {error.digest && (
            <p className="mt-3 font-mono text-[11px] text-muted-foreground">Error reference: {error.digest}</p>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            <Button type="button" onClick={reset} className="h-11 rounded-xl px-6">
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-xl px-6">
              <Link href="/">
                <Home className="size-4" aria-hidden="true" />
                Back to Home
              </Link>
            </Button>
          </div>
        </div>
      </main>

      <footer className="border-t border-border/70 py-5">
        <p className="container-page text-center text-xs text-muted-foreground">
          © 2026 GreenBasket. Fresh groceries delivered to your door.
        </p>
      </footer>
    </div>
  );
}
