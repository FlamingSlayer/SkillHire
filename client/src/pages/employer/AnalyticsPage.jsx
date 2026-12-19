import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Briefcase, Users, TrendingUp, Star, CheckCircle2, Plus, ArrowRight
} from 'lucide-react';
import { analyticsAPI } from '@/services/api';
import {
  ResponsiveContainer, BarChart, Bar, AreaChart, Area,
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

const STATUS_META = {
  open: { label: 'Open', bar: 'bg-orange-500', dot: 'bg-orange-500' },
  'in-progress': { label: 'In Progress', bar: 'bg-amber-500', dot: 'bg-amber-500' },
  completed: { label: 'Completed', bar: 'bg-emerald-600', dot: 'bg-emerald-600' },
  cancelled: { label: 'Cancelled', bar: 'bg-rose-500', dot: 'bg-rose-500' },
};

export default function EmployerAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsAPI.getEmployerAnalytics()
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
        <p className="font-semibold text-foreground">No hiring analytics yet</p>
        <p className="text-sm text-muted-foreground mt-1">Post your first job to start tracking applicants and conversion rates.</p>
        <Link to="/employer/post-job" className="inline-block mt-4">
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
  const totalStatusCount = statusList.reduce((sum, s) => sum + (s.count || 0), 0);

  const radialData = [{ name: 'Conversion', value: Math.min(100, convRate), fill: convRate >= 25 ? '#059669' : '#EA580C' }];

  const kpis = [
    { label: 'Jobs Posted', value: metrics.totalJobsPosted || 0, sub: 'All-time listings', icon: Briefcase, tone: 'text-sky-600 bg-sky-500/10' },
    { label: 'Completed Jobs', value: metrics.totalJobsCompleted || 0, sub: 'Successfully closed', icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-500/10' },
    { label: 'Applications', value: applied, sub: `${shortlisted} shortlisted`, icon: Users, tone: 'text-primary bg-primary/10' },
    { label: 'Company Rating', value: (metrics.overallRating || 0).toFixed(1), sub: 'From hired specialists', icon: Star, tone: 'text-amber-500 bg-amber-500/10' },
  ];

  const stages = [
    { label: 'Applied', count: applied, note: 'Total candidates received', tone: 'border-orange-500/30 bg-orange-500/5' },
    { label: 'Shortlisted', count: shortlisted, note: applied > 0 ? `${Math.round((shortlisted / applied) * 100)}% of applicants` : 'No applicants yet', tone: 'border-amber-500/30 bg-amber-500/5' },
    { label: 'Hired', count: hired, note: shortlisted > 0 ? `${Math.round((hired / shortlisted) * 100)}% of shortlisted` : 'No hires yet', tone: 'border-emerald-500/30 bg-emerald-500/5' },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Hero Summary */}
      <Card className="border-border bg-card">
        <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <Badge variant="outline" className="text-[11px] font-medium border-primary/40 text-primary">
              Company Hiring Report
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Hiring Analytics</h1>
            <p className="text-sm text-muted-foreground">
              {applied > 0
                ? `You have turned ${applied} application${applied === 1 ? '' : 's'} into ${hired} hire${hired === 1 ? '' : 's'} (${convRate}% conversion).`
                : 'Post a role to see candidate pipeline and hiring efficiency live.'}
            </p>
            <div className="pt-1">
              <Link to="/employer/post-job">
                <Button size="sm" className="h-8 text-xs gap-1.5">
                  <Plus size={13} /> Post New Job
                </Button>
              </Link>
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
                <span className="text-xl font-bold text-foreground">{convRate}%</span>
                <span className="text-[10px] text-muted-foreground">hire rate</span>
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">Conversion Rate</p>
              <p className="text-xs text-muted-foreground mt-0.5">{hired} hired out of {applied}</p>
              <p className="text-xs text-muted-foreground">{metrics.totalJobsCompleted || 0} completed jobs</p>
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

      {/* Step-by-Step Hiring Funnel */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Users size={16} className="text-primary" /> Hiring Conversion Flow
          </CardTitle>
          <CardDescription>How candidates move through your selection stages</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
            {stages.map((st, idx) => (
              <div key={st.label} className="relative flex items-center gap-2">
                <div className={`flex-1 p-4 rounded-xl border ${st.tone}`}>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{st.label}</p>
                  <p className="text-3xl font-bold text-foreground mt-1">{st.count}</p>
                  <p className="text-xs text-muted-foreground mt-1">{st.note}</p>
                </div>
                {idx < stages.length - 1 && (
                  <ArrowRight size={18} className="hidden md:block text-muted-foreground shrink-0" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Stacked Status Breakdown Bar */}
      {totalStatusCount > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Briefcase size={16} className="text-sky-600" /> Job Portfolio Status
            </CardTitle>
            <CardDescription>{totalStatusCount} total contracts across every stage</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-4 w-full rounded-full overflow-hidden flex bg-secondary">
              {statusList.map((entry) => {
                const pct = (entry.count / totalStatusCount) * 100;
                const meta = STATUS_META[entry.status] || { bar: 'bg-slate-500' };
                return (
                  <div
                    key={entry.status}
                    className={`h-full ${meta.bar} transition-all`}
                    style={{ width: `${pct}%` }}
                    title={`${entry.status}: ${entry.count}`}
                  />
                );
              })}
            </div>
            <div className="flex flex-wrap gap-4 text-xs">
              {statusList.map((entry) => {
                const meta = STATUS_META[entry.status] || { label: entry.status, dot: 'bg-slate-500' };
                return (
                  <div key={entry.status} className="flex items-center gap-1.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                    <span className="font-medium text-foreground capitalize">{meta.label}</span>
                    <span className="text-muted-foreground font-mono">({entry.count})</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-600" /> Monthly Hiring Volume
            </CardTitle>
            <CardDescription>Number of jobs posted each month</CardDescription>
          </CardHeader>
          <CardContent>
            {data.monthlyJobsPosted?.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.monthlyJobsPosted}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Jobs Posted" fill="#EA580C" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">No monthly posting data yet.</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Star size={16} className="text-amber-500" /> Specialist Feedback Trend
            </CardTitle>
            <CardDescription>Ratings received after escrow release</CardDescription>
          </CardHeader>
          <CardContent>
            {data.ratingHistory?.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={data.ratingHistory}>
                  <defs>
                    <linearGradient id="empFeedbackGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D97706" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#D97706" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="jobTitle" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="rating" stroke="#D97706" fill="url(#empFeedbackGrad)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">No ratings received yet.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
