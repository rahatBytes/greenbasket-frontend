import Link from 'next/link';
import { Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import Logo from '@/components/common/Logo';
import XLogo from '@/components/common/XLogo';

const FOOTER_LINKS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: 'Shop',
    links: [
      { label: 'All Products', href: '/shop' },
      { label: 'Special Offers', href: '/shop?sort=newest' },
      { label: 'Categories', href: '/#categories' },
      { label: 'Featured Picks', href: '/#featured' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Why GreenBasket', href: '/#why-us' },
      { label: 'How It Works', href: '/#how-it-works' },
      { label: 'AI Grocery Assistant', href: '/#ai-assistant' },
      { label: 'My Dashboard', href: '/dashboard' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Help Center', href: 'mailto:support@greenbasket.com' },
      { label: 'Track My Order', href: '/dashboard/customer/orders' },
      { label: 'My Cart', href: '/dashboard/customer/cart' },
      { label: 'Delivery Info', href: '/#how-it-works' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-auto bg-[#14532D] text-green-50 dark:border-t dark:border-border dark:bg-[#08130d]">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-sm">
          <Logo variant="light" />
          <p className="mt-4 text-sm leading-relaxed text-green-100/80">
            Fresh groceries from trusted local stores, delivered to your doorstep. Vegetables, fruits, dairy and
            daily essentials picked with care.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <a
              href="https://x.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GreenBasket on X"
              className="flex size-9 items-center justify-center rounded-xl bg-white/10 text-green-50 transition-colors hover:bg-lime hover:text-[#14532d]"
            >
              <XLogo className="size-4" />
            </a>
            <a
              href="mailto:support@greenbasket.com"
              aria-label="Email GreenBasket"
              className="flex size-9 items-center justify-center rounded-xl bg-white/10 text-green-50 transition-colors hover:bg-lime hover:text-[#14532d]"
            >
              <Mail className="size-4" aria-hidden="true" />
            </a>
            <a
              href="tel:+8801700000000"
              aria-label="Call GreenBasket"
              className="flex size-9 items-center justify-center rounded-xl bg-white/10 text-green-50 transition-colors hover:bg-lime hover:text-[#14532d]"
            >
              <Phone className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {FOOTER_LINKS.map((column) => (
          <div key={column.title}>
            <h3 className="text-sm font-semibold text-lime">{column.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-green-100/80 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-3 py-5 text-xs text-green-100/75 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 GreenBasket. Fresh groceries delivered to your door.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden="true" />
              Delivery in 30–45 minutes
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Secure payments by SSLCommerz
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5" aria-hidden="true" />
              Dhaka, Bangladesh
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
