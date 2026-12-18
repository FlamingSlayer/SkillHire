import { useState, useEffect } from 'react';
import { adminAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Flag, AlertTriangle, CheckCircle, Ban, ShieldCheck,
  Clock, User, MessageSquare
} from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [activeReport, setActiveReport] = useState(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchReports();
  }, [filter]);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter) params.status = filter;
      const res = await adminAPI.getReports(params);
      setReports(res.data.data.reports || []);
    } catch {
      toast.error('Failed to load fraud & abuse reports');
    } finally {
      setLoading(false);
    }
  };

  const handleResolveReport = async (reportId, status, suspendOffender = false, offenderId = null) => {
    setActionLoading(true);
    try {
      if (suspendOffender && offenderId) {
        await adminAPI.suspendUser(offenderId);
        toast.success('Offending user suspended.');
      }

      await adminAPI.handleReport(reportId, {
        status,
        adminNotes: adminNotes || `Report ${status} by admin`,
      });

      toast.success(`Report marked as ${status}`);
      setActiveReport(null);
      setAdminNotes('');
      fetchReports();
    } catch {
      toast.error('Failed to update report');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading && reports.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Flag size={24} className="text-destructive" />
            <h1 className="text-2xl font-bold">Abuse & Fraud Incident Reports</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Investigate reported accounts, payment disputes, spam jobs, and code plagiarism allegations.
          </p>
        </div>

        <div className="flex gap-1.5 flex-wrap">
          {['', 'pending', 'investigating', 'resolved', 'dismissed'].map((st) => (
            <Button
              key={st}
              size="sm"
              variant={filter === st ? 'default' : 'outline'}
              onClick={() => setFilter(st)}
              className="capitalize text-xs"
            >
              {st || 'All Reports'}
            </Button>
          ))}
        </div>
      </div>

      {reports.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
            <ShieldCheck size={48} className="text-emerald-400 opacity-30 mb-3" />
            <p className="font-semibold text-foreground text-lg">No incident reports found</p>
            <p className="text-xs text-muted-foreground max-w-md mt-1">
              Platform health is good! Any violations or fraud flags submitted by users will appear here for review.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const isDrawerOpen = activeReport?._id === report._id;
            return (
              <Card key={report._id} className="border-border bg-card hover:border-destructive/30 transition-all">
                <CardContent className="p-5 space-y-4">
                  <div className="flex flex-col md:flex-row justify-between md:items-start gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-base text-foreground">
                          Violation: {report.reason || 'Flagged Activity'}
                        </span>
                        <Badge
                          variant={
                            report.status === 'pending' ? 'destructive' :
                            report.status === 'resolved' ? 'success' : 'secondary'
                          }
                          className="capitalize text-xs"
                        >
                          {report.status}
                        </Badge>
                      </div>

                      <p className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                        <span>Reported by: <strong className="text-foreground">{report.reportedBy?.name || 'Anonymous'}</strong> ({report.reportedBy?.email})</span>
                        <span>•</span>
                        <span>Target: <strong className="text-destructive">{report.reportedUser?.name || 'User'}</strong></span>
                        <span>•</span>
                        <span>Date: {new Date(report.createdAt).toLocaleDateString()}</span>
                      </p>

                      <div className="p-3 rounded-lg bg-secondary/30 border border-border/50 text-xs text-foreground mt-2">
                        "{report.description || 'No additional details provided by reporter.'}"
                      </div>

                      {report.adminNotes && (
                        <p className="text-xs text-muted-foreground italic mt-1">
                          Admin resolution notes: "{report.adminNotes}"
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {report.status === 'pending' || report.status === 'investigating' ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            setAdminNotes('');
                            setActiveReport(isDrawerOpen ? null : report);
                          }}
                          className="text-xs"
                        >
                          {isDrawerOpen ? 'Close Action' : 'Take Action'}
                        </Button>
                      ) : (
                        <Badge variant="outline" className="text-xs text-muted-foreground">
                          Case Handled
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Resolution Drawer */}
                  {isDrawerOpen && (
                    <div className="pt-4 border-t border-border/70 space-y-3 bg-secondary/20 p-4 rounded-xl text-xs">
                      <label className="font-semibold text-foreground block">
                        Admin Resolution Notes
                      </label>
                      <textarea
                        className="w-full p-2.5 rounded-md border border-input bg-background text-xs outline-none focus:ring-1 focus:ring-primary"
                        rows={2}
                        placeholder="State reason for action or dismissal..."
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                      />

                      <div className="flex flex-wrap justify-end gap-2 pt-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setActiveReport(null)}
                          className="text-xs"
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={actionLoading}
                          onClick={() => handleResolveReport(report._id, 'investigating')}
                          className="text-xs"
                        >
                          Mark Investigating
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={actionLoading}
                          onClick={() => handleResolveReport(report._id, 'dismissed')}
                          className="text-xs"
                        >
                          Dismiss (False Report)
                        </Button>
                        <Button
                          size="sm"
                          variant="default"
                          disabled={actionLoading}
                          onClick={() => handleResolveReport(report._id, 'resolved')}
                          className="text-xs bg-amber-600 hover:bg-amber-500 text-white"
                        >
                          Mark Resolved
                        </Button>
                        {report.reportedUser?._id && (
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={actionLoading}
                            onClick={() => handleResolveReport(report._id, 'resolved', true, report.reportedUser._id)}
                            className="text-xs gap-1"
                          >
                            <Ban size={13} /> Suspend Offender & Resolve
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
export default AdminReportsPage;
