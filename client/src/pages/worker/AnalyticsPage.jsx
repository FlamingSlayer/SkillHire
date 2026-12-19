import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Star, CheckCircle2, ShieldCheck, ArrowRight, IndianRupee, Target, Award, TrendingUp, Briefcase, Download, Printer } from 'lucide-react';
import { analyticsAPI, leaderboardAPI } from '@/services/api';
import ActivitySummaryCard, { CHART_TOOLTIP_STYLE, GoalTrackerCard, downloadCsv } from '@/components/analytics/ActivitySummaryCard';
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

const Meter = ({ label, value, color = 'bg-primary' }) => {
  const safe = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs"><span className="font-medium">{label}</span><span className="font-mono font-bold">{safe}%</span></div>
      <div className="h-2.5 rounded-full bg-secondary overflow-hidden"><div className={`h-full rounded-full ${color}`} style={{ width: `${safe}%` }} /></div>
    </div>
  );
};

export default function WorkerAnalyticsPage() {
  const [data, setData] = useState(null);
  const [marketGaps, setMarketGaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('all');

  useEffect(() => {
    Promise.all([
      analyticsAPI.getWorkerAnalytics(),
      leaderboardAPI.getSkillGapAnalysis().catch(() => ({ data: { data: { missingSkills: [] } } })),
    ])
      .then(([aRes, gRes]) => {
        setData(aRes.data.data);
        const raw = gRes.data?.data?.missingSkills || gRes.data?.data?.recommendations || [];
        setMarketGaps(Array.isArray(raw) ? raw.slice(0, 5) : []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>;
  if (!data) return <Card className="p-10 text-center space-y-3"><p className="font-bold">No analytics yet</p><Link to="/worker/jobs"><Button size="sm">Browse Jobs</Button></Link></Card>;

  const m = data.profileMetrics || {};
  const apps = data.applicationStats || {};
  const skills = data.skillGrowth || [];
  const verified = skills.filter((s) => s.verified);
  const verPct = skills.length ? Math.round((verified.length / skills.length) * 100) : 0;
  const limit = period === '30d' ? 1 : period === '90d' ? 3 : 999;
  const earnRows = (data.monthlyEarnings || []).slice(-limit);
  const jobRows = (data.monthlyJobs || []).slice(-limit);
  const totalEarnings = earnRows.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const strength = Math.round(Math.min(100, (m.reliabilityScore || 0) * 0.4 + verPct * 0.35 + ((m.overallRating || 0) / 5) * 25));
  const accepted = apps.accepted || apps.selected || Math.round(((apps.total || 0) * (apps.successRate || 0)) / 100);

  const monthMap = new Map();
  earnRows.forEach((e) => monthMap.set(e.month, { month: e.month, earnings: Number(e.amount) || 0, jobs: 0 }));
  jobRows.forEach((j) => {
    const row = monthMap.get(j.month) || { month: j.month, earnings: 0, jobs: 0 };
    row.jobs = Number(j.count) || 0;
    monthMap.set(j.month, row);
  });
  const combined = Array.from(monthMap.values());

  const exportReport = () => downloadCsv('skillhire-worker-analytics.csv', [
    ['Metric', 'Value'], ['Earnings (INR)', totalEarnings], ['Strength (%)', strength],
    ['Rating', (m.overallRating || 0).toFixed(1)], ['Completed', m.totalJobsCompleted || 0],
    ['Reliability (%)', m.reliabilityScore || 0], ['On-Time (%)', m.onTimeRate || 0],
    ['Win Rate (%)', apps.successRate || 0], ['Verified Skills', `${verified.length}/${skills.length}`],
  ]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#111827] text-white p-6 border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-orange-400"><TrendingUp size={13} /> Specialist Insights</span>
          <h1 className="text-3xl font-bold">₹{totalEarnings.toLocaleString('en-IN')} <span className="text-sm font-normal text-slate-400">released</span></h1>
          <div className="no-print flex flex-wrap items-center gap-2 pt-1">
            {[['all', 'All Time'], ['90d', '90d'], ['30d', '30d']].map(([k, l]) => (
              <button key={k} type="button" onClick={() => setPeriod(k)} className={`px-2.5 py-1 rounded text-xs font-medium ${period === k ? 'bg-orange-500 text-white' : 'bg-white/10 text-slate-300 hover:bg-white/20'}`}>{l}</button>
            ))}
            <Button size="sm" variant="outline" className="h-7 text-xs gap-1 bg-white/10 text-white border-white/20" onClick={exportReport}><Download size={12} /> CSV</Button>
            <Button size="sm" variant="outline" className="h-7 text-xs gap-1 bg-white/10 text-white border-white/20" onClick={() => window.print()}><Printer size={12} /> PDF</Button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 shrink-0 text-center">
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-2.5"><p className="text-2xl font-bold text-orange-400">{strength}%</p><p className="text-[11px] text-slate-400">Strength</p></div>
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-2.5"><p className="text-2xl font-bold text-emerald-400">{m.totalJobsCompleted || 0}</p><p className="text-[11px] text-slate-400">Done</p></div>
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-2.5"><p className="text-2xl font-bold text-amber-400 flex items-center justify-center gap-1"><Star size={14} className="fill-amber-400" />{(m.overallRating || 0).toFixed(1)}</p><p className="text-[11px] text-slate-400">Rating</p></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <GoalTrackerCard title="Earning Goal" storageKey="skillhire_worker_goal" defaultGoal={25000} current={totalEarnings} prefix="₹" unitLabel="target" min={1000} />
        <Card className="border-border bg-card">
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-sm font-bold flex items-center gap-2"><TrendingUp size={16} className="text-emerald-600" /> In-Demand Skills</CardTitle>
            <Link to="/worker/skill-gap" className="text-xs text-primary font-medium hover:underline">Full Report</Link>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {marketGaps.length ? marketGaps.map((g, i) => <Badge key={i} variant="outline" className="text-xs">{g.name || g.skillName || g.skill}</Badge>)
              : <p className="text-xs text-muted-foreground">Your listed skills cover active demand.</p>}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-sm font-bold flex items-center gap-2"><Award size={15} className="text-primary" /> Scoreboard</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Meter label="Reliability" value={m.reliabilityScore || 0} color="bg-primary" />
            <Meter label="On-Time" value={m.onTimeRate || 0} color="bg-emerald-600" />
            <Meter label="Verification" value={verPct} color="bg-sky-600" />
            <Meter label="Rating Score" value={((m.overallRating || 0) / 5) * 100} color="bg-amber-500" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-sm font-bold flex items-center gap-2"><Target size={15} className="text-emerald-600" /> Conversion</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="p-3 rounded-lg bg-secondary/40 border border-border"><p className="text-xl font-bold">{apps.total || 0}</p><p className="text-[11px] text-muted-foreground">Applied</p></div>
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20"><p className="text-xl font-bold text-emerald-600">{accepted}</p><p className="text-[11px] text-emerald-600">Hired</p></div>
            </div>
            <Meter label="Win Rate" value={apps.successRate || 0} color="bg-emerald-600" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-sm font-bold flex items-center gap-2"><Briefcase size={15} className="text-amber-500" /> Domains</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(data.categoryBreakdown || []).length ? data.categoryBreakdown.slice(0, 4).map((c, i) => (
              <div key={i} className="flex justify-between text-xs p-2 rounded bg-secondary/40 border border-border"><span className="font-medium">{c.category}</span><Badge variant="secondary" className="font-mono text-[10px]">{c.count}</Badge></div>
            )) : <p className="text-xs text-muted-foreground py-4 text-center">No completed domains yet.</p>}
          </CardContent>
        </Card>
      </div>

      {combined.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-bold flex items-center gap-2"><IndianRupee size={15} className="text-emerald-600" /> Earnings vs Jobs</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart data={combined}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="l" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="r" orientation="right" allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar yAxisId="l" dataKey="earnings" name="Earnings (₹)" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={42} />
                <Line yAxisId="r" type="monotone" dataKey="jobs" name="Jobs" stroke="#EA580C" strokeWidth={2.5} />
              </ComposedChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <ActivitySummaryCard mode="worker" rows={combined} activeCount={(m.totalJobsCompleted || 0) + verified.length + (apps.total || 0)} />

      {skills.length > 0 && (
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-sm font-bold flex items-center gap-2"><ShieldCheck size={15} className="text-emerald-600" /> Skills ({verified.length}/{skills.length})</CardTitle>
            <Link to="/worker/assessments"><Button size="sm" variant="outline" className="h-7 text-xs gap-1">Verify <ArrowRight size={12} /></Button></Link>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {skills.map((s, i) => (
              <Badge key={i} variant={s.verified ? 'success' : 'outline'} className="text-xs capitalize gap-1">
                <CheckCircle2 size={11} className={s.verified ? '' : 'opacity-30'} /> {s.name}
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
