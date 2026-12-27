import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Loader2 } from 'lucide-react';
import PaymentResult from '@/components/payment/PaymentResult';

export const metadata: Metadata = {
  title: 'Payment result',
  description: 'Check the verified status of your GreenBasket payment.',
};

function PaymentResultFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background">
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <Suspense fallback={<PaymentResultFallback />}>
      <PaymentResult />
    </Suspense>
  );
}
