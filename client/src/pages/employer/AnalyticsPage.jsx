import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart3, Briefcase, Users, TrendingUp, Star, CheckCircle2 } from 'lucide-react';
import { analyticsAPI } from '@/services/api';
import {
  BarChart, Bar, PieChart, Pie, Cell, Legend,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';

const COLORS = ['#EA580C', '#059669', '#D97706', '#0284C7', '#475569'];
const STATUS_COLORS = { open: '#EA580C', 'in-progress': '#D97706', completed: '#059669', cancelled: '#DC2626' };
const tooltipStyle = {
  background: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '6px',
  fontSize: 12,
  color: 'hsl(var(--foreground))',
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

  if (!data) return <div className="text-center text-muted-foreground py-20">No analytics data available.</div>;

  const metrics = data.profileMetrics || {};
  const funnel = data.hiringFunnel || {};
  const applied = funnel.applicationsReceived || 0;
  const shortlisted = funnel.shortlisted || 0;
  const hired = funnel.selected || 0;
  const maxFunnel = Math.max(applied, shortlisted, hired, 1);

  const funnelSteps = [
    { label: 'Applications Received', count: applied, pct: applied > 0 ? 100 : 0, color: 'bg-orange-500' },
    { label: 'Shortlisted Candidates', count: shortlisted, pct: Math.round((shortlisted / maxFunnel) * 100), color: 'bg-amber-500' },
    { label: 'Hired Specialists', count: hired, pct: Math.round((hired / maxFunnel) * 100), color: 'bg-emerald-600' },
  ];

  const statCards = [
    { label: 'Jobs Posted', value: metrics.totalJobsPosted || 0, icon: Briefcase, color: 'text-sky-600', bg: 'bg-sky-500/10' },
    { label: 'Jobs Completed', value: metrics.totalJobsCompleted || 0, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-500/10' },
    { label: 'Your Rating', value: metrics.overallRating?.toFixed(1) || '0.0', suffix: '/5', icon: Star, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { label: 'Hire Conversion', value: `${funnel.conversionRate || 0}%`, icon: Users, color: 'text-primary', bg: 'bg-primary/10' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 size={22} className="text-primary" /> Hiring Analytics
        </h1>
        <p className="text-sm text-muted-foreground">Track your hiring pipeline, job outcomes, and company ratings.</p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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
        {/* Visual Conversion Funnel */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users size={16} className="text-primary" /> Conversion Pipeline
            </CardTitle>
            <CardDescription>How applicants progress from submission to hire</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 pt-4">
            {funnelSteps.map((step) => (
              <div key={step.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{step.label}</span>
                  <span className="font-mono font-semibold text-foreground">
                    {step.count} <span className="text-muted-foreground">({step.pct}%)</span>
                  </span>
                </div>
                <div className="h-3.5 w-full rounded-full bg-secondary overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${step.color}`}
                    style={{ width: `${step.count > 0 ? Math.max(step.pct, 6) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Job Status Donut */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Briefcase size={16} className="text-sky-600" /> Job Status Distribution
            </CardTitle>
            <CardDescription>Current breakdown of all posted contracts</CardDescription>
          </CardHeader>
          <CardContent>
            {data.statusBreakdown?.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={data.statusBreakdown}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="50%"
                    outerRadius={92}
                    innerRadius={56}
                    paddingAngle={3}
                  >
                    {data.statusBreakdown.map((entry, i) => (
                      <Cell key={i} fill={STATUS_COLORS[entry.status] || COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">Post a job to see status distribution.</div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Jobs Posted */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-600" /> Jobs Posted Over Time
            </CardTitle>
            <CardDescription>Monthly hiring volume</CardDescription>
          </CardHeader>
          <CardContent>
            {data.monthlyJobsPosted?.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.monthlyJobsPosted}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Jobs Posted" fill="#EA580C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">No monthly posting history yet.</div>
            )}
          </CardContent>
        </Card>

        {/* Rating History */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Star size={16} className="text-amber-500" /> Ratings Received
            </CardTitle>
            <CardDescription>Feedback from workers after project completion</CardDescription>
          </CardHeader>
          <CardContent>
            {data.ratingHistory?.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={data.ratingHistory}>
                  <defs>
                    <linearGradient id="empRatingGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D97706" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#D97706" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="jobTitle" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} angle={-15} textAnchor="end" height={55} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="rating" stroke="#D97706" fill="url(#empRatingGrad)" strokeWidth={2.5} />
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
