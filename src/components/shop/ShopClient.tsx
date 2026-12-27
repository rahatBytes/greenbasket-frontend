'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useReducedMotion } from 'motion/react';
import {
  ChevronRight,
  Home,
  PackageSearch,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import api from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { PRICE_RANGES, SHOP_SORT_OPTIONS } from '@/lib/constants';
import ShopFilters from '@/components/shop/ShopFilters';
import ProductGrid from '@/components/shop/ProductGrid';
import EmptyState from '@/components/common/EmptyState';
import Pagination from '@/components/common/Pagination';
import { ProductGridSkeleton } from '@/components/common/SkeletonLoader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import type { ApiEnvelope, CategorySummary, Meta, Product } from '@/types/api';

const LIMIT = 12;
type PriceRange = (typeof PRICE_RANGES)[number];

export default function ShopClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();
  const listTopRef = useRef<HTMLDivElement>(null);

  const search = searchParams.get('search') ?? '';
  const category = searchParams.get('category') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const page = Math.max(1, Number(searchParams.get('page') || '1') || 1);
  const minPrice = searchParams.get('minPrice') ?? '';
  const maxPrice = searchParams.get('maxPrice') ?? '';

  const [searchInput, setSearchInput] = useState(search);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const updateParams = useCallback(
    (patch: Record<string, string | undefined>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === '' || value === 'all') next.delete(key);
        else next.set(key, value);
      }
      if (!('page' in patch)) next.delete('page');
      if (next.get('page') === '1') next.delete('page');
      const qs = next.toString();
      router.replace(qs ? `/shop?${qs}` : '/shop', { scroll: false });
    },
    [router, searchParams]
  );

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === search) return;
    const timer = window.setTimeout(() => {
      updateParams({ search: trimmed || undefined });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, search, updateParams]);

  const apiParams = useMemo(() => {
    const params: Record<string, string | number> = { page, limit: LIMIT, sort };
    if (search) params.search = search;
    if (category) params.category = category;
    if (minPrice !== '') params.minPrice = minPrice;
    if (maxPrice !== '') params.maxPrice = maxPrice;
    return params;
  }, [page, sort, search, category, minPrice, maxPrice]);

  const productsQuery = useQuery({
    queryKey: queryKeys.productList(apiParams),
    queryFn: async () => {
      const response = await api.get<ApiEnvelope<Product[]>>('/products', { params: apiParams });
      const items = response.data.data ?? [];
      const meta: Meta = response.data.meta ?? {
        page,
        limit: LIMIT,
        total: items.length,
        totalPages: 1,
      };
      return { items, meta };
    },
    placeholderData: keepPreviousData,
  });

  const categoriesQuery = useQuery({
    queryKey: queryKeys.categories,
    queryFn: async () => (await api.get<ApiEnvelope<CategorySummary[]>>('/products/categories')).data.data,
    staleTime: 60_000,
  });

  const categories = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data]);
  const products = productsQuery.data?.items ?? [];
  const meta = productsQuery.data?.meta ?? { page, limit: LIMIT, total: 0, totalPages: 1 };

  const activePriceRange =
    minPrice !== ''
      ? PRICE_RANGES.find(
          (range) => String(range.min) === minPrice && (range.max === undefined ? '' : String(range.max)) === maxPrice
        )
      : undefined;

  const hasFilters = Boolean(search || category || minPrice !== '' || maxPrice !== '' || sort !== 'newest');
  const sidebarFilterCount = (category ? 1 : 0) + (minPrice !== '' || maxPrice !== '' ? 1 : 0);

  const handleCategoryChange = (nextCategory: string) => {
    updateParams({ category: nextCategory || undefined });
  };

  const handlePriceChange = (range: PriceRange | null) => {
    if (!range) {
      updateParams({ minPrice: undefined, maxPrice: undefined });
      return;
    }
    updateParams({
      minPrice: String(range.min),
      maxPrice: range.max === undefined ? undefined : String(range.max),
    });
  };

  const clearFilters = () => {
    setSearchInput('');
    router.replace('/shop', { scroll: false });
  };

  const goToPage = (nextPage: number) => {
    updateParams({ page: String(nextPage) });
    listTopRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const heading = category || 'All Products';

  const filtersProps = {
    categories,
    categoriesLoading: categoriesQuery.isLoading,
    activeCategory: category,
    activeMinPrice: minPrice,
    activeMaxPrice: maxPrice,
    hasFilters: sidebarFilterCount > 0,
    onCategoryChange: handleCategoryChange,
    onPriceChange: handlePriceChange,
    onClear: clearFilters,
  };

  return (
    <div className="container-page py-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="inline-flex items-center gap-1 transition-colors hover:text-primary">
          <Home className="size-3.5" aria-hidden="true" />
          Home
        </Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        <Link href="/shop" className={category ? 'transition-colors hover:text-primary' : 'font-medium text-foreground'}>
          Shop
        </Link>
        {category && (
          <>
            <ChevronRight className="size-3.5" aria-hidden="true" />
            <span className="font-medium text-foreground">{category}</span>
          </>
        )}
      </nav>

      <div ref={listTopRef} className="mt-5 grid scroll-mt-24 gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-border/80 bg-card p-4 shadow-sm">
            <ShopFilters {...filtersProps} />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {heading}
              {!productsQuery.isLoading && (
                <span className="ml-2 text-xl font-bold text-muted-foreground sm:text-2xl">({meta.total})</span>
              )}
            </h1>

            <div className="flex items-center gap-2">
              <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="h-10 rounded-xl lg:hidden">
                    <SlidersHorizontal className="size-4" aria-hidden="true" />
                    Filters
                    {sidebarFilterCount > 0 && (
                      <span className="ml-1 flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                        {sidebarFilterCount}
                      </span>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[86vw] max-w-sm overflow-y-auto p-5">
                  <SheetHeader className="p-0">
                    <SheetTitle>Filters</SheetTitle>
                  </SheetHeader>
                  <div className="mt-5">
                    <ShopFilters {...filtersProps} onApply={() => setFiltersOpen(false)} />
                  </div>
                </SheetContent>
              </Sheet>

              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-medium text-muted-foreground sm:inline">Sort by</span>
                <Select
                  value={sort}
                  onValueChange={(value) => updateParams({ sort: value === 'newest' ? undefined : value })}
                >
                  <SelectTrigger className="h-10 w-[180px] rounded-xl border-border/80 bg-card text-sm" aria-label="Sort products">
                    <SelectValue placeholder="Newest" />
                  </SelectTrigger>
                  <SelectContent>
                    {SHOP_SORT_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search products…"
                aria-label="Search products"
                className="h-10 w-full rounded-xl border-border/80 bg-card pl-9 pr-9 text-sm"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    updateParams({ search: undefined });
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  updateParams({ search: undefined });
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-secondary px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
              >
                Search: &ldquo;{search}&rdquo;
                <X className="size-3" aria-hidden="true" />
              </button>
            )}
            {category && (
              <button
                type="button"
                onClick={() => handleCategoryChange('')}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-secondary px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
              >
                {category}
                <X className="size-3" aria-hidden="true" />
              </button>
            )}
            {activePriceRange && (
              <button
                type="button"
                onClick={() => handlePriceChange(null)}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-secondary px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
              >
                {activePriceRange.label}
                <X className="size-3" aria-hidden="true" />
              </button>
            )}
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="mt-6">
            {productsQuery.isLoading ? (
              <ProductGridSkeleton count={9} />
            ) : productsQuery.isError ? (
              <EmptyState
                icon={PackageSearch}
                title="Could not load products"
                description="Please check your connection and try again."
                action={
                  <Button type="button" onClick={() => void productsQuery.refetch()} className="rounded-xl">
                    Try again
                  </Button>
                }
              />
            ) : products.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No products found"
                description="Try a different search term, category or price range."
                action={
                  <Button type="button" variant="outline" onClick={clearFilters} className="rounded-xl">
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <div className={productsQuery.isFetching && !productsQuery.isLoading ? 'opacity-70 transition-opacity' : undefined}>
                <ProductGrid products={products} />
                <Pagination page={page} totalPages={meta.totalPages} onPageChange={goToPage} className="mt-8" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
