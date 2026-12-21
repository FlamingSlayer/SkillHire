import { useState, useEffect } from 'react';
import { assessmentAPI, skillAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  ClipboardList, Plus, Clock, Target, CheckCircle2,
  HelpCircle, Trash2, ShieldAlert, Sparkles
} from 'lucide-react';
import QuestionManagerModal from '@/components/admin/QuestionManagerModal';
import toast from 'react-hot-toast';

export function AdminAssessmentsPage() {
  const [assessments, setAssessments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [flagged, setFlagged] = useState([]);
  const [managingAssessment, setManagingAssessment] = useState(null);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);

  // New Assessment Form State
  const [form, setForm] = useState({
    skillId: '',
    title: '',
    description: '',
    type: 'mcq',
    timeLimit: 25,
    passingScore: 70,
  });

  const getInitialQuestions = () => ([
    {
      questionText: '',
      difficulty: 'medium',
      points: 1,
      options: [
        { text: '', isCorrect: true },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
      ],
    },
  ]);

  const [questions, setQuestions] = useState(getInitialQuestions);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [assRes, skillRes, analyticsRes, flaggedRes] = await Promise.all([
        assessmentAPI.getAll(),
        skillAPI.getAll(),
        assessmentAPI.getAdminAnalytics().catch(() => null),
        assessmentAPI.getFlaggedAttempts().catch(() => null),
      ]);
      setAssessments(assRes.data.data.assessments || []);
      if (analyticsRes?.data?.data) setAnalytics(analyticsRes.data.data);
      if (flaggedRes?.data?.data) setFlagged(flaggedRes.data.data.flagged || []);
      const allSkills = skillRes.data.data.skills || [];
      setSkills(allSkills);
      if (allSkills.length > 0) {
        setForm((prev) => ({ ...prev, skillId: prev.skillId || allSkills[0]._id }));
      }
    } catch {
      toast.error('Failed to load assessment data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddQuestion = () => {
    setQuestions([
      ...questions,
      {
        questionText: '',
        difficulty: 'medium',
        points: 1,
        options: [
          { text: '', isCorrect: true },
          { text: '', isCorrect: false },
          { text: '', isCorrect: false },
          { text: '', isCorrect: false },
        ],
      },
    ]);
  };

  const handleRemoveQuestion = (idx) => {
    if (questions.length <= 1) return;
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const handleOptionChange = (qIdx, optIdx, text) => {
    const updated = [...questions];
    updated[qIdx].options[optIdx].text = text;
    setQuestions(updated);
  };

  const handleCorrectOptionSelect = (qIdx, optIdx) => {
    const updated = [...questions];
    updated[qIdx].options.forEach((opt, idx) => {
      opt.isCorrect = idx === optIdx;
    });
    setQuestions(updated);
  };

  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Assessment title is required');
    if (!form.skillId) return toast.error('Please select an associated skill');

    // Validate questions
    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].questionText.trim()) {
        return toast.error(`Question #${i + 1} text is empty`);
      }
      for (let j = 0; j < questions[i].options.length; j++) {
        if (!questions[i].options[j].text.trim()) {
          return toast.error(`Question #${i + 1} option #${j + 1} is empty`);
        }
      }
    }

    setCreating(true);
    try {
      await assessmentAPI.create({
        ...form,
        questions,
      });
      toast.success('Skill assessment created.');
      setShowCreateModal(false);
      setForm({
        skillId: skills[0]?._id || '',
        title: '',
        description: '',
        type: 'mcq',
        timeLimit: 25,
        passingScore: 70,
      });
      setQuestions(getInitialQuestions());
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create assessment');
    } finally {
      setCreating(false);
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
            <ClipboardList size={24} className="text-primary" />
            <h1 className="text-2xl font-bold">Skill Assessment Management</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Author and inspect automated skill verification tests and anti-cheat passing standards.
          </p>
        </div>

        <Button onClick={() => setShowCreateModal(!showCreateModal)} className="gap-1.5">
          <Plus size={16} />
          {showCreateModal ? 'Close Form' : 'Create New Assessment'}
        </Button>
      </div>

      {analytics?.summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Question Banks</p>
              <p className="text-2xl font-bold mt-1">{analytics.summary.totalAssessments}</p>
              <p className="text-[11px] text-muted-foreground">{analytics.summary.totalQuestions} total questions</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Overall Pass Rate</p>
              <p className="text-2xl font-bold mt-1">{analytics.summary.passRate}%</p>
              <p className="text-[11px] text-muted-foreground">{analytics.summary.totalPassed}/{analytics.summary.totalAttempts} attempts</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Certificates Issued</p>
              <p className="text-2xl font-bold mt-1">{analytics.summary.certificatesIssued}</p>
              <p className="text-[11px] text-muted-foreground">{analytics.summary.practicalCertificates} practical sandbox</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">Flagged Violations</p>
              <p className="text-2xl font-bold mt-1 text-rose-500">{analytics.summary.totalFlagged}</p>
              <p className="text-[11px] text-muted-foreground">Tab-switch proctoring flags</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Creation Modal / Form Drawer */}
      {showCreateModal && (
        <Card className="border-primary/40 bg-card">
          <CardHeader className="bg-primary/5 pb-4 border-b border-border">
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles size={18} className="text-primary" />
              Build New Proctored Assessment
            </CardTitle>
            <CardDescription>
              Create multi-choice verification questions for a platform skill.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleCreateAssessment} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label>Skill *</Label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background/60 px-3 py-2 text-sm"
                    value={form.skillId}
                    onChange={(e) => setForm({ ...form, skillId: e.target.value })}
                    required
                  >
                    {skills.map((s) => (
                      <option key={s._id} value={s._id}>{s.name} ({s.category})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Assessment Type</Label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background/60 px-3 py-2 text-sm"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                  >
                    <option value="mcq">Multiple Choice (MCQ)</option>
                    <option value="practical">Practical</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label>Time Limit (Minutes)</Label>
                  <Input
                    type="number"
                    min="5"
                    max="120"
                    value={form.timeLimit}
                    onChange={(e) => setForm({ ...form, timeLimit: Number(e.target.value) })}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Passing Score (%)</Label>
                  <Input
                    type="number"
                    min="40"
                    max="100"
                    value={form.passingScore}
                    onChange={(e) => setForm({ ...form, passingScore: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Assessment Title *</Label>
                <Input
                  placeholder="e.g. React.js Intermediate Certification"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Description</Label>
                <Input
                  placeholder="Briefly describe what competencies this test verifies..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              {/* Questions Builder */}
              <div className="space-y-4 pt-2 border-t border-border/60">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                    <HelpCircle size={16} className="text-primary" /> Questions ({questions.length})
                  </h3>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddQuestion} className="text-xs">
                    <Plus size={14} className="mr-1" /> Add Question
                  </Button>
                </div>

                {questions.map((q, qIdx) => (
                  <div key={qIdx} className="p-4 rounded-xl bg-secondary/20 border border-border/70 space-y-3">
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-semibold text-xs text-primary">Question #{qIdx + 1}</span>
                      {questions.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveQuestion(qIdx)}
                          className="text-destructive h-7 px-2"
                        >
                          <Trash2 size={13} />
                        </Button>
                      )}
                    </div>

                    <Input
                      placeholder={`Enter question text #${qIdx + 1}...`}
                      value={q.questionText}
                      onChange={(e) => {
                        const updated = [...questions];
                        updated[qIdx].questionText = e.target.value;
                        setQuestions(updated);
                      }}
                      className="text-xs"
                      required
                    />

                    <div className="space-y-2 pt-1">
                      <span className="text-[11px] text-muted-foreground block">
                        Options (Select the radio of the correct answer):
                      </span>
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct-opt-${qIdx}`}
                            checked={opt.isCorrect}
                            onChange={() => handleCorrectOptionSelect(qIdx, optIdx)}
                            className="text-primary focus:ring-primary cursor-pointer"
                            title="Mark as correct answer"
                          />
                          <Input
                            placeholder={`Option ${optIdx + 1}`}
                            value={opt.text}
                            onChange={(e) => handleOptionChange(qIdx, optIdx, e.target.value)}
                            className="text-xs flex-1"
                            required
                          />
                          {opt.isCorrect && (
                            <Badge className="bg-emerald-500/20 text-emerald-400 border-0 text-[10px]">
                              Correct
                            </Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="ghost" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={creating} className="bg-primary glow">
                  {creating ? 'Saving...' : 'Publish Assessment'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Assessment Listing Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {assessments.map((a) => (
          <Card key={a._id} className="border-border bg-card hover:border-primary/30 transition-all flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2 mb-1">
                <Badge variant="outline" className="text-xs">
                  {a.skillId?.name || 'Skill'}
                </Badge>
                <Badge variant="success" className="text-[10px]">
                  Active
                </Badge>
              </div>
              <CardTitle className="text-base font-bold text-foreground">
                {a.title}
              </CardTitle>
              <CardDescription className="line-clamp-2 text-xs">
                {a.description || 'Verified proctored assessment.'}
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-0 space-y-3">
              <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-secondary/30 text-xs text-muted-foreground border border-border/40">
                <div className="flex items-center gap-1.5">
                  <Clock size={13} className="text-primary" />
                  <span>{a.timeLimit} mins</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Target size={13} className="text-emerald-400" />
                  <span>Pass: {a.passingScore}%</span>
                </div>
              </div>

              <div className="flex justify-between items-center text-xs text-muted-foreground pt-1">
                <span>{a.totalQuestions ?? 0} questions</span>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setManagingAssessment(a)}>
                  Manage Questions
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {flagged.length > 0 && (
        <Card className="border-rose-500/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2 text-rose-500">
              <ShieldAlert size={16} /> Flagged Proctoring Attempts ({flagged.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {flagged.slice(0, 10).map((f) => (
              <div key={f._id} className="flex items-center justify-between gap-2 text-xs rounded-md border border-border p-2.5">
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate">{f.workerId?.name || 'Worker'} · {f.assessmentId?.title || 'Assessment'}</p>
                  <p className="text-muted-foreground">{f.proctorNotes}</p>
                </div>
                <Badge variant="destructive" className="shrink-0">{f.tabSwitchCount} switches</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {managingAssessment && (
        <QuestionManagerModal
          assessment={managingAssessment}
          onClose={() => setManagingAssessment(null)}
          onChanged={fetchData}
        />
      )}
    </div>
  );
}
export default AdminAssessmentsPage;
