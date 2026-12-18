import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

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
      const token = localStorage.getItem('accessToken');
      const savedUser = localStorage.getItem('user');
      
      if (token && savedUser) {
        try {
          setUser(JSON.parse(savedUser));
          const res = await authAPI.getMe();
          setUser(res.data.data.user);
          setProfile(res.data.data.profile);
        } catch (error) {
          if (error.response?.status === 401) {
            logout();
          } else {
            console.warn('Unable to refresh the current user profile:', error.message);
          }
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    const { user: userData, accessToken, refreshToken } = res.data.data;
    
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('user', JSON.stringify(userData));
    
    setUser(userData);
    
    // Fetch full profile
    const profileRes = await authAPI.getMe();
    setProfile(profileRes.data.data.profile);
    
    return userData;
  };

  const register = async (data) => {
    const res = await authAPI.register(data);
    const { user: userData, accessToken, refreshToken } = res.data.data;
    
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    localStorage.setItem('user', JSON.stringify(userData));
    
    setUser(userData);
    
    const profileRes = await authAPI.getMe();
    setProfile(profileRes.data.data.profile);
    
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setUser(null);
    setProfile(null);
  };

  const updateUser = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const updateProfile = (profileData) => {
    setProfile(profileData);
  };

  const completeOAuthLogin = async (accessToken, refreshToken) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    const res = await authAPI.getMe();
    const userData = res.data.data.user;
    localStorage.setItem('user', JSON.stringify(userData));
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
