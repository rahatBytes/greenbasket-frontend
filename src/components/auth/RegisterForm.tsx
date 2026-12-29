'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2, RefreshCw, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import GoogleButton from '@/components/auth/GoogleButton';
import PasswordRules from '@/components/auth/PasswordRules';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { authClient } from '@/lib/authClient';
import api, { getApiError, getAuthErrorMessage } from '@/lib/axiosInstance';
import { getSafeCallbackUrl } from '@/lib/safeRedirect';
import { queryKeys } from '@/lib/queryKeys';
import { useAuth } from '@/hooks/useAuth';
import type { ApiEnvelope, UserProfile } from '@/types/api';

const optionalPhone = z
  .string()
  .trim()
  .refine((value) => value === '' || /^01[3-9]\d{8}$/.test(value.replace(/[\s-]/g, '')), {
    message: 'Enter a valid 11-digit mobile number (e.g. 01712345678)',
  })
  .optional();

const optionalAddress = z.string().trim().max(300, 'Address is too long').optional();

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    phone: optionalPhone,
    address: optionalAddress,
    photoURL: z
      .string()
      .trim()
      .url('Enter a valid image URL')
      .max(500, 'URL is too long')
      .or(z.literal(''))
      .optional(),
    role: z.enum(['customer', 'manager']),
    password: z
      .string()
      .min(6, 'Password must be at least 6 characters')
      .regex(/[A-Z]/, 'Add at least one uppercase letter')
      .regex(/[a-z]/, 'Add at least one lowercase letter'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const completeSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
  phone: optionalPhone,
  address: optionalAddress,
  photoURL: z
    .string()
    .trim()
    .url('Enter a valid image URL')
    .max(500, 'URL is too long')
    .or(z.literal(''))
    .optional(),
  role: z.enum(['customer', 'manager']),
});

type RegisterValues = z.infer<typeof registerSchema>;
type CompleteValues = z.infer<typeof completeSchema>;
type Role = 'customer' | 'manager';

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

function RoleSelect({
  value,
  onChange,
  id,
}: {
  value: Role;
  onChange: (value: Role) => void;
  id: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>I want to join as</Label>
      <Select value={value} onValueChange={(next) => onChange(next as Role)}>
        <SelectTrigger id={id} className="h-11 w-full rounded-xl border-border/80 bg-background">
          <SelectValue placeholder="Select your role" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="customer">Normal User (Customer)</SelectItem>
          <SelectItem value="manager">Store Manager</SelectItem>
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">
        {value === 'manager'
          ? 'Store managers can sell after admin approval and store setup.'
          : 'Customers can shop, add to cart and place orders.'}
      </p>
    </div>
  );
}

