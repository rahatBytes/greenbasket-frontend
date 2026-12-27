'use client';

import { Check, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { PRICE_RANGES } from '@/lib/constants';
import type { CategorySummary } from '@/types/api';
import { cn } from '@/lib/utils';

type PriceRange = (typeof PRICE_RANGES)[number];

type ShopFiltersProps = {
  categories: CategorySummary[];
  categoriesLoading: boolean;
  activeCategory: string;
  activeMinPrice: string;
  activeMaxPrice: string;
  hasFilters: boolean;
  onCategoryChange: (category: string) => void;
  onPriceChange: (range: PriceRange | null) => void;
  onClear: () => void;
  onApply?: () => void;
};

function FilterOption({
  checked,
  label,
  hint,
  onClick,
}: {
  checked: boolean;
  label: string;
  hint?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      <span
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded border transition-colors',
          checked ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background'
        )}
      >
        {checked && <Check className="size-3" aria-hidden="true" />}
      </span>
      <span className={cn('flex-1', checked ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
        {label}
      </span>
      {hint && <span className="text-xs tabular-nums text-muted-foreground">{hint}</span>}
    </button>
  );
}

export default function ShopFilters({
  categories,
  categoriesLoading,
  activeCategory,
  activeMinPrice,
  activeMaxPrice,
  hasFilters,
  onCategoryChange,
  onPriceChange,
  onClear,
  onApply,
}: ShopFiltersProps) {
  const totalProducts = categories.reduce((sum, item) => sum + item.count, 0);
  const isPriceActive = (range: PriceRange) =>
    activeMinPrice === String(range.min) &&
    activeMaxPrice === (range.max === undefined ? '' : String(range.max));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-sm font-bold text-foreground">Category</h2>
        <div className="mt-2.5 space-y-0.5">
          <FilterOption
            checked={!activeCategory}
            label="All Products"
            hint={categoriesLoading ? undefined : String(totalProducts)}
            onClick={() => onCategoryChange('')}
          />
          {categoriesLoading
            ? Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="flex items-center gap-2.5 px-2 py-1.5">
                  <Skeleton className="size-4 rounded" />
                  <Skeleton className="h-3.5 w-24" />
                </div>
              ))
            : categories.map((item) => (
                <FilterOption
                  key={item.category}
                  checked={activeCategory === item.category}
                  label={item.category}
                  hint={String(item.count)}
                  onClick={() => onCategoryChange(item.category)}
                />
              ))}
        </div>
      </div>

      <div className="border-t border-border/70 pt-5">
        <h2 className="text-sm font-bold text-foreground">Price</h2>
        <div className="mt-2.5 space-y-0.5">
          {PRICE_RANGES.map((range) => (
            <FilterOption
              key={range.label}
              checked={isPriceActive(range)}
              label={range.label}
              onClick={() => onPriceChange(isPriceActive(range) ? null : range)}
            />
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t border-border/70 pt-5">
        {onApply && (
          <Button type="button" onClick={onApply} className="h-10 w-full rounded-xl text-sm font-semibold">
            Apply filters
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          onClick={onClear}
          disabled={!hasFilters}
          className="h-10 w-full rounded-xl text-sm font-semibold"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Clear filters
        </Button>
      </div>
    </div>
  );
}
