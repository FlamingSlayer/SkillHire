import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { applicationAPI, uploadAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import {
  Briefcase, Clock, Calendar, ShieldCheck, Send, MessageSquare,
  Sparkles, CheckCircle2, AlertCircle, FileText, ExternalLink, Video
} from 'lucide-react';
import toast from 'react-hot-toast';
import ScreenRecorder from '@/components/deliverables/ScreenRecorder';
import ProjectWorkspaceTools from '@/components/common/ProjectWorkspaceTools';

export default function ActiveJobsPage() {
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSubmitId, setActiveSubmitId] = useState(null);
  const [submissionForm, setSubmissionForm] = useState({ description: '', url: '' });
  const [recordedVideo, setRecordedVideo] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const res = await applicationAPI.getMyAssignments({ status: 'assigned,in-progress,submitted' });
      setAssignments(res.data.data.assignments || []);
    } catch (err) {
      toast.error('Failed to load active jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitDeliverable = async (jobId, assignmentId) => {
    if (!submissionForm.description.trim()) {
      return toast.error('Please describe what you implemented');
    }
    if (!submissionForm.url.trim() && !recordedVideo) {
      return toast.error('Please provide a repository link or screen demo recording');
    }

    setSubmitting(true);
    try {
      const deliverables = [];
      if (submissionForm.url.trim()) {
        const isGithub = submissionForm.url.includes('github.com');
        deliverables.push({
          type: isGithub ? 'github' : 'link',
          url: submissionForm.url.trim(),
          label: isGithub ? 'GitHub PR / Commit' : 'Deliverable URL',
        });
      }
      if (recordedVideo) {
        deliverables.push({
          type: 'video',
          url: recordedVideo.url,
          label: recordedVideo.label || 'Screencast Video Demo',
        });
      }

      await applicationAPI.submitWork({
        jobId,
        assignmentId,
        description: submissionForm.description,
        deliverables,
      });

      toast.success('Deliverable submitted successfully! Escrow release requested.');
      setActiveSubmitId(null);
      setSubmissionForm({ description: '', url: '' });
      setRecordedVideo(null);
      fetchAssignments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase size={24} className="text-primary" />
            <h1 className="text-2xl font-bold">Active Jobs & Deliverable Tracking</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Track milestones, communicate with clients, and submit verified deliverables with Smart Escrow protection.
          </p>
        </div>

        <Link to="/worker/jobs">
          <Button size="sm" variant="outline">
            Browse More Opportunities
          </Button>
        </Link>
      </div>

      {assignments.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
            <Briefcase size={48} className="opacity-20 mb-3" />
            <p className="font-semibold text-foreground text-lg">No active jobs in progress</p>
            <p className="text-xs text-muted-foreground max-w-md mt-1 mb-6">
              You don't currently have any assigned active tasks. Check recommended jobs or your pending applications.
            </p>
            <div className="flex gap-3">
              <Link to="/worker/jobs">
                <Button size="sm">Find Tech Jobs</Button>
              </Link>
              <Link to="/worker/applications">
                <Button size="sm" variant="outline">View Applications</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {assignments.map((assignment) => {
            const job = assignment.jobId;
            const isSubmitOpen = activeSubmitId === assignment._id;
            const daysRemaining = job?.deadline
              ? Math.ceil((new Date(job.deadline) - new Date()) / (1000 * 60 * 60 * 24))
              : null;

            return (
              <Card key={assignment._id} className="border-border bg-card hover:border-primary/30 transition-all">
                <CardContent className="p-6 space-y-4">
                  <div className="flex flex-col md:flex-row justify-between md:items-start gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg font-bold text-foreground">{job?.title || 'Job Assignment'}</h2>
                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-xs capitalize">
                          {assignment.status === 'submitted'
                            ? 'Submitted · Pending Approval'
                            : assignment.status === 'assigned'
                              ? 'Assigned'
                              : 'In Progress'}
                        </Badge>
                        <Badge className="bg-cyan-500/15 text-cyan-400 border-cyan-500/30 text-xs">
                          Escrow Locked: ₹{job?.budget?.toLocaleString()}
                        </Badge>
                      </div>

                      <p className="text-xs text-muted-foreground flex items-center gap-3">
                        <span>Client: <strong className="text-foreground">{job?.employerId?.name || 'Client'}</strong></span>
                        <span>•</span>
                        <span>Assigned: {new Date(assignment.assignedAt || assignment.createdAt).toLocaleDateString()}</span>
                        {daysRemaining !== null && (
                          <>
                            <span>•</span>
                            <span className={daysRemaining <= 2 ? 'text-amber-400 font-semibold' : ''}>
                              {daysRemaining > 0 ? `${daysRemaining} days left` : 'Due today'}
                            </span>
                          </>
                        )}
                      </p>

                      <p className="text-xs text-muted-foreground line-clamp-2 mt-2">
                        {job?.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {job?.employerId?._id && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            navigate(
                              `/worker/chat?with=${job.employerId._id}&name=${encodeURIComponent(job.employerId.name || 'Client')}&role=employer`
                            )
                          }
                          className="text-xs gap-1.5"
                        >
                          <MessageSquare size={14} /> Message Client
                        </Button>
                      )}

                      {assignment.status !== 'submitted' && (
                        <Button
                          size="sm"
                          onClick={() => {
                            if (isSubmitOpen) {
                              setActiveSubmitId(null);
                            } else {
                              setSubmissionForm({ description: '', url: '' });
                              setRecordedVideo(null);
                              setActiveSubmitId(assignment._id);
                            }
                          }}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs gap-1.5"
                        >
                          <Send size={14} />
                          {isSubmitOpen ? 'Close Drawer' : 'Submit Deliverable'}
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Skills Tag Pills */}
                  {job?.requiredSkills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {job.requiredSkills.map((rs, i) => (
                        <Badge key={i} variant="secondary" className="text-[10px]">
                          {rs.skillId?.name || 'Skill'}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <ProjectWorkspaceTools jobId={job?._id} role="worker" />

                  {/* Inline Submission Drawer */}
                  {isSubmitOpen && (
                    <div className="pt-4 border-t border-border/70 space-y-4 bg-secondary/20 p-5 rounded-xl">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles size={16} className="text-primary" />
                          <h3 className="text-sm font-bold text-foreground">
                            Deliverable Submission & Automated Code Health Inspection
                          </h3>
                        </div>
                        <Badge variant="outline" className="text-xs text-emerald-400 border-emerald-500/30">
                          Automated Payout Guard
                        </Badge>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="text-xs font-medium block text-muted-foreground mb-1">
                            Summary of Work Done *
                          </label>
                          <textarea
                            className="w-full p-2.5 rounded-md border border-input bg-background/60 text-xs focus:ring-1 focus:ring-primary outline-none"
                            rows={3}
                            placeholder="Detail completed milestones, tests written, or features implemented..."
                            value={submissionForm.description}
                            onChange={(e) => setSubmissionForm({ ...submissionForm, description: e.target.value })}
                          />
                        </div>

                        <div>
                          <label className="text-xs font-medium block text-muted-foreground mb-1">
                            GitHub Pull Request / Repo / Live Demo Link (or upload a file below)
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <Input
                              placeholder="https://github.com/org/repo/pull/1 or https://demo.app"
                              value={submissionForm.url}
                              onChange={(e) => setSubmissionForm({ ...submissionForm, url: e.target.value })}
                              className="text-xs flex-1"
                            />
                            <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-border bg-background text-xs font-medium hover:bg-secondary shrink-0">
                              <FileText size={13} /> Upload File
                              <input
                                type="file"
                                accept=".zip,.pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
                                className="hidden"
                                onChange={async (e) => {
                                  const f = e.target.files?.[0];
                                  e.target.value = '';
                                  if (!f) return;
                                  try {
                                    const res = await uploadAPI.uploadFile(f);
                                    const url = res.data?.data?.file?.url;
                                    if (url) {
                                      setSubmissionForm((prev) => ({ ...prev, url }));
                                      toast.success(`Uploaded ${f.name}`);
                                    }
                                  } catch (err) {
                                    toast.error(err.response?.data?.message || 'File upload failed');
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </div>

                        {/* Optional Screen Recorder for Work Deliverable Proof */}
                        <div className="pt-2">
                          <ScreenRecorder onVideoReady={(video) => setRecordedVideo(video)} />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveSubmitId(null)}
                            disabled={submitting}
                            className="text-xs"
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleSubmitDeliverable(job?._id, assignment._id)}
                            disabled={submitting || !job?._id}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs gap-1.5"
                          >
                            <Send size={13} />
                            {submitting ? 'Submitting & Analyzing...' : 'Submit for Client Approval'}
                          </Button>
                        </div>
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
