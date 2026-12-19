import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard, User, Briefcase, FileText,
  Users, Settings, BarChart3, Award, ClipboardList, Plus,
  Clock, BookOpen, Flag, Layers, FolderOpen, Bookmark,
  Target, Trophy, AlertTriangle, Code2, Wallet,
  Building2, History, ScrollText, Calendar, ChevronDown, ChevronRight
} from 'lucide-react';

const workerPrimary = [
  { to: '/worker/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/worker/jobs', label: 'Find Jobs', icon: Briefcase },
  { to: '/worker/active-jobs', label: 'Active Jobs', icon: Clock },
  { to: '/worker/applications', label: 'Applications', icon: FileText },
  { to: '/worker/skills', label: 'Skills', icon: Award },
  { to: '/worker/wallet', label: 'Wallet', icon: Wallet },
  { to: '/worker/profile', label: 'My Profile', icon: User },
  { to: '/interviews', label: 'Interviews', icon: Calendar },
];

const workerMore = [
  { to: '/worker/assessments', label: 'Assessments', icon: ClipboardList },
  { to: '/worker/code-challenges', label: 'Code Sandbox (L3)', icon: Code2 },
  { to: '/worker/completed-jobs', label: 'Completed Jobs', icon: History },
  { to: '/worker/portfolio', label: 'Portfolio', icon: FolderOpen },
  { to: '/worker/proof-of-work', label: 'Proof of Work', icon: BookOpen },
  { to: '/worker/bookmarks', label: 'Saved Jobs', icon: Bookmark },
  { to: '/worker/skill-gap', label: 'Skill Gap', icon: Target },
  { to: '/worker/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/worker/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/worker/disputes', label: 'Disputes', icon: AlertTriangle },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const employerPrimary = [
  { to: '/employer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employer/post-job', label: 'Post a Job', icon: Plus },
  { to: '/employer/my-jobs', label: 'My Jobs', icon: Briefcase },
  { to: '/employer/applications', label: 'Applications', icon: FileText },
  { to: '/employer/active-projects', label: 'Active Projects', icon: Clock },
  { to: '/employer/recommended-workers', label: 'Find Workers', icon: Users },
  { to: '/employer/wallet', label: 'Wallet', icon: Wallet },
  { to: '/employer/profile', label: 'Company Profile', icon: Building2 },
];

const employerMore = [
  { to: '/interviews', label: 'Interviews', icon: Calendar },
  { to: '/employer/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/employer/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/employer/disputes', label: 'Disputes', icon: AlertTriangle },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const adminPrimary = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/admin/disputes', label: 'Disputes', icon: AlertTriangle },
  { to: '/admin/reports', label: 'Reports', icon: Flag },
  { to: '/admin/audit-logs', label: 'Audit Log', icon: ScrollText },
];

const adminMore = [
  { to: '/admin/skills', label: 'Skills', icon: Layers },
  { to: '/admin/assessments', label: 'Assessments', icon: ClipboardList },
  { to: '/admin/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const [showMore, setShowMore] = useState(false);

  const primary = user?.role === 'worker' ? workerPrimary
    : user?.role === 'employer' ? employerPrimary
      : adminPrimary;

  const more = user?.role === 'worker' ? workerMore
    : user?.role === 'employer' ? employerMore
      : adminMore;

  const renderLink = (link) => (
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
    </NavLink>
  );

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={onClose} />
      )}

      <aside className={`no-print fixed top-16 left-0 bottom-0 z-40 w-64 bg-card border-r border-border transition-transform duration-200 overflow-y-auto
        ${open ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        <div className="p-4 space-y-1">
          <p className="font-mono text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-3 mb-3">
            {user?.role === 'worker' ? 'Worker Workspace' : user?.role === 'employer' ? 'Client Workspace' : 'Administration'}
          </p>

          {primary.map(renderLink)}

          <div className="pt-3 mt-3 border-t border-border/60">
            <button
              type="button"
              onClick={() => setShowMore((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
            >
              <span>More Tools</span>
              {showMore ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            </button>
            {showMore && (
              <div className="mt-1 space-y-1">
                {more.map(renderLink)}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
