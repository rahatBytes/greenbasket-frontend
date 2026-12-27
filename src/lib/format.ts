const bdtFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatBDT(value: number | null | undefined): string {
  const amount = Number(value ?? 0);
  if (!Number.isFinite(amount)) return '৳0';
  return `৳${bdtFormatter.format(amount)}`;
}

export function formatNumber(value: number | null | undefined): string {
  return Number(value ?? 0).toLocaleString('en-US');
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return `${date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}, ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}

export function formatMonth(value: string | null | undefined): string {
  if (!value) return '';
  const [year, month] = value.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export function calcDiscount(regularPrice: number, discountPercent: number): number {
  if (!regularPrice || !discountPercent) return regularPrice;
  return Math.round(regularPrice * (1 - discountPercent / 100) * 100) / 100;
}

export function discountFromPrices(regularPrice: number, discountedPrice: number | null | undefined): number {
  if (regularPrice <= 0 || discountedPrice == null || discountedPrice >= regularPrice) return 0;
  return Math.round(((regularPrice - discountedPrice) / regularPrice) * 100);
}
