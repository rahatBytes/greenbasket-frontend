import type { Metadata } from 'next';
import PageHeader from '@/components/dashboard/PageHeader';
import ProfileForm from '@/components/dashboard/ProfileForm';

export const metadata: Metadata = { title: 'My profile' };

export default function CustomerProfilePage() {
  return (
    <div>
      <PageHeader title="Profile" description="Update your personal details, phone number and delivery address." />
      <ProfileForm />
    </div>
  );
}
