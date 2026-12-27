import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, Home, SearchX, ShoppingBasket } from 'lucide-react';
import Logo from '@/components/common/Logo';
import ThemeToggle from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Page not found',
};

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border/70">
        <div className="container-page flex h-16 items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>
      </header>

      <main className="container-page flex flex-1 items-center justify-center py-14">
        <div className="relative max-w-lg text-center">
          <div className="pointer-events-none absolute -top-10 left-1/2 size-64 -translate-x-1/2 rounded-full bg-lime/25 blur-3xl" aria-hidden="true" />
          <p className="relative text-7xl font-extrabold tracking-tight text-primary sm:text-8xl">404</p>
          <span className="relative mx-auto mt-2 flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
            <SearchX className="size-7" aria-hidden="true" />
          </span>
          <h1 className="relative mt-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            This page went out of stock
          </h1>
          <p className="relative mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
            The page you are looking for does not exist or may have been moved. Let&apos;s get you back to fresh
            groceries.
          </p>

          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-2">
            <Button asChild className="h-11 rounded-xl px-6">
              <Link href="/">
                <Home className="size-4" aria-hidden="true" />
                Back to Home
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-xl px-6">
              <Link href="/shop">
                <ShoppingBasket className="size-4" aria-hidden="true" />
                Browse Shop
              </Link>
            </Button>
          </div>

          <p className="relative mt-6 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Or use the search bar above to find a product.
          </p>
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
