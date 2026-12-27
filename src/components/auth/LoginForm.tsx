'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import GoogleButton from '@/components/auth/GoogleButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authClient } from '@/lib/authClient';
import api, { getApiErrorStatus, getAuthErrorMessage } from '@/lib/axiosInstance';
import { getSafeCallbackUrl } from '@/lib/safeRedirect';
import { useAuth } from '@/hooks/useAuth';

const schema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type FormValues = z.infer<typeof schema>;

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refetchSession } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [remembered, setRemembered] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (searchParams.get('registered') === '1') {
      toast.success('Registration successful. Please sign in to continue.');
    }
    if (searchParams.get('reset') === '1') {
      toast.success('Password updated. Sign in with your new password.');
    }
  }, [searchParams]);

  const callbackUrl = getSafeCallbackUrl(searchParams.get('callbackUrl'));

  const onSubmit = async (values: FormValues) => {
    setRemembered(false);
    try {
      const { error } = await authClient.signIn.email({
        email: values.email,
        password: values.password,
      });
      if (error) {
        toast.error(getAuthErrorMessage(error, 'Could not sign you in. Check your email and password.'));
        return;
      }

      await refetchSession();

      let target = callbackUrl || '/dashboard';
      try {
        await api.get('/users/me');
      } catch (profileError) {
        const status = getApiErrorStatus(profileError);
        if (status === 401) {
          target = `/register?complete=1${callbackUrl ? `&callbackUrl=${encodeURIComponent(callbackUrl)}` : ''}`;
        } else if (status === 403) {
          toast.error('Your account is suspended. Please contact support.');
          await authClient.signOut();
          await refetchSession();
          return;
        }
      }

      toast.success('Welcome back!');
      router.replace(target);
      router.refresh();
    } catch (error) {
      toast.error(getAuthErrorMessage(error, 'Could not sign you in. Please try again.'));
    }
  };

  return (
    <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
      <div className="mb-6">
        <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary">
          <LogIn className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">Welcome back</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {callbackUrl ? 'Sign in to continue to the page you wanted.' : 'Sign in to your GreenBasket account.'}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="login-email">Email address</Label>
          <Input
            id="login-email"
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

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-primary transition-colors hover:text-primary/80"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              className="h-11 rounded-xl border-border/80 bg-background pr-10"
              {...register('password')}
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
          {errors.password && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        {remembered && (
          <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
            Sign in did not complete. Please try again.
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="h-11 w-full rounded-xl text-sm font-semibold"
        >
          {isSubmitting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        <span className="text-xs font-medium text-muted-foreground">or</span>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </div>

      <GoogleButton label="Continue with Google" />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to GreenBasket?{' '}
        <Link href="/register" className="font-semibold text-primary hover:text-primary/80">
          Create an account
        </Link>
      </p>
    </div>
  );
}
