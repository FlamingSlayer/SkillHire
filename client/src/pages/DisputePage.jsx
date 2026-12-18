import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { AlertTriangle, Plus, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { disputeAPI, escrowAPI } from '@/services/api';
import CopyButton from '@/components/common/CopyButton';
import toast from 'react-hot-toast';

const REASONS = [
  { value: 'unfair-feedback', label: 'Unfair Feedback' },
  { value: 'incomplete-work', label: 'Incomplete Work' },
  { value: 'non-payment', label: 'Non-Payment Issue' },
  { value: 'scope-change', label: 'Scope Change' },
  { value: 'communication-issues', label: 'Communication Issues' },
  { value: 'quality-dispute', label: 'Quality Dispute' },
  { value: 'deadline-dispute', label: 'Deadline Dispute' },
  { value: 'other', label: 'Other' },
];

const STATUS_STYLES = {
  open: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  investigating: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  resolved: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  dismissed: 'bg-red-500/10 text-red-400 border-red-500/30',
};

export default function DisputePage() {
  const { user } = useAuth();
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [relatedContracts, setRelatedContracts] = useState([]);
  const [form, setForm] = useState({ jobId: '', againstUser: '', reason: 'unfair-feedback', description: '' });
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    fetchDisputes();
    fetchContracts();
  }, []);

  const fetchDisputes = async () => {
    try {
      const res = await disputeAPI.getMyDisputes();
      setDisputes(res.data.data.disputes || []);
    } catch (error) {
      toast.error('Failed to load disputes');
    } finally {
      setLoading(false);
    }
  };

  const fetchContracts = async () => {
    try {
      const res = await escrowAPI.getWallet();
      const txs = res.data?.data?.transactions || [];
      const mapped = txs
        .filter((tx) => tx.jobId?._id && (user?.role === 'worker' ? tx.employerId?._id : tx.workerId?._id))
        .map((tx) => {
          const counterparty = user?.role === 'worker' ? tx.employerId : tx.workerId;
          return {
            key: `${tx.jobId._id}_${counterparty._id}`,
            jobId: tx.jobId._id,
            jobTitle: tx.jobId.title,
            userId: counterparty._id,
            userName: counterparty.name,
          };
        });
      setRelatedContracts(mapped);
    } catch {
      // Optional dropdown enrichment
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');
    if (!form.jobId.trim() || !form.againstUser.trim() || !form.description.trim()) {
      setFormError('Please select a contract or provide Job ID, Target User ID, and a description.');
      toast.error('Please fill in all required fields');
      return;
    }
    try {
      await disputeAPI.raise(form);
      setFormSuccess('Dispute submitted. Related escrow is frozen until reviewed.');
      toast.success('Dispute raised successfully');
      setShowForm(false);
      setForm({ jobId: '', againstUser: '', reason: 'unfair-feedback', description: '' });
      fetchDisputes();
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to raise dispute';
      setFormError(msg);
      toast.error(msg);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle size={24} className="text-amber-400" />
          <h1 className="text-2xl font-bold">Disputes</h1>
          <Badge variant="outline">{disputes.length}</Badge>
        </div>
        <Button onClick={() => { setFormError(''); setFormSuccess(''); setShowForm(true); }} variant="outline">
          <Plus size={16} className="mr-2" /> Raise Dispute
        </Button>
      </div>

      {formSuccess && !showForm && (
        <div role="status" className="p-3 rounded-sm bg-emerald-500/10 border border-emerald-600/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 size={15} className="shrink-0" />
          <span>{formSuccess}</span>
        </div>
      )}

      {/* Raise Dispute Form */}
      {showForm && (
        <Card className="border-amber-500/30">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Raise a Dispute</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setShowForm(false)}><X size={18} /></Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {formError && (
                <div role="alert" className="p-3 bg-destructive/10 border border-destructive/30 text-destructive text-[13px] flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              {relatedContracts.length > 0 && (
                <div>
                  <label className="text-sm font-medium mb-1 block">Select Related Contract (Auto-fills IDs)</label>
                  <select
                    value={form.jobId && form.againstUser ? `${form.jobId}_${form.againstUser}` : ''}
                    onChange={(e) => {
                      const picked = relatedContracts.find((c) => c.key === e.target.value);
                      if (picked) {
                        setForm({ ...form, jobId: picked.jobId, againstUser: picked.userId });
                      }
                    }}
                    className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                  >
                    <option value="">-- Choose a job contract or enter IDs below --</option>
                    {relatedContracts.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.jobTitle} (with {c.userName})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">Job ID *</label>
                  <Input value={form.jobId} onChange={(e) => setForm({ ...form, jobId: e.target.value })}
                    placeholder="Paste the Job ID" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Against User ID *</label>
                  <Input value={form.againstUser} onChange={(e) => setForm({ ...form, againstUser: e.target.value })}
                    placeholder="Paste the User ID" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Reason</label>
                <select value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm">
                  {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Description *</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={4} className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm resize-none"
                  placeholder="Describe the issue in detail..." />
              </div>
              <Button type="submit">Submit Dispute</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Disputes List */}
      {disputes.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <AlertTriangle size={48} className="mb-4 opacity-30" />
            <p className="font-medium">No disputes</p>
            <p className="text-sm mt-1">All your disputes and resolutions will appear here</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {disputes.map((dispute) => (
            <Card key={dispute._id} className="hover:border-primary/20 transition-colors">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{dispute.jobId?.title || 'Job'}</h3>
                      <Badge className={`text-xs capitalize ${STATUS_STYLES[dispute.status]}`}>{dispute.status}</Badge>
                    </div>
                    <Badge variant="outline" className="text-xs capitalize">{dispute.reason.replace(/-/g, ' ')}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <CopyButton text={dispute._id} label="Copy ID" />
                    <span className="text-xs text-muted-foreground">
                      {new Date(dispute.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground mb-3">{dispute.description}</p>

                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="font-medium text-foreground">Raised by:</span>
                    {dispute.raisedBy?.name || 'Unknown'}
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="font-medium text-foreground">Against:</span>
                    {dispute.againstUser?.name || 'Unknown'}
                  </span>
                </div>

                {dispute.resolution && (
                  <div className="mt-3 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                    <p className="text-xs font-medium text-emerald-400 mb-1">Resolution</p>
                    <p className="text-sm text-muted-foreground">{dispute.resolution}</p>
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
