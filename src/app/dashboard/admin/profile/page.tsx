import type { Metadata } from 'next';
import PageHeader from '@/components/dashboard/PageHeader';
import ProfileForm from '@/components/dashboard/ProfileForm';

export const metadata: Metadata = { title: 'Admin profile' };

export default function AdminProfilePage() {
  return (
    <div>
      <PageHeader title="Profile" description="Update your admin account details and contact information." />
      <ProfileForm />
    </div>
  );
}
