import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AuthContext, type AuthContextValue } from './AuthContext';
import { AUTH_LOGOUT_EVENT, tokenStorage } from '../api/axiosClient';
import { fetchMe, loginRequest } from '../api/auth.api';
import type { AuthUser } from '../types';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  // If a token exists, we must check it before deciding what to show
  const [loading, setLoading] = useState<boolean>(() => tokenStorage.get() !== null);

  // On page load: restore the session from the saved token
  useEffect(() => {
    if (!tokenStorage.get()) return;
    fetchMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  // The axios interceptor fires this event when the token has expired
  useEffect(() => {
    const handleLogout = () => setUser(null);
    window.addEventListener(AUTH_LOGOUT_EVENT, handleLogout);
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, handleLogout);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { token } = await loginRequest(email, password);
    tokenStorage.set(token);
    setUser(await fetchMe()); // /auth/me also returns the permissions list
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login,
      logout,
      hasPermission: (...codes: string[]) =>
        user !== null && codes.some((code) => user.permissions.includes(code)),
    }),
    [user, loading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}