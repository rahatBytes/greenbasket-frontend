import type { OrderStatus } from '@/types/api';

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'GreenBasket';

export const CATEGORIES = [
  'Vegetables',
  'Fruits',
  'Dairy & Eggs',
  'Meat & Fish',
  'Rice & Grains',
  'Snacks',
  'Beverages',
  'Spices',
  'Bakery',
  'Others',
] as const;

export const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'ready_for_delivery',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  ready_for_delivery: 'Ready for Delivery',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['ready_for_delivery'],
  ready_for_delivery: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: [],
};

export const TRANSACTION_STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

export const MANAGER_STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  not_applicable: 'Not applicable',
};

export const STORE_STATUS_LABEL: Record<string, string> = {
  pending: 'Pending approval',
  approved: 'Approved',
  rejected: 'Rejected',
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  Unpaid: 'Unpaid',
  Paid: 'Paid',
  Failed: 'Failed',
  Cancelled: 'Cancelled',
};

export const PRICE_RANGES = [
  { label: 'Under ৳50', min: 0, max: 49 },
  { label: '৳50 – ৳150', min: 50, max: 150 },
  { label: '৳150 – ৳300', min: 150, max: 300 },
  { label: 'Above ৳300', min: 300, max: undefined },
] as const;

export const SHOP_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' },
] as const;

export const LOW_STOCK_MAX = 5;
