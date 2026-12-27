import type { Metadata } from 'next';
import ProductDetails from '@/components/shop/ProductDetails';

export const metadata: Metadata = {
  title: 'Product details',
  description: 'View fresh product details, price and availability on GreenBasket.',
};

export default async function ProductDetailsPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;
  return <ProductDetails productId={productId} />;
}
