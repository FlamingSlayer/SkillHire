import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { applicationAPI, proposalAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FileText, Clock, Building, CheckCircle, XCircle, Send, Video, Github, Shield, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import ScreenRecorder from '@/components/deliverables/ScreenRecorder';

export function WorkerApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSubmitAppId, setActiveSubmitAppId] = useState(null);
  const [submissionForm, setSubmissionForm] = useState({
    description: '',
    url: '',
  });
  const [recordedVideo, setRecordedVideo] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const res = await applicationAPI.getMyApplications();
      setApplications(res.data.data.applications || []);
    } catch (error) {
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitDeliverable = async (jobId) => {
    if (!submissionForm.description.trim()) {
      return toast.error('Please describe what you completed');
    }
    if (!submissionForm.url.trim() && !recordedVideo) {
      return toast.error('Please provide a GitHub link or record a screen demo video');
    }

    setSubmitting(true);
    try {
      const deliverables = [];
      if (submissionForm.url.trim()) {
        const isGithub = submissionForm.url.includes('github.com');
        deliverables.push({
          type: isGithub ? 'github' : 'link',
          url: submissionForm.url.trim(),
          label: isGithub ? 'GitHub PR / Repo' : 'Deliverable Link',
        });
      }
      if (recordedVideo) {
        deliverables.push({
          type: 'video',
          url: recordedVideo.url,
          label: recordedVideo.label || 'Screen Demo Video',
        });
      }

      await applicationAPI.submitWork({
        jobId,
        description: submissionForm.description,
        deliverables,
      });

      toast.success('Deliverable submitted. Automated GitHub code inspection complete.');
      setActiveSubmitAppId(null);
      setSubmissionForm({ description: '', url: '' });
      setRecordedVideo(null);
      fetchApplications();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit deliverable');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const handleWithdraw = async (appId) => {
    try {
      await applicationAPI.withdraw(appId);
      toast.success('Application withdrawn');
      fetchApplications();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to withdraw');
    }
  };

  const handleCounterDecision = async (appId, decision) => {
    try {
      await proposalAPI.respondCounterOffer(appId, decision);
      toast.success(`Counter-offer ${decision}`);
      fetchApplications();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not respond to counter-offer');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'selected': return <Badge variant="success" className="bg-emerald-500/20 text-emerald-400 border-0">Selected / Hired</Badge>;
      case 'shortlisted': return <Badge variant="info" className="bg-blue-500/20 text-blue-400 border-0">Shortlisted</Badge>;
      case 'rejected': return <Badge variant="destructive">Rejected</Badge>;
      default: return <Badge variant="secondary" className="capitalize">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Job Applications & Active Projects</h1>
        <p className="text-sm text-muted-foreground">Track application status and submit project deliverables with video screen demos</p>
      </div>

      <div className="space-y-4">
        {applications.map((app) => {
          const isSelected = app.status === 'selected';
          const isSubmitOpen = activeSubmitAppId === app._id;

          return (
            <Card key={app._id} className="hover:border-primary/30 transition-all border-border bg-card">
              <CardContent className="p-5 space-y-4">
                <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-lg text-foreground">{app.jobId?.title}</h3>
                      {getStatusBadge(app.status)}
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-2">
                      <Building size={14} /> {app.jobId?.employerId?.name || 'Company'} · Applied {new Date(app.appliedAt).toLocaleDateString()}
                    </p>
                    {app.coverNote && (
                      <p className="text-xs text-muted-foreground italic mt-2">"{app.coverNote}"</p>
                    )}
                    {(app.proposedRate > 0 || app.proposedTimeline) && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Your proposal:
                        {app.proposedRate > 0 && <strong className="text-foreground"> ₹{Number(app.proposedRate).toLocaleString()}</strong>}
                        {app.proposedTimeline && <span> · {app.proposedTimeline}</span>}
                      </p>
                    )}
                    {app.counterOffer?.status === 'pending' && (
                      <div className="mt-2 p-2.5 rounded-md border border-primary/40 bg-primary/5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span>
                          <strong>Counter-offer:</strong> ₹{Number(app.counterOffer.rate).toLocaleString()}
                          {app.counterOffer.timeline ? ` · ${app.counterOffer.timeline}` : ''}
                          {app.counterOffer.note ? ` — "${app.counterOffer.note}"` : ''}
                        </span>
                        <div className="flex gap-1.5">
                          <Button size="sm" className="h-7 text-xs" onClick={() => handleCounterDecision(app._id, 'accepted')}>Accept</Button>
                          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleCounterDecision(app._id, 'declined')}>Decline</Button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 self-end md:self-center">
                    <div className="text-right mr-2">
                      <div className="text-xs font-semibold text-muted-foreground">Match Score</div>
                      <span className="text-lg font-bold text-primary">{Math.round(app.matchScore || 0)}%</span>
                    </div>

                    {!isSelected && app.status !== 'rejected' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-8 text-destructive hover:text-destructive"
                        onClick={() => handleWithdraw(app._id)}
                      >
                        Withdraw
                      </Button>
                    )}

                    {isSelected && (
                      <Button
                        size="sm"
                        onClick={() => {
                          if (isSubmitOpen) {
                            setActiveSubmitAppId(null);
                          } else {
                            setSubmissionForm({ description: '', url: '' });
                            setRecordedVideo(null);
                            setActiveSubmitAppId(app._id);
                          }
                        }}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs h-8 gap-1.5 shadow-sm"
                      >
                        <Send size={13} />
                        {isSubmitOpen ? 'Close Submission' : 'Submit Deliverable'}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Inline Deliverable Submission Drawer */}
                {isSubmitOpen && (
                  <div className="pt-4 border-t border-border/60 space-y-4 bg-secondary/20 p-4 rounded-xl">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles size={16} className="text-primary" />
                        <h4 className="text-sm font-bold text-foreground">
                          Submit Work Deliverable & Automated PR Inspection
                        </h4>
                      </div>
                      <Badge variant="outline" className="text-xs text-emerald-400 border-emerald-500/30">
                        Smart Escrow Protected
                      </Badge>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground block mb-1">
                          Description of Work Completed
                        </label>
                        <textarea
                          rows={3}
                          value={submissionForm.description}
                          onChange={(e) => setSubmissionForm({ ...submissionForm, description: e.target.value })}
                          placeholder="Summarize the implementation, fixes, and testing done..."
                          className="w-full text-xs p-3 rounded-lg border border-border bg-card text-foreground focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-medium text-muted-foreground block mb-1">
                          GitHub Pull Request or Repository Link (Auto-Inspected)
                        </label>
                        <Input
                          placeholder="https://github.com/username/repo/pull/1"
                          value={submissionForm.url}
                          onChange={(e) => setSubmissionForm({ ...submissionForm, url: e.target.value })}
                          className="text-xs bg-card"
                        />
                      </div>

                      {/* In-Browser Screen Recorder Component */}
                      <ScreenRecorder onVideoReady={(vid) => setRecordedVideo(vid)} />

                      <div className="flex justify-end gap-2 pt-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setActiveSubmitAppId(null)}
                          className="text-xs"
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          disabled={submitting}
                          onClick={() => handleSubmitDeliverable(app.jobId?._id)}
                          className="text-xs font-semibold gap-1.5 bg-primary hover:bg-primary/90"
                        >
                          <Send size={13} />
                          {submitting ? 'Inspecting & Submitting...' : 'Submit to Employer'}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}

        {applications.length === 0 && (
          <Card className="p-8 text-center border-border bg-card space-y-3">
            <FileText size={40} className="mx-auto text-muted-foreground opacity-50" />
            <p className="font-medium text-foreground">No applications yet</p>
            <p className="text-muted-foreground text-xs">Explore open contracts matched to your verified skills and send your first proposal.</p>
            <Link to="/worker/jobs">
              <Button size="sm">Browse Open Jobs</Button>
            </Link>
          </Card>
        )}
      </div>
    </div>
  );
}
