import { create } from 'zustand';

import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  saveCurrentUser,
} from '@/lib/userStorage';
import type { User } from '@/types/user';

interface UserState {
  currentUser: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  initialize: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (username: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

export const useUserStore = create<UserState>((set) => ({
  currentUser: null,
  isAuthenticated: false,
  isLoading: true,

  initialize: async () => {
    try {
      const user = await getCurrentUser();
      set({ currentUser: user, isAuthenticated: user !== null, isLoading: false });
    } catch {
      set({ currentUser: null, isAuthenticated: false, isLoading: false });
    }
  },

  login: async (identifier: string, password: string) => {
    const result = await loginUser(identifier, password);
    if (result.success && result.user) {
      await saveCurrentUser(result.user);
      set({ currentUser: result.user, isAuthenticated: true });
      return { success: true };
    }
    return { success: false, error: result.error };
  },

  register: async (username: string, email: string, password: string) => {
    const result = await registerUser(username, email, password);
    if (result.success && result.user) {
      await saveCurrentUser(result.user);
      set({ currentUser: result.user, isAuthenticated: true });
      return { success: true, error: result.error };
    }
    return { success: false, error: result.error };
  },

  logout: async () => {
    await logoutUser();
    set({ currentUser: null, isAuthenticated: false });
  },
}));
