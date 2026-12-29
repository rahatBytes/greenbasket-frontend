import Link from 'next/link';
import { Sprout } from 'lucide-react';
import { cn } from '@/lib/utils';

type LogoProps = {
  variant?: 'default' | 'light';
  className?: string;
  href?: string;
  hideTextOnMobile?: boolean;
};

export default function Logo({ variant = 'default', className, href = '/', hideTextOnMobile = false }: LogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center gap-2 font-extrabold tracking-tight',
        variant === 'light' ? 'text-green-50' : 'text-primary',
        className
      )}
      aria-label="GreenBasket home"
    >
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-xl',
          variant === 'light'
            ? 'bg-lime text-[#14532d]'
            : 'bg-primary text-primary-foreground dark:bg-lime dark:text-[#052e16]'
        )}
      >
        <Sprout className="size-5" aria-hidden="true" />
      </span>
      <span className={cn('text-xl leading-none', hideTextOnMobile && 'hidden sm:inline')}>GreenBasket</span>
    </Link>
  );
}
