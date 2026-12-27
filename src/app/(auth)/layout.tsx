import { Leaf, ShieldCheck, Truck } from 'lucide-react';
import Logo from '@/components/common/Logo';
import ThemeToggle from '@/components/common/ThemeToggle';

const HIGHLIGHTS = [
  { icon: Leaf, title: 'Farm-fresh picks', text: 'Vegetables, fruits and pantry staples from trusted local stores.' },
  { icon: Truck, title: '30-minute delivery', text: 'Live prices, stock and order updates from basket to doorstep.' },
  { icon: ShieldCheck, title: 'Secure checkout', text: 'Pay safely with SSLCommerz cards and mobile banking.' },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden bg-[#14532d] p-10 text-green-50 lg:flex lg:flex-col lg:justify-between dark:bg-[#08130d]">
        <div className="pointer-events-none absolute -right-24 top-16 size-80 rounded-full bg-lime/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 size-80 rounded-full bg-promo/20 blur-3xl" aria-hidden="true" />

        <div className="relative">
          <Logo variant="light" />
        </div>

        <div className="relative max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-lime">
            Fresh groceries, one basket away
          </span>
          <h2 className="mt-5 text-balance text-4xl font-extrabold leading-[1.12] tracking-tight">
            Your neighbourhood market, now at your fingertips.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-green-100/80">
            Shop fresh picks from local stores, track every order and get groceries delivered to your door.
          </p>

          <ul className="mt-8 space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lime">
                    <Icon className="size-4.5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-white">{item.title}</span>
                    <span className="block text-xs leading-relaxed text-green-100/75">{item.text}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="relative text-xs text-green-100/60">
          © 2026 GreenBasket. Fresh groceries delivered to your door.
        </p>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
        <div className="flex flex-1 items-start justify-center px-5 pb-12 pt-1 sm:items-center sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
