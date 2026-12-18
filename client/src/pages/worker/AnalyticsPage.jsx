import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart3, TrendingUp, Star, Briefcase, Target, Clock, CheckCircle, ArrowUp } from 'lucide-react';
import { analyticsAPI } from '@/services/api';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

const COLORS = ['#C8501A', '#246A52', '#D97706', '#0284C7', '#1E293B', '#B45309', '#475569'];

export default function WorkerAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await analyticsAPI.getWorkerAnalytics();
        setData(res.data.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetch();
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

  const statCards = [
    { label: 'Overall Rating', value: metrics.overallRating?.toFixed(1) || '0.0', suffix: '/5', icon: Star, color: 'text-amber-400', bg: 'bg-amber-400/10' },
    { label: 'Jobs Completed', value: metrics.totalJobsCompleted || 0, icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
    { label: 'Success Rate', value: `${appStats.successRate || 0}%`, icon: Target, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { label: 'Reliability', value: `${metrics.reliabilityScore || 0}%`, icon: TrendingUp, color: 'text-primary', bg: 'bg-secondary' },
    { label: 'On-Time Rate', value: `${metrics.onTimeRate || 0}%`, icon: Clock, color: 'text-cyan-400', bg: 'bg-cyan-400/10' },
    { label: 'Applications Sent', value: appStats.total || 0, icon: Briefcase, color: 'text-pink-400', bg: 'bg-pink-400/10' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <BarChart3 size={24} className="text-primary" />
        <h1 className="text-2xl font-bold">Analytics</h1>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map((stat) => (
          <Card key={stat.label} className="hover:border-primary/20 transition-colors">
            <CardContent className="p-4 text-center">
              <div className={`inline-flex p-2 rounded-lg ${stat.bg} mb-2`}>
                <stat.icon size={18} className={stat.color} />
              </div>
              <p className="text-2xl font-bold">
                {stat.value}{stat.suffix && <span className="text-sm text-muted-foreground">{stat.suffix}</span>}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rating History */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Star size={16} className="text-amber-400" /> Rating History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.ratingHistory?.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={data.ratingHistory}>
                  <defs>
                    <linearGradient id="ratingGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C8501A" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#C8501A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(36,16%,84%)" />
                  <XAxis dataKey="jobTitle" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={60} stroke="hsl(34,9%,36%)" />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} stroke="hsl(34,9%,36%)" />
                  <Tooltip contentStyle={{ background: '#FFFFFF', border: '1px solid #D6D0C4', borderRadius: '4px', fontSize: 12 }} />
                  <Area type="monotone" dataKey="rating" stroke="#C8501A" fill="url(#ratingGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No rating data yet</div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Jobs */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Briefcase size={16} className="text-emerald-400" /> Jobs Per Month
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.monthlyJobs?.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={data.monthlyJobs}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(217,33%,17%)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(215,20%,55%)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(215,20%,55%)" />
                  <Tooltip contentStyle={{ background: 'hsl(222,47%,10%)', border: '1px solid hsl(217,33%,17%)', borderRadius: '8px', fontSize: 12 }} />
                  <Bar dataKey="count" fill="#C8501A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No job history yet</div>
            )}
          </CardContent>
        </Card>

        {/* Earnings Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp size={16} className="text-green-400" /> Earnings Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.monthlyEarnings?.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={data.monthlyEarnings}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(217,33%,17%)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(215,20%,55%)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(215,20%,55%)" />
                  <Tooltip contentStyle={{ background: 'hsl(222,47%,10%)', border: '1px solid hsl(217,33%,17%)', borderRadius: '8px', fontSize: 12 }}
                    formatter={(v) => [`₹${v}`, 'Earnings']} />
                  <Line type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981' }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No earnings data yet</div>
            )}
          </CardContent>
        </Card>

        {/* Category Breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Target size={16} className="text-primary" /> Job Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.categoryBreakdown?.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={data.categoryBreakdown} dataKey="count" nameKey="category" cx="50%" cy="50%" outerRadius={90}
                    label={({ category, count }) => `${category} (${count})`} labelLine={false}>
                    {data.categoryBreakdown.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'hsl(222,47%,10%)', border: '1px solid hsl(217,33%,17%)', borderRadius: '8px', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No category data yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Skill Growth */}
      {data.skillGrowth?.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ArrowUp size={16} className="text-primary" /> Skill Verification Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {data.skillGrowth.map((skill, i) => (
                <div key={i} className="p-3 rounded-lg bg-secondary/30 border border-border/50 text-center">
                  <p className="text-sm font-medium truncate">{skill.name}</p>
                  <Badge variant="outline" className="text-[10px] mt-1 capitalize">{skill.level}</Badge>
                  <div className="mt-2">
                    {skill.verified ? (
                      <Badge variant="success" className="text-[10px]">Verified</Badge>
                    ) : (
                      <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/30 text-[10px]">Unverified</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
