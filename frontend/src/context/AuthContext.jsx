import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as auth from '../lib/auth';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const token = await auth.getIdToken();
    if (!token) {
      setUser(null);
      return null;
    }
    try {
      const me = await api.me();
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const login = async (email, password) => {
    await auth.signIn(email, password);
    return refresh();
  };

  const register = async ({ name, email, password, role, region }) => {
    await auth.signUp({ name, email, password });
    await auth.signIn(email, password);
    await api.me();
    const updated = await api.updateMe(
      role === 'VOLUNTARIO' ? { name, region } : { name, region, role: 'RECEPTOR' },
    );
    setUser(updated);
    return updated;
  };

  const logout = () => {
    auth.signOut();
    setUser(null);
  };

  const save = async (data) => {
    const updated = await api.updateMe(data);
    setUser(updated);
    return updated;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh, save }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
