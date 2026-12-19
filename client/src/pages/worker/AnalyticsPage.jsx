import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart3, TrendingUp, Star, Briefcase, Target, Clock, CheckCircle, ShieldCheck } from 'lucide-react';
import { analyticsAPI } from '@/services/api';
import {
  BarChart, Bar, PieChart, Pie, Cell, Legend,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';

const COLORS = ['#EA580C', '#059669', '#D97706', '#0284C7', '#475569', '#DC2626'];
const tooltipStyle = {
  background: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '6px',
  fontSize: 12,
  color: 'hsl(var(--foreground))',
};

export default function WorkerAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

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

  if (!data) return <div className="text-center text-muted-foreground py-20">No analytics data available yet.</div>;

  const metrics = data.profileMetrics || {};
  const appStats = data.applicationStats || {};
  const skillGrowth = data.skillGrowth || [];
  const verifiedCount = skillGrowth.filter((s) => s.verified).length;
  const verificationPct = skillGrowth.length > 0 ? Math.round((verifiedCount / skillGrowth.length) * 100) : 0;

  const statCards = [
    { label: 'Overall Rating', value: metrics.overallRating?.toFixed(1) || '0.0', suffix: '/5', icon: Star, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { label: 'Jobs Completed', value: metrics.totalJobsCompleted || 0, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-500/10' },
    { label: 'Success Rate', value: `${appStats.successRate || 0}%`, icon: Target, color: 'text-sky-600', bg: 'bg-sky-500/10' },
    { label: 'Reliability', value: `${metrics.reliabilityScore || 0}%`, icon: TrendingUp, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'On-Time Rate', value: `${metrics.onTimeRate || 0}%`, icon: Clock, color: 'text-indigo-600', bg: 'bg-indigo-500/10' },
    { label: 'Applications', value: appStats.total || 0, icon: Briefcase, color: 'text-rose-600', bg: 'bg-rose-500/10' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 size={22} className="text-primary" /> Performance Analytics
          </h1>
          <p className="text-sm text-muted-foreground">Visual snapshot of your ratings, earnings, and verified skills.</p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map((stat) => (
          <Card key={stat.label} className="border-border bg-card">
            <CardContent className="p-4 text-center">
              <div className={`inline-flex p-2 rounded-md ${stat.bg} mb-2`}>
                <stat.icon size={17} className={stat.color} />
              </div>
              <p className="text-2xl font-bold text-foreground">
                {stat.value}{stat.suffix && <span className="text-xs text-muted-foreground ml-0.5">{stat.suffix}</span>}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rating Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Star size={16} className="text-amber-500" /> Rating Trend
            </CardTitle>
            <CardDescription>Client scores across completed projects</CardDescription>
          </CardHeader>
          <CardContent>
            {data.ratingHistory?.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={data.ratingHistory}>
                  <defs>
                    <linearGradient id="workerRatingGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EA580C" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#EA580C" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="jobTitle" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} angle={-15} textAnchor="end" height={55} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="rating" stroke="#EA580C" fill="url(#workerRatingGrad)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">Complete a job to see your rating curve.</div>
            )}
          </CardContent>
        </Card>

        {/* Earnings Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-600" /> Earnings Growth
            </CardTitle>
            <CardDescription>Released escrow payouts by month</CardDescription>
          </CardHeader>
          <CardContent>
            {data.monthlyEarnings?.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={data.monthlyEarnings}>
                  <defs>
                    <linearGradient id="workerEarnGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`₹${Number(v).toLocaleString()}`, 'Earnings']} />
                  <Area type="monotone" dataKey="amount" stroke="#059669" fill="url(#workerEarnGrad)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">Released payouts will appear here over time.</div>
            )}
          </CardContent>
        </Card>

        {/* Jobs Per Month */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Briefcase size={16} className="text-primary" /> Monthly Activity
            </CardTitle>
            <CardDescription>Completed contracts per month</CardDescription>
          </CardHeader>
          <CardContent>
            {data.monthlyJobs?.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.monthlyJobs}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Jobs" fill="#EA580C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">No monthly job history yet.</div>
            )}
          </CardContent>
        </Card>

        {/* Job Categories Donut */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Target size={16} className="text-sky-600" /> Work Category Mix
            </CardTitle>
            <CardDescription>Distribution across project domains</CardDescription>
          </CardHeader>
          <CardContent>
            {data.categoryBreakdown?.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={data.categoryBreakdown}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={92}
                    paddingAngle={3}
                  >
                    {data.categoryBreakdown.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">No category breakdown yet.</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Skill Verification Progress Overview */}
      {skillGrowth.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <ShieldCheck size={17} className="text-emerald-600" /> Skill Verification Coverage
                </CardTitle>
                <CardDescription>
                  {verifiedCount} of {skillGrowth.length} listed skills are verified ({verificationPct}%)
                </CardDescription>
              </div>
              <Badge variant={verificationPct >= 60 ? 'success' : 'secondary'} className="font-mono text-xs">
                {verificationPct}% Verified
              </Badge>
            </div>
            <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden mt-3">
              <div
                className="h-full bg-emerald-600 transition-all duration-500 rounded-full"
                style={{ width: `${verificationPct}%` }}
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {skillGrowth.map((skill, i) => (
                <div
                  key={i}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-secondary/30 text-xs"
                >
                  <span className={`h-2 w-2 rounded-full ${skill.verified ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                  <span className="font-medium text-foreground">{skill.name}</span>
                  <span className="text-muted-foreground capitalize">{skill.level}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
