import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UserDto, Role, AuthResponse } from '../types';
import { apiClient } from '../api/client';

interface AuthContextType {
  user: UserDto | null;
  token: string | null;
  activeRole: Role;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, phone: string, password: string, role: Role) => Promise<void>;
  logout: () => void;
  switchRole: (role: Role) => void;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserDto | null>(() => {
    try {
      const savedUser = localStorage.getItem('gullydrop_user');
      if (!savedUser || savedUser === 'undefined' || savedUser === 'null') {
        localStorage.removeItem('gullydrop_user');
        return null;
      }
      return JSON.parse(savedUser);
    } catch {
      localStorage.removeItem('gullydrop_user');
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    const savedToken = localStorage.getItem('gullydrop_token');
    if (!savedToken || savedToken === 'undefined' || savedToken === 'null') {
      localStorage.removeItem('gullydrop_token');
      return null;
    }
    return savedToken;
  });

  const [activeRole, setActiveRole] = useState<Role>(() => {
    const savedRole = localStorage.getItem('gullydrop_active_role') as Role;
    if (savedRole && (savedRole === 'BUYER' || savedRole === 'SELLER' || savedRole === 'COMMUTER')) {
      return savedRole;
    }
    return 'BUYER';
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    if (token) {
      refreshUser().catch(() => {
        logout();
      });
    }
  }, [token]);

  const refreshUser = async () => {
    if (!token) return;
    try {
      const response = await apiClient.get<UserDto>('/api/users/me');
      const userData = (response.data as any)?.email ? response.data : (response.data as any)?.data;
      if (userData && userData.email) {
        setUser(userData);
        localStorage.setItem('gullydrop_user', JSON.stringify(userData));
        if (userData.roles && !userData.roles.includes(activeRole)) {
          const fallbackRole = userData.roles[0] || 'BUYER';
          setActiveRole(fallbackRole);
          localStorage.setItem('gullydrop_active_role', fallbackRole);
        }
      }
    } catch (err) {
      console.warn('Failed to refresh user profile:', err);
    }
  };

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const response = await apiClient.post<AuthResponse>('/api/auth/login', { email, password });
      const authData = (response.data as any)?.token ? response.data : (response.data as any)?.data;
      if (!authData || !authData.token) {
        throw new Error('Authentication response did not contain a valid token');
      }

      setToken(authData.token);
      setUser(authData.user);
      localStorage.setItem('gullydrop_token', authData.token);
      localStorage.setItem('gullydrop_user', JSON.stringify(authData.user));

      const initialRole = authData.user?.roles?.[0] || 'BUYER';
      setActiveRole(initialRole);
      localStorage.setItem('gullydrop_active_role', initialRole);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (fullName: string, email: string, phone: string, password: string, role: Role) => {
    setIsLoading(true);
    try {
      const response = await apiClient.post<AuthResponse>('/api/auth/register', {
        fullName,
        email,
        phone,
        password,
        roles: [role],
      });
      const authData = (response.data as any)?.token ? response.data : (response.data as any)?.data;
      if (!authData || !authData.token) {
        throw new Error('Registration response did not contain a valid token');
      }

      setToken(authData.token);
      setUser(authData.user);
      localStorage.setItem('gullydrop_token', authData.token);
      localStorage.setItem('gullydrop_user', JSON.stringify(authData.user));

      setActiveRole(role);
      localStorage.setItem('gullydrop_active_role', role);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('gullydrop_token');
    localStorage.removeItem('gullydrop_user');
    localStorage.removeItem('gullydrop_active_role');
  };

  const switchRole = (role: Role) => {
    if (user && user.roles && user.roles.includes(role)) {
      setActiveRole(role);
      localStorage.setItem('gullydrop_active_role', role);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        activeRole,
        isLoading,
        login,
        register,
        logout,
        switchRole,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
