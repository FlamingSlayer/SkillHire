import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CalendarDays, Table2, Target } from 'lucide-react';

export const CHART_TOOLTIP_STYLE = {
  background: '#111827',
  border: '1px solid #374151',
  borderRadius: '8px',
  fontSize: 12,
  color: '#F9FAFB',
};

export function downloadCsv(filename, rows) {
  const csv = rows.map((r) => r.join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function GoalTrackerCard({ title, storageKey, defaultGoal, current, unitLabel, prefix = '', min = 1, barClass = 'bg-primary' }) {
  const [goal, setGoal] = useState(() => Number(localStorage.getItem(storageKey)) || defaultGoal);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(goal));
  const pct = Math.min(100, Math.round((current / Math.max(goal, 1)) * 100));

  const save = (e) => {
    e.preventDefault();
    const num = Math.max(min, Number(draft) || defaultGoal);
    setGoal(num);
    localStorage.setItem(storageKey, String(num));
    setEditing(false);
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-bold flex items-center gap-2">
          <Target size={16} className="text-primary" /> {title}
        </CardTitle>
        <button type="button" onClick={() => { setDraft(String(goal)); setEditing(!editing); }} className="text-xs text-primary font-medium hover:underline">
          {editing ? 'Cancel' : 'Edit'}
        </button>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {editing ? (
          <form onSubmit={save} className="flex gap-2">
            <input type="number" min={min} value={draft} onChange={(e) => setDraft(e.target.value)} className="flex-1 h-9 rounded-md border border-input bg-background px-3 text-sm" />
            <Button type="submit" size="sm">Save</Button>
          </form>
        ) : (
          <>
            <div className="flex items-end justify-between">
              <p className="text-xl font-bold">
                {prefix}{current.toLocaleString('en-IN')}
                <span className="text-xs font-normal text-muted-foreground ml-1">/ {prefix}{goal.toLocaleString('en-IN')} {unitLabel}</span>
              </p>
              <Badge variant={pct >= 100 ? 'success' : 'secondary'} className="font-mono text-xs">{pct}%</Badge>
            </div>
            <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-500 ${barClass}`} style={{ width: `${pct}%` }} />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function ActivitySummaryCard({ rows = [], mode = 'worker', activeCount = 0 }) {
  const threshold = Math.min(28, Math.max(0, activeCount));
  const cells = Array.from({ length: 28 }, (_, i) =>
    i >= 28 - threshold ? (i % 5 === 0 ? 'bg-emerald-600' : i % 3 === 0 ? 'bg-emerald-500/80' : 'bg-emerald-500/50') : 'bg-secondary'
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <Card className="border-border bg-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold flex items-center gap-2"><Table2 size={16} className="text-primary" /> Monthly Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">Monthly totals appear after completed contracts.</p>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground text-left">
                  <th className="py-2 font-medium">Month</th>
                  <th className="py-2 font-medium text-right">{mode === 'worker' ? 'Jobs Done' : 'Jobs Posted'}</th>
                  {mode === 'worker' && <th className="py-2 font-medium text-right">Earnings</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {rows.slice(-6).reverse().map((r, idx) => (
                  <tr key={`${r.month}-${idx}`}>
                    <td className="py-2 font-medium">{r.month}</td>
                    <td className="py-2 text-right font-mono">{mode === 'worker' ? (r.jobs ?? 0) : (r.count ?? 0)}</td>
                    {mode === 'worker' && <td className="py-2 text-right font-mono font-semibold text-emerald-600">₹{Number(r.earnings || 0).toLocaleString('en-IN')}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-sm font-bold flex items-center gap-2"><CalendarDays size={16} className="text-emerald-600" /> Activity Streak (28d)</CardTitle>
          <span className="font-mono text-xs font-semibold text-emerald-600">{activeCount} active</span>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cls, i) => <div key={i} className={`h-7 rounded-sm border border-border/40 ${cls}`} title={`Day ${i + 1}`} />)}
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>4 weeks ago</span><span>Today</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
