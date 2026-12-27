import { z } from 'zod';
import { CATEGORIES } from '@/lib/constants';
import { calcDiscount } from '@/lib/format';

function requiredNumber(label: string, min: number, max: number, integer = false) {
  return z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .refine((value) => {
      const n = Number(value);
      return Number.isFinite(n) && n >= min && n <= max && (!integer || Number.isInteger(n));
    }, integer ? `${label} must be a whole number (0 or more)` : `${label} must be a number between ${min} and ${max}`);
}

export const productFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120, 'Name is too long'),
  category: z.enum(CATEGORIES),
  description: z.string().trim().max(2000, 'Description is too long'),
  unit: z.string().trim().min(1, 'Unit is required').max(20, 'Unit is too long (e.g. 1 kg, 500 g, 1 L)'),
  regularPrice: requiredNumber('Regular price', 1, 1_000_000),
  discount: requiredNumber('Discount', 0, 95, true),
  stock: requiredNumber('Stock', 0, 1_000_000, true),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  name: '',
  category: 'Vegetables',
  description: '',
  unit: '',
  regularPrice: '',
  discount: '0',
  stock: '',
};

export function getPricePreview(regularPriceRaw: string, discountRaw: string) {
  const regularPrice = Number(regularPriceRaw);
  const discount = Number(discountRaw);
  const validPrice = regularPriceRaw.trim() !== '' && Number.isFinite(regularPrice) && regularPrice > 0;
  const validDiscount = discountRaw.trim() !== '' && Number.isFinite(discount) && discount >= 0 && discount <= 95;
  const effectiveDiscount = validPrice && validDiscount ? discount : 0;
  const finalPrice = validPrice ? calcDiscount(regularPrice, effectiveDiscount) : null;
  const savings = validPrice && finalPrice != null ? Math.round((regularPrice - finalPrice) * 100) / 100 : 0;
  return { validPrice, finalPrice, savings, effectiveDiscount };
}

export function buildProductFormData(values: ProductFormValues): FormData {
  const form = new FormData();
  const price = Number(values.regularPrice);
  const discount = Number(values.discount);
  form.append('name', values.name.trim());
  form.append('description', values.description.trim());
  form.append('category', values.category);
  form.append('unit', values.unit.trim());
  form.append('regularPrice', String(price));
  form.append('stock', String(Number(values.stock)));
  // An empty discountedPrice clears any discount on update.
  form.append('discountedPrice', discount > 0 ? String(calcDiscount(price, discount)) : '');
  return form;
}

export function validateImageFile(file: File): string | null {
  if (!file.type.startsWith('image/')) return 'Please choose an image file (JPG, PNG, WebP)';
  if (file.size > 5 * 1024 * 1024) return 'Image must be 5 MB or smaller';
  return null;
}
