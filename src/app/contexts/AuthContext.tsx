import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiClient } from '../modules/utils/apiClient';

interface User {
  id: string;
  username: string;
  name: string;
  role: string;
  tenant_id?: number | null;
  branch_id?: number | null;
  tenant_name?: string | null;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  tenantId: number | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [tenantId, setTenantId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('token');
    if (storedUser && storedToken) {
      try {
        const parsedUser = JSON.parse(storedUser);
        const normalizedUser = {
          ...parsedUser,
          tenant_name: parsedUser?.tenant_name || null,
        };
        setUser(normalizedUser);
        setTenantId(normalizedUser?.tenant_id ?? null);
      } catch {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        localStorage.removeItem('refresh_token');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const response = await apiClient.post<{ token: string; refresh_token: string; user: User }>('/auth/login', { username, password });
      
      if (response.success && response.data) {
        const currentUser = response.data.user;
        const userWithTenant = {
          ...currentUser,
          tenant_name: (response.data as any).tenant_name || currentUser.tenant_name || null,
        };
        setUser(userWithTenant);
        setTenantId(userWithTenant?.tenant_id ?? null);
        localStorage.setItem('user', JSON.stringify(userWithTenant));
        localStorage.setItem('token', response.data.token);
        if ((response.data as any).refresh_token) {
          localStorage.setItem('refresh_token', (response.data as any).refresh_token);
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    setTenantId(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, tenantId, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
