'use client';

import { useState, useEffect, createContext, useContext } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  entraLogin: () => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  isEntraConfigured: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  login: async () => {},
  entraLogin: async () => {},
  logout: () => {},
  isAuthenticated: false,
  isEntraConfigured: false,
});

export function useAuth() {
  return useContext(AuthContext);
}

function saveAuth(token: string, user: AuthUser) {
  localStorage.setItem('rh_token', token);
  localStorage.setItem('rh_user', JSON.stringify(user));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Initialize from localStorage synchronously to avoid redirect flash
  const [user, setUser] = useState<AuthUser | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = localStorage.getItem('rh_user');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });
  const [token, setToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('rh_token');
  });
  const router = useRouter();

  const isEntraConfigured = !!(
    process.env.NEXT_PUBLIC_AZURE_AD_CLIENT_ID &&
    process.env.NEXT_PUBLIC_AZURE_AD_TENANT_ID
  );

  useEffect(() => {
    const savedToken = localStorage.getItem('rh_token');
    const savedUser = localStorage.getItem('rh_user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error('Invalid credentials');
    const data = await res.json();
    setToken(data.accessToken);
    setUser(data.user);
    saveAuth(data.accessToken, data.user);
    // Redirect based on role
    if (data.user.role === 'super_admin' || data.user.role === 'research_admin' || data.user.role === 'department_admin') {
      router.push('/admin');
    } else {
      router.push('/portal');
    }
  };

  const entraLogin = async () => {
    if (!isEntraConfigured) {
      throw new Error('Entra ID is not configured. Set NEXT_PUBLIC_AZURE_AD_CLIENT_ID and NEXT_PUBLIC_AZURE_AD_TENANT_ID.');
    }

    // Dynamically import MSAL to avoid build errors when not configured
    const { PublicClientApplication } = await import('@azure/msal-browser');

    const msalConfig = {
      auth: {
        clientId: process.env.NEXT_PUBLIC_AZURE_AD_CLIENT_ID!,
        authority: `https://login.microsoftonline.com/${process.env.NEXT_PUBLIC_AZURE_AD_TENANT_ID}`,
        redirectUri: process.env.NEXT_PUBLIC_AZURE_AD_REDIRECT_URI || window.location.origin + '/admin',
      },
    };

    const msalInstance = new PublicClientApplication(msalConfig);

    try {
      const loginResponse = await msalInstance.loginPopup({
        scopes: ['openid', 'profile', 'email', `api://${process.env.NEXT_PUBLIC_AZURE_AD_CLIENT_ID}/access_as_user`],
      });

      // Exchange Entra ID token for local JWT
      const res = await fetch(`${API_BASE}/api/auth/azure-ad`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${loginResponse.accessToken}`,
        },
      });

      if (!res.ok) throw new Error('Entra ID authentication failed');
      const data = await res.json();
      setToken(data.accessToken);
      setUser(data.user);
      saveAuth(data.accessToken, data.user);
      router.push('/admin');
    } catch (err: any) {
      console.error('Entra ID login error:', err);
      throw err;
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('rh_token');
    localStorage.removeItem('rh_user');
    router.push('/admin/login');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, entraLogin, logout, isAuthenticated: !!token, isEntraConfigured }}>
      {children}
    </AuthContext.Provider>
  );
}
