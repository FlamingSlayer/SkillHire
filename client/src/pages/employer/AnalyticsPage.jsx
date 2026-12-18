import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart3, Briefcase, DollarSign, Users, TrendingUp, Star } from 'lucide-react';
import { analyticsAPI } from '@/services/api';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const COLORS = ['#C8501A', '#246A52', '#D97706', '#0284C7', '#1E293B'];
const STATUS_COLORS = { open: '#C8501A', 'in-progress': '#D97706', completed: '#246A52', cancelled: '#991B1B' };

export default function EmployerAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await analyticsAPI.getEmployerAnalytics();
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

  if (!data) return <div className="text-center text-muted-foreground py-20">No analytics data available.</div>;

  const metrics = data.profileMetrics || {};
  const funnel = data.hiringFunnel || {};

  const statCards = [
    { label: 'Jobs Posted', value: metrics.totalJobsPosted || 0, icon: Briefcase, color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { label: 'Jobs Completed', value: metrics.totalJobsCompleted || 0, icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-400/10' },
    { label: 'Your Rating', value: metrics.overallRating?.toFixed(1) || '0.0', suffix: '/5', icon: Star, color: 'text-amber-400', bg: 'bg-amber-400/10' },
    { label: 'Conversion Rate', value: `${funnel.conversionRate || 0}%`, icon: Users, color: 'text-primary', bg: 'bg-secondary' },
  ];

  const funnelData = [
    { stage: 'Applications', count: funnel.applicationsReceived || 0 },
    { stage: 'Shortlisted', count: funnel.shortlisted || 0 },
    { stage: 'Hired', count: funnel.selected || 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <BarChart3 size={24} className="text-primary" />
        <h1 className="text-2xl font-bold">Employer Analytics</h1>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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
        {/* Hiring Funnel */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users size={16} className="text-primary" /> Hiring Funnel
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={funnelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(217,33%,17%)" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(215,20%,55%)" />
                <YAxis type="category" dataKey="stage" tick={{ fontSize: 12 }} width={100} stroke="hsl(215,20%,55%)" />
                <Tooltip contentStyle={{ background: 'hsl(222,47%,10%)', border: '1px solid hsl(217,33%,17%)', borderRadius: '8px', fontSize: 12 }} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {funnelData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Job Status Breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Briefcase size={16} className="text-blue-400" /> Job Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.statusBreakdown?.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={data.statusBreakdown} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={90} innerRadius={50}
                    label={({ status, count }) => `${status} (${count})`}>
                    {data.statusBreakdown.map((entry, i) => (
                      <Cell key={i} fill={STATUS_COLORS[entry.status] || COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'hsl(222,47%,10%)', border: '1px solid hsl(217,33%,17%)', borderRadius: '8px', fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Jobs Posted */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp size={16} className="text-green-400" /> Jobs Posted Over Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.monthlyJobsPosted?.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={data.monthlyJobsPosted}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(217,33%,17%)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="hsl(215,20%,55%)" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(215,20%,55%)" />
                  <Tooltip contentStyle={{ background: 'hsl(222,47%,10%)', border: '1px solid hsl(217,33%,17%)', borderRadius: '8px', fontSize: 12 }} />
                  <Bar dataKey="count" fill="#C8501A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
            )}
          </CardContent>
        </Card>

        {/* Rating History */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Star size={16} className="text-amber-400" /> Ratings Received
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.ratingHistory?.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={data.ratingHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(217,33%,17%)" />
                  <XAxis dataKey="jobTitle" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={60} stroke="hsl(215,20%,55%)" />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} stroke="hsl(215,20%,55%)" />
                  <Tooltip contentStyle={{ background: 'hsl(222,47%,10%)', border: '1px solid hsl(217,33%,17%)', borderRadius: '8px', fontSize: 12 }} />
                  <Line type="monotone" dataKey="rating" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b' }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No ratings yet</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
