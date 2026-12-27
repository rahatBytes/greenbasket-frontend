'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Save, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import api, { getApiError } from '@/lib/axiosInstance';
import { queryKeys } from '@/lib/queryKeys';
import { getInitials } from '@/lib/utils';
import type { ApiEnvelope, UserProfile } from '@/types/api';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]*$/, 'Use digits, spaces, + or - only')
    .max(20, 'Phone number is too long'),
  address: z.string().trim().max(300, 'Address is too long'),
  photoURL: z
    .string()
    .trim()
    .url('Enter a valid image URL')
    .max(500, 'URL is too long')
    .or(z.literal('')),
});

type FormValues = z.infer<typeof schema>;

export default function ProfileForm() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: profile?.name ?? '',
      phone: profile?.phone ?? '',
      address: profile?.address ?? '',
      photoURL: profile?.photoURL ?? '',
    },
  });

  useEffect(() => {
    if (profile) {
      reset({
        name: profile.name ?? '',
        phone: profile.phone ?? '',
        address: profile.address ?? '',
        photoURL: profile.photoURL ?? '',
      });
    }
  }, [profile, reset]);

  const watchedPhoto = useWatch({ control, name: 'photoURL' });
  const watchedName = useWatch({ control, name: 'name' });

  const onSubmit = async (values: FormValues) => {
    setFormError(null);
    try {
      const response = await api.patch<ApiEnvelope<UserProfile>>('/users/profile', {
        name: values.name.trim(),
        phone: values.phone.trim(),
        address: values.address.trim(),
        photoURL: values.photoURL.trim(),
      });
      const updated = response.data.data;
      queryClient.setQueryData(queryKeys.profile, updated);
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      reset({
        name: updated.name ?? '',
        phone: updated.phone ?? '',
        address: updated.address ?? '',
        photoURL: updated.photoURL ?? '',
      });
      toast.success('Profile updated');
    } catch (error) {
      const message = getApiError(error, 'Could not update your profile. Please try again.');
      setFormError(message);
      toast.error(message);
    }
  };

  return (
    <div className="max-w-2xl rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          {watchedPhoto && <AvatarImage src={watchedPhoto} alt={watchedName || 'Profile photo'} referrerPolicy="no-referrer" />}
          <AvatarFallback className="bg-primary/10 text-lg font-bold text-primary">
            {getInitials(watchedName || profile?.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-base font-semibold text-foreground">
            <UserRound className="size-4 text-primary" aria-hidden="true" />
            {watchedName || profile?.name || 'Your profile'}
          </p>
          <p className="truncate text-sm text-muted-foreground">{profile?.email}</p>
        </div>
      </div>

      {formError && (
        <p role="alert" className="mt-4 rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
          {formError}
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Full name</Label>
            <Input
              id="profile-name"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              className="h-11 rounded-xl border-border/80 bg-background"
              {...register('name')}
            />
            {errors.name && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Email address</Label>
            <Input
              id="profile-email"
              type="email"
              value={profile?.email ?? ''}
              readOnly
              disabled
              className="h-11 rounded-xl border-border/80 bg-muted"
            />
            <p className="text-[11px] text-muted-foreground">Email is used for sign in and cannot be changed here.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-phone">Phone number</Label>
            <Input
              id="profile-phone"
              type="tel"
              autoComplete="tel"
              placeholder="01XXXXXXXXX"
              aria-invalid={Boolean(errors.phone)}
              className="h-11 rounded-xl border-border/80 bg-background"
              {...register('phone')}
            />
            {errors.phone && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="profile-photo">Photo URL</Label>
            <Input
              id="profile-photo"
              type="url"
              placeholder="https://example.com/photo.jpg"
              aria-invalid={Boolean(errors.photoURL)}
              className="h-11 rounded-xl border-border/80 bg-background"
              {...register('photoURL')}
            />
            {errors.photoURL && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.photoURL.message}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-address">Delivery address</Label>
          <Textarea
            id="profile-address"
            rows={3}
            placeholder="House, road, area, city"
            aria-invalid={Boolean(errors.address)}
            className="min-h-20 rounded-xl border-border/80 bg-background"
            {...register('address')}
          />
          {errors.address && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.address.message}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 pt-1">
          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting || !isDirty}
            className="h-11 rounded-xl px-5 text-sm font-semibold"
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            {isSubmitting ? 'Saving…' : 'Save changes'}
          </Button>
          {isDirty && !isSubmitting && (
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                reset({
                  name: profile?.name ?? '',
                  phone: profile?.phone ?? '',
                  address: profile?.address ?? '',
                  photoURL: profile?.photoURL ?? '',
                })
              }
              className="h-11 rounded-xl"
            >
              Reset
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
