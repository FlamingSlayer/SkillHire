import { useEffect, useState } from 'react';
import { adminAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ShieldCheck, CheckCircle2, AlertTriangle, RefreshCw, ScrollText } from 'lucide-react';
import { timeAgo } from '@/lib/utils';

const PROVIDER_LABELS = [
  { key: 'mongodbUri', label: 'MongoDB URI (persistent)' },
  { key: 'smtp', label: 'SMTP Email Delivery' },
  { key: 'razorpay', label: 'Razorpay Gateway' },
  { key: 'razorpayWebhook', label: 'Razorpay Webhook Secret' },
  { key: 'judge0', label: 'Judge0 Multi-Language Runner' },
  { key: 'googleOAuth', label: 'Google OAuth 2.0' },
  { key: 'githubOAuth', label: 'GitHub OAuth 2.0' },
  { key: 'uploads', label: 'File Upload Storage' },
];

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [logsRes, statusRes] = await Promise.all([
        adminAPI.getAuditLogs({ limit: 50 }),
        adminAPI.getSystemStatus(),
      ]);
      setLogs(logsRes.data?.data?.logs || logsRes.data?.logs || []);
      setStatus(statusRes.data?.data || statusRes.data || null);
    } catch {
      // handled by axios interceptor
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ScrollText size={22} /> Audit Log & System Readiness
          </h1>
          <p className="text-sm text-muted-foreground">
            Track administrative actions and verify live provider integrations.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
          <RefreshCw size={14} className={`mr-1.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <ShieldCheck size={18} /> Integration Readiness ({status?.environment || 'development'})
          </CardTitle>
          <CardDescription>
            Live status flags only — secret keys are never returned by the API.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PROVIDER_LABELS.map((item) => {
              const ready = Boolean(status?.providers?.[item.key]);
              return (
                <div
                  key={item.key}
                  className="p-3 border border-border rounded-md flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-medium">{item.label}</span>
                  {ready ? (
                    <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-200 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 size={11} className="mr-1" /> Live
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-amber-700 border-amber-300 dark:text-amber-400 shrink-0">
                      <AlertTriangle size={11} className="mr-1" /> Fallback
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Admin Action History ({logs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading audit logs...</p>
          ) : logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No administrative actions recorded yet. Actions like suspending users, cancelling jobs, handling reports, or resolving disputes will appear here.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {logs.map((log) => (
                <div key={log._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary" className="font-mono text-[11px]">{log.action}</Badge>
                      <Badge variant="outline" className="text-[11px] capitalize">{log.targetType}</Badge>
                      <span className="text-xs text-muted-foreground">
                        by {log.adminId?.name || 'Admin'}
                      </span>
                    </div>
                    <p className="text-sm">{log.details || 'Action performed'}</p>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">{timeAgo(log.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
