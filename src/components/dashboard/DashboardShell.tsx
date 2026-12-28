'use client';

import { Fragment, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BadgePercent,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  PackagePlus,
  ReceiptText,
  ShoppingCart,
  Sparkles,
  Store,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import GroceryAssistant from '@/components/ai/GroceryAssistant';
import Logo from '@/components/common/Logo';
import ThemeToggle from '@/components/common/ThemeToggle';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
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
import { cn, getInitials } from '@/lib/utils';
import type { Role } from '@/types/api';

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
};

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  customer: [
    { label: 'Overview', href: '/dashboard/customer', icon: LayoutDashboard, exact: true },
    { label: 'My Cart', href: '/dashboard/customer/cart', icon: ShoppingCart },
    { label: 'My Orders', href: '/dashboard/customer/orders', icon: Package },
    { label: 'Profile', href: '/dashboard/customer/profile', icon: UserRound },
  ],
  manager: [
    { label: 'Overview', href: '/dashboard/manager', icon: LayoutDashboard, exact: true },
    { label: 'My Store', href: '/dashboard/manager/my-store', icon: Store },
    { label: 'Add Product', href: '/dashboard/manager/add-product', icon: PackagePlus },
    { label: 'Orders', href: '/dashboard/manager/orders', icon: ClipboardList },
    { label: 'Profile', href: '/dashboard/manager/profile', icon: UserRound },
  ],
  admin: [
    { label: 'Overview', href: '/dashboard/admin', icon: LayoutDashboard, exact: true },
    { label: 'Managers', href: '/dashboard/admin/managers', icon: Users },
    { label: 'Stores', href: '/dashboard/admin/stores', icon: Store },
    { label: 'Offers', href: '/dashboard/admin/offers', icon: BadgePercent },
    { label: 'Transactions', href: '/dashboard/admin/transactions', icon: ReceiptText },
    { label: 'Profile', href: '/dashboard/admin/profile', icon: UserRound },
  ],
};

const ROLE_LABEL: Record<Role, string> = {
  customer: 'Customer',
  manager: 'Store Manager',
  admin: 'Admin',
};

function SidebarContent({
  role,
  pathname,
  inSheet = false,
}: {
  role: Role;
  pathname: string;
  inSheet?: boolean;
}) {
  const items = NAV_BY_ROLE[role];

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-sidebar-border px-5">
        <Logo href="/" />
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {ROLE_LABEL[role]} menu
        </p>
        <nav className="space-y-1" aria-label="Dashboard navigation">
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const link = (
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Icon className={cn('size-4.5', active && 'text-primary')} aria-hidden="true" />
                {item.label}
              </Link>
            );
            return inSheet ? (
              <SheetClose asChild key={item.href}>
                {link}
              </SheetClose>
            ) : (
              <Fragment key={item.href}>{link}</Fragment>
            );
          })}
        </nav>

        <Separator className="my-4" />

        {inSheet ? (
          <SheetClose asChild>
            <Link
              href="/shop"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Store className="size-4.5" aria-hidden="true" />
              Browse storefront
            </Link>
          </SheetClose>
        ) : (
          <Link
            href="/shop"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Store className="size-4.5" aria-hidden="true" />
            Browse storefront
          </Link>
        )}
      </div>

      <div className="p-3">
        <div className="rounded-2xl bg-secondary/80 p-4">
          <p className="text-sm font-semibold text-foreground">Need help?</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Questions about orders, payments or your store? Our team is here.
          </p>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="mt-3 h-9 w-full rounded-xl border-primary/20 bg-card text-xs font-semibold text-primary"
          >
            <a href="mailto:support@greenbasket.com">
              <Mail className="size-3.5" aria-hidden="true" />
              Contact support
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardShell({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { sessionUser, profile, isSigningOut, signOut } = useAuth();
  const { count } = useCartCount();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const displayName = profile?.name || sessionUser?.name || 'GreenBasket user';
  const email = profile?.email || sessionUser?.email || '';
  const profileHref = `/dashboard/${role}/profile`;

  return (
    <div className="min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-sidebar-border bg-sidebar lg:block">
        <SidebarContent role={role} pathname={pathname} />
      </aside>

      <div className="flex min-h-dvh flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border/70 bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9 rounded-xl lg:hidden"
                  aria-label="Open dashboard menu"
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px] gap-0 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Dashboard menu</SheetTitle>
                </SheetHeader>
                <SidebarContent role={role} pathname={pathname} inSheet />
              </SheetContent>
            </Sheet>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold text-primary">
                {ROLE_LABEL[role]}
              </span>
              <span className="hidden text-sm font-medium text-muted-foreground sm:inline">
                {pathname === `/dashboard/${role}` ? 'Overview' : ''}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('gb:open-ai'))}
              className="inline-flex size-9 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
              aria-label="Open AI Assistant"
              title="AI Assistant"
            >
              <Sparkles className="size-[18px] text-primary" aria-hidden="true" />
            </button>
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
              variant="ghost"
              size="sm"
              className="hidden h-9 rounded-xl px-3 text-xs font-semibold text-muted-foreground sm:inline-flex"
            >
              <Link href="/">
                <Store className="size-4" aria-hidden="true" />
                Storefront
              </Link>
            </Button>
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-xl p-1 pr-2 transition-colors hover:bg-muted"
                  aria-label="Open account menu"
                >
                  <Avatar className="size-8">
                    {profile?.photoURL && (
                      <AvatarImage src={profile.photoURL} alt={displayName} referrerPolicy="no-referrer" />
                    )}
                    <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
                      {getInitials(displayName)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-28 truncate text-sm font-medium sm:inline">{displayName}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <span className="block truncate text-sm font-semibold">{displayName}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">{email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={profileHref}>
                    <UserRound className="size-4" />
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/">
                    <Store className="size-4" />
                    Storefront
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
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
      <GroceryAssistant />
    </div>
  );
}
