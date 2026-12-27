import type { Metadata } from 'next';
import PageHeader from '@/components/dashboard/PageHeader';
import ProfileForm from '@/components/dashboard/ProfileForm';

export const metadata: Metadata = { title: 'Manager profile' };

export default function ManagerProfilePage() {
  return (
    <div>
      <PageHeader title="Profile" description="Update your personal details and contact information." />
      <ProfileForm />
    </div>
  );
}
