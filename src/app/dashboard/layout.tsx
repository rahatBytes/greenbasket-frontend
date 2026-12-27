'use client';

import { usePathname } from 'next/navigation';
import RoleGuard from '@/components/auth/RoleGuard';
import DashboardShell from '@/components/dashboard/DashboardShell';
import type { Role } from '@/types/api';

const ROLES: Role[] = ['admin', 'manager', 'customer'];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const segment = pathname.split('/')[2];
  const role = ROLES.includes(segment as Role) ? (segment as Role) : null;

  if (!role) return <>{children}</>;

  return (
    <RoleGuard role={role}>
      <DashboardShell role={role}>{children}</DashboardShell>
    </RoleGuard>
  );
}
