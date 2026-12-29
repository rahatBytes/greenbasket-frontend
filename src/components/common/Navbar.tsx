'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShoppingCart,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import Logo from '@/components/common/Logo';
import ThemeToggle from '@/components/common/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { useCartCount } from '@/hooks/useCartCount';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Shop', href: '/shop' },
  { label: 'Special Offers', href: '/#special-offers' },
  { label: 'About', href: '/#why-us' },
];

function getInitials(name: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .map((word) => word[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'GB'
  );
}

function openAssistant() {
  window.dispatchEvent(new Event('gb:open-ai'));
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { sessionUser, profile, role, isSigningOut, signOut } = useAuth();
  const { count } = useCartCount();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href.startsWith('/#')) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    setMobileOpen(false);
    router.push(trimmed ? `/shop?search=${encodeURIComponent(trimmed)}` : '/shop');
  };

  const profileHref = role ? `/dashboard/${role}/profile` : '/dashboard';

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Logo hideTextOnMobile />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive(link.href)
                    ? 'text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {link.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={openAssistant}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              AI Assistant
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <form onSubmit={submitSearch} className="relative hidden xl:block" role="search">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search groceries..."
              aria-label="Search groceries"
              className="h-9 w-52 rounded-xl border-border/80 bg-card pl-9 text-sm"
            />
          </form>

          <ThemeToggle />

          {sessionUser ? (
            <>
              {role === 'customer' && (
                <Link
                  href="/dashboard/customer/cart"
                  className="relative inline-flex size-9 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
                  aria-label={`Cart with ${count} item${count === 1 ? '' : 's'}`}
                >
                  <ShoppingCart className="size-[18px]" aria-hidden="true" />
                  {count > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground">
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                </Link>
              )}
              <Button
                asChild
                variant="outline"
                size="sm"
                className="hidden h-9 rounded-xl border-border/80 px-3 lg:inline-flex"
              >
                <Link href="/dashboard">
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  Dashboard
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-xl p-1 pr-2 transition-colors hover:bg-muted"
                    aria-label="Open profile menu"
                  >
                    <Avatar className="size-8">
                      {profile?.photoURL && (
                        <AvatarImage src={profile.photoURL} alt={profile.name} referrerPolicy="no-referrer" />
                      )}
                      <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
                        {getInitials(profile?.name || sessionUser.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden max-w-24 truncate text-sm font-medium sm:inline">
                      {profile?.name || sessionUser.name}
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <span className="block truncate text-sm font-semibold">{profile?.name || sessionUser.name}</span>
                    <span className="block truncate text-xs font-normal text-muted-foreground">
                      {sessionUser.email}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard">
                      <LayoutDashboard className="size-4" />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                  {role === 'customer' && (
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/customer/cart">
                        <ShoppingCart className="size-4" />
                        My Cart
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link href={profileHref}>
                      <UserIcon className="size-4" />
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isSigningOut}
                    onSelect={(event) => {
                      event.preventDefault();
                      void signOut();
                    }}
                  >
                    <LogOut className="size-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden h-9 rounded-xl px-3 sm:inline-flex">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild size="sm" className="h-9 rounded-xl bg-primary px-4 text-primary-foreground">
                <Link href="/register">Register</Link>
              </Button>
            </>
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="size-9 rounded-xl md:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[310px] p-0">
              <SheetHeader className="border-b border-border px-4 py-4">
                <SheetTitle asChild>
                  <div>
                    <Logo />
                  </div>
                </SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto px-4 py-4">
                <form onSubmit={submitSearch} className="relative mb-4" role="search">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search groceries..."
                    aria-label="Search groceries"
                    className="h-10 rounded-xl border-border/80 bg-card pl-9"
                  />
                </form>
                <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
                  {NAV_LINKS.map((link) => (
                    <SheetClose asChild key={link.href}>
                      <Link
                        href={link.href}
                        className={cn(
                          'rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                          isActive(link.href)
                            ? 'bg-secondary text-primary'
                            : 'text-foreground hover:bg-muted'
                        )}
                      >
                        {link.label}
                      </Link>
                    </SheetClose>
                  ))}
                  <SheetClose asChild>
                    <button
                      type="button"
                      onClick={openAssistant}
                      className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <Sparkles className="size-4 text-primary" aria-hidden="true" />
                      AI Assistant
                    </button>
                  </SheetClose>
                </nav>
                <Separator className="my-4" />
                {sessionUser ? (
                  <div className="space-y-1">
                    <SheetClose asChild>
                      <Link
                        href="/dashboard"
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted"
                      >
                        <LayoutDashboard className="size-4" />
                        Dashboard
                      </Link>
                    </SheetClose>
                    {role === 'customer' && (
                      <SheetClose asChild>
                        <Link
                          href="/dashboard/customer/cart"
                          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted"
                        >
                          <ShoppingCart className="size-4" />
                          My Cart {count > 0 ? `(${count})` : ''}
                        </Link>
                      </SheetClose>
                    )}
                    <SheetClose asChild>
                      <Link
                        href={profileHref}
                        className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted"
                      >
                        <UserIcon className="size-4" />
                        Profile
                      </Link>
                    </SheetClose>
                    <button
                      type="button"
                      disabled={isSigningOut}
                      onClick={() => {
                        setMobileOpen(false);
                        void signOut();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-destructive hover:bg-destructive/10"
                    >
                      <LogOut className="size-4" />
                      Sign out
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <SheetClose asChild>
                      <Button asChild variant="outline" className="h-10 rounded-xl">
                        <Link href="/login">Login</Link>
                      </Button>
                    </SheetClose>
                    <SheetClose asChild>
                      <Button asChild className="h-10 rounded-xl bg-primary text-primary-foreground">
                        <Link href="/register">Register</Link>
                      </Button>
                    </SheetClose>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
