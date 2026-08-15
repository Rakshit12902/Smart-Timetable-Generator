import { create } from 'zustand';

export type Role = 'SuperAdmin' | 'Admin' | 'Faculty' | 'Student';

interface AuthState {
  role: Role;
  contextId: string | null;
  contextName: string | null;
  user: any | null;
  setAuth: (role: Role, contextId?: string | null, contextName?: string | null, user?: any) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  role: 'Admin', // Default to Admin for now
  contextId: null,
  contextName: null,
  user: null,
  setAuth: (role, contextId = null, contextName = null, user = null) => set({ role, contextId, contextName, user }),
  logout: () => set({ role: 'Admin', contextId: null, contextName: null, user: null }),
}));
