import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { chatAPI } from '@/services/api';
import {
  LayoutDashboard, User, Briefcase, FileText, Star, Shield,
  Users, Settings, BarChart3, Award, ClipboardList, Plus,
  CheckCircle, Clock, MessageSquare, BookOpen, Flag, Layers,
  FolderOpen, Bookmark, Target, Trophy, AlertTriangle, Code2, Wallet,
  Building2, History, Bell, ScrollText, Calendar
} from 'lucide-react';

const workerLinks = [
  { to: '/worker/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/worker/profile', label: 'My Profile', icon: User },
  { to: '/worker/skills', label: 'Skills', icon: Award },
  { to: '/worker/assessments', label: 'Assessments', icon: ClipboardList },
  { to: '/worker/code-challenges', label: 'Code Sandbox (L3)', icon: Code2 },
  { to: '/worker/jobs', label: 'Find Jobs', icon: Briefcase },
  { to: '/worker/active-jobs', label: 'Active Jobs', icon: Clock },
  { to: '/worker/completed-jobs', label: 'Completed Jobs', icon: History },
  { to: '/worker/applications', label: 'Applications', icon: FileText },
  { to: '/worker/wallet', label: 'Escrow & Wallet', icon: Wallet },
  { to: '/worker/proof-of-work', label: 'Proof of Work', icon: BookOpen },
  { to: '/worker/portfolio', label: 'Portfolio', icon: FolderOpen },
  { to: '/worker/bookmarks', label: 'Saved Jobs', icon: Bookmark },
  { to: '/worker/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/worker/skill-gap', label: 'Skill Gap', icon: Target },
  { to: '/worker/chat', label: 'Messages', icon: MessageSquare },
  { to: '/interviews', label: 'Interviews', icon: Calendar },
  { to: '/worker/notifications', label: 'Notifications', icon: Bell },
  { to: '/worker/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/worker/disputes', label: 'Disputes', icon: AlertTriangle },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const employerLinks = [
  { to: '/employer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employer/profile', label: 'Company Profile', icon: Building2 },
  { to: '/employer/post-job', label: 'Post a Job', icon: Plus },
  { to: '/employer/my-jobs', label: 'My Jobs', icon: Briefcase },
  { to: '/employer/active-projects', label: 'Active Projects', icon: Clock },
  { to: '/employer/applications', label: 'Applications', icon: FileText },
  { to: '/employer/wallet', label: 'Escrow & Wallet', icon: Wallet },
  { to: '/employer/recommended-workers', label: 'Find Workers', icon: Users },
  { to: '/employer/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/employer/chat', label: 'Messages', icon: MessageSquare },
  { to: '/interviews', label: 'Interviews', icon: Calendar },
  { to: '/employer/notifications', label: 'Notifications', icon: Bell },
  { to: '/employer/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/employer/disputes', label: 'Disputes', icon: AlertTriangle },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const adminLinks = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/admin/skills', label: 'Skills', icon: Layers },
  { to: '/admin/assessments', label: 'Assessments', icon: ClipboardList },
  { to: '/admin/reports', label: 'Reports', icon: Flag },
  { to: '/admin/disputes', label: 'Disputes', icon: AlertTriangle },
  { to: '/admin/audit-logs', label: 'Audit Log', icon: ScrollText },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    if (!user?._id || user.role === 'admin') return;
    const syncUnread = () => {
      chatAPI.getUnreadCount()
        .then((res) => setUnreadMessages(res.data?.data?.count || 0))
        .catch(() => {});
    };
    syncUnread();
    window.addEventListener('skillhire:sync-counts', syncUnread);
    return () => window.removeEventListener('skillhire:sync-counts', syncUnread);
  }, [user?._id, user?.role]);

  const links = user?.role === 'worker' ? workerLinks
    : user?.role === 'employer' ? employerLinks
      : adminLinks;

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={onClose} />
      )}

      <aside className={`no-print fixed top-16 left-0 bottom-0 z-40 w-64 bg-card border-r border-border transition-transform duration-200 overflow-y-auto
        ${open ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        <div className="p-4 space-y-1">
          <p className="font-mono text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-3">
            {user?.role === 'worker' ? 'Worker Workspace' : user?.role === 'employer' ? 'Client Workspace' : 'Administration'}
          </p>

          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-sm text-sm font-medium transition-colors duration-150
                ${isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                }`
              }
            >
              <link.icon size={16} />
              <span className="flex-1">{link.label}</span>
              {link.label === 'Messages' && unreadMessages > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-primary text-primary-foreground leading-none">
                  {unreadMessages > 99 ? '99+' : unreadMessages}
                </span>
              )}
            </NavLink>
          ))}
        </div>
      </aside>
    </>
  );
}
