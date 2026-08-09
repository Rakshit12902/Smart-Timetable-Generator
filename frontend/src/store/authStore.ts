import { create } from 'zustand';

type Role = 'Admin' | 'Faculty' | 'Student';

interface AuthState {
  role: Role;
  contextId: string | null;
  contextName: string | null;
  setAuth: (role: Role, contextId?: string | null, contextName?: string | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  role: 'Admin', // Default to Admin for now
  contextId: null,
  contextName: null,
  setAuth: (role, contextId = null, contextName = null) => set({ role, contextId, contextName }),
  logout: () => set({ role: 'Admin', contextId: null, contextName: null }),
}));
