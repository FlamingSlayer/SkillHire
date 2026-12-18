import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { AlertTriangle, Shield, CheckCircle, XCircle, Search, Eye } from 'lucide-react';
import { disputeAPI } from '@/services/api';
import toast from 'react-hot-toast';

const STATUS_STYLES = {
  open: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  investigating: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  resolved: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  dismissed: 'bg-red-500/10 text-red-400 border-red-500/30',
};

export default function AdminDisputesPage() {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [resolving, setResolving] = useState(null);
  const [resolution, setResolution] = useState({ status: 'resolved', resolution: '', adminNotes: '' });
  const [evidenceOpenId, setEvidenceOpenId] = useState(null);
  const [evidenceData, setEvidenceData] = useState(null);
  const [loadingEvidence, setLoadingEvidence] = useState(false);

  const toggleEvidence = async (id) => {
    if (evidenceOpenId === id) {
      setEvidenceOpenId(null);
      setEvidenceData(null);
      return;
    }
    setEvidenceOpenId(id);
    setLoadingEvidence(true);
    try {
      const res = await disputeAPI.getEvidence(id);
      setEvidenceData(res.data?.data || null);
    } catch {
      toast.error('Failed to load dispute evidence');
      setEvidenceData(null);
    } finally {
      setLoadingEvidence(false);
    }
  };

  useEffect(() => { fetchDisputes(); }, [statusFilter]);

  const fetchDisputes = async () => {
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const res = await disputeAPI.getAll(params);
      setDisputes(res.data.data.disputes || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (id) => {
    try {
      await disputeAPI.resolve(id, resolution);
      toast.success('Dispute resolved');
      setResolving(null);
      setResolution({ status: 'resolved', resolution: '', adminNotes: '' });
      fetchDisputes();
    } catch (error) {
      toast.error('Failed to resolve');
    }
  };

  const statuses = ['', 'open', 'investigating', 'resolved', 'dismissed'];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Shield size={24} className="text-primary" />
        <h1 className="text-2xl font-bold">Dispute Management</h1>
        <Badge variant="outline">{disputes.length} total</Badge>
      </div>

      {/* Status Filter */}
      <div className="flex gap-2 flex-wrap">
        {statuses.map((s) => (
          <Button key={s} size="sm" variant={statusFilter === s ? 'default' : 'outline'}
            onClick={() => setStatusFilter(s)} className="capitalize text-xs">
            {s || 'All'}
          </Button>
        ))}
      </div>

      {/* Disputes List */}
      {disputes.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Shield size={48} className="mb-4 opacity-30" />
            <p>No disputes found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {disputes.map((d) => (
            <Card key={d._id} className="hover:border-primary/20 transition-colors">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{d.jobId?.title || 'Job'}</h3>
                      <Badge className={`text-xs capitalize ${STATUS_STYLES[d.status]}`}>{d.status}</Badge>
                    </div>
                    <Badge variant="outline" className="text-xs capitalize">{d.reason?.replace(/-/g, ' ')}</Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleEvidence(d._id)}
                      className="text-xs"
                    >
                      <Eye size={13} className="mr-1" /> Evidence
                    </Button>
                    {d.status === 'open' || d.status === 'investigating' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setResolution({ status: 'resolved', resolution: 'worker-favor', adminNotes: '' });
                          setResolving(resolving === d._id ? null : d._id);
                        }}
                        className="text-xs"
                      >
                        <Eye size={14} className="mr-1" /> {resolving === d._id ? 'Close' : 'Resolve'}
                      </Button>
                    ) : null}
                  </div>
                </div>

                <p className="text-sm text-muted-foreground mb-3">{d.description}</p>

                <div className="flex items-center gap-6 text-xs text-muted-foreground mb-2">
                  <span><span className="font-medium text-foreground">Raised by:</span> {d.raisedBy?.name} ({d.raisedBy?.role})</span>
                  <span><span className="font-medium text-foreground">Against:</span> {d.againstUser?.name} ({d.againstUser?.role})</span>
                  <span>{new Date(d.createdAt).toLocaleDateString()}</span>
                </div>

                {d.resolution && (
                  <div className="mt-3 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                    <p className="text-xs font-medium text-emerald-400 mb-1">Resolution</p>
                    <p className="text-sm">{d.resolution}</p>
                    {d.resolvedBy && <p className="text-xs text-muted-foreground mt-1">By {d.resolvedBy.name} on {new Date(d.resolvedAt).toLocaleDateString()}</p>}
                  </div>
                )}

                {/* Resolve Form */}
                {resolving === d._id && (
                  <div className="mt-4 p-4 rounded-lg bg-secondary/30 border border-border space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm font-medium mb-1 block">Action</label>
                        <select value={resolution.status} onChange={(e) => setResolution({ ...resolution, status: e.target.value })}
                          className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm">
                          <option value="investigating">Mark as Investigating</option>
                          <option value="resolved">Resolve</option>
                          <option value="dismissed">Dismiss</option>
                        </select>
                      </div>
                      {resolution.status === 'resolved' && (
                        <div>
                          <label className="text-sm font-medium mb-1 block">Escrow Outcome</label>
                          <select value={resolution.resolution} onChange={(e) => setResolution({ ...resolution, resolution: e.target.value })}
                            className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm">
                            <option value="worker-favor">Release Escrow to Worker (Worker Favor)</option>
                            <option value="employer-favor">Refund Escrow to Employer (Employer Favor)</option>
                            <option value="mutual-agreement">Mutual Agreement (Unfreeze Escrow)</option>
                          </select>
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">Admin Notes / Resolution Details</label>
                      <textarea value={resolution.adminNotes} onChange={(e) => setResolution({ ...resolution, adminNotes: e.target.value })}
                        rows={3} className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm resize-none"
                        placeholder="Describe the resolution and rationale..." />
                    </div>
                    <Button size="sm" onClick={() => handleResolve(d._id)}>Submit</Button>
                  </div>
                )}

                {evidenceOpenId === d._id && (
                  <div className="mt-4 pt-4 border-t border-border space-y-3 text-xs">
                    <h4 className="font-semibold text-sm">Evidence Timeline</h4>
                    {loadingEvidence ? (
                      <p className="text-muted-foreground">Loading timeline...</p>
                    ) : !evidenceData ? (
                      <p className="text-muted-foreground">Unable to load evidence.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <p className="font-semibold text-muted-foreground uppercase tracking-wider">
                            Submissions ({evidenceData.submissions?.length || 0})
                          </p>
                          {(evidenceData.submissions || []).length === 0 ? (
                            <p className="text-muted-foreground">No work submissions recorded.</p>
                          ) : (
                            evidenceData.submissions.map((sub) => (
                              <div key={sub._id} className="p-2.5 rounded border border-border bg-secondary/30">
                                <p className="font-medium">{sub.workerId?.name || 'Worker'} · {sub.status}</p>
                                <p className="text-muted-foreground mt-0.5 line-clamp-3">{sub.description}</p>
                              </div>
                            ))
                          )}
                          <p className="font-semibold text-muted-foreground uppercase tracking-wider pt-2">
                            Escrow Records ({evidenceData.escrows?.length || 0})
                          </p>
                          {(evidenceData.escrows || []).map((esc) => (
                            <div key={esc._id} className="p-2 rounded border border-border flex justify-between">
                              <span>{esc.milestoneTitle || 'Project Escrow'}</span>
                              <span className="font-semibold">₹{Number(esc.amount || 0).toLocaleString()} · {esc.status}</span>
                            </div>
                          ))}
                        </div>
                        <div className="space-y-2">
                          <p className="font-semibold text-muted-foreground uppercase tracking-wider">
                            Chat Transcript ({evidenceData.messages?.length || 0})
                          </p>
                          <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                            {(evidenceData.messages || []).length === 0 ? (
                              <p className="text-muted-foreground">No chat messages between parties.</p>
                            ) : (
                              evidenceData.messages.map((m) => (
                                <div key={m._id} className="p-2 rounded border border-border bg-card">
                                  <span className="font-semibold">{m.senderId?.name || 'User'}:</span>{' '}
                                  <span>{m.content || '(attachment)'}</span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
