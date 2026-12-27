'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Loader2, MailCheck, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/lib/authClient';

const schema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
});

type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: FormValues) => {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
    try {
      await authClient.requestPasswordReset({
        email: values.email.trim().toLowerCase(),
        redirectTo: `${appUrl}/reset-password`,
      });
    } catch {
      // Always show the same response so account existence is not revealed.
    }
    setSentTo(values.email.trim().toLowerCase());
  };

  if (sentTo) {
    return (
      <div className="rounded-3xl border border-border/80 bg-card p-6 text-center shadow-xl shadow-primary/5 sm:p-8">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">Check your email</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          If an account exists for <span className="font-medium text-foreground">{sentTo}</span>, we sent a link
          to reset your password. Check your inbox and spam folder.
        </p>
        <div className="mt-6 space-y-2">
          <Button asChild className="h-11 w-full rounded-xl">
            <Link href="/login">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to sign in
            </Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setSentTo(null)}
            className="h-10 w-full rounded-xl"
          >
            Use a different email
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
      <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary">
        <Send className="size-5" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">Forgot your password?</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Enter your account email and we will send you a link to choose a new password.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="forgot-email">Email address</Label>
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            className="h-11 rounded-xl border-border/80 bg-background"
            {...register('email')}
          />
          {errors.email && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="h-11 w-full rounded-xl text-sm font-semibold"
        >
          {isSubmitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {isSubmitting ? 'Sending reset link…' : 'Send reset link'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-semibold text-primary hover:text-primary/80">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
