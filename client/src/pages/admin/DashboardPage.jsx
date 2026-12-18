import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Users, Briefcase, CheckCircle, FileText, Star,
  Flag, TrendingUp, Zap, UserCheck, Building2
} from 'lucide-react';
import { adminAPI } from '@/services/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await adminAPI.getStats();
        setStats(res.data.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const statCards = [
    { num: '01', label: 'Total Users', value: stats?.totalUsers || 0 },
    { num: '02', label: 'Workers', value: stats?.totalWorkers || 0 },
    { num: '03', label: 'Employers', value: stats?.totalEmployers || 0 },
    { num: '04', label: 'Active Jobs', value: stats?.activeJobs || 0 },
    { num: '05', label: 'Completed Jobs', value: stats?.completedJobs || 0 },
    { num: '06', label: 'Applications', value: stats?.totalApplications || 0 },
    { num: '07', label: 'Avg Rating', value: stats?.averageRating || '0.0' },
    { num: '08', label: 'Pending Reports', value: stats?.pendingReports || 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-md border border-border bg-card p-6">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-primary block mb-2">
          Administration
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-foreground">Platform Overview</h1>
        <p className="text-sm text-muted-foreground mt-1">Monitor platform metrics, moderation queues, and escrow disputes.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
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
    </div>
  );
}
