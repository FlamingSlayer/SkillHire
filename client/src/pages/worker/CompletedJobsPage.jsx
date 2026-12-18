import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { applicationAPI, feedbackAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Star, Briefcase, Calendar, Wallet, ExternalLink, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CompletedJobsPage() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [jobFeedbackMap, setJobFeedbackMap] = useState({});
  const [activeFeedbackJobId, setActiveFeedbackJobId] = useState(null);
  const [feedbackForm, setFeedbackForm] = useState({
    overallRating: 5,
    employerCommunication: 5,
    paymentReliability: 5,
    employerProfessionalism: 5,
    writtenFeedback: '',
  });
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => {
    fetchCompletedJobs();
  }, []);

  const fetchCompletedJobs = async () => {
    setLoading(true);
    try {
      const res = await applicationAPI.getMyAssignments({ status: 'completed' });
      const list = res.data.data.assignments || [];
      setAssignments(list);

      // Load feedback status for each completed job
      const entries = await Promise.all(
        list
          .filter((a) => a.jobId?._id)
          .map(async (a) => {
            try {
              const fbRes = await feedbackAPI.getJobFeedback(a.jobId._id);
              return [a.jobId._id, fbRes.data.data.feedbacks || []];
            } catch {
              return [a.jobId._id, []];
            }
          })
      );
      setJobFeedbackMap(Object.fromEntries(entries));
    } catch (err) {
      toast.error('Failed to load completed jobs history');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitEmployerFeedback = async (job) => {
    if (!job?._id || !job?.employerId?._id) return;
    setSubmittingFeedback(true);
    try {
      await feedbackAPI.submit({
        jobId: job._id,
        toUserId: job.employerId._id,
        type: 'worker-to-employer',
        ...feedbackForm,
      });
      toast.success('Feedback submitted! Dual-blind review saved.');
      setActiveFeedbackJobId(null);
      setFeedbackForm({
        overallRating: 5,
        employerCommunication: 5,
        paymentReliability: 5,
        employerProfessionalism: 5,
        writtenFeedback: '',
      });
      fetchCompletedJobs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit feedback');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const totalEarned = assignments.reduce((acc, a) => acc + (a.jobId?.budget || 0), 0);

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
            <CheckCircle2 size={24} className="text-emerald-400" />
            <h1 className="text-2xl font-bold">Completed Jobs & Work History</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Verified deliverables, earned escrow payouts, and client feedback history.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Card className="px-4 py-2 bg-emerald-500/10 border-emerald-500/30">
            <div className="text-[11px] text-muted-foreground">Total Payouts Released</div>
            <div className="text-lg font-bold text-emerald-400">₹{totalEarned.toLocaleString()}</div>
          </Card>
          <Link to="/worker/wallet">
            <Button size="sm" variant="outline" className="text-xs">
              <Wallet size={14} className="mr-1.5" /> View Wallet
            </Button>
          </Link>
        </div>
      </div>

      {assignments.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
            <CheckCircle2 size={48} className="opacity-20 mb-3" />
            <p className="font-semibold text-foreground text-lg">No completed jobs yet</p>
            <p className="text-xs text-muted-foreground max-w-md mt-1 mb-6">
              Complete assigned jobs and have deliverables approved to build your verified reputation and earnings ledger.
            </p>
            <Link to="/worker/active-jobs">
              <Button size="sm">Go to Active Jobs</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {assignments.map((assignment) => {
            const job = assignment.jobId;
            return (
              <Card key={assignment._id} className="border-border bg-card hover:border-border transition-all">
                <CardContent className="p-6 space-y-4">
                  <div className="flex flex-col md:flex-row justify-between md:items-start gap-4">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg font-bold text-foreground">{job?.title || 'Completed Task'}</h2>
                        <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-xs">
                          Completed & Escrow Cleared
                        </Badge>
                      </div>

                      <p className="text-xs text-muted-foreground flex items-center gap-3">
                        <span>Employer: <strong className="text-foreground">{job?.employerId?.name || 'Client'}</strong></span>
                        <span>•</span>
                        <span>Completed on: {new Date(assignment.completedAt || assignment.updatedAt).toLocaleDateString()}</span>
                      </p>

                      <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                        {job?.description}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">Escrow Payout</div>
                      <div className="text-xl font-bold text-emerald-400">
                        ₹{job?.budget?.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {job?.requiredSkills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {job.requiredSkills.map((rs, i) => (
                        <Badge key={i} variant="secondary" className="text-[10px]">
                          {rs.skillId?.name || 'Skill'}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {(() => {
                    const jobFeedbacks = jobFeedbackMap[job?._id] || [];
                    const myGiven = jobFeedbacks.find((fb) => fb.type === 'worker-to-employer');
                    const clientReview = jobFeedbacks.find((fb) => fb.type === 'employer-to-worker' && fb.isRevealed);
                    const isFormOpen = activeFeedbackJobId === job?._id;

                    return (
                      <div className="pt-3 border-t border-border/50 space-y-3">
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center text-xs text-muted-foreground gap-2">
                          <span className="flex items-center gap-1.5 text-emerald-400">
                            <CheckCircle2 size={13} /> Deliverable Approved by Client
                          </span>
                          <div className="flex items-center gap-3">
                            {!myGiven && job?._id && job?.employerId?._id && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs gap-1"
                                onClick={() => setActiveFeedbackJobId(isFormOpen ? null : job._id)}
                              >
                                <Star size={12} className="text-amber-400" />
                                {isFormOpen ? 'Cancel Review' : 'Rate Employer'}
                              </Button>
                            )}
                            {myGiven && (
                              <Badge variant="outline" className="text-[11px] font-mono">
                                You rated: {myGiven.overallRating}/5 {myGiven.isRevealed ? '(Revealed)' : '(Blind Locked)'}
                              </Badge>
                            )}
                            <Link to="/worker/proof-of-work" className="text-primary hover:underline flex items-center gap-1">
                              View in Proof of Work Portfolio <ExternalLink size={12} />
                            </Link>
                          </div>
                        </div>

                        {clientReview && (
                          <div className="p-3 rounded-lg bg-secondary/40 border border-border/60 text-xs space-y-1">
                            <div className="font-semibold text-foreground flex items-center gap-1.5">
                              <Star size={12} className="text-amber-400 fill-amber-400" />
                              Client Review: {clientReview.overallRating}/5
                            </div>
                            {clientReview.writtenFeedback && (
                              <p className="text-muted-foreground italic">"{clientReview.writtenFeedback}"</p>
                            )}
                          </div>
                        )}

                        {isFormOpen && (
                          <div className="p-4 rounded-xl bg-secondary/30 border border-border space-y-3">
                            <p className="text-xs font-semibold text-foreground">
                              Dual-Blind Employer Review (revealed once both parties submit)
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                              {[
                                ['overallRating', 'Overall'],
                                ['employerCommunication', 'Communication'],
                                ['paymentReliability', 'Payment'],
                                ['employerProfessionalism', 'Professionalism'],
                              ].map(([key, label]) => (
                                <div key={key}>
                                  <label className="text-muted-foreground block mb-1">{label} (1-5)</label>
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
                              placeholder="Share honest feedback about working with this client..."
                              value={feedbackForm.writtenFeedback}
                              onChange={(e) => setFeedbackForm({ ...feedbackForm, writtenFeedback: e.target.value })}
                              className="w-full p-2.5 rounded-md border border-input bg-background text-xs"
                            />
                            <div className="flex justify-end gap-2">
                              <Button size="sm" variant="ghost" className="text-xs" onClick={() => setActiveFeedbackJobId(null)}>
                                Cancel
                              </Button>
                              <Button
                                size="sm"
                                className="text-xs"
                                disabled={submittingFeedback}
                                onClick={() => handleSubmitEmployerFeedback(job)}
                              >
                                {submittingFeedback ? 'Submitting...' : 'Submit Blind Review'}
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
