import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { assessmentAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ClipboardList, Clock, Award, CheckCircle, ArrowRight, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

export function AssessmentListPage() {
  const [assessments, setAssessments] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [cycleMeta, setCycleMeta] = useState({ cycleDays: 14, windowDays: 7, totalStreak: 0, remindersDueSoonCount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssessments();
  }, []);

  const fetchAssessments = async () => {
    try {
      const [allRes, schedRes] = await Promise.all([
        assessmentAPI.getAll(),
        assessmentAPI.getMySchedule().catch(() => null),
      ]);
      setAssessments(allRes.data.data.assessments || []);
      if (schedRes?.data?.data) {
        setSchedule(schedRes.data.data.schedule || []);
        setCycleMeta({
          cycleDays: schedRes.data.data.cycleDays || 14,
          windowDays: schedRes.data.data.windowDays || 7,
          totalStreak: schedRes.data.data.totalStreak || 0,
          remindersDueSoonCount: schedRes.data.data.remindersDueSoonCount || 0,
        });
      }
    } catch (error) {
      toast.error('Failed to load assessments');
    } finally {
      setLoading(false);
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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Skill Assessments & Verification</h1>
          <p className="text-sm text-muted-foreground">Take timed quizzes (Level 2) and hands-on coding challenges (Level 3) to boost your match score.</p>
        </div>
        <Link to="/worker/code-challenges">
          <Button variant="secondary" className="gap-2">
            <span>Open Code Sandbox</span>
            <ArrowRight size={14} />
          </Button>
        </Link>
      </div>

      {schedule.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg">Bi-Weekly Skill Checks</CardTitle>
                <CardDescription>
                  Every {cycleMeta.cycleDays} days, each added skill gets a fresh randomized set of questions. Complete each check within {cycleMeta.windowDays} days.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {cycleMeta.totalStreak > 0 && (
                  <Badge variant="success" className="w-fit text-xs">
                    Streak: {cycleMeta.totalStreak} cycle{cycleMeta.totalStreak === 1 ? '' : 's'}
                  </Badge>
                )}
                {cycleMeta.remindersDueSoonCount > 0 && (
                  <Badge variant="warning" className="w-fit text-xs">
                    {cycleMeta.remindersDueSoonCount} due within 48h
                  </Badge>
                )}
                <Badge variant="outline" className="w-fit text-xs">
                  {schedule.filter((s) => s.status === 'pending' && s.hasAssessment).length} due now
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {schedule.map((item) => {
                const statusBadge = item.status === 'completed'
                  ? { variant: 'success', text: `Next in ${item.daysRemaining}d` }
                  : item.status === 'overdue'
                  ? { variant: 'destructive', text: `Overdue ${item.daysOverdue}d` }
                  : { variant: 'warning', text: `Due in ${item.daysRemaining}d` };

                return (
                  <div
                    key={item.workerSkillId}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 bg-card"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm truncate">{item.skill?.name}</span>
                        <Badge variant={statusBadge.variant} className="text-[11px]">
                          {statusBadge.text}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Cycle #{item.cycleNumber}
                        {item.hasAssessment
                          ? ` · ${item.questionsPerAttempt} randomized questions`
                          : ' · Quiz bank coming soon'}
                      </p>
                    </div>
                    {item.hasAssessment ? (
                      <Link to={`/worker/assessments/${item.assessmentId}`}>
                        <Button size="sm" variant={item.status === 'completed' ? 'outline' : 'default'}>
                          {item.status === 'completed' ? 'Practice' : 'Start Check'}
                        </Button>
                      </Link>
                    ) : (
                      <Badge variant="outline" className="text-[11px] shrink-0">Work-verify</Badge>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {assessments.map((a) => (
          <Card key={a._id} className="hover:border-primary/30 transition-all flex flex-col justify-between">
            <CardHeader>
              <div className="flex justify-between items-start gap-2">
                <Badge variant="outline" className="text-xs">{a.skillId?.name || 'Skill'}</Badge>
                {a.myBestResult && (
                  <Badge variant={a.myBestResult.passed ? 'success' : 'destructive'}>
                    {a.myBestResult.passed ? 'Verified Pass' : 'Failed'} ({a.myBestResult.percentage}%)
                  </Badge>
                )}
              </div>
              <CardTitle className="text-lg mt-2">{a.title}</CardTitle>
              <CardDescription>{a.description}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Clock size={14} /> {a.timeLimit} mins</span>
                <span className="flex items-center gap-1"><ClipboardList size={14} /> {a.questionsPerAttempt || a.totalQuestions || 0} Qs</span>
                <span className="flex items-center gap-1"><Award size={14} /> Pass: {a.passingScore}%</span>
              </div>

              {a.skillPassed ? (
                <div className="space-y-2">
                  <Badge variant="success" className="w-full justify-center py-1.5">
                    <CheckCircle size={14} className="mr-1.5" /> Skill Passed (Locked for Cycle)
                  </Badge>
                  {a.certificateId && (
                    <Link to={`/verify/${a.certificateId}`} className="block">
                      <Button variant="outline" className="w-full">
                        View Certificate &amp; Report <ArrowRight size={16} className="ml-2" />
                      </Button>
                    </Link>
                  )}
                </div>
              ) : a.retakesRemaining === 0 && a.attemptsUsed > 0 ? (
                <Button disabled className="w-full" variant="outline">
                  Attempt Limit Reached (Next Cycle)
                </Button>
              ) : (
                <div className="space-y-1.5">
                  {a.attemptsUsed > 0 && (
                    <p className="text-[11px] text-muted-foreground">
                      {a.retakesRemaining} retake{a.retakesRemaining === 1 ? '' : 's'} remaining ({a.attemptsUsed}/{a.maxAttempts} used)
                    </p>
                  )}
                  <Link to={`/worker/assessments/${a._id}`}>
                    <Button className="w-full">
                      {a.attemptsUsed > 0 ? 'Retake Quiz' : 'Start Assessment'} <ArrowRight size={16} className="ml-2" />
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function TakeAssessmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [assessment, setAssessment] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [strikeWarning, setStrikeWarning] = useState(false);

  const answersRef = useRef(answers);
  const timeLeftRef = useRef(timeLeft);
  const tabSwitchesRef = useRef(tabSwitches);
  const submittingRef = useRef(submitting);
  const resultRef = useRef(result);
  const assessmentRef = useRef(assessment);

  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { timeLeftRef.current = timeLeft; }, [timeLeft]);
  useEffect(() => { tabSwitchesRef.current = tabSwitches; }, [tabSwitches]);
  useEffect(() => { submittingRef.current = submitting; }, [submitting]);
  useEffect(() => { resultRef.current = result; }, [result]);
  useEffect(() => { assessmentRef.current = assessment; }, [assessment]);

  useEffect(() => {
    const fetchAssessment = async () => {
      try {
        const res = await assessmentAPI.getById(id);
        setAssessment(res.data.data.assessment);
        setQuestions(res.data.data.questions || []);
        const initialSecs = (res.data.data.assessment?.timeLimit || 15) * 60;
        timeLeftRef.current = initialSecs;
        setTimeLeft(initialSecs);
      } catch (error) {
        const msg = error.response?.data?.message || 'Failed to load assessment';
        toast.error(msg);
        if (error.response?.data?.data?.certificateId) {
          navigate(`/verify/${error.response.data.data.certificateId}`);
        } else {
          navigate('/worker/assessments');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchAssessment();
  }, [id, navigate]);

  const handleSubmit = useCallback(async (overrideTabSwitches) => {
    if (submittingRef.current || resultRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    const currentSwitches = overrideTabSwitches ?? tabSwitchesRef.current;

    try {
      const formattedAnswers = Object.entries(answersRef.current).map(([qId, optIdx]) => ({
        questionId: qId,
        selectedOption: optIdx,
      }));

      const totalLimitSecs = (assessmentRef.current?.timeLimit || 15) * 60;
      const res = await assessmentAPI.submit(id, {
        answers: formattedAnswers,
        timeTaken: Math.max(0, totalLimitSecs - timeLeftRef.current),
        tabSwitchCount: currentSwitches,
      });

      const data = res.data.data;
      setResult(data);

      if (data.cheatingFlag) {
        toast.error('Assessment flagged: Proctoring violation detected.');
      } else if (data.passed) {
        toast.success('Skill verified. Level 2 verification badge awarded.');
      } else {
        toast.error('Did not meet passing score');
      }
    } catch (error) {
      toast.error('Failed to submit assessment');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [id]);

  // Anti-Cheat: Tab Switch & Window Focus Detection
  useEffect(() => {
    if (result || submitting) return;

    const handleVisibilityChange = () => {
      if (document.hidden && !submittingRef.current && !resultRef.current) {
        const newCount = tabSwitchesRef.current + 1;
        tabSwitchesRef.current = newCount;
        setTabSwitches(newCount);

        if (newCount === 1) {
          setStrikeWarning(true);
          toast.error('Strike 1/2: Tab switch detected. Do not leave this tab during a proctored test.', {
            duration: 5000,
          });
        } else if (newCount >= 2) {
          toast.error('Strike 2/2: Assessment terminated due to proctoring violation.', {
            duration: 6000,
          });
          handleSubmit(newCount);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [result, submitting, handleSubmit]);

  // Timer Countdown (stable interval without recreating each second)
  useEffect(() => {
    if (loading || submitting || result) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          timeLeftRef.current = 0;
          handleSubmit();
          return 0;
        }
        const next = prev - 1;
        timeLeftRef.current = next;
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, submitting, result, handleSubmit]);

  const handleSelectOption = (questionId, optionIndex) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (result) {
    const diffEntries = Object.entries(result.difficultyBreakdown || {}).filter(([, v]) => v.total > 0);
    return (
      <Card className="max-w-2xl mx-auto p-6 border-border bg-card">
        <CardContent className="space-y-5">
          <div className="text-center space-y-3">
            <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto">
              {result.cheatingFlag ? (
                <AlertTriangle size={48} className="text-rose-500" />
              ) : result.passed ? (
                <CheckCircle size={48} className="text-emerald-400" />
              ) : (
                <AlertTriangle size={48} className="text-amber-400" />
              )}
            </div>

            <h2 className="text-2xl font-bold">
              {result.cheatingFlag
                ? 'Proctoring Violation Flagged'
                : result.passed
                ? 'Skill Verified!'
                : 'Assessment Complete'}
            </h2>

            {result.cheatingFlag ? (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                <p className="font-semibold mb-1">Violation: {result.tabSwitchCount} unauthorized tab switches detected.</p>
                <p className="text-muted-foreground">External searches and AI assistant prompts are prohibited. Skill verification was denied.</p>
              </div>
            ) : (
              <p className="text-muted-foreground">
                You scored <span className="font-bold text-foreground">{result.percentage}%</span> (Passing score: {result.passingScore}%)
              </p>
            )}
          </div>

          {!result.cheatingFlag && (
            <div className="grid grid-cols-3 gap-2 text-xs text-center">
              <div className="p-2.5 rounded-md border border-border bg-secondary/20">
                <p className="text-muted-foreground">Percentile</p>
                <p className="font-mono font-bold text-foreground">Top {Math.max(1, 100 - (result.percentile || 0))}%</p>
              </div>
              <div className="p-2.5 rounded-md border border-border bg-secondary/20">
                <p className="text-muted-foreground">Avg / Question</p>
                <p className="font-mono font-bold text-foreground">{result.avgTimePerQuestion || 0}s</p>
              </div>
              <div className="p-2.5 rounded-md border border-border bg-secondary/20">
                <p className="text-muted-foreground">Retakes Left</p>
                <p className="font-mono font-bold text-foreground">{result.passed ? 'Passed' : `${result.retakesRemaining ?? 0}/2`}</p>
              </div>
            </div>
          )}

          {result.passed && result.certificate?.certificateId && (
            <div className="p-4 rounded-lg border border-emerald-500/40 bg-emerald-500/5 space-y-3 text-left">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold">
                    Certificate Issued
                  </p>
                  <p className="font-mono text-sm font-bold text-foreground">{result.certificate.certificateId}</p>
                </div>
                <Link to={`/verify/${result.certificate.certificateId}`}>
                  <Button size="sm">View &amp; Print Certificate</Button>
                </Link>
              </div>
            </div>
          )}

          {!result.passed && Array.isArray(result.weakAreas) && result.weakAreas.length > 0 && (
            <div className="p-3 rounded-md border border-amber-500/30 bg-amber-500/5 text-xs text-left">
              <p className="font-semibold text-foreground mb-1">Focus Areas Before Next Retake</p>
              <p className="text-muted-foreground">{result.weakAreas.join(' · ')}</p>
            </div>
          )}

          {!result.cheatingFlag && diffEntries.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {diffEntries.map(([level, stats]) => (
                <div key={level} className="p-2.5 rounded-md border border-border bg-secondary/30 flex items-center justify-between">
                  <span className="capitalize font-medium text-muted-foreground">{level}</span>
                  <span className="font-mono font-semibold text-foreground">{stats.correct}/{stats.total}</span>
                </div>
              ))}
            </div>
          )}

          {!result.cheatingFlag && Array.isArray(result.questionBreakdown) && result.questionBreakdown.length > 0 && (
            <div className="space-y-2 text-left pt-2 border-t border-border">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Question Review Breakdown
              </p>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {result.questionBreakdown.map((qb, i) => (
                  <div
                    key={qb.questionId || i}
                    className={`p-2.5 rounded-md border text-xs ${
                      qb.isCorrect
                        ? 'bg-emerald-500/5 border-emerald-500/30'
                        : 'bg-rose-500/5 border-rose-500/30'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-foreground">{i + 1}. {qb.questionText}</span>
                      <Badge variant={qb.isCorrect ? 'success' : 'destructive'} className="text-[10px] shrink-0">
                        {qb.isCorrect ? 'Correct' : 'Review'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Your answer: <span className="text-foreground">{qb.selectedText}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-2 pt-2">
            <Button onClick={() => navigate('/worker/assessments')}>Back to Assessments</Button>
            <Button variant="outline" onClick={() => navigate('/worker/code-challenges')}>
              Try Hands-On Code Sandbox
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div
      className="max-w-3xl mx-auto space-y-6 select-none"
      onCopy={(e) => {
        e.preventDefault();
        toast.error('Copying question text is prohibited in proctored mode.');
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Top Proctoring & Timer Lockdown Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl bg-card border border-border gap-3 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              AI-Proctored Session Active
            </span>
          </div>
          <h1 className="font-bold text-lg">{assessment?.title}</h1>
          <p className="text-xs text-muted-foreground">{questions.length} Questions • Copy-paste locked</p>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <Badge
            variant="outline"
            className={`text-xs ${tabSwitches > 0 ? 'text-rose-400 border-rose-500/30 bg-rose-500/10' : 'text-muted-foreground'}`}
          >
            Tab Switches: {tabSwitches}/2 Strikes
          </Badge>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary text-sm font-mono font-bold">
            <Clock size={16} className="text-primary" /> {formatTime(timeLeft)}
          </div>
        </div>
      </div>

      {strikeWarning && tabSwitches === 1 && (
        <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between">
          <span>Strike 1 Warning: One more tab switch will automatically fail this test.</span>
          <Button size="sm" variant="ghost" onClick={() => setStrikeWarning(false)} className="h-6 text-xs">
            I Understand
          </Button>
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-6">
        {questions.map((q, idx) => (
          <Card key={q._id} className="border-border bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-medium">
                {idx + 1}. {q.questionText}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {q.options?.map((opt, optIdx) => (
                <div
                  key={optIdx}
                  onClick={() => handleSelectOption(q._id, optIdx)}
                  className={`p-3 rounded-lg border cursor-pointer text-sm transition-all ${
                    answers[q._id] === optIdx
                      ? 'border-primary bg-primary/10 text-primary font-medium'
                      : 'border-border hover:bg-secondary/40'
                  }`}
                >
                  {opt.text}
                </div>
              ))}
            </CardContent>
          </Card>
        ))}

        <div className="pt-2 flex justify-end">
          <Button
            size="lg"
            onClick={() => handleSubmit(tabSwitches)}
            disabled={submitting}
            className="w-full sm:w-auto px-8 font-semibold shadow-md"
          >
            {submitting ? 'Submitting & Proctoring...' : 'Submit Assessment'}
          </Button>
        </div>
      </div>
    </div>
  );
}
