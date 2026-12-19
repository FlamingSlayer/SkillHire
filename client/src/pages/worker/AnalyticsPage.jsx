import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Star, CheckCircle2, ShieldCheck, ArrowRight,
  IndianRupee, Target, Clock, Award, TrendingUp, Briefcase, Download, Printer
} from 'lucide-react';
import { analyticsAPI, leaderboardAPI } from '@/services/api';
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

function ScoreMeter({ label, value, colorClass = 'bg-primary', suffix = '%' }) {
  const safe = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="font-mono font-bold text-foreground">{safe}{suffix}</span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 ${colorClass}`} style={{ width: `${safe}%` }} />
      </div>
    </div>
  );
}

export default function WorkerAnalyticsPage() {
  const [data, setData] = useState(null);
  const [marketGaps, setMarketGaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('all'); // all | 90d | 30d
  const [goal, setGoal] = useState(() => Number(localStorage.getItem('skillhire_worker_goal')) || 25000);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(goal));

  useEffect(() => {
    Promise.all([
      analyticsAPI.getWorkerAnalytics(),
      leaderboardAPI.getSkillGapAnalysis().catch(() => ({ data: { data: { missingSkills: [] } } })),
    ])
      .then(([analyticsRes, gapRes]) => {
        setData(analyticsRes.data.data);
        const rawGaps = gapRes.data?.data?.missingSkills || gapRes.data?.data?.recommendations || [];
        setMarketGaps(Array.isArray(rawGaps) ? rawGaps.slice(0, 5) : []);
      })
      .catch((error) => console.error(error))
      .finally(() => setLoading(false));
  }, []);

  const saveGoal = (e) => {
    e.preventDefault();
    const num = Math.max(1000, Number(goalDraft) || 25000);
    setGoal(num);
    localStorage.setItem('skillhire_worker_goal', String(num));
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
        <p className="font-bold text-lg">Your performance report is ready to begin</p>
        <p className="text-sm text-muted-foreground">Complete a verification test or apply to a job to see live insights here.</p>
        <Link to="/worker/jobs" className="inline-block">
          <Button size="sm">Browse Open Jobs</Button>
        </Link>
      </Card>
    );
  }

  const metrics = data.profileMetrics || {};
  const appStats = data.applicationStats || {};
  const skillGrowth = data.skillGrowth || [];
  const categories = data.categoryBreakdown || [];
  const verifiedSkills = skillGrowth.filter((s) => s.verified);
  const pendingSkills = skillGrowth.filter((s) => !s.verified);
  const verificationPct = skillGrowth.length > 0 ? Math.round((verifiedSkills.length / skillGrowth.length) * 100) : 0;

  const monthlyEarnings = data.monthlyEarnings || [];
  const monthlyJobs = data.monthlyJobs || [];
  const periodLimit = period === '30d' ? 1 : period === '90d' ? 3 : 999;
  const filteredEarnings = monthlyEarnings.slice(-periodLimit);
  const filteredJobs = monthlyJobs.slice(-periodLimit);
  const totalEarnings = filteredEarnings.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const goalPct = Math.min(100, Math.round((totalEarnings / Math.max(goal, 1)) * 100));

  // Merge monthly earnings & jobs into one combined chart dataset
  const monthMap = new Map();
  filteredEarnings.forEach((e) => {
    monthMap.set(e.month, { month: e.month, earnings: Number(e.amount) || 0, jobs: 0 });
  });
  filteredJobs.forEach((j) => {
    const existing = monthMap.get(j.month) || { month: j.month, earnings: 0, jobs: 0 };
    existing.jobs = Number(j.count) || 0;
    monthMap.set(j.month, existing);
  });
  const combinedMonthly = Array.from(monthMap.values());

  const ratingScore = Math.round(((metrics.overallRating || 0) / 5) * 100);
  const strengthScore = Math.round(
    Math.min(100, (metrics.reliabilityScore || 0) * 0.4 + verificationPct * 0.35 + ratingScore * 0.25)
  );

  const totalApplied = appStats.total || 0;
  const totalAccepted = appStats.accepted || appStats.selected || Math.round((totalApplied * (appStats.successRate || 0)) / 100);

  const handleExportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Total Earnings (INR)', totalEarnings],
      ['Profile Strength (%)', strengthScore],
      ['Overall Rating', (metrics.overallRating || 0).toFixed(1)],
      ['Jobs Completed', metrics.totalJobsCompleted || 0],
      ['Reliability Score (%)', metrics.reliabilityScore || 0],
      ['On-Time Rate (%)', metrics.onTimeRate || 0],
      ['Proposal Win Rate (%)', appStats.successRate || 0],
      ['Verified Skills', `${verifiedSkills.length}/${skillGrowth.length}`],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'skillhire-worker-analytics.csv';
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
              <TrendingUp size={13} /> Specialist Insights
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              ₹{totalEarnings.toLocaleString('en-IN')}
              <span className="text-sm font-normal text-slate-400 ml-2">total released earnings</span>
            </h1>
            <p className="text-sm text-slate-300 max-w-xl">
              {pendingSkills.length > 0
                ? `${verifiedSkills.length} of ${skillGrowth.length} skills verified. Verify ${pendingSkills.length} more to climb client rankings.`
                : 'Your profile strength and verification metrics are up to date.'}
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
              <p className="text-2xl font-bold text-orange-400">{strengthScore}%</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Strength</p>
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

      {/* Goal Tracker + Market Demand Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="border-border bg-card">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Target size={16} className="text-primary" /> Earning Goal Tracker
            </CardTitle>
            <button
              type="button"
              onClick={() => { setGoalDraft(String(goal)); setEditingGoal(!editingGoal); }}
              className="text-xs text-primary font-medium hover:underline"
            >
              {editingGoal ? 'Cancel' : 'Edit Target'}
            </button>
          </CardHeader>
          <CardContent className="space-y-3">
            {editingGoal ? (
              <form onSubmit={saveGoal} className="flex gap-2">
                <input
                  type="number"
                  min="1000"
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  className="flex-1 h-9 rounded-md border border-input bg-background px-3 text-sm"
                  placeholder="Target ₹"
                />
                <Button type="submit" size="sm">Save</Button>
              </form>
            ) : (
              <>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-2xl font-bold">₹{totalEarnings.toLocaleString('en-IN')}</p>
                    <p className="text-xs text-muted-foreground">of ₹{goal.toLocaleString('en-IN')} target</p>
                  </div>
                  <Badge variant={goalPct >= 100 ? 'success' : 'secondary'} className="font-mono text-xs">
                    {goalPct}%
                  </Badge>
                </div>
                <div className="h-3 w-full rounded-full bg-secondary overflow-hidden">
                  <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${goalPct}%` }} />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-600" /> In-Demand Skills Snapshot
            </CardTitle>
            <Link to="/worker/skill-gap" className="text-xs text-primary font-medium hover:underline">
              Full Report
            </Link>
          </CardHeader>
          <CardContent>
            {marketGaps.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {marketGaps.map((g, idx) => (
                  <Badge key={idx} variant="outline" className="text-xs">
                    {g.name || g.skillName || g.skill || 'Skill'}
                    {g.demandCount ? ` · ${g.demandCount} jobs` : ''}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Your current skills cover active marketplace demand. Check the full Skill Gap report anytime.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bento Grid: Scoreboard + Application Funnel + Work Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. Performance Scoreboard */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Award size={16} className="text-primary" /> Performance Scoreboard
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ScoreMeter label="Reliability Score" value={metrics.reliabilityScore || 0} colorClass="bg-primary" />
            <ScoreMeter label="On-Time Delivery" value={metrics.onTimeRate || 0} colorClass="bg-emerald-600" />
            <ScoreMeter label="Skill Verification" value={verificationPct} colorClass="bg-sky-600" />
            <ScoreMeter label="Client Rating Score" value={ratingScore} colorClass="bg-amber-500" />
          </CardContent>
        </Card>

        {/* 2. Proposal Conversion Card */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Target size={16} className="text-emerald-600" /> Proposal Conversion
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-lg bg-secondary/40 border border-border">
                <p className="text-xs text-muted-foreground">Applied</p>
                <p className="text-2xl font-bold mt-1">{totalApplied}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <p className="text-xs text-emerald-700 dark:text-emerald-400">Hired</p>
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">{totalAccepted}</p>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Win Rate</span>
                <span className="font-bold font-mono">{appStats.successRate || 0}%</span>
              </div>
              <div className="h-3 w-full rounded-full bg-secondary overflow-hidden">
                <div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.min(100, appStats.successRate || 0)}%` }} />
              </div>
            </div>
            <Link to="/worker/jobs" className="block pt-1">
              <Button size="sm" variant="outline" className="w-full h-8 text-xs gap-1.5">
                Find More Matched Jobs <ArrowRight size={13} />
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* 3. Work Domains & Recent Ratings */}
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Briefcase size={16} className="text-amber-500" /> Categories & Reviews
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {categories.length > 0 ? (
              <div className="space-y-2.5">
                {categories.slice(0, 4).map((cat, idx) => (
                  <div key={cat.category || idx} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-secondary/40 border border-border">
                    <span className="font-medium truncate">{cat.category}</span>
                    <Badge variant="secondary" className="font-mono text-[11px]">{cat.count} jobs</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-secondary/30 border border-dashed border-border text-xs text-muted-foreground space-y-2">
                <p className="font-semibold text-foreground">No completed domains yet</p>
                <p>Once you finish your first project, your top work categories and client feedback will rank right here.</p>
              </div>
            )}

            {data.ratingHistory?.length > 0 && (
              <div className="pt-2 border-t border-border space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Latest Rating</p>
                {data.ratingHistory.slice(-2).reverse().map((r, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="truncate max-w-[170px]">{r.jobTitle}</span>
                    <span className="font-bold text-amber-500 flex items-center gap-1 shrink-0">
                      <Star size={11} className="fill-amber-500" /> {r.rating}/5
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Combined Revenue + Activity Chart (Only when real data exists) */}
      {combinedMonthly.length > 0 ? (
        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <IndianRupee size={16} className="text-emerald-600" /> Earnings vs Completed Jobs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <ComposedChart data={combinedMonthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar yAxisId="left" dataKey="earnings" name="Earnings (₹)" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={42} />
                <Line yAxisId="right" type="monotone" dataKey="jobs" name="Jobs Done" stroke="#EA580C" strokeWidth={2.5} dot={{ r: 4, fill: '#EA580C' }} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed bg-secondary/20">
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-primary/10 text-primary">
                <Clock size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold">Monthly earnings timeline starts with your first payout</p>
                <p className="text-xs text-muted-foreground">Deliver a project and approve escrow to unlock live revenue vs job volume charts.</p>
              </div>
            </div>
            <Link to="/worker/active-jobs">
              <Button size="sm" variant="outline" className="shrink-0">View Active Jobs</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <ActivitySummaryCard
        mode="worker"
        rows={combinedMonthly}
        activeCount={(metrics.totalJobsCompleted || 0) + verifiedSkills.length + (appStats.total || 0)}
      />

      {/* Skill Verification Status */}
      {skillGrowth.length > 0 && (
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-600" /> Skill Readiness ({verifiedSkills.length}/{skillGrowth.length})
              </CardTitle>
              <Link to="/worker/assessments">
                <Button size="sm" variant="outline" className="h-7 text-xs gap-1">
                  Verify Skills <ArrowRight size={12} />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {skillGrowth.map((s, i) => (
              <div
                key={i}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${
                  s.verified
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400'
                }`}
              >
                <CheckCircle2 size={12} className={s.verified ? 'opacity-100' : 'opacity-30'} />
                <span>{s.name}</span>
                <span className="opacity-70 capitalize">({s.level})</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
