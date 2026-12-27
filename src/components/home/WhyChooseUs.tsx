import { BadgePercent, Leaf, ShieldCheck, Truck } from 'lucide-react';
import Reveal from '@/components/common/Reveal';
import SectionHeading from '@/components/common/SectionHeading';

const BENEFITS = [
  {
    icon: Leaf,
    title: 'Fresh Quality Products',
    description: 'Handpicked produce from local farms and verified stores, restocked every morning.',
  },
  {
    icon: BadgePercent,
    title: 'Affordable Prices',
    description: 'Fair everyday prices with weekly deals on the essentials your family loves.',
  },
  {
    icon: Truck,
    title: 'Fast Home Delivery',
    description: 'Doorstep delivery in about 30 minutes with clear updates on every order.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Payments',
    description: 'Pay safely through SSLCommerz with cards, mobile banking or internet banking.',
  },
];

export default function WhyChooseUs() {
  return (
    <section id="why-us" className="scroll-mt-20 py-14 sm:py-16">
      <div className="container-page">
        <Reveal>
          <SectionHeading
            title="Why Choose GreenBasket?"
            subtitle="A simpler way to shop fresh, local and affordable every day."
          />
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((benefit, index) => {
            const Icon = benefit.icon;
            return (
              <Reveal key={benefit.title} delay={index * 0.07}>
                <div className="h-full rounded-2xl border border-border/80 bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-md motion-reduce:hover:translate-y-0">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-foreground">{benefit.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{benefit.description}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
