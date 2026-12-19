import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Briefcase, Users, TrendingUp, Star, Plus, ArrowRight, CheckCircle2, Sparkles, Download, Printer
} from 'lucide-react';
import { analyticsAPI } from '@/services/api';
import ActivitySummaryCard from '@/components/analytics/ActivitySummaryCard';
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis,
  CartesianGrid, Tooltip
} from 'recharts';

const tooltipStyle = {
  background: '#111827',
  border: '1px solid #374151',
  borderRadius: '8px',
  fontSize: 12,
  color: '#F9FAFB',
};

const STATUS_META = {
  open: { label: 'Open', bar: 'bg-orange-500', dot: 'bg-orange-500' },
  'in-progress': { label: 'In Progress', bar: 'bg-amber-500', dot: 'bg-amber-500' },
  completed: { label: 'Completed', bar: 'bg-emerald-600', dot: 'bg-emerald-600' },
  cancelled: { label: 'Cancelled', bar: 'bg-rose-500', dot: 'bg-rose-500' },
};

export default function EmployerAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('all'); // all | 90d | 30d
  const [hireGoal, setHireGoal] = useState(() => Number(localStorage.getItem('skillhire_hire_goal')) || 5);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(hireGoal));

  useEffect(() => {
    analyticsAPI.getEmployerAnalytics()
      .then((res) => setData(res.data.data))
      .catch((error) => console.error(error))
      .finally(() => setLoading(false));
  }, []);

  const saveHireGoal = (e) => {
    e.preventDefault();
    const num = Math.max(1, Number(goalDraft) || 5);
    setHireGoal(num);
    localStorage.setItem('skillhire_hire_goal', String(num));
    setEditingGoal(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <Card className="p-12 text-center space-y-3">
        <p className="font-bold text-lg">No hiring insights yet</p>
        <p className="text-sm text-muted-foreground">Post your first job to unlock live funnel metrics and applicant analytics.</p>
        <Link to="/employer/post-job" className="inline-block">
          <Button size="sm"><Plus size={14} className="mr-1.5" /> Post a Job</Button>
        </Link>
      </Card>
    );
  }

  const metrics = data.profileMetrics || {};
  const funnel = data.hiringFunnel || {};
  const applied = funnel.applicationsReceived || 0;
  const shortlisted = funnel.shortlisted || 0;
  const hired = funnel.selected || 0;
  const convRate = Math.round(Number(funnel.conversionRate) || 0);
  const statusList = data.statusBreakdown || [];
  const totalStatus = statusList.reduce((sum, s) => sum + (s.count || 0), 0);
  const periodLimit = period === '30d' ? 1 : period === '90d' ? 3 : 999;
  const monthlyJobs = (data.monthlyJobsPosted || []).slice(-periodLimit);
  const hireGoalPct = Math.min(100, Math.round((hired / Math.max(hireGoal, 1)) * 100));
  const avgApplicants = metrics.totalJobsPosted > 0 ? (applied / metrics.totalJobsPosted).toFixed(1) : '0.0';

  const handleExportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Jobs Posted', metrics.totalJobsPosted || 0],
      ['Jobs Completed', metrics.totalJobsCompleted || 0],
      ['Applications Received', applied],
      ['Shortlisted', shortlisted],
      ['Hired', hired],
      ['Conversion Rate (%)', convRate],
      ['Avg Applicants Per Job', avgApplicants],
      ['Company Rating', (metrics.overallRating || 0).toFixed(1)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'skillhire-hiring-analytics.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Bold Dark Executive Hero */}
      <div className="rounded-xl bg-[#111827] text-white p-6 md:p-7 border border-white/10 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-orange-400">
              <TrendingUp size={13} /> Company Hiring Insights
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {convRate}%
              <span className="text-sm font-normal text-slate-400 ml-2">applicant-to-hire conversion</span>
            </h1>
            <p className="text-sm text-slate-300 max-w-xl">
              {applied > 0
                ? `${applied} applications received across ${metrics.totalJobsPosted || 0} posted roles (${avgApplicants} avg per job).`
                : 'Post a role to start tracking candidates, response speed, and hiring outcomes.'}
            </p>
            <div className="no-print flex flex-wrap items-center gap-2 pt-2">
              {[
                { key: 'all', label: 'All Time' },
                { key: '90d', label: 'Last 90d' },
                { key: '30d', label: 'Last 30d' },
              ].map((pOpt) => (
                <button
                  key={pOpt.key}
                  type="button"
                  onClick={() => setPeriod(pOpt.key)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    period === pOpt.key
                      ? 'bg-orange-500 text-white'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  {pOpt.label}
                </button>
              ))}
              <span className="h-4 w-px bg-white/20 mx-1 hidden sm:inline-block" />
              <Link to="/employer/post-job">
                <Button size="sm" className="h-8 text-xs gap-1.5">
                  <Plus size={13} /> Post New Job
                </Button>
              </Link>
              <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5 bg-white/10 text-white border-white/20 hover:bg-white/20" onClick={handleExportCsv}>
                <Download size={13} /> Export CSV
              </Button>
              <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5 bg-white/10 text-white border-white/20 hover:bg-white/20" onClick={() => window.print()}>
                <Printer size={13} /> Print / PDF
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-3 text-center">
              <p className="text-2xl font-bold text-orange-400">{metrics.totalJobsPosted || 0}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Posted</p>
            </div>
            <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-3 text-center">
              <p className="text-2xl font-bold text-emerald-400">{metrics.totalJobsCompleted || 0}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Completed</p>
            </div>
            <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-3 text-center">
              <p className="text-2xl font-bold text-amber-400 flex items-center justify-center gap-1">
                <Star size={16} className="fill-amber-400" />
                {(metrics.overallRating || 0).toFixed(1)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Rating</p>
            </div>
          </div>
        </div>
      </div>

      {/* Hiring Goal Tracker */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm font-bold flex items-center gap-2">
            <Users size={16} className="text-primary" /> Hiring Goal Tracker
          </CardTitle>
          <button
            type="button"
            onClick={() => { setGoalDraft(String(hireGoal)); setEditingGoal(!editingGoal); }}
            className="text-xs text-primary font-medium hover:underline"
          >
            {editingGoal ? 'Cancel' : 'Edit Target'}
          </button>
        </CardHeader>
        <CardContent className="space-y-3">
          {editingGoal ? (
            <form onSubmit={saveHireGoal} className="flex gap-2 max-w-xs">
              <input
                type="number"
                min="1"
                value={goalDraft}
                onChange={(e) => setGoalDraft(e.target.value)}
                className="flex-1 h-9 rounded-md border border-input bg-background px-3 text-sm"
                placeholder="Target hires"
              />
              <Button type="submit" size="sm">Save</Button>
            </form>
          ) : (
            <>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-2xl font-bold">{hired} <span className="text-sm font-normal text-muted-foreground">/ {hireGoal} hires</span></p>
                  <p className="text-xs text-muted-foreground">{Math.max(0, hireGoal - hired)} remaining to hit your hiring target</p>
                </div>
                <span className="font-mono text-sm font-bold text-primary">{hireGoalPct}%</span>
              </div>
              <div className="h-3 w-full rounded-full bg-secondary overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full transition-all duration-500" style={{ width: `${hireGoalPct}%` }} />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Bento Grid: Funnel + Portfolio Mix + Next Action */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. Candidate Funnel */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Users size={16} className="text-primary" /> Hiring Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {[
              { label: 'Applications', count: applied, pct: applied > 0 ? 100 : 0, color: 'bg-orange-500' },
              { label: 'Shortlisted', count: shortlisted, pct: applied > 0 ? Math.round((shortlisted / applied) * 100) : 0, color: 'bg-amber-500' },
              { label: 'Hired', count: hired, pct: applied > 0 ? Math.round((hired / applied) * 100) : 0, color: 'bg-emerald-600' },
            ].map((s) => (
              <div key={s.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium">{s.label}</span>
                  <span className="font-mono font-bold">{s.count} <span className="text-muted-foreground font-normal">({s.pct}%)</span></span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
                  <div className={`h-full rounded-full ${s.color}`} style={{ width: `${s.count > 0 ? Math.max(s.pct, 6) : 0}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* 2. Job Portfolio Breakdown */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Briefcase size={16} className="text-sky-600" /> Job Status Mix
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {totalStatus > 0 ? (
              <>
                <div className="h-4 w-full rounded-full overflow-hidden flex bg-secondary">
                  {statusList.map((entry) => {
                    const meta = STATUS_META[entry.status] || { bar: 'bg-slate-500' };
                    return (
                      <div
                        key={entry.status}
                        className={`h-full ${meta.bar}`}
                        style={{ width: `${(entry.count / totalStatus) * 100}%` }}
                      />
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {statusList.map((entry) => {
                    const meta = STATUS_META[entry.status] || { label: entry.status, dot: 'bg-slate-500' };
                    return (
                      <div key={entry.status} className="flex items-center justify-between p-2 rounded bg-secondary/40 border border-border">
                        <span className="flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                          {meta.label}
                        </span>
                        <span className="font-mono font-bold">{entry.count}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-xs text-muted-foreground py-8 text-center">No jobs posted yet.</p>
            )}
          </CardContent>
        </Card>

        {/* 3. Smart Action Card */}
        <Card className="border-border bg-card flex flex-col justify-between">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Sparkles size={16} className="text-primary" /> Hiring Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-secondary/40 border border-border">
              <span className="text-muted-foreground">Avg applicants / job</span>
              <span className="font-mono font-bold text-foreground">{avgApplicants}</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-secondary/40 border border-border">
              <span className="text-muted-foreground">Completion ratio</span>
              <span className="font-mono font-bold text-foreground">
                {metrics.totalJobsPosted > 0
                  ? `${Math.round(((metrics.totalJobsCompleted || 0) / metrics.totalJobsPosted) * 100)}%`
                  : '0%'}
              </span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 size={13} /> Escrow Protected
              </span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">Active</span>
            </div>
            <Link to="/employer/recommended-workers" className="block pt-1">
              <Button size="sm" variant="outline" className="w-full h-8 text-xs gap-1.5">
                Invite Matched Talent <ArrowRight size={13} />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Combined Monthly Hiring Volume Chart */}
      <ActivitySummaryCard
        mode="employer"
        rows={monthlyJobs}
        activeCount={(metrics.totalJobsPosted || 0) + (metrics.totalJobsCompleted || 0) + hired}
      />

      {monthlyJobs.length > 0 && (
        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-600" /> Monthly Hiring Volume
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <ComposedChart data={monthlyJobs}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Jobs Posted" fill="#EA580C" radius={[6, 6, 0, 0]} maxBarSize={44} />
                <Line type="monotone" dataKey="count" stroke="#111827" strokeWidth={2} dot={{ r: 3, fill: '#111827' }} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
