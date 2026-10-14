import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

const TOKEN_KEY = 'lnf_ldce_token';
const USER_KEY = 'lnf_ldce_user';

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_KEY) || null;
    } catch {
      return null;
    }
  });

  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem(USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState(true);

  // Validate token and synchronize current user session on initial load
  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      const currentToken = localStorage.getItem(TOKEN_KEY);
      if (!currentToken) {
        if (isMounted) setIsLoading(false);
        return;
      }

      try {
        const response = await authApi.getMe();
        if (isMounted && response.success && response.user) {
          setUser(response.user);
          localStorage.setItem(USER_KEY, JSON.stringify(response.user));
        }
      } catch (err) {
        console.warn('Session verification failed, logging out:', err.message);
        if (isMounted) {
          setUser(null);
          setToken(null);
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    verifySession();

    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
      try {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      } catch {}
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);

    return () => {
      isMounted = false;
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  const isAuthenticated = Boolean(user && token);

  /**
   * Log in user with identifier (email or enrollment) and password
   */
  const login = async ({ identifier, email, password }) => {
    const loginPayload = {
      identifier: identifier || email,
      password,
    };

    const res = await authApi.login(loginPayload);

    if (res.success && res.token && res.user) {
      setToken(res.token);
      setUser(res.user);
      try {
        localStorage.setItem(TOKEN_KEY, res.token);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      } catch (e) {
        console.warn('LocalStorage error:', e);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('auth:login', { detail: res.user }));
      }
      return { success: true, user: res.user, token: res.token };
    }

    throw new Error(res.message || 'Login failed');
  };

  /**
   * Register a new student or staff account
   */
  const register = async ({ role, name, email, enrollment, enrollmentNumber, password }) => {
    const registerPayload = {
      role: role || 'student',
      name: name?.trim(),
      email: email?.trim().toLowerCase(),
      enrollmentNumber: (enrollmentNumber || enrollment || '').trim(),
      password,
    };

    const res = await authApi.register(registerPayload);

    if (res.success && res.token && res.user) {
      setToken(res.token);
      setUser(res.user);
      try {
        localStorage.setItem(TOKEN_KEY, res.token);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      } catch (e) {
        console.warn('LocalStorage error:', e);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('auth:login', { detail: res.user }));
      }
      return { success: true, user: res.user, token: res.token };
    }

    throw new Error(res.message || 'Registration failed');
  };

  /**
   * Refresh current user profile and points from server
   */
  const refreshUser = async () => {
    try {
      const response = await authApi.getMe();
      if (response && response.success && response.user) {
        setUser(response.user);
        try {
          localStorage.setItem(USER_KEY, JSON.stringify(response.user));
        } catch (_) {}
        return response.user;
      }
    } catch (_) {}
    return null;
  };

  /**
   * Log out user and purge credentials
   */
  const logout = () => {
    setUser(null);
    setToken(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:logout'));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
        isMockAuth: false,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthProvider;
