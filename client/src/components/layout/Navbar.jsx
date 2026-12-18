import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Bell, LogOut, Menu, X, Sun, Moon, MessageSquare } from 'lucide-react';
import BrandMark from '@/components/BrandMark';
import SiteSearch from '@/components/common/SiteSearch';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { useState, useEffect } from 'react';
import { notificationAPI, chatAPI } from '@/services/api';
import { getSocket, disconnectSocket } from '@/lib/socket';

export default function Navbar({ onToggleSidebar, sidebarOpen }) {
  const { user, logout, isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [chatUnread, setChatUnread] = useState(0);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  useEffect(() => {
    if (!isAuthenticated || !user?._id) return;

    const refreshCounts = () => {
      notificationAPI.getUnreadCount()
        .then(res => setUnreadCount(res.data.data.count || 0))
        .catch(() => { });
      chatAPI.getUnreadCount()
        .then(res => setChatUnread(res.data.data.count || 0))
        .catch(() => { });
    };

    refreshCounts();

    const socket = getSocket(user._id);
    if (!socket) return;
    const onNewNotif = () => setUnreadCount((c) => c + 1);
    const onNewMessage = (msg) => {
      if (msg?.senderId?._id !== user._id && msg?.senderId !== user._id) {
        setChatUnread((c) => c + 1);
      }
    };
    const onSyncCounts = () => refreshCounts();

    socket.on('new-notification', onNewNotif);
    socket.on('receive-message', onNewMessage);
    window.addEventListener('skillhire:sync-counts', onSyncCounts);

    return () => {
      socket.off('new-notification', onNewNotif);
      socket.off('receive-message', onNewMessage);
      window.removeEventListener('skillhire:sync-counts', onSyncCounts);
    };
  }, [isAuthenticated, user?._id]);

  const handleLogout = () => {
    disconnectSocket();
    logout();
    navigate('/login');
  };

  const getDashboardPath = () => {
    if (!user) return '/';
    switch (user.role) {
      case 'worker': return '/worker/dashboard';
      case 'employer': return '/employer/dashboard';
      case 'admin': return '/admin/dashboard';
      default: return '/';
    }
  };

  const getChatPath = () => {
    if (!user || user.role === 'admin') return '/';
    return `/${user.role}/chat`;
  };

  return (
    <>
      <nav className="no-print fixed top-0 left-0 right-0 z-50 bg-card border-b border-border">
        <div className="flex items-center justify-between h-16 px-4 md:px-6">
          <div className="flex items-center gap-3">
            {isAuthenticated && (
              <button
                type="button"
                onClick={onToggleSidebar}
                aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={sidebarOpen}
                className="p-2 rounded-sm hover:bg-secondary transition-colors duration-150 md:hidden"
              >
                {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            )}
            <Link to={getDashboardPath()} className="flex items-center gap-2.5 text-foreground">
              <BrandMark size={22} />
              <span className="font-display text-xl font-bold tracking-tight hidden sm:block">SkillHire</span>
            </Link>
          </div>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <SiteSearch />

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                aria-pressed={theme === 'dark'}
                className="h-9 w-9 inline-flex items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-secondary transition-colors duration-150"
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              {user?.role !== 'admin' && (
                <Link
                  to={getChatPath()}
                  aria-label="Messages"
                  className="relative h-9 w-9 inline-flex items-center justify-center rounded-sm hover:bg-secondary transition-colors duration-150"
                >
                  <MessageSquare size={18} className="text-foreground" />
                  {chatUnread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-sm bg-accent font-mono text-[10px] font-bold flex items-center justify-center text-accent-foreground">
                      {chatUnread > 9 ? '9+' : chatUnread}
                    </span>
                  )}
                </Link>
              )}

              <Link
                to="/notifications"
                aria-label="Notifications"
                className="relative h-9 w-9 inline-flex items-center justify-center rounded-sm hover:bg-secondary transition-colors duration-150"
              >
                <Bell size={18} className="text-foreground" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-sm bg-primary font-mono text-[10px] font-bold flex items-center justify-center text-primary-foreground">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>

              <Link
                to={user.role === 'worker' ? '/worker/profile' : user.role === 'employer' ? '/employer/profile' : '/admin/dashboard'}
                className="hidden md:flex items-center gap-2 px-3 py-1 rounded-sm border border-border bg-background hover:bg-secondary transition-colors"
                title="View profile"
              >
                <Avatar className="h-7 w-7">
                  {user.avatar && <AvatarImage src={user.avatar} alt={user.name} className="object-cover" />}
                  <AvatarFallback className="text-[11px]">
                    {user.name?.charAt(0)?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <span className="text-sm font-medium leading-tight text-foreground">{user.name}</span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{user.role}</span>
                </div>
              </Link>

              <Button
                variant="ghost"
                size="icon"
                aria-label="Sign out"
                onClick={() => setLogoutConfirmOpen(true)}
                className="text-muted-foreground hover:text-destructive"
              >
                <LogOut size={18} />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <SiteSearch />
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                aria-pressed={theme === 'dark'}
                className="h-9 w-9 inline-flex items-center justify-center rounded-sm border border-border bg-background text-foreground hover:bg-secondary transition-colors duration-150"
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <Link to="/login">
                <Button variant="ghost" size="sm">Log in</Button>
              </Link>
              <Link to="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </div>
          )}
        </div>
      </nav>

      <ConfirmDialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        title="Sign out of SkillHire?"
        description="You will need to enter your credentials again to access your workspace."
        confirmText="Sign out"
        variant="destructive"
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          handleLogout();
        }}
      />
    </>
  );
}