export default function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { sessionUser, profile, isLoading, needsProfile, refetchSession } = useAuth();
  const callbackUrl = getSafeCallbackUrl(searchParams.get('callbackUrl'));

  const getLandingPath = (userProfile: UserProfile) => {
    if (callbackUrl) return callbackUrl;
    if (userProfile.role === 'manager') {
      return userProfile.managerApprovalStatus === 'approved'
        ? '/dashboard'
        : '/dashboard/manager/pending-approval';
    }
    if (userProfile.role === 'admin') return '/dashboard/admin';
    return '/';
  };

  const [showPassword, setShowPassword] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const pendingPayload = useRef<{
    role: Role;
    name: string;
    photoURL?: string;
    phone?: string;
    address?: string;
  } | null>(null);

  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      address: '',
      photoURL: '',
      role: 'customer',
      password: '',
      confirmPassword: '',
    },
  });
  const registerPassword = useWatch({ control: registerForm.control, name: 'password' });

  const isCompleting = Boolean(sessionUser) && needsProfile;
  const sessionMissingForComplete = !isLoading && !sessionUser && searchParams.get('complete') === '1';
  const alreadyRegistered = !isLoading && Boolean(sessionUser) && Boolean(profile);

  useEffect(() => {
    if (alreadyRegistered && profile) {
      router.replace(getLandingPath(profile));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alreadyRegistered, profile, router]);

  const finishRegistration = async (payload: {
    role: Role;
    name: string;
    photoURL?: string;
    phone?: string;
    address?: string;
  }) => {
    setSetupError(null);
    setFinishing(true);
    pendingPayload.current = payload;
    try {
      const response = await api.post<ApiEnvelope<UserProfile>>('/users/registration/complete', {
        role: payload.role,
        name: payload.name,
        photoURL: payload.photoURL || undefined,
        phone: payload.phone?.trim().replace(/[\s-]/g, '') || undefined,
        address: payload.address?.trim() || undefined,
      });
      const completedProfile = response.data.data;
      queryClient.setQueryData(queryKeys.profile, completedProfile);
      toast.success('Registration complete. Welcome to GreenBasket!');
      router.replace(getLandingPath(completedProfile));
      router.refresh();
    } catch (error) {
      const message = getApiError(error, 'We could not finish setting up your profile.');
      setSetupError(message);
      toast.error(message);
    } finally {
      setFinishing(false);
    }
  };

  const onRegister = async (values: RegisterValues) => {
    setSetupError(null);
    try {
      const { error } = await authClient.signUp.email({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        image: values.photoURL?.trim() || undefined,
      });
      if (error) {
        toast.error(getAuthErrorMessage(error, 'Could not create your account. Please try again.'));
        return;
      }
      await refetchSession();
      await finishRegistration({
        role: values.role,
        name: values.name.trim(),
        photoURL: values.photoURL?.trim() || undefined,
        phone: values.phone,
        address: values.address,
      });
    } catch (error) {
      toast.error(getAuthErrorMessage(error, 'Could not create your account. Please try again.'));
    }
  };

  const onComplete = async (values: CompleteValues) => {
    await finishRegistration({
      role: values.role,
      name: values.name.trim(),
      photoURL: values.photoURL?.trim() || undefined,
      phone: values.phone,
      address: values.address,
    });
  };

  const retrySetup = async () => {
    if (!pendingPayload.current) return;
    await finishRegistration(pendingPayload.current);
  };

  if (isLoading || alreadyRegistered) {
    return (
      <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Checking your account…
        </div>
      </div>
    );
  }

  if (sessionMissingForComplete && !isCompleting) {
    return (
      <div className="rounded-3xl border border-border/80 bg-card p-6 text-center shadow-xl shadow-primary/5 sm:p-8">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
          <AlertTriangle className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-foreground">Your session has expired</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Sign in again to finish setting up your GreenBasket profile.
        </p>
        <Button asChild className="mt-5 h-11 w-full rounded-xl">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </div>
    );
  }

  if (isCompleting) {
    return (
      <CompleteRegistrationForm
        sessionEmail={sessionUser?.email ?? ''}
        defaultName={sessionUser?.name ?? ''}
        setupError={setupError}
        submitting={finishing}
        onRetry={() => void retrySetup()}
        onComplete={onComplete}
      />
    );
  }

  const registering = registerForm.formState.isSubmitting || finishing;

  return (
    <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
      <div className="mb-6">
        <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary">
          <UserPlus className="size-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">Create your account</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Join GreenBasket to shop fresh groceries or open your own store.
        </p>
      </div>

      {setupError && (
        <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive" role="alert">
          <p className="font-semibold">Profile setup needs another try</p>
          <p className="mt-1">{setupError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void retrySetup()}
            disabled={registering}
            className="mt-2 h-8 rounded-lg bg-card"
          >
            <RefreshCw className="size-3.5" />
            Retry setup
          </Button>
        </div>
      )}

      <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="register-name">Full name</Label>
          <Input
            id="register-name"
            autoComplete="name"
            placeholder="e.g. Nusrat Jahan"
            aria-invalid={Boolean(registerForm.formState.errors.name)}
            className="h-11 rounded-xl border-border/80 bg-background"
            {...registerForm.register('name')}
          />
          <FieldError message={registerForm.formState.errors.name?.message} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-email">Email address</Label>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(registerForm.formState.errors.email)}
            className="h-11 rounded-xl border-border/80 bg-background"
            {...registerForm.register('email')}
          />
          <FieldError message={registerForm.formState.errors.email?.message} />
        </div>

        <Controller
          control={registerForm.control}
          name="role"
          render={({ field }) => (
            <RoleSelect id="register-role" value={field.value} onChange={field.onChange} />
          )}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="register-phone">Phone number (optional)</Label>
            <Input
              id="register-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="01712345678"
              aria-invalid={Boolean(registerForm.formState.errors.phone)}
              aria-describedby="register-phone-hint"
              className="h-11 rounded-xl border-border/80 bg-background"
              {...registerForm.register('phone')}
            />
            <p id="register-phone-hint" className="text-xs text-muted-foreground">
              11 digits, starting with 01. Used to prefill checkout.
            </p>
            <FieldError message={registerForm.formState.errors.phone?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-address">Delivery address (optional)</Label>
            <Input
              id="register-address"
              autoComplete="street-address"
              placeholder="House, road, area, city"
              aria-invalid={Boolean(registerForm.formState.errors.address)}
              className="h-11 rounded-xl border-border/80 bg-background"
              {...registerForm.register('address')}
            />
            <FieldError message={registerForm.formState.errors.address?.message} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-photo">Photo URL (optional)</Label>
          <Input
            id="register-photo"
            type="url"
            placeholder="https://example.com/photo.jpg"
            aria-invalid={Boolean(registerForm.formState.errors.photoURL)}
            className="h-11 rounded-xl border-border/80 bg-background"
            {...registerForm.register('photoURL')}
          />
          <FieldError message={registerForm.formState.errors.photoURL?.message} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-password">Password</Label>
          <div className="relative">
            <Input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Create a strong password"
              aria-invalid={Boolean(registerForm.formState.errors.password)}
              className="h-11 rounded-xl border-border/80 bg-background pr-10"
              {...registerForm.register('password')}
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
          <PasswordRules password={registerPassword || ''} />
          <FieldError message={registerForm.formState.errors.password?.message} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="register-confirm">Confirm password</Label>
          <Input
            id="register-confirm"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Repeat your password"
            aria-invalid={Boolean(registerForm.formState.errors.confirmPassword)}
            className="h-11 rounded-xl border-border/80 bg-background"
            {...registerForm.register('confirmPassword')}
          />
          <FieldError message={registerForm.formState.errors.confirmPassword?.message} />
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={registering}
          className="h-11 w-full rounded-xl text-sm font-semibold"
        >
          {registering ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="size-4" aria-hidden="true" />
          )}
          {registering ? 'Creating your account…' : 'Create account'}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        <span className="text-xs font-medium text-muted-foreground">or</span>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </div>

      <GoogleButton label="Sign up with Google" />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-primary hover:text-primary/80">
          Sign in
        </Link>
      </p>
    </div>
  );
}

