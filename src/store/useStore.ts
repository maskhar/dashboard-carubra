import { create } from 'zustand';
import type { UserProfile } from '../types';

interface AppState {
  user: UserProfile | null;
  isSidebarOpen: boolean;
  theme: 'light' | 'dark';
  setUser: (user: UserProfile | null) => void;
  toggleSidebar: () => void;
  toggleTheme: () => void;
}

export const useStore = create<AppState>((set) => ({
  user: null,
  isSidebarOpen: true,
  theme: (localStorage.getItem('theme') as 'light' | 'dark') || 'light',
  setUser: (user) => set({ user }),
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  toggleTheme: () => set((state) => {
    const newTheme = state.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', newTheme);
    return { theme: newTheme };
  }),
}));
