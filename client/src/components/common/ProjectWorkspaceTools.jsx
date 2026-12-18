import { useEffect, useState } from 'react';
import { contractAPI, timeLogAPI, changeOrderAPI } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { FileSignature, Clock, PlusCircle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProjectWorkspaceTools({ jobId, role = 'worker' }) {
  const [open, setOpen] = useState(false);
  const [contract, setContract] = useState(null);
  const [timeLogs, setTimeLogs] = useState([]);
  const [totalHours, setTotalHours] = useState(0);
  const [loading, setLoading] = useState(false);

  const [hours, setHours] = useState('');
  const [logDesc, setLogDesc] = useState('');
  const [crTitle, setCrTitle] = useState('');
  const [crAmount, setCrAmount] = useState('');

  const loadTools = async () => {
    setLoading(true);
    try {
      const [cRes, tRes] = await Promise.all([
        contractAPI.getByJob(jobId).catch(() => ({ data: { data: { contract: null } } })),
        timeLogAPI.getByJob(jobId).catch(() => ({ data: { data: { logs: [], totalHours: 0 } } })),
      ]);
      setContract(cRes.data?.data?.contract || null);
      setTimeLogs(tRes.data?.data?.logs || []);
      setTotalHours(tRes.data?.data?.totalHours || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && jobId) loadTools();
  }, [open, jobId]);

  const handleAcceptContract = async () => {
    try {
      const res = await contractAPI.accept(jobId);
      setContract(res.data?.data?.contract || contract);
      toast.success('Digital contract accepted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept contract');
    }
  };

  const handleAddTimeLog = async (e) => {
    e.preventDefault();
    if (!hours || !logDesc.trim()) return toast.error('Enter hours and description');
    try {
      await timeLogAPI.create({
        jobId,
        date: new Date().toISOString().slice(0, 10),
        hours: Number(hours),
        description: logDesc.trim(),
      });
      toast.success('Time logged');
      setHours('');
      setLogDesc('');
      loadTools();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to log time');
    }
  };

  const handleReviewLog = async (logId, status) => {
    try {
      await timeLogAPI.review(logId, status);
      toast.success(`Time entry ${status}`);
      loadTools();
    } catch {
      toast.error('Failed to review entry');
    }
  };

  const handleRequestChange = async (e) => {
    e.preventDefault();
    if (!crTitle.trim() || !crAmount) return toast.error('Enter add-on title and amount');
    try {
      await changeOrderAPI.request(jobId, { title: crTitle.trim(), amount: Number(crAmount) });
      toast.success('Scope change request submitted');
      setCrTitle('');
      setCrAmount('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit change request');
    }
  };

  if (!jobId) return null;

  return (
    <div className="pt-2 border-t border-border/60">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-xs px-2 h-7"
        onClick={() => setOpen(!open)}
      >
        <FileSignature size={13} className="mr-1.5" />
        {open ? 'Hide Contract & Time Log' : 'Contract, Time Log & Add-Ons'}
      </Button>

      {open && (
        <div className="mt-3 p-3 rounded-md border border-border bg-secondary/20 space-y-4 text-xs">
          {loading ? (
            <p className="text-muted-foreground">Loading workspace tools...</p>
          ) : (
            <>
              {/* Digital Contract */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold flex items-center gap-1">
                    <FileSignature size={13} /> Digital Contract & IP/NDA
                  </span>
                  <Badge variant={contract?.status === 'active' ? 'success' : 'outline'} className="capitalize text-[10px]">
                    {contract?.status || 'pending'}
                  </Badge>
                </div>
                {contract ? (
                  <>
                    <p className="text-muted-foreground">{contract.termsSnapshot}</p>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <span className="flex items-center gap-1">
                        {contract.employerAcceptedAt ? <CheckCircle2 size={12} className="text-emerald-600" /> : null}
                        Employer: {contract.employerAcceptedAt ? 'Accepted' : 'Pending'}
                      </span>
                      <span className="flex items-center gap-1">
                        {contract.workerAcceptedAt ? <CheckCircle2 size={12} className="text-emerald-600" /> : null}
                        Worker: {contract.workerAcceptedAt ? 'Accepted' : 'Pending'}
                      </span>
                      {((role === 'employer' && !contract.employerAcceptedAt) ||
                        (role === 'worker' && !contract.workerAcceptedAt)) && (
                        <Button size="sm" className="h-7 text-xs" onClick={handleAcceptContract}>
                          Accept Contract
                        </Button>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-muted-foreground">Contract snapshot will generate once a worker is assigned.</p>
                )}
              </div>

              {/* Time Log Sheet */}
              <div className="space-y-2 pt-2 border-t border-border/60">
                <div className="flex items-center justify-between">
                  <span className="font-semibold flex items-center gap-1">
                    <Clock size={13} /> Time Log ({totalHours.toFixed(2)}h total)
                  </span>
                </div>
                {role === 'worker' && (
                  <form onSubmit={handleAddTimeLog} className="flex flex-wrap gap-2">
                    <Input
                      type="number"
                      step="0.25"
                      min="0.25"
                      max="24"
                      placeholder="Hours"
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                      className="w-20 h-8 text-xs"
                    />
                    <Input
                      placeholder="Work summary..."
                      value={logDesc}
                      onChange={(e) => setLogDesc(e.target.value)}
                      className="flex-1 min-w-[140px] h-8 text-xs"
                    />
                    <Button type="submit" size="sm" className="h-8 text-xs">Log</Button>
                  </form>
                )}
                {timeLogs.length > 0 && (
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {timeLogs.map((l) => (
                      <div key={l._id} className="flex items-center justify-between gap-2 p-1.5 rounded bg-background border border-border">
                        <span className="truncate"><strong>{l.hours}h</strong> — {l.description}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <Badge variant="outline" className="capitalize text-[10px]">{l.status}</Badge>
                          {role === 'employer' && l.status === 'pending' && (
                            <>
                              <button type="button" onClick={() => handleReviewLog(l._id, 'approved')} className="text-emerald-600 font-semibold hover:underline">Approve</button>
                              <button type="button" onClick={() => handleReviewLog(l._id, 'rejected')} className="text-destructive hover:underline">Reject</button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Scope Change Request */}
              <div className="space-y-2 pt-2 border-t border-border/60">
                <span className="font-semibold flex items-center gap-1">
                  <PlusCircle size={13} /> Request Scope Add-On
                </span>
                <form onSubmit={handleRequestChange} className="flex flex-wrap gap-2">
                  <Input
                    placeholder="Add-on title..."
                    value={crTitle}
                    onChange={(e) => setCrTitle(e.target.value)}
                    className="flex-1 min-w-[140px] h-8 text-xs"
                  />
                  <Input
                    type="number"
                    min="1"
                    placeholder="₹ Amount"
                    value={crAmount}
                    onChange={(e) => setCrAmount(e.target.value)}
                    className="w-24 h-8 text-xs"
                  />
                  <Button type="submit" size="sm" variant="outline" className="h-8 text-xs">Request</Button>
                </form>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
