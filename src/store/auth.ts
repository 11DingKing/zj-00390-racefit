import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, UserRole } from '../../shared/types';

interface AuthState {
  user: User | null;
  token: string | null;
  login: (user: User, token: string) => void;
  logout: () => void;
  hasRole: (role: UserRole | UserRole[]) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      login: (user: User, token: string) => {
        localStorage.setItem('token', token);
        set({ user, token });
      },
      logout: () => {
        localStorage.removeItem('token');
        set({ user: null, token: null });
      },
      hasRole: (role) => {
        const { user } = get();
        if (!user) return false;
        return Array.isArray(role) ? role.includes(user.role) : user.role === role;
      },
    }),
    {
      name: 'racefit-auth-storage',
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
);
