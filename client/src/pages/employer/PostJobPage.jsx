import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { jobAPI, skillAPI, aiScopeAPI, flashJobAPI, uploadAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Briefcase, AlertCircle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/common/ConfirmDialog';

export function PostJobPage() {
  const navigate = useNavigate();
  const [allSkills, setAllSkills] = useState([]);
  const [loading, setLoading] = useState(false);
  const [aiScoping, setAiScoping] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isFlashTask, setIsFlashTask] = useState(false);
  const [flashHours, setFlashHours] = useState(2);
  const [useMilestones, setUseMilestones] = useState(false);
  const [milestones, setMilestones] = useState([
    { title: 'Initial Architecture & Prototype', percentage: 30 },
    { title: 'Final Deliverable & Tests', percentage: 70 },
  ]);
  const [form, setForm] = useState({
    title: '', description: '', category: 'Development',
    type: 'short-term', duration: '3 days', budget: '',
    estimatedHours: '', workType: 'remote', workersNeeded: 1,
    billingType: 'fixed', hourlyRate: '', weeklyHourCap: '',
    maxRevisions: 2, deadline: '', requireVerifiedSkills: false,
  });
  const [attachments, setAttachments] = useState([]);
  const [uploadingSpec, setUploadingSpec] = useState(false);

  const handleSpecUpload = async (file) => {
    if (!file) return;
    setUploadingSpec(true);
    try {
      const res = await uploadAPI.uploadFile(file);
      const uploaded = res.data?.data?.file;
      if (uploaded?.url) {
        setAttachments((prev) => [...prev, uploaded].slice(0, 5));
        toast.success('Brief file attached!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingSpec(false);
    }
  };
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [currentSkillId, setCurrentSkillId] = useState('');
  const [currentSkillLevel, setCurrentSkillLevel] = useState('intermediate');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    skillAPI.getAll()
      .then((res) => setAllSkills(res.data.data.skills || []))
      .catch(() => toast.error('Failed to load skills'));
  }, []);

  const handleAiScope = async () => {
    if (!aiPrompt.trim()) {
      return toast.error('Please enter a brief task prompt for AI Scoping');
    }

    setAiScoping(true);
    try {
      const res = await aiScopeAPI.generateScope(aiPrompt);
      const data = res.data.data;

      setForm((prev) => ({
        ...prev,
        title: data.title || prev.title,
        description: `${aiPrompt.trim()}\n\nKey Deliverables:\n${data.deliverables.map((d, i) => `${i + 1}. ${d}`).join('\n')}`,
        duration: data.duration || prev.duration,
        estimatedHours: data.estimatedHours || prev.estimatedHours,
        budget: data.fairBudgetRange?.recommended || prev.budget,
        category: data.suggestedCategory || prev.category,
      }));

      // Map suggested skills
      if (data.matchedSkills?.length > 0) {
        const skillsToAdd = data.matchedSkills.map((s) => ({
          skillId: s.skillId,
          name: s.name,
          level: s.level || 'intermediate',
        }));
        setSelectedSkills(skillsToAdd);
      }

      toast.success('Scope and budget draft generated. You can edit any field.');
    } catch (err) {
      toast.error('Could not generate AI scope');
    } finally {
      setAiScoping(false);
    }
  };

  const handleAddSkill = () => {
    if (!currentSkillId) return;
    const skillObj = allSkills.find((s) => s._id === currentSkillId);
    if (!skillObj) return;

    if (selectedSkills.some((s) => s.skillId === currentSkillId)) {
      return toast.error('Skill already added');
    }

    setSelectedSkills([...selectedSkills, { skillId: currentSkillId, name: skillObj.name, level: currentSkillLevel }]);
    setCurrentSkillId('');
  };

  const handleRemoveSkill = (skillId) => {
    setSelectedSkills(selectedSkills.filter((s) => s.skillId !== skillId));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!form.title.trim()) {
      setFormError('Please enter a job title.');
      return;
    }
    if (!form.description.trim()) {
      setFormError('Please describe the job deliverables.');
      return;
    }
    if (!form.budget || Number(form.budget) <= 0) {
      setFormError('Please enter a valid positive budget.');
      return;
    }
    if (selectedSkills.length === 0) {
      setFormError('Please add at least one required skill.');
      toast.error('Please add at least one required skill');
      return;
    }

    setLoading(true);
    try {
      if (isFlashTask) {
        await flashJobAPI.create({
          title: form.title,
          description: form.description,
          budget: Number(form.budget),
          durationHours: Math.max(1, Math.min(24, Number(flashHours) || 2)),
          category: form.category,
          requiredSkills: selectedSkills.map((s) => ({ skillId: s.skillId, level: s.level })),
        });
        setFormSuccess('Flash Task broadcasted to available workers.');
        toast.success('Flash Task broadcasted to available workers.');
      } else {
        if (useMilestones) {
          const sumPct = milestones.reduce((s, m) => s + (Number(m.percentage) || 0), 0);
          if (Math.round(sumPct) !== 100 || milestones.some((m) => !m.title.trim() || Number(m.percentage) <= 0)) {
            setFormError('Milestone percentages must be positive and sum to 100%.');
            setLoading(false);
            return;
          }
        }
        await jobAPI.create({
          ...form,
          budget: Number(form.budget),
          estimatedHours: Number(form.estimatedHours) || 0,
          workersNeeded: Number(form.workersNeeded) || 1,
          maxRevisions: Number(form.maxRevisions) || 2,
      requireVerifiedSkills: Boolean(form.requireVerifiedSkills),
          ...(form.deadline && { deadline: form.deadline }),
          ...(form.billingType === 'hourly' && {
            hourlyRate: Number(form.hourlyRate) || 0,
            weeklyHourCap: Number(form.weeklyHourCap) || 0,
          }),
          ...(attachments.length > 0 && { attachments }),
          requiredSkills: selectedSkills.map((s) => ({ skillId: s.skillId, level: s.level })),
          ...(useMilestones && { milestones }),
        });
        setFormSuccess('Job posted with Smart Escrow protection.');
        toast.success('Job posted successfully with Smart Escrow protection!');
      }
      navigate('/employer/my-jobs');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to post job';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Post a Short-Term Job</h1>
        <p className="text-sm text-muted-foreground">Specify required skills and budget so matched specialists can apply.</p>
      </div>

      {/* Task Scoper & Price Estimator Widget */}
      <Card className="border-border bg-card">
        <CardContent className="p-5 space-y-3">
          <div>
            <h3 className="font-display text-sm font-bold text-foreground">
              Task Scoper & Budget Estimator
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Describe your requirements in plain words to draft deliverables, skills, and a suggested budget.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              placeholder="e.g. Build an OTP verification service in Node.js with Redis"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              className="text-sm"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAiScope(); } }}
            />
            <Button
              type="button"
              onClick={handleAiScope}
              disabled={aiScoping}
              variant="secondary"
              className="shrink-0 text-xs h-10"
            >
              {aiScoping ? 'Drafting...' : 'Draft Scope'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle>Job Details</CardTitle>
              <CardDescription>Workers are ranked by verified skills and past contract feedback</CardDescription>
            </div>
            {/* Flash Task Mode Switch */}
            <button
              type="button"
              onClick={() => setIsFlashTask(!isFlashTask)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-sm border text-xs font-semibold transition-colors
                ${isFlashTask
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-secondary text-muted-foreground border-border hover:text-foreground'}`}
            >
              <span>{isFlashTask ? 'Urgent Flash Mode Active' : 'Normal Posting'}</span>
            </button>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {formError && (
              <div role="alert" className="p-3 rounded-sm bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            {formSuccess && (
              <div role="status" className="p-3 rounded-sm bg-emerald-500/10 border border-emerald-600/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 size={15} className="shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}
            <div className="space-y-2">
              <Label>Job Title</Label>
              <Input
                placeholder="e.g. Fix React Dashboard UI Bugs"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Job Description & Deliverables</Label>
              <textarea
                className="flex min-h-[120px] w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                placeholder="Describe the task, expected outcomes, and requirements..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {isFlashTask ? (
                <>
                  <div className="space-y-2">
                    <Label>Dispatch Mode</Label>
                    <Input value="Instant Flash Micro-Task" disabled className="bg-secondary text-foreground border-border" />
                  </div>
                  <div className="space-y-2">
                    <Label>Turnaround (Hours: 1-24)</Label>
                    <Input
                      type="number"
                      min={1}
                      max={24}
                      value={flashHours}
                      onChange={(e) => setFlashHours(e.target.value)}
                      required
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>Job Type</Label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value })}
                    >
                      <option value="micro">Micro Job (Hours to 1 day)</option>
                      <option value="short-term">Short-Term (2 to 14 days)</option>
                      <option value="project-based">Project-Based (2 to 8 weeks)</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label>Duration</Label>
                    <Input
                      placeholder="e.g. 3 days"
                      value={form.duration}
                      onChange={(e) => setForm({ ...form, duration: e.target.value })}
                      required
                    />
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label>Budget (₹)</Label>
                <Input
                  type="number"
                  placeholder="5000"
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: e.target.value })}
                  required
                />
              </div>
            </div>

            {!isFlashTask && (
              <div className="space-y-3 pt-4 border-t border-border">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Billing Type</Label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                      value={form.billingType}
                      onChange={(e) => setForm({ ...form, billingType: e.target.value })}
                    >
                      <option value="fixed">Fixed Price (Escrow)</option>
                      <option value="hourly">Hourly Retainer</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Included Revisions</Label>
                    <Input
                      type="number"
                      min={0}
                      max={20}
                      value={form.maxRevisions}
                      onChange={(e) => setForm({ ...form, maxRevisions: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Target Deadline (optional)</Label>
                    <Input
                      type="date"
                      value={form.deadline}
                      onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2.5 text-sm cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={Boolean(form.requireVerifiedSkills)}
                    onChange={(e) => setForm({ ...form, requireVerifiedSkills: e.target.checked })}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>Require applicants to have at least one verified skill matching this job</span>
                </label>
                {form.billingType === 'hourly' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Hourly Rate (₹/hr)</Label>
                      <Input
                        type="number"
                        min={0}
                        placeholder="e.g. 600"
                        value={form.hourlyRate}
                        onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Weekly Hour Cap</Label>
                      <Input
                        type="number"
                        min={0}
                        placeholder="e.g. 20"
                        value={form.weeklyHourCap}
                        onChange={(e) => setForm({ ...form, weeklyHourCap: e.target.value })}
                      />
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <Label>Reference Spec / Brief Attachments (PDF, Image, ZIP)</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-background text-xs font-medium hover:bg-secondary">
                      <Plus size={13} />
                      {uploadingSpec ? 'Uploading...' : 'Attach File'}
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.webp,.zip,.txt,.md"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          handleSpecUpload(f);
                        }}
                      />
                    </label>
                    {attachments.map((att, idx) => (
                      <Badge key={idx} variant="secondary" className="gap-1.5 text-xs">
                        {att.originalName}
                        <button
                          type="button"
                          onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                          className="hover:text-destructive"
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Skill Selector */}
            <div className="space-y-3 pt-4 border-t border-border">
              <Label>Required Skills & Minimum Level</Label>
              <div className="flex gap-2">
                <select
                  className="flex-1 h-10 rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                  value={currentSkillId}
                  onChange={(e) => setCurrentSkillId(e.target.value)}
                >
                  <option value="">-- Select Skill --</option>
                  {allSkills.map((s) => (
                    <option key={s._id} value={s._id}>{s.name} ({s.category})</option>
                  ))}
                </select>

                <select
                  className="w-36 h-10 rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                  value={currentSkillLevel}
                  onChange={(e) => setCurrentSkillLevel(e.target.value)}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="expert">Expert</option>
                </select>

                <Button type="button" onClick={handleAddSkill}>
                  <Plus size={16} />
                </Button>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                {selectedSkills.map((s) => (
                  <Badge key={s.skillId} variant="secondary" className="px-3 py-1 text-sm flex items-center gap-2">
                    {s.name} ({s.level})
                    <button type="button" onClick={() => handleRemoveSkill(s.skillId)} className="text-muted-foreground hover:text-destructive">
                      <Trash2 size={12} />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            {!isFlashTask && (
              <div className="space-y-3 pt-4 border-t border-border">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Label>Escrow Payment Structure</Label>
                    <p className="text-xs text-muted-foreground">Single payout on completion, or split into releaseable stages</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUseMilestones(!useMilestones)}
                    className={`px-3 py-1.5 rounded-sm border text-xs font-medium ${
                      useMilestones
                        ? 'bg-primary/10 border-primary text-primary'
                        : 'bg-secondary border-border text-muted-foreground'
                    }`}
                  >
                    {useMilestones ? 'Milestone Splits Active' : 'Enable Milestone Splits'}
                  </button>
                </div>

                {useMilestones && (
                  <div className="p-3.5 rounded-md border border-border bg-secondary/20 space-y-2.5">
                    <div className="flex flex-wrap gap-2 text-xs">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() =>
                          setMilestones([
                            { title: 'Prototype & Core Setup', percentage: 30 },
                            { title: 'Final Deliverable & Verification', percentage: 70 },
                          ])
                        }
                      >
                        Preset: 30% / 70%
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() =>
                          setMilestones([
                            { title: 'Design / Architecture', percentage: 30 },
                            { title: 'Core Build', percentage: 40 },
                            { title: 'Final QA & Handover', percentage: 30 },
                          ])
                        }
                      >
                        Preset: 30% / 40% / 30%
                      </Button>
                    </div>
                    {milestones.map((m, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <Input
                          className="sm:col-span-8 h-9 text-xs"
                          value={m.title}
                          onChange={(e) => {
                            const next = [...milestones];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setMilestones(next);
                          }}
                          placeholder={`Milestone ${idx + 1} title`}
                        />
                        <div className="sm:col-span-4 flex items-center gap-1.5">
                          <Input
                            type="number"
                            min={1}
                            max={100}
                            className="h-9 text-xs"
                            value={m.percentage}
                            onChange={(e) => {
                              const next = [...milestones];
                              next[idx] = { ...next[idx], percentage: Number(e.target.value) };
                              setMilestones(next);
                            }}
                          />
                          <span className="text-xs font-mono text-muted-foreground">%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full mt-6" disabled={loading}>
              {loading ? 'Posting Job...' : 'Post Job Now'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export function EmployerMyJobsPage() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await jobAPI.getMyJobs();
      setJobs(res.data.data.jobs || []);
    } catch (error) {
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelJob = async (jobId) => {
    if (!jobId) return;
    setCancelling(true);
    try {
      await jobAPI.delete(jobId);
      toast.success('Job cancelled');
      setConfirmCancelId(null);
      fetchJobs();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel job');
    } finally {
      setCancelling(false);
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">My Posted Jobs</h1>
          <p className="text-sm text-muted-foreground">Manage your posted jobs and view recommended applicants</p>
        </div>
        <Button size="sm" onClick={() => navigate('/employer/post-job')}>
          <Plus size={14} className="mr-1" /> Post New Job
        </Button>
      </div>

      <div className="space-y-4">
        {jobs.map((job) => (
          <Card key={job._id} className="hover:border-primary/30 transition-all">
            <CardContent className="p-5 flex flex-col md:flex-row justify-between md:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-lg">{job.title}</h3>
                  <Badge variant={job.status === 'open' ? 'success' : 'secondary'} className="capitalize">{job.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Duration: {job.duration} · Budget: ₹{job.budget?.toLocaleString()} · Applicants: {job.applicantCount || 0}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => navigate('/employer/applications')}>
                  View Applicants ({job.applicantCount || 0})
                </Button>
                {job.status === 'open' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmCancelId(job._id)}
                    className="text-destructive hover:text-destructive"
                  >
                    Cancel Job
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {jobs.length === 0 && (
          <Card className="p-8 text-center">
            <Briefcase size={40} className="mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">You haven't posted any jobs yet.</p>
          </Card>
        )}
      </div>
      <ConfirmDialog
        open={!!confirmCancelId}
        onOpenChange={(open) => { if (!open) setConfirmCancelId(null); }}
        title="Cancel this job?"
        description="This closes applications for this job and refunds any held escrow funds."
        confirmText="Cancel Job"
        variant="destructive"
        loading={cancelling}
        onConfirm={() => handleCancelJob(confirmCancelId)}
      />
    </div>
  );
}
