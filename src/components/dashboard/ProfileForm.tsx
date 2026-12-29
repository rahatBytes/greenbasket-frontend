'use client';

import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Save, Trash2, Upload, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/useAuth';
import api, { getApiError } from '@/lib/axiosInstance';
import { validateImageFile } from '@/lib/imageUpload';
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
});

type FormValues = z.infer<typeof schema>;

export default function ProfileForm() {
  const { profile } = useAuth();
  if (!profile) {
    return <div className="h-96 max-w-2xl animate-pulse rounded-2xl bg-muted" aria-hidden="true" />;
  }
  return <ProfileFormFields profile={profile} />;
}

function ProfileFormFields({ profile }: { profile: UserProfile }) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    },
  });

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const watchedName = useWatch({ control, name: 'name' });
  const shownPhoto = removePhoto ? '' : (previewUrl ?? profile?.photoURL ?? '');
  const hasPhotoChange = Boolean(imageFile) || (removePhoto && Boolean(profile?.photoURL));
  const hasChanges = isDirty || hasPhotoChange;

  const clearPhotoState = () => {
    setImageFile(null);
    setPreviewUrl(null);
    setRemovePhoto(false);
    setImageError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) {
      setImageError(problem);
      toast.error(problem);
      event.target.value = '';
      return;
    }
    setImageError(null);
    setRemovePhoto(false);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemovePhoto = () => {
    clearPhotoState();
    setRemovePhoto(true);
  };

  const handleReset = () => {
    reset({
      name: profile?.name ?? '',
      phone: profile?.phone ?? '',
      address: profile?.address ?? '',
    });
    clearPhotoState();
    setFormError(null);
  };

  const onSubmit = async (values: FormValues) => {
    setFormError(null);
    try {
      const form = new FormData();
      form.append('name', values.name.trim());
      form.append('phone', values.phone.trim());
      form.append('address', values.address.trim());
      if (imageFile) form.append('image', imageFile);
      else if (removePhoto) form.append('photoURL', '');

      const response = await api.patch<ApiEnvelope<UserProfile>>('/users/profile', form);
      const updated = response.data.data;
      queryClient.setQueryData(queryKeys.profile, updated);
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile });
      reset({
        name: updated.name ?? '',
        phone: updated.phone ?? '',
        address: updated.address ?? '',
      });
      clearPhotoState();
      toast.success('Profile updated');
    } catch (error) {
      const message = getApiError(error, 'Could not update your profile. Please try again.');
      setFormError(message);
      toast.error(message);
    }
  };

  return (
    <div className="max-w-2xl rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar className="size-16">
          {shownPhoto && (
            <AvatarImage
              key={shownPhoto}
              src={shownPhoto}
              alt={watchedName || 'Profile photo'}
              referrerPolicy="no-referrer"
            />
          )}
          <AvatarFallback className="bg-primary/10 text-lg font-bold text-primary">
            {getInitials(watchedName || profile?.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-base font-semibold text-foreground">
            <UserRound className="size-4 text-primary" aria-hidden="true" />
            {watchedName || profile?.name || 'Your profile'}
          </p>
          <p className="truncate text-sm text-muted-foreground">{profile?.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            ref={fileInputRef}
            id="profile-photo"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={isSubmitting}
            className="sr-only"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            onClick={() => fileInputRef.current?.click()}
            className="h-9 rounded-xl"
          >
            <Upload className="size-3.5" aria-hidden="true" />
            {shownPhoto ? 'Change photo' : 'Upload photo'}
          </Button>
          {shownPhoto && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSubmitting}
              onClick={handleRemovePhoto}
              className="h-9 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Remove
            </Button>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {imageFile
          ? `Selected: ${imageFile.name} — save changes to upload it.`
          : 'Upload a profile photo. JPG, PNG or WebP, up to 5 MB.'}
      </p>
      {imageError && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-destructive">
          {imageError}
        </p>
      )}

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

          <div className="space-y-1.5 sm:col-span-2">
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
            disabled={isSubmitting || !hasChanges}
            className="h-11 rounded-xl px-5 text-sm font-semibold"
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="size-4" aria-hidden="true" />
            )}
            {isSubmitting ? 'Saving…' : 'Save changes'}
          </Button>
          {hasChanges && !isSubmitting && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleReset}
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
