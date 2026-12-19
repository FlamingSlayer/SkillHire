import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Briefcase, Users, CheckCircle, Plus, FileText,
  ArrowRight, Zap, TrendingUp, Clock, Wallet, Shield
} from 'lucide-react';
import { jobAPI, employerAPI } from '@/services/api';
import OnboardingChecklist from '@/components/common/OnboardingChecklist';

export default function EmployerDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [allJobs, setAllJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileRes, jobsRes] = await Promise.all([
          employerAPI.getProfile(),
          jobAPI.getMyJobs({ limit: 50 }),
        ]);
        setStats(profileRes.data.data);
        setAllJobs(jobsRes.data.data.jobs || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const recentJobs = allJobs.slice(0, 5);
  const employerStats = stats?.stats || {};
  const employerProfile = stats?.profile || {};

  const statCards = [
    { num: '01', label: 'Operating Balance', value: `₹${(employerProfile.walletBalance ?? 0).toLocaleString()}` },
    { num: '02', label: 'Funds in Escrow', value: `₹${(employerProfile.escrowHeld || 0).toLocaleString()}` },
    { num: '03', label: 'Jobs Posted', value: employerStats.jobsPosted || 0 },
    { num: '04', label: 'Active Jobs', value: allJobs.filter(j => j.status === 'open' || j.status === 'in-progress').length },
    { num: '05', label: 'Jobs Completed', value: employerStats.jobsCompleted || 0 },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Dark Hero Header */}
      <div className="rounded-xl bg-[#111827] text-white p-6 md:p-7 border border-white/10 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-orange-400 block">
            Client Workspace
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            {employerProfile.companyName || user?.name}
          </h1>
          <p className="text-sm text-slate-300 max-w-xl">
            Post scoped technical jobs, review matched specialists, and manage escrow payouts across active contracts.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link to="/employer/post-job">
              <Button size="sm" className="h-8 text-xs">
                <Plus size={13} className="mr-1.5" /> Post a Job
              </Button>
            </Link>
            <Link to="/employer/applications">
              <Button size="sm" variant="outline" className="h-8 text-xs bg-white/10 text-white border-white/20 hover:bg-white/20">
                Applications
              </Button>
            </Link>
            <Link to="/employer/recommended-workers">
              <Button size="sm" variant="outline" className="h-8 text-xs bg-white/10 text-white border-white/20 hover:bg-white/20">
                Find Workers
              </Button>
            </Link>
            <Link to="/employer/analytics">
              <Button size="sm" variant="outline" className="h-8 text-xs bg-white/10 text-white border-white/20 hover:bg-white/20">
                Analytics
              </Button>
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-3 text-center">
            <p className="text-xl font-bold text-orange-400">{employerProfile?.totalJobsPosted || 0}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Posted</p>
          </div>
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-3 text-center">
            <p className="text-xl font-bold text-emerald-400">{employerProfile?.totalJobsCompleted || 0}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Completed</p>
          </div>
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-3 text-center">
            <p className="text-xl font-bold text-amber-400">{employerProfile?.overallRating?.toFixed(1) || '0.0'}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Rating</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <OnboardingChecklist
        role="employer"
        steps={[
          { label: 'Upload logo & tagline', to: '/employer/profile', done: Boolean(employerProfile?.logo && employerProfile?.tagline) },
          { label: 'Post your first job', to: '/employer/post-job', done: (employerProfile?.totalJobsPosted || 0) > 0 },
          { label: 'Browse verified talent', to: '/employer/recommended-workers', done: (employerProfile?.totalJobsCompleted || 0) > 0 },
        ]}
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {statCards.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <span className="font-mono text-xs font-semibold text-primary block mb-2">{stat.num}</span>
              <p className="font-mono text-2xl font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Jobs */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Briefcase size={20} className="text-primary" />
            My Jobs
          </CardTitle>
          <Link to="/employer/my-jobs">
            <Button variant="ghost" size="sm" className="text-primary">
              View All <ArrowRight size={14} className="ml-1" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {recentJobs.length > 0 ? (
            <div className="space-y-3">
              {recentJobs.map((job) => (
                <Link key={job._id} to="/employer/my-jobs" className="block">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors group">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium group-hover:text-primary transition-colors truncate">{job.title}</h4>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span>{job.duration}</span>
                        <span>₹{job.budget?.toLocaleString()}</span>
                        <span>{job.applicantCount || 0} applicants</span>
                      </div>
                    </div>
                    <Badge
                      variant={
                        job.status === 'open' ? 'success' :
                          job.status === 'in-progress' ? 'warning' :
                            job.status === 'completed' ? 'info' : 'secondary'
                      }
                      className="capitalize ml-3"
                    >
                      {job.status}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Briefcase size={40} className="mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground mb-3">No jobs posted yet</p>
              <Link to="/employer/post-job">
                <Button><Plus size={16} className="mr-2" /> Post Your First Job</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
