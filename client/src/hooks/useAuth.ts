import { useAppSelector } from '@/app/hooks';
import type { Role } from '@/types';

export function useAuth() {
  const { user, isAuthenticated, accessToken } = useAppSelector((s) => s.auth);

  const hasRole = (...roles: Role[]) => !!user && roles.includes(user.role);

  return {
    user,
    isAuthenticated,
    accessToken,
    isPatient: user?.role === 'PATIENT',
    isDoctor: user?.role === 'DOCTOR',
    isReceptionist: user?.role === 'RECEPTIONIST',
    isAdmin: user?.role === 'ADMIN',
    hasRole,
  };
}
