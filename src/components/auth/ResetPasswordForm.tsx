'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, KeyRound, Loader2, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import PasswordRules from '@/components/auth/PasswordRules';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/lib/authClient';
import { getAuthErrorMessage } from '@/lib/axiosInstance';

const schema = z
  .object({
    newPassword: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .regex(/[A-Z]/, 'Add at least one uppercase letter')
      .regex(/[a-z]/, 'Add at least one lowercase letter'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormValues = z.infer<typeof schema>;

export default function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });
  const newPassword = useWatch({ control, name: 'newPassword' });

  if (!token) {
    return (
      <div className="rounded-3xl border border-border/80 bg-card p-6 text-center shadow-xl shadow-primary/5 sm:p-8">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldAlert className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">This reset link is invalid</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The link is missing its reset token. Request a new password reset email to continue.
        </p>
        <div className="mt-6 space-y-2">
          <Button asChild className="h-11 w-full rounded-xl">
            <Link href="/forgot-password">Request a new link</Link>
          </Button>
          <Button asChild variant="ghost" className="h-10 w-full rounded-xl">
            <Link href="/login">Back to sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  const onSubmit = async (values: FormValues) => {
    try {
      const { error } = await authClient.resetPassword({
        newPassword: values.newPassword,
        token,
      });
      if (error) {
        toast.error(getAuthErrorMessage(error, 'Could not reset your password. The link may have expired.'));
        return;
      }
      toast.success('Password updated. Sign in with your new password.');
      router.replace('/login?reset=1');
    } catch (error) {
      toast.error(getAuthErrorMessage(error, 'Could not reset your password. Please try again.'));
    }
  };

  return (
    <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
      <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary">
        <KeyRound className="size-5" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">Choose a new password</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Pick a strong password you have not used before.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="reset-password">New password</Label>
          <div className="relative">
            <Input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Enter a new password"
              aria-invalid={Boolean(errors.newPassword)}
              className="h-11 rounded-xl border-border/80 bg-background pr-10"
              {...register('newPassword')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          <PasswordRules password={newPassword || ''} />
          {errors.newPassword && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.newPassword.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="reset-confirm">Confirm new password</Label>
          <Input
            id="reset-confirm"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Repeat your new password"
            aria-invalid={Boolean(errors.confirmPassword)}
            className="h-11 rounded-xl border-border/80 bg-background"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.confirmPassword.message}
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
          {isSubmitting ? 'Updating password…' : 'Update password'}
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
