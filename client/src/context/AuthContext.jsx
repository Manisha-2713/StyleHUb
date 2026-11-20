import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken, setUnauthorizedHandler } from '../api.js';

const AuthContext = createContext(null);

// The old static site kept users (with plain-text passwords), carts and orders in
// localStorage. None of it can be used any more, so it is removed for safety.
const LEGACY_KEYS = ['stylehub_users', 'stylehub_current_user', 'stylehub_cart', 'stylehub_wishlist', 'stylehub_orders'];
try { LEGACY_KEYS.forEach((k) => localStorage.removeItem(k)); } catch { /* storage blocked */ }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!getToken()) {
      setReady(true);
      return;
    }
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, [logout]);

  const login = useCallback(async (email, password) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(d.token);
    setUser(d.user);
    return d.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const d = await api('/auth/register', { method: 'POST', body: { name, email, password } });
    setToken(d.token);
    setUser(d.user);
    return d.user;
  }, []);

  const updateProfile = useCallback(async (body) => {
    const d = await api('/auth/me', { method: 'PUT', body });
    setUser(d.user);
    return d.user;
  }, []);

  const value = useMemo(
    () => ({ user, ready, isAdmin: user?.role === 'admin', login, register, logout, updateProfile }),
    [user, ready, login, register, logout, updateProfile]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
