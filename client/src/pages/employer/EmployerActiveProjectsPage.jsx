import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { jobAPI, applicationAPI, feedbackAPI, escrowAPI, changeOrderAPI } from '@/services/api';
import { safeUrl } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Briefcase, Clock, ShieldCheck, CheckCircle2, MessageSquare,
  Sparkles, ExternalLink, Video, AlertCircle, Users, Star
} from 'lucide-react';
import toast from 'react-hot-toast';
import ProjectWorkspaceTools from '@/components/common/ProjectWorkspaceTools';

export default function EmployerActiveProjectsPage() {
  const navigate = useNavigate();
  const [activeJobs, setActiveJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJobSubmissions, setSelectedJobSubmissions] = useState({});
  const [jobFeedbackMap, setJobFeedbackMap] = useState({});
  const [activeFeedbackKey, setActiveFeedbackKey] = useState(null);
  const [feedbackForm, setFeedbackForm] = useState({
    overallRating: 5,
    technicalSkill: 5,
    qualityOfWork: 5,
    communication: 5,
    timeliness: 5,
    writtenFeedback: '',
  });
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => {
    fetchActiveProjects();
  }, []);

  const fetchActiveProjects = async () => {
    setLoading(true);
    try {
      const res = await jobAPI.getMyJobs();
      const allJobs = res.data.data.jobs || [];
      const projects = allJobs.filter((j) => ['open', 'in-progress', 'completed'].includes(j.status));
      setActiveJobs(projects);

      // Load deliverables and dual-blind feedback state for projects
      const subEntries = {};
      const fbEntries = {};
      await Promise.all(
        projects.map(async (job) => {
          try {
            const subRes = await applicationAPI.getJobSubmissions(job._id);
            subEntries[job._id] = subRes.data.data.submissions || [];
          } catch {
            subEntries[job._id] = [];
          }
          if (job.status === 'completed' || (subEntries[job._id] || []).some((s) => s.status === 'approved')) {
            try {
              const fbRes = await feedbackAPI.getJobFeedback(job._id);
              fbEntries[job._id] = fbRes.data.data.feedbacks || [];
            } catch {
              fbEntries[job._id] = [];
            }
          }
        })
      );
      setSelectedJobSubmissions(subEntries);
      setJobFeedbackMap(fbEntries);
    } catch {
      toast.error('Failed to load active projects');
    } finally {
      setLoading(false);
    }
  };

  const handleReviewSubmission = async (submissionId, status) => {
    try {
      await applicationAPI.reviewSubmission(submissionId, { status });
      if (status === 'approved') {
        toast.success('Deliverable approved and escrow payout released to worker.');
      } else {
        toast.success('Revision requested from worker.');
      }
      fetchActiveProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not review submission');
    }
  };

  const handleReleaseMilestone = async (jobId, milestoneIndex) => {
    try {
      const res = await escrowAPI.releaseMilestone(jobId, milestoneIndex);
      toast.success(res.data?.message || 'Milestone payout released!');
      fetchActiveProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not release milestone');
    }
  };

  const handleSubmitWorkerFeedback = async (jobId, workerId) => {
    if (!jobId || !workerId) return;
    setSubmittingFeedback(true);
    try {
      await feedbackAPI.submit({
        jobId,
        toUserId: workerId,
        type: 'employer-to-worker',
        ...feedbackForm,
      });
      toast.success('Feedback submitted! Dual-blind review saved.');
      setActiveFeedbackKey(null);
      setFeedbackForm({
        overallRating: 5,
        technicalSkill: 5,
        qualityOfWork: 5,
        communication: 5,
        timeliness: 5,
        writtenFeedback: '',
      });
      fetchActiveProjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit feedback');
    } finally {
      setSubmittingFeedback(false);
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
            <h1 className="text-2xl font-bold">Active Projects & Work Oversight</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor tasks in progress, review submitted deliverables, and release escrow payouts upon completion.
          </p>
        </div>

        <Link to="/employer/post-job">
          <Button size="sm">Post New Job</Button>
        </Link>
      </div>

      {activeJobs.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
            <Briefcase size={48} className="opacity-20 mb-3" />
            <p className="font-semibold text-foreground text-lg">No active projects currently</p>
            <p className="text-xs text-muted-foreground max-w-md mt-1 mb-6">
              When you hire workers for your posted jobs, their work progress and submissions will appear here.
            </p>
            <Link to="/employer/post-job">
              <Button size="sm">Post a Job</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {activeJobs.map((job) => {
            const subs = selectedJobSubmissions[job._id] || [];
            return (
              <Card key={job._id} className="border-border bg-card overflow-hidden">
                <CardHeader className="bg-secondary/20 pb-4 border-b border-border/60">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-lg font-bold text-foreground">
                          {job.title}
                        </CardTitle>
                        <Badge
                          variant={job.status === 'in-progress' ? 'default' : 'secondary'}
                          className="capitalize text-xs"
                        >
                          {job.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Budget: ₹{job.budget?.toLocaleString()} • Duration: {job.duration} • Hired: {job.hiredCount || 0}/{job.workersNeeded || 1}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const targetWorker = subs[0]?.workerId;
                          if (targetWorker?._id) {
                            navigate(
                              `/employer/chat?with=${targetWorker._id}&name=${encodeURIComponent(targetWorker.name || 'Worker')}&role=worker`
                            );
                          } else {
                            navigate('/employer/chat');
                          }
                        }}
                        className="text-xs gap-1.5"
                      >
                        <MessageSquare size={13} /> Chat Room
                      </Button>
                      <Link to={`/employer/my-jobs`}>
                        <Button size="sm" variant="secondary" className="text-xs">
                          Manage Job
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-5 space-y-4">
                  {Array.isArray(job.milestones) && job.milestones.length > 0 && (
                    <div className="p-3.5 rounded-lg border border-border bg-secondary/20 space-y-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                        Escrow Milestones ({job.milestones.length})
                      </span>
                      <div className="space-y-2">
                        {job.milestones.map((ms, mIdx) => (
                          <div key={mIdx} className="flex flex-wrap items-center justify-between gap-2 text-xs p-2 rounded bg-card border border-border/60">
                            <div>
                              <span className="font-semibold text-foreground">
                                {mIdx + 1}. {ms.title}
                              </span>
                              <span className="ml-2 font-mono text-muted-foreground">
                                ({ms.percentage}% · ₹{Number(ms.amount || 0).toLocaleString()})
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={ms.status === 'released' ? 'success' : 'secondary'} className="capitalize text-[10px]">
                                {ms.status}
                              </Badge>
                              {ms.status !== 'released' && job.status === 'in-progress' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  onClick={() => handleReleaseMilestone(job._id, mIdx)}
                                >
                                  Release ₹{Number(ms.amount || 0).toLocaleString()}
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <ProjectWorkspaceTools jobId={job._id} role="employer" />

                  {/* Revisions Cap, Deadline & Pending Change Requests */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span>Revisions: <strong className="text-foreground">{job.revisionsUsed || 0} / {job.maxRevisions ?? 2}</strong></span>
                    {job.deadline && (
                      <span>Deadline: <strong className="text-foreground">{new Date(job.deadline).toLocaleDateString()}</strong></span>
                    )}
                    {job.billingType === 'hourly' && job.hourlyRate > 0 && (
                      <span>Hourly: <strong className="text-foreground">₹{job.hourlyRate}/hr</strong></span>
                    )}
                  </div>

                  {Array.isArray(job.changeRequests) && job.changeRequests.length > 0 && (
                    <div className="space-y-2 p-3 rounded-md border border-border bg-secondary/20 text-xs">
                      <p className="font-semibold">Scope Change Requests ({job.changeRequests.length})</p>
                      {job.changeRequests.map((cr) => (
                        <div key={cr._id} className="flex flex-wrap items-center justify-between gap-2 p-2 rounded bg-background border border-border">
                          <span><strong>{cr.title}</strong> — ₹{Number(cr.amount || 0).toLocaleString()}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="capitalize text-[10px]">{cr.status}</Badge>
                            {cr.status === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  className="text-emerald-600 font-semibold hover:underline"
                                  onClick={async () => {
                                    await changeOrderAPI.respond(job._id, cr._id, 'accepted');
                                    toast.success('Change request accepted');
                                    fetchActiveProjects();
                                  }}
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  className="text-destructive hover:underline"
                                  onClick={async () => {
                                    await changeOrderAPI.respond(job._id, cr._id, 'declined');
                                    toast.success('Change request declined');
                                    fetchActiveProjects();
                                  }}
                                >
                                  Decline
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div>
                    <span className="text-xs font-semibold text-muted-foreground block mb-2">
                      Deliverables Submitted by Workers ({subs.length}):
                    </span>

                    {subs.length === 0 ? (
                      <div className="p-4 rounded-lg bg-secondary/10 border border-border/40 text-xs text-muted-foreground flex items-center gap-2">
                        <Clock size={14} className="text-amber-400" />
                        <span>
                          {(job.hiredCount || 0) === 0
                            ? 'Open job: awaiting applicant selection before work begins.'
                            : 'Worker is actively executing deliverables. No submissions yet.'}
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {subs.map((sub) => (
                          <div
                            key={sub._id}
                            className="p-4 rounded-xl bg-secondary/20 border border-border/70 space-y-3 text-xs"
                          >
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <span className="font-bold text-foreground text-sm block">
                                  {sub.workerId?.name}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                  Submitted on {new Date(sub.submittedAt).toLocaleDateString()}
                                </span>
                              </div>

                              <Badge
                                className={
                                  sub.status === 'approved'
                                    ? 'bg-emerald-500/20 text-emerald-400 border-0'
                                    : sub.status === 'revision-requested'
                                    ? 'bg-orange-500/20 text-orange-400 border-0'
                                    : sub.status === 'rejected'
                                    ? 'bg-rose-500/20 text-rose-400 border-0'
                                    : 'bg-amber-500/20 text-amber-400 border-0'
                                }
                              >
                                {sub.status === 'approved'
                                  ? 'Approved & Escrow Released'
                                  : sub.status === 'revision-requested'
                                  ? 'Revision Requested'
                                  : sub.status === 'rejected'
                                  ? 'Rejected'
                                  : 'Pending Review'}
                              </Badge>
                            </div>

                            <p className="text-foreground leading-relaxed bg-background/50 p-2.5 rounded-lg border border-border/40">
                              "{sub.description}"
                            </p>

                            {/* Deliverable links & video */}
                            <div className="space-y-2 pt-1">
                              {sub.deliverables?.filter((d) => d.type === 'video' && typeof d.url === 'string' && d.url.startsWith('data:video/webm')).map((d, vi) => (
                                <video
                                  key={`vid-${vi}`}
                                  src={d.url}
                                  controls
                                  className="w-full max-h-48 rounded-lg bg-black object-contain border border-border"
                                />
                              ))}
                              <div className="flex flex-wrap gap-2">
                                {sub.deliverables?.filter((d) => !(d.type === 'video' && typeof d.url === 'string' && d.url.startsWith('data:video/webm'))).map((d, di) => {
                                  const href = safeUrl(d.url);
                                  return href ? (
                                    <a
                                      key={di}
                                      href={href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 transition-colors"
                                    >
                                      {d.type === 'video' ? <Video size={13} /> : <ExternalLink size={13} />}
                                      <span>{d.label || d.url}</span>
                                    </a>
                                  ) : (
                                    <span key={di} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-muted-foreground border border-border text-xs">
                                      {d.label || d.url}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Action Buttons */}
                            {sub.status === 'pending' && (
                              <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleReviewSubmission(sub._id, 'revision-requested', job._id)}
                                  className="text-xs"
                                >
                                  Request Revision
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => handleReviewSubmission(sub._id, 'approved', job._id)}
                                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs gap-1.5"
                                >
                                  <CheckCircle2 size={13} /> Approve & Release Escrow
                                </Button>
                              </div>
                            )}

                            {/* Dual-Blind Employer-to-Worker Review */}
                            {sub.status === 'approved' && sub.workerId?._id && (() => {
                              const jobFeedbacks = jobFeedbackMap[job._id] || [];
                              const myGiven = jobFeedbacks.find((fb) => fb.type === 'employer-to-worker');
                              const workerReview = jobFeedbacks.find((fb) => fb.type === 'worker-to-employer' && fb.isRevealed);
                              const feedbackKey = `${job._id}_${sub.workerId._id}`;
                              const isFormOpen = activeFeedbackKey === feedbackKey;

                              return (
                                <div className="pt-3 border-t border-border/40 space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    {!myGiven ? (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-xs gap-1"
                                        onClick={() => setActiveFeedbackKey(isFormOpen ? null : feedbackKey)}
                                      >
                                        <Star size={12} className="text-amber-400" />
                                        {isFormOpen ? 'Cancel Review' : 'Rate Worker'}
                                      </Button>
                                    ) : (
                                      <Badge variant="outline" className="text-[11px] font-mono">
                                        You rated: {myGiven.overallRating}/5 {myGiven.isRevealed ? '(Revealed)' : '(Blind Locked)'}
                                      </Badge>
                                    )}
                                  </div>

                                  {workerReview && (
                                    <div className="p-2.5 rounded-lg bg-secondary/40 border border-border/60 text-xs space-y-1">
                                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                                        <Star size={12} className="text-amber-400 fill-amber-400" />
                                        Worker Review: {workerReview.overallRating}/5
                                      </div>
                                      {workerReview.writtenFeedback && (
                                        <p className="text-muted-foreground italic">"{workerReview.writtenFeedback}"</p>
                                      )}
                                    </div>
                                  )}

                                  {isFormOpen && (
                                    <div className="p-3.5 rounded-xl bg-secondary/30 border border-border space-y-3">
                                      <p className="text-xs font-semibold text-foreground">
                                        Dual-Blind Worker Review (revealed once both parties submit)
                                      </p>
                                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                                        {[
                                          ['overallRating', 'Overall'],
                                          ['technicalSkill', 'Technical'],
                                          ['qualityOfWork', 'Quality'],
                                          ['communication', 'Comm.'],
                                          ['timeliness', 'Timeliness'],
                                        ].map(([key, label]) => (
                                          <div key={key}>
                                            <label className="text-muted-foreground block mb-1">{label}</label>
                                            <select
                                              value={feedbackForm[key]}
                                              onChange={(e) => setFeedbackForm({ ...feedbackForm, [key]: Number(e.target.value) })}
                                              className="w-full h-8 px-2 rounded-md border border-input bg-background text-xs"
                                            >
                                              {[5, 4, 3, 2, 1].map((n) => (
                                                <option key={n} value={n}>{n} / 5</option>
                                              ))}
                                            </select>
                                          </div>
                                        ))}
                                      </div>
                                      <textarea
                                        rows={2}
                                        placeholder="Share honest feedback about this worker's deliverable..."
                                        value={feedbackForm.writtenFeedback}
                                        onChange={(e) => setFeedbackForm({ ...feedbackForm, writtenFeedback: e.target.value })}
                                        className="w-full p-2.5 rounded-md border border-input bg-background text-xs"
                                      />
                                      <div className="flex justify-end gap-2">
                                        <Button size="sm" variant="ghost" className="text-xs" onClick={() => setActiveFeedbackKey(null)}>
                                          Cancel
                                        </Button>
                                        <Button
                                          size="sm"
                                          className="text-xs"
                                          disabled={submittingFeedback}
                                          onClick={() => handleSubmitWorkerFeedback(job._id, sub.workerId._id)}
                                        >
                                          {submittingFeedback ? 'Submitting...' : 'Submit Worker Review'}
                                        </Button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
