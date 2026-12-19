import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';
import { disconnectSocket } from '../lib/socket';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const res = await authAPI.getMe();
        setUser(res.data.data.user);
        setProfile(res.data.data.profile);
      } catch (error) {
        if (error.response?.status !== 401) {
          console.warn('Unable to refresh the current user profile:', error.message);
        }
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, []);

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { user: userData } = res.data.data;
    setUser(userData);
    const profileRes = await authAPI.getMe();
    setProfile(profileRes.data.data.profile);
    return userData;
  };

  const register = async (data) => {
    const res = await authAPI.register(data);
    const { user: userData } = res.data.data;
    setUser(userData);
    const profileRes = await authAPI.getMe();
    setProfile(profileRes.data.data.profile);
    return userData;
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // ignore network error during logout
    }
    disconnectSocket();
    setUser(null);
    setProfile(null);
  };

  const updateUser = (userData) => {
    setUser(userData);
  };

  const updateProfile = (profileData) => {
    setProfile(profileData);
  };

  const completeOAuthLogin = async () => {
    const res = await authAPI.getMe();
    const userData = res.data.data.user;
    setUser(userData);
    setProfile(res.data.data.profile);
    return userData;
  };

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      login, register, logout, completeOAuthLogin,
      updateUser, updateProfile,
      isAuthenticated: !!user,
      isWorker: user?.role === 'worker',
      isEmployer: user?.role === 'employer',
      isAdmin: user?.role === 'admin',
    }}>
      {children}
    </AuthContext.Provider>
  );
};
