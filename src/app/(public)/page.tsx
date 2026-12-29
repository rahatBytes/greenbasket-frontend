import type { Metadata } from 'next';
import HeroSlider from '@/components/home/HeroSlider';
import FeaturedProducts from '@/components/home/FeaturedProducts';
import SpecialOffers from '@/components/home/SpecialOffers';
import WhyChooseUs from '@/components/home/WhyChooseUs';
import AdditionalSections from '@/components/home/AdditionalSections';

export const metadata: Metadata = {
  title: 'Fresh groceries delivered to your doorstep',
  description:
    'Shop farm-fresh vegetables, fruits, dairy and daily essentials from trusted local stores with fast home delivery.',
};

export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">GreenBasket — fresh groceries delivered to your doorstep</h1>
      <HeroSlider />
      <FeaturedProducts />
      <SpecialOffers />
      <WhyChooseUs />
      <AdditionalSections />
    </>
  );
}
