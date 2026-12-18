import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { notificationAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Bell, Check, CheckCheck, Clock, Briefcase, FileText,
  ShieldCheck, AlertTriangle, MessageSquare, Star, ArrowRight, Trash2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getSocket } from '@/lib/socket';

export default function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all' or 'unread'

  useEffect(() => {
    fetchNotifications();
    if (!user?._id) return;

    const socket = getSocket(user._id);
    if (!socket) return;
    const handleNewNotif = (notif) => {
      if (notif) {
        setNotifications((prev) => [notif, ...prev]);
        setUnreadCount((c) => c + 1);
      }
    };
    socket.on('new-notification', handleNewNotif);
    return () => socket.off('new-notification', handleNewNotif);
  }, [user?._id]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationAPI.getAll();
      setNotifications(res.data.data.notifications || []);
      setUnreadCount(res.data.data.unreadCount || 0);
    } catch (err) {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id, e) => {
    e?.stopPropagation();
    try {
      await notificationAPI.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      window.dispatchEvent(new Event('skillhire:sync-counts'));
    } catch {
      toast.error('Could not mark notification as read');
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      window.dispatchEvent(new Event('skillhire:sync-counts'));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Could not mark all as read');
    }
  };

  const handleNotificationClick = (n) => {
    if (!n.isRead) {
      handleMarkAsRead(n._id);
    }

    const role = user?.role || 'worker';
    const entityType = n.data?.entityType || n.referenceType;
    const entityId = n.data?.entityId || n.referenceId;

    // Smart contextual navigation based on notification entityType & user role
    if (entityType === 'job') {
      if (role === 'worker' && entityId) {
        navigate(`/worker/jobs/${entityId}`);
      } else if (role === 'employer') {
        navigate('/employer/my-jobs');
      } else {
        navigate('/admin/jobs');
      }
    } else if (entityType === 'application') {
      if (role === 'worker') {
        navigate('/worker/applications');
      } else if (role === 'employer') {
        navigate('/employer/applications');
      } else {
        navigate('/admin/jobs');
      }
    } else if (entityType === 'escrow' || n.type?.includes('escrow') || n.type?.includes('payment') || n.type?.includes('payout')) {
      if (role === 'admin') {
        navigate('/admin/disputes');
      } else {
        navigate(`/${role}/wallet`);
      }
    } else if (entityType === 'dispute') {
      navigate(`/${role}/disputes`);
    } else if (entityType === 'chat') {
      navigate(role === 'admin' ? '/admin/dashboard' : `/${role}/chat`);
    } else if (entityType === 'feedback') {
      navigate(role === 'worker' ? '/worker/completed-jobs' : role === 'employer' ? '/employer/active-projects' : '/admin/reports');
    } else if (entityType === 'endorsement') {
      navigate(role === 'worker' ? '/worker/profile' : `/${role}/dashboard`);
    } else {
      navigate(`/${role}/dashboard`);
    }
  };

  const getIconForType = (type) => {
    if (type?.includes('accepted') || type?.includes('approved')) {
      return <ShieldCheck className="text-emerald-400" size={18} />;
    }
    if (type?.includes('rejected') || type?.includes('dispute')) {
      return <AlertTriangle className="text-destructive" size={18} />;
    }
    if (type?.includes('escrow') || type?.includes('payout')) {
      return <ShieldCheck className="text-cyan-400" size={18} />;
    }
    if (type?.includes('feedback') || type?.includes('review')) {
      return <Star className="text-amber-400" size={18} />;
    }
    if (type?.includes('chat')) {
      return <MessageSquare className="text-blue-400" size={18} />;
    }
    return <Bell className="text-primary" size={18} />;
  };

  const displayedList = filter === 'unread'
    ? notifications.filter((n) => !n.isRead)
    : notifications;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Bell size={24} className="text-primary" />
            <h1 className="text-2xl font-bold">Notifications</h1>
            {unreadCount > 0 && (
              <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">
                {unreadCount} unread
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time updates on your job applications, deliverables, escrow releases, and feedback.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAllAsRead} className="gap-1.5 text-xs">
              <CheckCheck size={14} /> Mark all read
            </Button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        <Button
          size="sm"
          variant={filter === 'all' ? 'default' : 'outline'}
          onClick={() => setFilter('all')}
          className="text-xs"
        >
          All ({notifications.length})
        </Button>
        <Button
          size="sm"
          variant={filter === 'unread' ? 'default' : 'outline'}
          onClick={() => setFilter('unread')}
          className="text-xs"
        >
          Unread ({unreadCount})
        </Button>
      </div>

      {displayedList.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
            <Bell size={48} className="opacity-20 mb-3" />
            <p className="font-medium text-foreground">No notifications</p>
            <p className="text-xs text-muted-foreground mt-1">
              {filter === 'unread' ? 'You have read all your notifications.' : 'Activity and milestones will be tracked here in real-time.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {displayedList.map((n) => (
            <Card
              key={n._id}
              onClick={() => handleNotificationClick(n)}
              className={`border transition-all cursor-pointer group ${
                n.isRead
                  ? 'bg-card/40 border-border/60 hover:border-border'
                  : 'bg-primary/5 border-primary/30 shadow-sm hover:border-primary/60'
              }`}
            >
              <CardContent className="p-4 flex items-start gap-4">
                <div className={`p-2 rounded-xl shrink-0 ${n.isRead ? 'bg-secondary/40' : 'bg-primary/10'}`}>
                  {getIconForType(n.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className={`text-sm font-semibold truncate ${n.isRead ? 'text-foreground' : 'text-primary'}`}>
                      {n.title}
                    </h3>
                    <span className="text-[11px] text-muted-foreground shrink-0 flex items-center gap-1">
                      <Clock size={11} /> {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {n.message}
                  </p>

                  <div className="flex items-center gap-2 mt-3 text-[11px] text-primary/80 font-medium">
                    <span>View details</span>
                    <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>

                {!n.isRead && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => handleMarkAsRead(n._id, e)}
                    className="h-8 w-8 text-muted-foreground hover:text-primary shrink-0"
                    title="Mark as read"
                  >
                    <Check size={14} />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