function CompleteRegistrationForm({
  sessionEmail,
  defaultName,
  setupError,
  submitting,
  onRetry,
  onComplete,
}: {
  sessionEmail: string;
  defaultName: string;
  setupError: string | null;
  submitting: boolean;
  onRetry: () => void;
  onComplete: (values: CompleteValues) => Promise<void>;
}) {
  const completeForm = useForm<CompleteValues>({
    resolver: zodResolver(completeSchema),
    defaultValues: {
      name: defaultName,
      phone: '',
      address: '',
      photoURL: '',
      role: 'customer',
    },
  });

  return (
    <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
      <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary">
        <UserPlus className="size-5" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">Finish your registration</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Signed in as <span className="font-medium text-foreground">{sessionEmail}</span>. Choose how you
        want to use GreenBasket.
      </p>

      {setupError && (
        <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive" role="alert">
          <p className="font-semibold">Profile setup needs another try</p>
          <p className="mt-1">{setupError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            disabled={submitting}
            className="mt-2 h-8 rounded-lg bg-card"
          >
            {submitting ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            Retry setup
          </Button>
        </div>
      )}

      <form onSubmit={completeForm.handleSubmit(onComplete)} className="mt-5 space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="complete-name">Full name</Label>
          <Input
            id="complete-name"
            autoComplete="name"
            aria-invalid={Boolean(completeForm.formState.errors.name)}
            className="h-11 rounded-xl border-border/80 bg-background"
            {...completeForm.register('name')}
          />
          <FieldError message={completeForm.formState.errors.name?.message} />
        </div>

        <Controller
          control={completeForm.control}
          name="role"
          render={({ field }) => (
            <RoleSelect id="complete-role" value={field.value} onChange={field.onChange} />
          )}
        />

        <div className="space-y-1.5">
          <Label htmlFor="complete-phone">Phone number (optional)</Label>
          <Input
            id="complete-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="01712345678"
            aria-invalid={Boolean(completeForm.formState.errors.phone)}
            aria-describedby="complete-phone-hint"
            className="h-11 rounded-xl border-border/80 bg-background"
            {...completeForm.register('phone')}
          />
          <p id="complete-phone-hint" className="text-xs text-muted-foreground">
            11 digits, starting with 01. Used to prefill checkout.
          </p>
          <FieldError message={completeForm.formState.errors.phone?.message} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="complete-address">Delivery address (optional)</Label>
          <Input
            id="complete-address"
            autoComplete="street-address"
            placeholder="House, road, area, city"
            aria-invalid={Boolean(completeForm.formState.errors.address)}
            className="h-11 rounded-xl border-border/80 bg-background"
            {...completeForm.register('address')}
          />
          <FieldError message={completeForm.formState.errors.address?.message} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="complete-photo">Photo URL (optional)</Label>
          <Input
            id="complete-photo"
            type="url"
            placeholder="https://example.com/photo.jpg"
            aria-invalid={Boolean(completeForm.formState.errors.photoURL)}
            className="h-11 rounded-xl border-border/80 bg-background"
            {...completeForm.register('photoURL')}
          />
          <FieldError message={completeForm.formState.errors.photoURL?.message} />
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={submitting}
          className="h-11 w-full rounded-xl text-sm font-semibold"
        >
          {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {submitting ? 'Completing setup…' : 'Complete registration'}
        </Button>
      </form>
    </div>
  );
}
