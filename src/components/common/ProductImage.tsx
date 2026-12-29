'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type ProductImageProps = {
  src?: string | null;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
};

// Only Cloudinary hosts are configured in next.config.ts. Other remote URLs are
// rendered as plain images so an arbitrary host can never crash a page.
const OPTIMIZED_IMAGE_PATTERN = /^https?:\/\/res\.cloudinary\.com\//i;

export default function ProductImage({
  src,
  alt,
  sizes = '(max-width: 768px) 100vw, 33vw',
  priority = false,
  className,
  fill = true,
  width,
  height,
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const source = src ?? '';
  const failed = !source || failedSrc === source;
  const optimizable = OPTIMIZED_IMAGE_PATTERN.test(source);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex items-center justify-center bg-linear-to-br from-secondary via-muted to-accent text-primary/40',
          className
        )}
      >
        <ImageIcon className="size-8" aria-hidden="true" />
      </div>
    );
  }

  if (fill) {
    if (!optimizable) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={source}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          className={cn('absolute inset-0 size-full', className)}
          onError={() => setFailedSrc(source)}
        />
      );
    }
    return (
      <Image
        src={source}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={className}
        onError={() => setFailedSrc(source)}
      />
    );
  }

  if (!optimizable) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={source}
        alt={alt}
        width={width ?? 200}
        height={height ?? 200}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        className={className}
        onError={() => setFailedSrc(source)}
      />
    );
  }

  return (
    <Image
      src={source}
      alt={alt}
      width={width ?? 200}
      height={height ?? 200}
      sizes={sizes}
      priority={priority}
      className={className}
      onError={() => setFailedSrc(source)}
    />
  );
}
