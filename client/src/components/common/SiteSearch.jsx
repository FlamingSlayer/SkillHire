import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { jobAPI } from '@/services/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, ArrowRight } from 'lucide-react';
import { trackEvent } from '@/lib/utm';

const PUBLIC_ITEMS = [
  { label: 'Home & Overview', path: '/', category: 'Page', keywords: 'home landing overview' },
  { label: 'Sign In', path: '/login', category: 'Auth', keywords: 'login sign in account' },
  { label: 'Open Account (Register)', path: '/register', category: 'Auth', keywords: 'register sign up create account' },
  { label: 'Reset Password', path: '/forgot-password', category: 'Auth', keywords: 'forgot password reset' },
  { label: 'Privacy Policy', path: '/privacy-policy', category: 'Legal', keywords: 'privacy policy cookies data' },
  { label: 'Terms and Conditions', path: '/terms', category: 'Legal', keywords: 'terms conditions escrow rules' },
];

const ROLE_ITEMS = {
  worker: [
    { label: 'Worker Dashboard', path: '/worker/dashboard', category: 'Workspace', keywords: 'dashboard home overview' },
    { label: 'Find Jobs', path: '/worker/jobs', category: 'Jobs', keywords: 'jobs browse search flash' },
    { label: 'Active Jobs & Submissions', path: '/worker/active-jobs', category: 'Jobs', keywords: 'active deliverables submit' },
    { label: 'Completed Jobs & Reviews', path: '/worker/completed-jobs', category: 'Jobs', keywords: 'completed history feedback' },
    { label: 'My Applications', path: '/worker/applications', category: 'Jobs', keywords: 'applications status' },
    { label: 'Skills & Proficiency', path: '/worker/skills', category: 'Verification', keywords: 'skills proficiency levels' },
    { label: 'Skill Assessments (Level 2)', path: '/worker/assessments', category: 'Verification', keywords: 'assessments quiz test proctored' },
    { label: 'Code Sandbox (Level 3)', path: '/worker/code-challenges', category: 'Verification', keywords: 'code sandbox challenges vm' },
    { label: 'Escrow & Wallet', path: '/worker/wallet', category: 'Finance', keywords: 'wallet escrow payout balance' },
    { label: 'Skill Gap Analysis', path: '/worker/skill-gap', category: 'Insights', keywords: 'skill gap market demand' },
    { label: 'Worker Analytics', path: '/worker/analytics', category: 'Insights', keywords: 'analytics charts metrics' },
    { label: 'Proof of Work', path: '/worker/proof-of-work', category: 'Profile', keywords: 'proof of work portfolio' },
    { label: 'Portfolio Projects', path: '/worker/portfolio', category: 'Profile', keywords: 'portfolio projects' },
    { label: 'My Profile & GitHub Sync', path: '/worker/profile', category: 'Profile', keywords: 'profile github pdf' },
    { label: 'Saved Bookmarks', path: '/worker/bookmarks', category: 'Jobs', keywords: 'bookmarks saved' },
    { label: 'Messages', path: '/worker/chat', category: 'Communication', keywords: 'chat messages' },
    { label: 'Notifications', path: '/worker/notifications', category: 'Communication', keywords: 'notifications alerts' },
    { label: 'Leaderboard', path: '/worker/leaderboard', category: 'Community', keywords: 'leaderboard rankings' },
    { label: 'Disputes', path: '/worker/disputes', category: 'Support', keywords: 'disputes resolution' },
  ],
  employer: [
    { label: 'Client Dashboard', path: '/employer/dashboard', category: 'Workspace', keywords: 'dashboard home overview' },
    { label: 'Post a Job / Flash Task', path: '/employer/post-job', category: 'Hiring', keywords: 'post job flash task scope' },
    { label: 'My Posted Jobs', path: '/employer/my-jobs', category: 'Hiring', keywords: 'my jobs manage cancel' },
    { label: 'Applications & Deliverables', path: '/employer/applications', category: 'Hiring', keywords: 'applications applicants review' },
    { label: 'Active Projects', path: '/employer/active-projects', category: 'Hiring', keywords: 'active projects submissions approve' },
    { label: 'Find Workers', path: '/employer/recommended-workers', category: 'Talent', keywords: 'find workers search talent' },
    { label: 'Company Profile', path: '/employer/profile', category: 'Profile', keywords: 'company profile' },
    { label: 'Escrow & Wallet', path: '/employer/wallet', category: 'Finance', keywords: 'wallet escrow release balance' },
    { label: 'Hiring Analytics', path: '/employer/analytics', category: 'Insights', keywords: 'analytics funnel charts' },
    { label: 'Messages', path: '/employer/chat', category: 'Communication', keywords: 'chat messages' },
    { label: 'Notifications', path: '/employer/notifications', category: 'Communication', keywords: 'notifications alerts' },
    { label: 'Leaderboard', path: '/employer/leaderboard', category: 'Community', keywords: 'leaderboard top specialists' },
    { label: 'Disputes', path: '/employer/disputes', category: 'Support', keywords: 'disputes resolution' },
  ],
  admin: [
    { label: 'Admin Dashboard', path: '/admin/dashboard', category: 'Admin', keywords: 'admin stats overview' },
    { label: 'User Management', path: '/admin/users', category: 'Admin', keywords: 'users suspend activate' },
    { label: 'Platform Jobs', path: '/admin/jobs', category: 'Admin', keywords: 'jobs moderate cancel' },
    { label: 'Skill Taxonomy', path: '/admin/skills', category: 'Admin', keywords: 'skills taxonomy' },
    { label: 'Manage Assessments', path: '/admin/assessments', category: 'Admin', keywords: 'assessments create quiz' },
    { label: 'Abuse Reports', path: '/admin/reports', category: 'Admin', keywords: 'reports moderation' },
    { label: 'Dispute Resolution', path: '/admin/disputes', category: 'Admin', keywords: 'disputes escrow resolve' },
    { label: 'Notifications', path: '/admin/notifications', category: 'Admin', keywords: 'notifications' },
    { label: 'Leaderboard', path: '/admin/leaderboard', category: 'Community', keywords: 'leaderboard' },
  ],
};

