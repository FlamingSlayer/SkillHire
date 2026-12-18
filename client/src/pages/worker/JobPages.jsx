import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { jobAPI, applicationAPI, bookmarkAPI, savedSearchAPI } from '@/services/api';
import { calculateFeeBreakdown } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Briefcase, Clock, MapPin, Search, Target, CheckCircle, ArrowRight, Building, Bookmark, BookmarkCheck, SlidersHorizontal, Shield, Bell, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import FlashTaskRadar from '@/components/flash/FlashTaskRadar';

export function JobDiscoveryPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [workType, setWorkType] = useState('');
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [duration, setDuration] = useState('');
  const [savedSearches, setSavedSearches] = useState([]);
  const [savingAlert, setSavingAlert] = useState(false);

  useEffect(() => {
    fetchBookmarkIds();
    fetchSavedSearches();
  }, []);

  const fetchSavedSearches = async () => {
    try {
      const res = await savedSearchAPI.list();
      setSavedSearches(res.data?.data?.savedSearches || []);
    } catch {
      // ignore
    }
  };

  const handleSaveAlert = async () => {
    const label = search.trim() || `${workType || 'All'} jobs${minBudget ? ` ₹${minBudget}+` : ''}`;
    setSavingAlert(true);
    try {
      await savedSearchAPI.create({
        name: label,
        query: search.trim(),
        workType,
        minBudget: minBudget ? Number(minBudget) : 0,
        maxBudget: maxBudget ? Number(maxBudget) : null,
      });
      toast.success(`Alert saved: "${label}"`);
      fetchSavedSearches();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save search alert');
    } finally {
      setSavingAlert(false);
    }
  };

  const handleDeleteAlert = async (id) => {
    try {
      await savedSearchAPI.remove(id);
      setSavedSearches((prev) => prev.filter((s) => s._id !== id));
      toast.success('Alert removed');
    } catch {
      toast.error('Failed to remove alert');
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobs();
    }, 250);
    return () => clearTimeout(timer);
  }, [search, workType, minBudget, maxBudget]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const params = { search, workType, sort: 'match' };
      if (minBudget) params.minBudget = minBudget;
      if (maxBudget) params.maxBudget = maxBudget;
      const res = await jobAPI.getAll(params);
      setJobs(res.data.data.jobs || []);
    } catch (error) {
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const fetchBookmarkIds = async () => {
    try {
      const res = await bookmarkAPI.getBookmarkedIds();
      setBookmarkedIds(new Set(res.data.data.ids || []));
    } catch (error) {
      // Silently ignore
    }
  };

  const toggleBookmark = async (e, jobId) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await bookmarkAPI.toggle(jobId);
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (res.data.data.bookmarked) {
          next.add(jobId);
        } else {
          next.delete(jobId);
        }
        return next;
      });
      toast.success(res.data.data.bookmarked ? 'Job saved' : 'Bookmark removed');
    } catch (error) {
      toast.error('Failed to toggle bookmark');
    }
  };

  // Client-side advanced filters
  const filteredJobs = jobs.filter((job) => {
    if (minBudget && job.budget < parseInt(minBudget)) return false;
    if (maxBudget && job.budget > parseInt(maxBudget)) return false;
    if (duration && job.duration !== duration) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Find Short-Term Jobs</h1>
          <p className="text-sm text-muted-foreground">Open contracts ranked by fit with your verified skills and ratings</p>
        </div>
      </div>

      {/* Live Urgent Flash Task Radar */}
      <FlashTaskRadar />

      {/* Filter Bar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search jobs by title or skill..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            className="h-10 px-3 rounded-md border border-input bg-background text-sm"
            value={workType}
            onChange={(e) => setWorkType(e.target.value)}
          >
            <option value="">All Work Types</option>
            <option value="remote">Remote</option>
            <option value="onsite">Onsite</option>
            <option value="hybrid">Hybrid</option>
          </select>
          <Button variant="outline" size="sm" onClick={() => setShowAdvanced(!showAdvanced)} className="gap-1">
            <SlidersHorizontal size={14} /> Filters
          </Button>
          <Button variant="outline" size="sm" onClick={handleSaveAlert} disabled={savingAlert} className="gap-1">
            <Bell size={14} /> {savingAlert ? 'Saving...' : 'Save Alert'}
          </Button>
        </div>

        {savedSearches.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted-foreground font-medium">Saved alerts:</span>
            {savedSearches.map((alert) => (
              <span
                key={alert._id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary border border-border"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSearch(alert.query || '');
                    setWorkType(alert.workType || '');
                    setMinBudget(alert.minBudget ? String(alert.minBudget) : '');
                    setMaxBudget(alert.maxBudget ? String(alert.maxBudget) : '');
                  }}
                  className="hover:text-primary"
                >
                  {alert.name}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteAlert(alert._id)}
                  className="text-muted-foreground hover:text-destructive"
                  title="Delete alert"
                >
                  <Trash2 size={11} />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Advanced Filters */}
        {showAdvanced && (
          <div className="flex flex-wrap gap-3 p-3 rounded-sm bg-card border border-border">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Budget:</span>
              <Input type="number" placeholder="Min ₹" value={minBudget} onChange={(e) => setMinBudget(e.target.value)} className="w-24 h-8 text-xs" />
              <span className="text-xs text-muted-foreground">to</span>
              <Input type="number" placeholder="Max ₹" value={maxBudget} onChange={(e) => setMaxBudget(e.target.value)} className="w-24 h-8 text-xs" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Duration:</span>
              <select value={duration} onChange={(e) => setDuration(e.target.value)}
                className="h-8 px-2 rounded-md border border-input bg-background text-xs">
                <option value="">Any</option>
                <option value="1-3 days">1-3 days</option>
                <option value="1 week">1 week</option>
                <option value="2 weeks">2 weeks</option>
                <option value="1 month">1 month</option>
                <option value="2-3 months">2-3 months</option>
              </select>
            </div>
            <Button variant="ghost" size="sm" className="text-xs h-8" onClick={() => { setMinBudget(''); setMaxBudget(''); setDuration(''); }}>
              Clear Filters
            </Button>
          </div>
        )}
      </div>

      {/* Jobs List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      ) : filteredJobs.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <Briefcase size={42} className="mx-auto text-muted-foreground opacity-40 mb-3" />
          <p className="font-medium text-foreground">No matching jobs found</p>
          <p className="text-xs text-muted-foreground mt-1">Try adjusting your search or budget filters</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredJobs.map((job) => (
            <Link key={job._id} to={`/worker/jobs/${job._id}`}>
              <Card className="h-full hover:border-primary/40 transition-all flex flex-col justify-between group">
                <CardHeader>
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex gap-2">
                      <Badge variant="outline" className="capitalize">{job.type}</Badge>
                      {job.matchInfo?.totalScore > 0 && (
                        <Badge variant="success" className="font-bold">
                          <Target size={12} className="mr-1" /> {Math.round(job.matchInfo.totalScore)}% Match
                        </Badge>
                      )}
                    </div>
                    <button
                      onClick={(e) => toggleBookmark(e, job._id)}
                      className="p-1 rounded hover:bg-secondary/50 transition-colors"
                      title={bookmarkedIds.has(job._id) ? 'Remove bookmark' : 'Save job'}
                    >
                      {bookmarkedIds.has(job._id) ? (
                        <BookmarkCheck size={18} className="text-primary fill-primary" />
                      ) : (
                        <Bookmark size={18} className="text-muted-foreground" />
                      )}
                    </button>
                  </div>
                  <CardTitle className="text-lg group-hover:text-primary transition-colors mt-2">{job.title}</CardTitle>
                  <CardDescription className="line-clamp-2">{job.description}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {job.requiredSkills?.map((rs, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {rs.skillId?.name}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border">
                    <span className="flex items-center gap-1"><Clock size={14} /> {job.duration}</span>
                    <span className="font-bold text-foreground text-sm">₹{job.budget?.toLocaleString()}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [jobData, setJobData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [proposedRate, setProposedRate] = useState('');
  const [proposedTimeline, setProposedTimeline] = useState('');

  useEffect(() => {
    fetchJobDetail();
  }, [id]);

  const fetchJobDetail = async () => {
    try {
      const res = await jobAPI.getById(id);
      setJobData(res.data.data);
    } catch (error) {
      toast.error('Failed to load job details');
      navigate('/worker/jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    setApplying(true);
    try {
      await applicationAPI.apply({
        jobId: id,
        coverNote,
        ...(proposedRate ? { proposedRate: Number(proposedRate) } : {}),
        ...(proposedTimeline ? { proposedTimeline } : {}),
      });
      toast.success('Application submitted successfully!');
      fetchJobDetail();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to apply');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!jobData?.job) return null;

  const { job, matchInfo, hasApplied, employerProfile } = jobData;
  const breakdown = matchInfo?.breakdown || {};

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Card className="border-border bg-card">
        <CardContent className="p-6 md:p-8 space-y-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <Badge variant="outline" className="mb-2 capitalize">{job.type} Job</Badge>
              <h1 className="text-2xl md:text-3xl font-bold">{job.title}</h1>
              <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2">
                <Building size={14} />{' '}
                {job.employerId?._id || typeof job.employerId === 'string' ? (
                  <Link
                    to={`/employers/${job.employerId?._id || job.employerId}`}
                    className="hover:text-primary hover:underline"
                  >
                    {employerProfile?.companyName || job.employerId?.name || 'Employer'}
                  </Link>
                ) : (
                  employerProfile?.companyName || 'Employer'
                )}
              </p>
            </div>
            <div className="text-right space-y-1">
              <div className="text-2xl font-bold text-primary">₹{job.budget?.toLocaleString()}</div>
              <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-200 dark:text-emerald-400 text-[10px]">
                0% Worker Fee · Net ₹{calculateFeeBreakdown(job.budget).netWorkerPayout.toLocaleString()}
              </Badge>
              <div className="text-xs text-muted-foreground">{job.duration} · {job.workType}</div>
            </div>
          </div>

          {/* Why You Match Breakdown */}
          {matchInfo && (
            <div className="p-4 rounded-xl bg-secondary/50 border border-border space-y-3 mt-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm flex items-center gap-2">
                  <Target className="text-emerald-400" size={16} /> Your Overall Match Score
                </span>
                <span className="text-lg font-bold text-emerald-400">{Math.round(matchInfo.totalScore)}%</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>Skill Match: <strong>{Math.round(breakdown.skillMatch || 0)}%</strong></div>
                <div>Verification: <strong>{Math.round(breakdown.skillVerification || 0)}%</strong></div>
                <div>Feedback: <strong>{Math.round(breakdown.feedbackScore || 0)}%</strong></div>
                <div>Reliability: <strong>{Math.round(breakdown.reliability || 0)}%</strong></div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Description */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Job Description</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground whitespace-pre-line leading-relaxed">{job.description}</p>

          <div className="pt-4 border-t border-border">
            <h4 className="font-semibold text-sm mb-3">Required Skills & Levels:</h4>
            <div className="flex flex-wrap gap-2">
              {job.requiredSkills?.map((rs, i) => (
                <Badge key={i} variant="secondary" className="px-3 py-1 text-sm">
                  {rs.skillId?.name} ({rs.level})
                </Badge>
              ))}
            </div>
          </div>

          {(job.billingType === 'hourly' || job.deadline || job.maxRevisions !== undefined) && (
            <div className="pt-4 border-t border-border flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span>
                Billing: <strong className="text-foreground capitalize">{job.billingType || 'fixed'}</strong>
                {job.billingType === 'hourly' && job.hourlyRate > 0 ? ` (₹${job.hourlyRate}/hr${job.weeklyHourCap ? `, max ${job.weeklyHourCap}h/wk` : ''})` : ''}
              </span>
              <span>Included revisions: <strong className="text-foreground">{job.maxRevisions ?? 2}</strong></span>
              {job.deadline && (
                <span>Deadline: <strong className="text-foreground">{new Date(job.deadline).toLocaleDateString()}</strong></span>
              )}
            </div>
          )}

          {Array.isArray(job.attachments) && job.attachments.length > 0 && (
            <div className="pt-4 border-t border-border space-y-2">
              <h4 className="font-semibold text-sm">Reference Spec / Brief Attachments</h4>
              <div className="flex flex-wrap gap-2">
                {job.attachments.map((att, idx) => (
                  <a
                    key={idx}
                    href={att.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-secondary/40 text-xs hover:border-primary hover:text-primary"
                  >
                    {att.originalName || `Attachment ${idx + 1}`}
                  </a>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Application Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Apply for Job</CardTitle>
          <CardDescription>No resume upload needed: clients review your verified skills and past work</CardDescription>
        </CardHeader>
        <CardContent>
          {hasApplied ? (
            <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center gap-2">
              <CheckCircle size={20} /> You have already applied for this job.
            </div>
          ) : (
            <form onSubmit={handleApply} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Proposed Budget (₹, optional)</label>
                  <Input
                    type="number"
                    min="0"
                    placeholder={`Default: ${job.budget}`}
                    value={proposedRate}
                    onChange={(e) => setProposedRate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Proposed Timeline (optional)</label>
                  <Input
                    placeholder={`Default: ${job.duration}`}
                    value={proposedTimeline}
                    onChange={(e) => setProposedTimeline(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Short Cover Note (Optional)</label>
                <textarea
                  className="flex min-h-[100px] w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                  placeholder="Explain why you are a great fit for this quick job..."
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Transparent pricing: <strong>0% worker commission</strong>. Estimated net payout: <strong>₹{calculateFeeBreakdown(proposedRate || job.budget).netWorkerPayout.toLocaleString()}</strong>. Includes up to <strong>{job.maxRevisions ?? 2}</strong> revisions.
              </p>
              <Button type="submit" size="lg" className="w-full" disabled={applying}>
                {applying ? 'Submitting Application...' : 'Submit Application'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
