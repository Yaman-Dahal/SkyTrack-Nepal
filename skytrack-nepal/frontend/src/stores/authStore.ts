import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types/flight';
import { authApi, getApiErrorMessage } from '@/utils/api';

interface RegisterInput {
  email: string;
  password: string;
  name: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterInput) => Promise<void>;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
  setUser: (user: User) => void;
  setLoading: (loading: boolean) => void;
}

function isBackendUnavailable(error: unknown): boolean {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const status = (error as { response?: { status?: number } }).response?.status;
    return !status || status >= 500;
  }
  return true;
}

function buildDemoUser(email: string, name?: string): User {
  const fallbackName = email
    .split('@')[0]
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  const now = new Date().toISOString();

  return {
    id: 'demo-user',
    email,
    full_name: name || fallbackName || 'Demo Traveller',
    nationality: 'Nepal',
    is_active: true,
    is_verified: true,
    created_at: now,
    updated_at: now,
  };
}

function decodeUserId(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}

function signInDemo(set: (state: Partial<AuthState>) => void, email: string, name?: string): void {
  const user = buildDemoUser(email, name);
  localStorage.setItem('access_token', 'demo-token');
  set({ user, accessToken: 'demo-token', isLoading: false });
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const { access_token } = await authApi.login({ email, password });
          let user: User | null = null;
          const userId = decodeUserId(access_token);

          if (userId) {
            try {
              user = await authApi.getMe(userId);
            } catch {
              user = null;
            }
          }

          if (!user) user = buildDemoUser(email);
          get().setAuth(user, access_token);
        } catch (error) {
          if (isBackendUnavailable(error)) {
            signInDemo(set, email);
            return;
          }
          set({ isLoading: false });
          throw new Error(getApiErrorMessage(error));
        }
      },

      register: async ({ email, password, name }) => {
        set({ isLoading: true });
        try {
          await authApi.register({ email, password, full_name: name, nationality: 'Nepal' });
        } catch (error) {
          if (isBackendUnavailable(error)) {
            signInDemo(set, email, name);
            return;
          }
          set({ isLoading: false });
          throw new Error(getApiErrorMessage(error));
        }

        try {
          await get().login(email, password);
        } catch (error) {
          set({ isLoading: false });
          throw new Error(getApiErrorMessage(error));
        }
      },

      setAuth: (user, token) => {
        localStorage.setItem('access_token', token);
        set({ user, accessToken: token, isLoading: false });
      },

      clearAuth: () => {
        localStorage.removeItem('access_token');
        set({ user: null, accessToken: null, isLoading: false });
      },

      setUser: (user) => set({ user }),

      setLoading: (isLoading) => set({ isLoading }),
    }),
    {
      name: 'skytrack-auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
      }),
    }
  )
);
