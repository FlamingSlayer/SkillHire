import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { applicationAPI, jobAPI, workerAPI, matchingAPI, employerAPI, talentSearchAPI, proposalAPI } from '@/services/api';
import { Input } from '@/components/ui/input';
import { safeUrl } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Users, CheckCircle, XCircle, Star, Target,
  GitPullRequest, Video, ShieldCheck, CheckCircle2,
  ExternalLink, Sparkles, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

export function EmployerApplicationsPage() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [applications, setApplications] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [viewMode, setViewMode] = useState('list');
  const [counterOfferAppId, setCounterOfferAppId] = useState(null);
  const [counterForm, setCounterForm] = useState({ rate: '', timeline: '', note: '' });
  const [loading, setLoading] = useState(true);

  const handleSendCounterOffer = async (appId) => {
    if (!counterForm.rate || Number(counterForm.rate) <= 0) {
      return toast.error('Enter a valid counter-offer amount');
    }
    try {
      await proposalAPI.sendCounterOffer(appId, {
        rate: Number(counterForm.rate),
        timeline: counterForm.timeline,
        note: counterForm.note,
      });
      toast.success('Counter-offer sent!');
      setCounterOfferAppId(null);
      setCounterForm({ rate: '', timeline: '', note: '' });
      fetchJobDetails(selectedJobId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send counter-offer');
    }
  };

  useEffect(() => {
    jobAPI.getMyJobs()
      .then((res) => {
        const jobList = res.data.data.jobs || [];
        setJobs(jobList);
        if (jobList.length > 0) {
          setSelectedJobId(jobList[0]._id);
        }
      })
      .catch(() => toast.error('Failed to load your jobs'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (selectedJobId) {
      fetchJobDetails(selectedJobId);
    }
  }, [selectedJobId]);

  const fetchJobDetails = async (jobId) => {
    try {
      const [appRes, subRes] = await Promise.all([
        applicationAPI.getJobApplications(jobId),
        applicationAPI.getJobSubmissions(jobId),
      ]);
      setApplications(appRes.data.data.applications || []);
      setSubmissions(subRes.data.data.submissions || []);
    } catch (err) {
      // quiet catch
    }
  };

  const handleUpdateStatus = async (appId, status) => {
    try {
      await applicationAPI.updateStatus(appId, status);
      toast.success(`Application marked as ${status}`);
      fetchJobDetails(selectedJobId);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update status');
    }
  };

  const handleReviewSubmission = async (submissionId, status) => {
    try {
      await applicationAPI.reviewSubmission(submissionId, { status });
      if (status === 'approved') {
        toast.success('Deliverable approved. Escrow payment released to worker.');
      } else {
        toast.success('Revision requested from worker.');
      }
      fetchJobDetails(selectedJobId);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not review submission');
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
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Manage Job Applications & Work Deliverables</h1>
        <p className="text-sm text-muted-foreground">Review applicants, inspect automated GitHub PR code quality, and release escrow payouts</p>
      </div>

      {jobs.length > 0 ? (
        <>
          <div className="w-full max-w-xs">
            <label className="text-xs font-medium mb-1 block text-muted-foreground">Select Job</label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
            >
              {jobs.map((j) => (
                <option key={j._id} value={j._id}>{j.title}</option>
              ))}
            </select>
          </div>

          {/* Submitted Deliverables & Automated PR Review Section */}
          {submissions.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-foreground">
                    Work Deliverables & Automated Code Quality Inspection
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Inspect code health, test coverage, and demo screencasts before releasing escrow.
                  </p>
                </div>
              </div>

              {submissions.map((sub) => {
                const report = sub.codeQualityReport;
                const videoDeliverable = sub.deliverables?.find((d) => d.type === 'video');
                const linkDeliverables = sub.deliverables?.filter((d) => d.type !== 'video');

                return (
                  <Card key={sub._id} className="border-emerald-500/30 bg-card overflow-hidden shadow-sm">
                    <CardHeader className="bg-emerald-500/5 pb-3 border-b border-border">
                      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                        <div>
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <span>Deliverable from {sub.workerId?.name}</span>
                            <Badge variant="outline" className={`capitalize text-xs
                              ${sub.status === 'approved' ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' :
                                sub.status === 'revision-requested' ? 'text-orange-400 border-orange-500/30 bg-orange-500/10' :
                                sub.status === 'rejected' ? 'text-rose-400 border-rose-500/30 bg-rose-500/10' :
                                'text-amber-400 border-amber-500/30 bg-amber-500/10'}`}>
                              {sub.status === 'approved' ? 'Approved & Escrow Released' :
                               sub.status === 'revision-requested' ? 'Revision Requested' :
                               sub.status === 'rejected' ? 'Rejected' :
                               'Pending Review'}
                            </Badge>
                          </CardTitle>
                          <p className="text-xs text-muted-foreground">
                            Submitted on {new Date(sub.submittedAt).toLocaleDateString()}
                          </p>
                        </div>

                        {report && report.grade !== 'N/A' && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Code Quality:</span>
                            <Badge className="bg-emerald-500 text-black font-bold text-xs px-2.5">
                              Grade {report.grade} ({report.score}%)
                            </Badge>
                          </div>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="p-5 space-y-4 text-xs">
                      {/* Description */}
                      <div>
                        <span className="font-semibold text-muted-foreground block mb-1">Worker Summary:</span>
                        <p className="text-foreground text-sm bg-secondary/30 p-3 rounded-lg border border-border/50">
                          {sub.description}
                        </p>
                      </div>

                      {/* Video Screencast Demo */}
                      {videoDeliverable && (
                        <div className="p-3.5 rounded-xl border border-border bg-black/40 space-y-2">
                          <span className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                            <Video size={14} className="text-primary" /> Loom-Style Video Screen Demo:
                          </span>
                          <video
                            src={videoDeliverable.url}
                            controls
                            className="w-full max-h-56 rounded-lg bg-black object-contain"
                          />
                        </div>
                      )}

                      {/* Automated PR Inspection Report */}
                      {report && report.checks?.length > 0 && (
                        <div className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-2">
                          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs">
                            <GitPullRequest size={15} />
                            <span>Automated Pull Request Health Inspection</span>
                          </div>
                          <p className="text-muted-foreground text-[11px]">{report.summary}</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                            {report.checks.map((chk, i) => (
                              <div key={i} className="flex items-center gap-2 text-[11px] p-2 rounded bg-card/60 border border-border/40">
                                <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                                <span className="font-medium text-foreground">{chk.name}:</span>
                                <span className="text-muted-foreground truncate">{chk.details}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Links */}
                      {linkDeliverables?.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="text-muted-foreground">Deliverable Links:</span>
                          {linkDeliverables.map((d, i) => {
                            const href = safeUrl(d.url);
                            return href ? (
                              <a
                                key={i}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-primary hover:underline font-medium text-xs bg-secondary/50 px-2.5 py-1 rounded border border-border"
                              >
                                {d.label || d.url} <ExternalLink size={11} />
                              </a>
                            ) : (
                              <span key={i} className="text-xs text-muted-foreground px-2 py-1 border border-border rounded">
                                {d.label || d.url}
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {/* Review Buttons */}
                      {sub.status === 'pending' && (
                        <div className="flex justify-end gap-2 pt-3 border-t border-border">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleReviewSubmission(sub._id, 'revision-requested')}
                            className="text-xs border-amber-500/40 text-amber-400 hover:bg-amber-500/10"
                          >
                            Request Revision
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleReviewSubmission(sub._id, 'approved')}
                            className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-1.5 shadow-md shadow-emerald-950/20"
                          >
                            <CheckCircle size={13} />
                            Approve Work & Release Escrow Payout
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Applications Candidates List / Kanban Pipeline */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Candidate Applicants ({applications.length})
              </h3>
              <div className="flex gap-1.5">
                <Button size="sm" variant={viewMode === 'list' ? 'default' : 'outline'} className="h-7 text-xs" onClick={() => setViewMode('list')}>
                  List
                </Button>
                <Button size="sm" variant={viewMode === 'kanban' ? 'default' : 'outline'} className="h-7 text-xs" onClick={() => setViewMode('kanban')}>
                  Pipeline Board
                </Button>
              </div>
            </div>
            {viewMode === 'kanban' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {[
                  { key: 'applied', label: 'New', matches: ['applied', 'under-review', 'assessment'] },
                  { key: 'shortlisted', label: 'Shortlisted', matches: ['shortlisted'] },
                  { key: 'interviewing', label: 'Interviewing', matches: ['interviewing'] },
                  { key: 'offer-sent', label: 'Offer Sent', matches: ['offer-sent'] },
                  { key: 'selected', label: 'Hired', matches: ['selected'] },
                ].map((col) => {
                  const colApps = applications.filter((a) => col.matches.includes(a.status));
                  return (
                    <div key={col.key} className="p-2.5 rounded-md border border-border bg-secondary/20 space-y-2 min-h-[160px]">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{col.label}</span>
                        <Badge variant="outline" className="text-[10px]">{colApps.length}</Badge>
                      </div>
                      {colApps.map((app) => (
                        <div key={app._id} className="p-2.5 rounded border border-border bg-card space-y-1.5 text-xs">
                          <Link to={`/workers/${app.workerId?._id}`} className="font-semibold hover:text-primary block truncate">
                            {app.workerId?.name}
                          </Link>
                          <p className="text-muted-foreground">{Math.round(app.matchScore || 0)}% match{app.proposedRate ? ` · ₹${app.proposedRate.toLocaleString()}` : ''}</p>
                          {col.key !== 'selected' && (
                            <select
                              value={app.status}
                              onChange={(e) => handleUpdateStatus(app._id, e.target.value)}
                              className="w-full h-7 rounded border border-input bg-background px-1.5 text-[11px]"
                            >
                              <option value="applied">New</option>
                              <option value="shortlisted">Shortlisted</option>
                              <option value="interviewing">Interviewing</option>
                              <option value="offer-sent">Offer Sent</option>
                              <option value="selected">Hire</option>
                              <option value="rejected">Reject</option>
                            </select>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            ) : (
            applications.map((app) => (
              <Card key={app._id} className="hover:border-primary/30 transition-all border-border bg-card">
                <CardContent className="p-5 flex flex-col md:flex-row justify-between md:items-center gap-4">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-12 w-12 border border-primary/30">
                      {app.workerId?.avatar && <AvatarImage src={app.workerId.avatar} alt={app.workerId?.name} className="object-cover" />}
                      <AvatarFallback>{app.workerId?.name?.charAt(0)?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-lg">{app.workerId?.name}</h3>
                        <Badge variant="success" className="font-bold text-xs bg-emerald-500/20 text-emerald-400 border-0">
                          <Target size={10} className="mr-1" /> {Math.round(app.matchScore || 0)}% Match
                        </Badge>
                        {Array.isArray(app.certificates) && app.certificates.slice(0, 3).map((cert) => (
                          <Link
                            key={cert.certificateId}
                            to={`/verify/${cert.certificateId}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                          >
                            {cert.skillName} {cert.scorePercentage}%
                          </Link>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">{app.workerId?.location || 'Remote Worker'}</p>
                      {app.coverNote && (
                        <p className="text-xs text-muted-foreground italic mt-1">"{app.coverNote}"</p>
                      )}
                      {(app.proposedRate > 0 || app.proposedTimeline) && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Proposal: {app.proposedRate > 0 && <strong className="text-foreground">₹{Number(app.proposedRate).toLocaleString()}</strong>}
                          {app.proposedTimeline && ` · ${app.proposedTimeline}`}
                        </p>
                      )}
                      {app.counterOffer?.status && app.counterOffer.status !== 'none' && (
                        <p className="text-xs text-primary mt-0.5">
                          Counter-offer: ₹{Number(app.counterOffer.rate).toLocaleString()} ({app.counterOffer.status})
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {app.workerId?._id && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          navigate(
                            `/employer/chat?with=${app.workerId._id}&name=${encodeURIComponent(app.workerId.name || 'Worker')}&role=worker`
                          )
                        }
                      >
                        Message
                      </Button>
                    )}
                    {app.status === 'selected' ? (
                      <Badge className="bg-emerald-500/20 text-emerald-400 border-0 px-3 py-1">Hired / Selected</Badge>
                    ) : app.status === 'rejected' ? (
                      <Badge variant="destructive" className="px-3 py-1">Rejected</Badge>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setCounterOfferAppId(counterOfferAppId === app._id ? null : app._id);
                            setCounterForm({ rate: app.proposedRate || '', timeline: app.proposedTimeline || '', note: '' });
                          }}
                        >
                          Counter-Offer
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleUpdateStatus(app._id, 'rejected')}>
                          <XCircle size={14} className="mr-1" /> Reject
                        </Button>
                        <Button size="sm" onClick={() => handleUpdateStatus(app._id, 'selected')}>
                          <CheckCircle size={14} className="mr-1" /> Hire Worker
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
                {counterOfferAppId === app._id && (
                  <div className="px-5 pb-4 pt-2 border-t border-border flex flex-wrap gap-2 items-center bg-secondary/20">
                    <Input
                      type="number"
                      min="1"
                      placeholder="Offer ₹"
                      value={counterForm.rate}
                      onChange={(e) => setCounterForm({ ...counterForm, rate: e.target.value })}
                      className="w-28 h-8 text-xs"
                    />
                    <Input
                      placeholder="Timeline (e.g. 5 days)"
                      value={counterForm.timeline}
                      onChange={(e) => setCounterForm({ ...counterForm, timeline: e.target.value })}
                      className="w-36 h-8 text-xs"
                    />
                    <Input
                      placeholder="Optional note..."
                      value={counterForm.note}
                      onChange={(e) => setCounterForm({ ...counterForm, note: e.target.value })}
                      className="flex-1 min-w-[140px] h-8 text-xs"
                    />
                    <Button size="sm" className="h-8 text-xs" onClick={() => handleSendCounterOffer(app._id)}>
                      Send Offer
                    </Button>
                  </div>
                )}
              </Card>
            ))
            )}

            {applications.length === 0 && (
              <Card className="p-8 text-center border-border bg-card">
                <Users size={40} className="mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground text-sm">No applications for this job yet.</p>
              </Card>
            )}
          </div>
        </>
      ) : (
        <Card className="p-8 text-center border-border bg-card">
          <p className="text-muted-foreground">Post a job first to receive applications.</p>
        </Card>
      )}
    </div>
  );
}

export function RecommendedWorkersPage() {
  const navigate = useNavigate();
  const [workers, setWorkers] = useState([]);
  const [openJobs, setOpenJobs] = useState([]);
  const [selectedMatchJobId, setSelectedMatchJobId] = useState('');
  const [invitingWorkerId, setInvitingWorkerId] = useState(null);
  const [nlPrompt, setNlPrompt] = useState('');
  const [nlParsed, setNlParsed] = useState(null);
  const [loading, setLoading] = useState(true);

  const handleNlSearch = async (e) => {
    e.preventDefault();
    if (!nlPrompt.trim()) return;
    setLoading(true);
    try {
      const res = await talentSearchAPI.nlSearch(nlPrompt.trim());
      setWorkers(res.data?.data?.workers || []);
      setNlParsed(res.data?.data?.parsedFilters || null);
    } catch {
      toast.error('Natural-language search failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      workerAPI.searchWorkers().catch(() => ({ data: { data: { workers: [] } } })),
      jobAPI.getMyJobs({ status: 'open', limit: 25 }).catch(() => ({ data: { data: { jobs: [] } } })),
    ])
      .then(([workerRes, jobRes]) => {
        setWorkers(workerRes.data?.data?.workers || []);
        setOpenJobs(jobRes.data?.data?.jobs || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleJobFilterChange = async (jobId) => {
    setSelectedMatchJobId(jobId);
    setLoading(true);
    try {
      if (!jobId) {
        const res = await workerAPI.searchWorkers();
        setWorkers(res.data?.data?.workers || []);
      } else {
        const res = await matchingAPI.getRecommendedWorkers(jobId);
        setWorkers(res.data?.data?.workers || []);
      }
    } catch {
      toast.error('Failed to rank workers');
    } finally {
      setLoading(false);
    }
  };

  const handleInviteWorker = async (workerId) => {
    const targetJobId = selectedMatchJobId || openJobs[0]?._id;
    if (!targetJobId) {
      toast.error('Post an open job first to send invitations.');
      return;
    }
    setInvitingWorkerId(workerId);
    try {
      const res = await employerAPI.inviteWorker({ workerId, jobId: targetJobId });
      toast.success(res.data?.message || 'Invitation sent!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to invite specialist');
    } finally {
      setInvitingWorkerId(null);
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Find & Discover Workers</h1>
          <p className="text-sm text-muted-foreground">Browse verified tech workers ranked by skills, reputation, and reliability</p>
        </div>

        {openJobs.length > 0 && (
          <div className="w-full sm:w-72">
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Match & Invite for Open Job
            </label>
            <select
              value={selectedMatchJobId}
              onChange={(e) => handleJobFilterChange(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs"
            >
              <option value="">All Specialists (Sorted by Rating)</option>
              {openJobs.map((j) => (
                <option key={j._id} value={j._id}>{j.title}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Natural-Language Talent Search */}
      <form onSubmit={handleNlSearch} className="flex flex-col sm:flex-row gap-2">
        <Input
          value={nlPrompt}
          onChange={(e) => setNlPrompt(e.target.value)}
          placeholder='Describe your role (e.g., "React Node developer with verified badge, remote")'
          className="flex-1"
        />
        <Button type="submit" size="sm" className="gap-1.5 shrink-0">
          <Sparkles size={14} /> Smart Search
        </Button>
      </form>
      {nlParsed && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Extracted filters:</span>
          {nlParsed.skills?.map((s) => <Badge key={s} variant="secondary">{s}</Badge>)}
          {nlParsed.workType !== 'any' && <Badge variant="outline" className="capitalize">{nlParsed.workType}</Badge>}
          {nlParsed.requireVerified && <Badge variant="success">Verified Only</Badge>}
          <button type="button" onClick={() => { setNlPrompt(''); setNlParsed(null); handleJobFilterChange(''); }} className="underline hover:text-foreground">Reset</button>
        </div>
      )}

      {workers.length === 0 ? (
        <Card className="p-8 text-center border-border bg-card">
          <Users size={40} className="mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground text-sm">No workers found.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workers.map((item) => {
            const u = item.user || {};
            const p = item.profile || {};
            const workerSkills = item.skills || [];
            const matchScore = item.matchInfo?.totalScore;
            return (
              <Card key={u._id || p._id} className="hover:border-primary/30 transition-all border-border bg-card">
                <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="h-12 w-12 border border-primary/30 shrink-0">
                      <AvatarFallback>{u.name?.charAt(0)?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      {u._id ? (
                        <Link to={`/workers/${u._id}`} className="hover:text-primary transition-colors">
                          <CardTitle className="text-base truncate">{u.name || 'Worker'}</CardTitle>
                        </Link>
                      ) : (
                        <CardTitle className="text-base truncate">{u.name || 'Worker'}</CardTitle>
                      )}
                      <p className="text-xs text-muted-foreground capitalize">
                        {p.preferredWorkType || 'remote'} • {p.availability || 'available'}
                      </p>
                    </div>
                  </div>
                  {Number.isFinite(matchScore) && (
                    <Badge variant="success" className="text-xs shrink-0">
                      {Math.round(matchScore)}% Match
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1 text-amber-400 font-bold">
                      <Star size={13} fill="currentColor" /> {p.overallRating ? Number(p.overallRating).toFixed(1) : '0.0'}
                    </span>
                    <span className="text-muted-foreground">{p.totalJobsCompleted || 0} jobs completed</span>
                    <Badge variant="outline" className="text-xs">{p.reliabilityScore || 0}% Reliability</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{p.bio || 'Tech specialist available for short-term tasks.'}</p>
                  {workerSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {workerSkills.slice(0, 4).map((ws, idx) => (
                        <Badge key={idx} variant="secondary" className="text-[10px]">
                          {ws.skillId?.name || 'Skill'}
                        </Badge>
                      ))}
                    </div>
                  )}
                  {u._id && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Link to={`/workers/${u._id}`}>
                        <Button size="sm" variant="outline" className="w-full text-xs">
                          View Profile
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="w-full text-xs"
                        disabled={invitingWorkerId === u._id || openJobs.length === 0}
                        onClick={() => handleInviteWorker(u._id)}
                      >
                        {invitingWorkerId === u._id ? 'Inviting...' : 'Invite to Job'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="col-span-2 w-full text-xs"
                        onClick={() =>
                          navigate(
                            `/employer/chat?with=${u._id}&name=${encodeURIComponent(u.name || 'Worker')}&role=worker`
                          )
                        }
                      >
                        Message Specialist
                      </Button>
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
