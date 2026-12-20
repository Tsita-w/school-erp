import { createContext } from 'react';
import type { AuthUser } from '../types';

export interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean; // true while we check an existing token on page load
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasPermission: (...codes: string[]) => boolean;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);