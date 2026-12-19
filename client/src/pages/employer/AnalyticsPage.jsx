import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Briefcase, Users, TrendingUp, Star, Plus, ArrowRight, CheckCircle2, Sparkles, Download, Printer } from 'lucide-react';
import { analyticsAPI } from '@/services/api';
import ActivitySummaryCard, { CHART_TOOLTIP_STYLE, GoalTrackerCard, downloadCsv } from '@/components/analytics/ActivitySummaryCard';
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

const STATUS_META = {
  open: { label: 'Open', bar: 'bg-orange-500', dot: 'bg-orange-500' },
  'in-progress': { label: 'In Progress', bar: 'bg-amber-500', dot: 'bg-amber-500' },
  completed: { label: 'Completed', bar: 'bg-emerald-600', dot: 'bg-emerald-600' },
  cancelled: { label: 'Cancelled', bar: 'bg-rose-500', dot: 'bg-rose-500' },
};

export default function EmployerAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('all');

  useEffect(() => {
    analyticsAPI.getEmployerAnalytics()
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>;
  if (!data) return <Card className="p-10 text-center space-y-3"><p className="font-bold">No hiring insights yet</p><Link to="/employer/post-job"><Button size="sm"><Plus size={14} className="mr-1" /> Post Job</Button></Link></Card>;

  const m = data.profileMetrics || {};
  const f = data.hiringFunnel || {};
  const applied = f.applicationsReceived || 0;
  const shortlisted = f.shortlisted || 0;
  const hired = f.selected || 0;
  const convRate = Math.round(Number(f.conversionRate) || 0);
  const statusList = data.statusBreakdown || [];
  const totalStatus = statusList.reduce((s, e) => s + (e.count || 0), 0);
  const limit = period === '30d' ? 1 : period === '90d' ? 3 : 999;
  const monthlyJobs = (data.monthlyJobsPosted || []).slice(-limit);
  const avgApps = m.totalJobsPosted > 0 ? (applied / m.totalJobsPosted).toFixed(1) : '0.0';

  const exportReport = () => downloadCsv('skillhire-hiring-analytics.csv', [
    ['Metric', 'Value'], ['Posted', m.totalJobsPosted || 0], ['Completed', m.totalJobsCompleted || 0],
    ['Applied', applied], ['Shortlisted', shortlisted], ['Hired', hired],
    ['Conversion (%)', convRate], ['Avg Applicants/Job', avgApps], ['Rating', (m.overallRating || 0).toFixed(1)],
  ]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#111827] text-white p-6 border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-orange-400"><TrendingUp size={13} /> Company Hiring Insights</span>
          <h1 className="text-3xl font-bold">{convRate}% <span className="text-sm font-normal text-slate-400">hire conversion</span></h1>
          <div className="no-print flex flex-wrap items-center gap-2 pt-1">
            {[['all', 'All Time'], ['90d', '90d'], ['30d', '30d']].map(([k, l]) => (
              <button key={k} type="button" onClick={() => setPeriod(k)} className={`px-2.5 py-1 rounded text-xs font-medium ${period === k ? 'bg-orange-500 text-white' : 'bg-white/10 text-slate-300 hover:bg-white/20'}`}>{l}</button>
            ))}
            <Link to="/employer/post-job"><Button size="sm" className="h-7 text-xs gap-1"><Plus size={12} /> Post Job</Button></Link>
            <Button size="sm" variant="outline" className="h-7 text-xs gap-1 bg-white/10 text-white border-white/20" onClick={exportReport}><Download size={12} /> CSV</Button>
            <Button size="sm" variant="outline" className="h-7 text-xs gap-1 bg-white/10 text-white border-white/20" onClick={() => window.print()}><Printer size={12} /> PDF</Button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 shrink-0 text-center">
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-2.5"><p className="text-2xl font-bold text-orange-400">{m.totalJobsPosted || 0}</p><p className="text-[11px] text-slate-400">Posted</p></div>
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-2.5"><p className="text-2xl font-bold text-emerald-400">{m.totalJobsCompleted || 0}</p><p className="text-[11px] text-slate-400">Done</p></div>
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-2.5"><p className="text-2xl font-bold text-amber-400 flex items-center justify-center gap-1"><Star size={14} className="fill-amber-400" />{(m.overallRating || 0).toFixed(1)}</p><p className="text-[11px] text-slate-400">Rating</p></div>
        </div>
      </div>

      <GoalTrackerCard title="Hiring Goal" storageKey="skillhire_hire_goal" defaultGoal={5} current={hired} unitLabel="hires" min={1} barClass="bg-emerald-600" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-sm font-bold flex items-center gap-2"><Users size={15} className="text-primary" /> Pipeline</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: 'Applied', count: applied, pct: applied > 0 ? 100 : 0, color: 'bg-orange-500' },
              { label: 'Shortlisted', count: shortlisted, pct: applied > 0 ? Math.round((shortlisted / applied) * 100) : 0, color: 'bg-amber-500' },
              { label: 'Hired', count: hired, pct: applied > 0 ? Math.round((hired / applied) * 100) : 0, color: 'bg-emerald-600' },
            ].map((s) => (
              <div key={s.label} className="space-y-1">
                <div className="flex justify-between text-xs"><span className="font-medium">{s.label}</span><span className="font-mono font-bold">{s.count} ({s.pct}%)</span></div>
                <div className="h-2.5 rounded-full bg-secondary overflow-hidden"><div className={`h-full rounded-full ${s.color}`} style={{ width: `${s.count > 0 ? Math.max(s.pct, 6) : 0}%` }} /></div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-sm font-bold flex items-center gap-2"><Briefcase size={15} className="text-sky-600" /> Status Mix</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {totalStatus > 0 ? (
              <>
                <div className="h-3.5 rounded-full overflow-hidden flex bg-secondary">
                  {statusList.map((e) => <div key={e.status} className={STATUS_META[e.status]?.bar || 'bg-slate-500'} style={{ width: `${(e.count / totalStatus) * 100}%` }} />)}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {statusList.map((e) => (
                    <div key={e.status} className="flex justify-between p-2 rounded bg-secondary/40 border border-border">
                      <span className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${STATUS_META[e.status]?.dot || 'bg-slate-500'}`} />{STATUS_META[e.status]?.label || e.status}</span>
                      <span className="font-mono font-bold">{e.count}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : <p className="text-xs text-muted-foreground py-6 text-center">No jobs posted yet.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-bold flex items-center gap-2"><Sparkles size={15} className="text-primary" /> Summary</CardTitle></CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <div className="flex justify-between p-2.5 rounded bg-secondary/40 border border-border"><span>Avg applicants/job</span><span className="font-mono font-bold">{avgApps}</span></div>
            <div className="flex justify-between p-2.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400">
              <span className="flex items-center gap-1"><CheckCircle2 size={13} /> Escrow Guard</span><span className="font-bold">Active</span>
            </div>
            <Link to="/employer/recommended-workers" className="block pt-1">
              <Button size="sm" variant="outline" className="w-full h-8 text-xs gap-1">Invite Talent <ArrowRight size={12} /></Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <ActivitySummaryCard mode="employer" rows={monthlyJobs} activeCount={(m.totalJobsPosted || 0) + (m.totalJobsCompleted || 0) + hired} />

      {monthlyJobs.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-bold flex items-center gap-2"><TrendingUp size={15} className="text-emerald-600" /> Monthly Hiring Volume</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={230}>
              <ComposedChart data={monthlyJobs}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Jobs Posted" fill="#EA580C" radius={[6, 6, 0, 0]} maxBarSize={42} />
                <Line type="monotone" dataKey="count" stroke="#111827" strokeWidth={2} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
