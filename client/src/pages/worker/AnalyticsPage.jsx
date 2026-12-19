import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  TrendingUp, Star, Briefcase, Target, Clock, CheckCircle2,
  ShieldCheck, ArrowRight, IndianRupee
} from 'lucide-react';
import { analyticsAPI } from '@/services/api';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar,
  RadialBarChart, RadialBar, PolarAngleAxis,
  XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts';

const tooltipStyle = {
  background: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '8px',
  fontSize: 12,
  color: 'hsl(var(--foreground))',
  boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
};

const BAR_COLORS = ['bg-primary', 'bg-emerald-600', 'bg-amber-500', 'bg-sky-600', 'bg-slate-600'];

export default function WorkerAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    analyticsAPI.getWorkerAnalytics()
      .then((res) => setData(res.data.data))
      .catch((error) => console.error(error))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <Card className="p-12 text-center">
        <p className="font-semibold text-foreground">No analytics yet</p>
        <p className="text-sm text-muted-foreground mt-1">Apply to a job or verify a skill to start building your performance profile.</p>
        <Link to="/worker/jobs" className="inline-block mt-4">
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
  const totalEarnings = (data.monthlyEarnings || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const maxCatCount = Math.max(...categories.map((c) => c.count || 0), 1);

  const healthScore = Math.round(
    Math.min(
      100,
      ((metrics.reliabilityScore || 0) * 0.4) +
        (verificationPct * 0.35) +
        (((metrics.overallRating || 0) / 5) * 100 * 0.25)
    )
  );
  const radialData = [{ name: 'Score', value: healthScore, fill: healthScore >= 70 ? '#059669' : '#EA580C' }];

  const takeaway =
    verifiedSkills.length === 0
      ? 'Verify your first skill to boost visibility with employers.'
      : pendingSkills.length > 0
      ? `Verify ${pendingSkills.length} remaining skill${pendingSkills.length > 1 ? 's' : ''} to reach 100% profile strength.`
      : 'All listed skills are verified — you are competing at peak visibility.';

  const kpis = [
    { label: 'Total Earnings', value: `₹${totalEarnings.toLocaleString('en-IN')}`, sub: 'From released escrow', icon: IndianRupee, tone: 'text-emerald-600 bg-emerald-500/10' },
    { label: 'Overall Rating', value: `${(metrics.overallRating || 0).toFixed(1)}`, sub: 'Out of 5.0 stars', icon: Star, tone: 'text-amber-500 bg-amber-500/10' },
    { label: 'Jobs Completed', value: metrics.totalJobsCompleted || 0, sub: `${metrics.onTimeRate || 0}% delivered on time`, icon: CheckCircle2, tone: 'text-primary bg-primary/10' },
    { label: 'Proposal Win Rate', value: `${appStats.successRate || 0}%`, sub: `${appStats.total || 0} applications sent`, icon: Target, tone: 'text-sky-600 bg-sky-500/10' },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Hero Summary */}
      <Card className="border-border bg-card overflow-hidden">
        <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <Badge variant="outline" className="text-[11px] font-medium border-primary/40 text-primary">
              Specialist Performance Report
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Your Analytics</h1>
            <p className="text-sm text-muted-foreground">{takeaway}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              {['overview', 'earnings', 'skills'].map((tab) => (
                <Button
                  key={tab}
                  size="sm"
                  variant={activeTab === tab ? 'default' : 'outline'}
                  className="capitalize h-8 text-xs px-3.5"
                  onClick={() => setActiveTab(tab)}
                >
                  {tab}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-xl bg-secondary/40 border border-border shrink-0">
            <div className="w-24 h-24 relative">
              <ResponsiveContainer width="100%" height="100%">
                <RadialBarChart
                  innerRadius="72%"
                  outerRadius="100%"
                  data={radialData}
                  startAngle={90}
                  endAngle={-270}
                >
                  <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                  <RadialBar dataKey="value" cornerRadius={8} background={{ fill: 'hsl(var(--border))' }} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-foreground">{healthScore}</span>
                <span className="text-[10px] text-muted-foreground">/100</span>
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">Profile Strength</p>
              <p className="text-xs text-muted-foreground mt-0.5">Reliability: {metrics.reliabilityScore || 0}%</p>
              <p className="text-xs text-muted-foreground">Skills Verified: {verificationPct}%</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Clean 4-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="border-border bg-card">
            <CardContent className="p-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{kpi.label}</p>
                <p className="text-2xl font-bold text-foreground mt-1">{kpi.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{kpi.sub}</p>
              </div>
              <div className={`p-2.5 rounded-lg shrink-0 ${kpi.tone}`}>
                <kpi.icon size={18} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Overview / Earnings Views */}
      {(activeTab === 'overview' || activeTab === 'earnings') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp size={16} className="text-emerald-600" /> Earnings Growth
              </CardTitle>
              <CardDescription>Released escrow payouts over time</CardDescription>
            </CardHeader>
            <CardContent>
              {data.monthlyEarnings?.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={data.monthlyEarnings}>
                    <defs>
                      <linearGradient id="earnAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Earnings']} />
                    <Area type="monotone" dataKey="amount" stroke="#059669" fill="url(#earnAreaGrad)" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[260px] flex flex-col items-center justify-center text-center text-sm text-muted-foreground gap-2">
                  <IndianRupee size={28} className="opacity-30" />
                  <p>Completed payouts will chart here automatically.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Briefcase size={16} className="text-primary" /> Monthly Contracts
              </CardTitle>
              <CardDescription>Projects completed each month</CardDescription>
            </CardHeader>
            <CardContent>
              {data.monthlyJobs?.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.monthlyJobs}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" name="Completed" fill="#EA580C" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[260px] flex flex-col items-center justify-center text-center text-sm text-muted-foreground gap-2">
                  <Clock size={28} className="opacity-30" />
                  <p>No monthly job history yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Overview Secondary Row: Ranked Categories + Rating Curve */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Target size={16} className="text-primary" /> Top Work Domains
              </CardTitle>
              <CardDescription>Categories where you complete the most jobs</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {categories.length > 0 ? (
                categories.map((cat, i) => {
                  const pct = Math.round(((cat.count || 0) / maxCatCount) * 100);
                  return (
                    <div key={cat.category || i} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-foreground">{cat.category}</span>
                        <span className="font-mono text-muted-foreground">{cat.count} job{cat.count === 1 ? '' : 's'}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
                        <div className={`h-full rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground py-12 text-center">Work categories appear after your first completed contract.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Star size={16} className="text-amber-500" /> Client Rating History
              </CardTitle>
              <CardDescription>Ratings received across recent contracts</CardDescription>
            </CardHeader>
            <CardContent>
              {data.ratingHistory?.length > 0 ? (
                <ResponsiveContainer width="100%" height={230}>
                  <AreaChart data={data.ratingHistory}>
                    <defs>
                      <linearGradient id="ratingAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D97706" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#D97706" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="jobTitle" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Area type="monotone" dataKey="rating" stroke="#D97706" fill="url(#ratingAreaGrad)" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground py-12 text-center">No revealed client ratings yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Skills Breakdown */}
      {(activeTab === 'overview' || activeTab === 'skills') && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck size={17} className="text-emerald-600" /> Skill Verification Breakdown
                </CardTitle>
                <CardDescription>
                  {verifiedSkills.length} verified · {pendingSkills.length} waiting for verification
                </CardDescription>
              </div>
              <Link to="/worker/assessments">
                <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5">
                  Verify Skills <ArrowRight size={13} />
                </Button>
              </Link>
            </div>
            <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden mt-3">
              <div className="h-full bg-emerald-600 rounded-full transition-all duration-500" style={{ width: `${verificationPct}%` }} />
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-emerald-500/5 border border-emerald-500/20 space-y-2.5">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                Verified ({verifiedSkills.length})
              </p>
              {verifiedSkills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {verifiedSkills.map((s, i) => (
                    <Badge key={i} variant="success" className="text-xs capitalize">
                      {s.name} · {s.level}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No verified skills yet.</p>
              )}
            </div>

            <div className="p-4 rounded-lg bg-amber-500/5 border border-amber-500/20 space-y-2.5">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                Needs Verification ({pendingSkills.length})
              </p>
              {pendingSkills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {pendingSkills.map((s, i) => (
                    <Badge key={i} variant="outline" className="text-xs capitalize border-amber-400/50">
                      {s.name} · {s.level}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Great work — every listed skill is verified.</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