export default function SiteSearch({ className = '' }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [liveJobs, setLiveJobs] = useState([]);
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!open || !isAuthenticated || !query.trim() || user?.role !== 'worker') {
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await jobAPI.getAll({ search: query.trim(), limit: 5 });
        setLiveJobs(res.data?.data?.jobs || []);
      } catch {
        setLiveJobs([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [open, query, isAuthenticated, user?.role]);

  const routeItems = useMemo(() => {
    const roleSpecific = user?.role ? ROLE_ITEMS[user.role] || [] : [];
    const base = [...roleSpecific, ...PUBLIC_ITEMS];
    if (!query.trim()) return base.slice(0, 8);
    const q = query.toLowerCase();
    return base.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [query, user?.role]);

  const handleSelect = (path, label) => {
    trackEvent('site_search_select', { query, destination: path, label });
    setOpen(false);
    setQuery('');
    navigate(path);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open site search"
        className={`h-9 inline-flex items-center gap-2 rounded-sm border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-secondary transition-colors duration-150 ${className}`}
      >
        <Search size={14} className="text-primary" />
        <span className="hidden sm:inline">Search</span>
        <kbd className="hidden md:inline-block rounded-sm border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
          Ctrl K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <DialogHeader className="p-5 pb-3 mb-0 border-b border-border bg-secondary/40">
            <DialogTitle className="text-base">Search SkillHire</DialogTitle>
            <DialogDescription className="text-xs">
              Jump to pages, tools, or open contracts
            </DialogDescription>
            <div className="relative mt-3">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a page, skill, or job title..."
                className="pl-9"
              />
            </div>
          </DialogHeader>

          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {routeItems.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => handleSelect(item.path, item.label)}
                className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-secondary/60 transition-colors duration-150"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">{item.label}</p>
                  <p className="font-mono text-xs text-muted-foreground">{item.path}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{item.category}</Badge>
                  <ArrowRight size={14} className="text-muted-foreground" />
                </div>
              </button>
            ))}

            {liveJobs.length > 0 && (
              <div className="bg-secondary/30">
                <p className="px-5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Matching Open Jobs
                </p>
                {liveJobs.map((job) => (
                  <button
                    key={job._id}
                    type="button"
                    onClick={() => handleSelect(`/worker/jobs/${job._id}`, job.title)}
                    className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-secondary/60 transition-colors duration-150"
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground">{job.title}</p>
                      <p className="font-mono text-xs text-muted-foreground">₹{job.budget?.toLocaleString()} · {job.duration}</p>
                    </div>
                    <Badge variant="default">Job</Badge>
                  </button>
                ))}
              </div>
            )}

            {routeItems.length === 0 && liveJobs.length === 0 && (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No matching pages or jobs found for "{query}".
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
