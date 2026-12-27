'use client';

import { createContext, useContext } from 'react';
import type { ManagerApprovalStatus, Role, StoreRef, UserProfile } from '@/types/api';

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

export type AuthContextValue = {
  sessionUser: SessionUser | null;
  profile: UserProfile | null;
  isLoading: boolean;
  needsProfile: boolean;
  profileError: unknown;
  role: Role | null;
  managerApprovalStatus: ManagerApprovalStatus | null;
  store: StoreRef | null;
  isSigningOut: boolean;
  refetchProfile: () => Promise<unknown>;
  refetchSession: () => Promise<unknown>;
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
