import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { setUnauthorizedHandler } from '../api/request';
import type { User } from '../types/user';
import {
  getStoredUser,
  getToken,
  removeStoredUser,
  removeToken,
  setStoredUser,
  setToken,
} from '../utils/auth';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoggedIn: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function parseStoredUser(): User | null {
  const raw = getStoredUser();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(getToken);
  const [user, setUser] = useState<User | null>(parseStoredUser);

  const login = useCallback((newToken: string, newUser: User) => {
    setToken(newToken);
    setStoredUser(JSON.stringify(newUser));
    setTokenState(newToken);
    setUser(newUser);
  }, []);

  const logout = useCallback(() => {
    removeToken();
    removeStoredUser();
    setTokenState(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((newUser: User) => {
    setStoredUser(JSON.stringify(newUser));
    setUser(newUser);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      removeToken();
      removeStoredUser();
      setTokenState(null);
      setUser(null);
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    });
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isLoggedIn: !!token,
      login,
      logout,
      updateUser,
    }),
    [user, token, login, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
