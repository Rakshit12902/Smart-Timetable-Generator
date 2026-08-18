import { create } from 'zustand';

export type Role = 'SuperAdmin' | 'Admin' | 'Faculty';

interface AuthState {
  role: Role;
  contextId: string | null;
  contextName: string | null;
  user: any | null;
  setAuth: (role: Role, contextId?: string | null, contextName?: string | null, user?: any) => void;
  updateUser: (updatedUser: any) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  role: null as unknown as Role, // Start as null until AuthContext sets it
  contextId: null,
  contextName: null,
  user: null,
  setAuth: (role, contextId = null, contextName = null, user = null) => set({ role, contextId, contextName, user }),
  updateUser: (updatedUser) => set((state) => {
    const newUser = { ...(state.user || {}), ...updatedUser };
    localStorage.setItem('user', JSON.stringify(newUser));
    const fullName = `${newUser.first_name || newUser.firstName || ''} ${newUser.last_name || newUser.lastName || ''}`.trim();
    return { 
      user: newUser,
      contextName: fullName || state.contextName
    };
  }),
  logout: () => set({ role: null as unknown as Role, contextId: null, contextName: null, user: null }),
}));
