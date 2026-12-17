import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null); // 'student' | 'teacher' | null
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data?.data?.user || null);
      setRole(res.data?.data?.role || null);
    } catch {
      setUser(null);
      setRole(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const loginStudent = async (credentials) => {
    const res = await api.post('/auth/student/login', credentials);
    const data = res.data?.data;
    setUser(data?.user || null);
    setRole(data?.role || 'student');
    return data;
  };

  const loginTeacher = async (credentials) => {
    const res = await api.post('/auth/teacher/login', credentials);
    const data = res.data?.data;
    setUser(data?.user || null);
    setRole(data?.role || 'teacher');
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
      setRole(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        loading,
        isAuthenticated: Boolean(user && role),
        setUser,
        refreshSession,
        loginStudent,
        loginTeacher,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
