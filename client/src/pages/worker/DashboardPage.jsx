import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Briefcase, Star, CheckCircle, Clock, TrendingUp,
  Award, ArrowRight, Zap, Target, BarChart3, Sparkles, Wallet, Code2
} from 'lucide-react';
import { jobAPI, workerAPI, leaderboardAPI } from '@/services/api';
import toast from 'react-hot-toast';
import FlashTaskRadar from '@/components/flash/FlashTaskRadar';
import OnboardingChecklist from '@/components/common/OnboardingChecklist';

export default function WorkerDashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState(null);
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [smartRecs, setSmartRecs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileRes, jobsRes] = await Promise.all([
          workerAPI.getProfile(),
          jobAPI.getAll({ limit: 6, sort: 'match' }),
        ]);
        setStats(profileRes.data.data);
        setRecommendedJobs(jobsRes.data.data.jobs || []);

        // Fetch smart recommendations
        try {
          const recRes = await leaderboardAPI.getRecommendations({ limit: 4 });
          setSmartRecs(recRes.data.data.recommendations || []);
        } catch {
          // Smart recs are optional
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const workerProfile = stats?.profile || profile;
  const workerSkills = stats?.skills || [];

  const statCards = [
    { num: '01', label: 'Overall Rating', value: workerProfile?.overallRating?.toFixed(1) || '0.0', suffix: '/5' },
    { num: '02', label: 'Wallet Balance', value: `₹${(workerProfile?.walletBalance || 0).toLocaleString()}` },
    { num: '03', label: 'Escrow Held', value: `₹${(workerProfile?.escrowHeld || 0).toLocaleString()}` },
    { num: '04', label: 'Jobs Completed', value: workerProfile?.totalJobsCompleted || 0 },
    { num: '05', label: 'Reliability', value: `${workerProfile?.reliabilityScore || 0}%` },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Dark Hero Header */}
      <div className="rounded-xl bg-[#111827] text-white p-6 md:p-7 border border-white/10 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-orange-400 block">
            Worker Workspace
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-slate-300 max-w-xl">
            Profile completeness: <span className="font-mono font-semibold text-white">{workerProfile?.profileCompleteness || 0}%</span>. Verify skills via quizzes or coding challenges to rank higher on active jobs.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link to="/worker/jobs">
              <Button size="sm" className="h-8 text-xs">
                Find Jobs <ArrowRight size={13} className="ml-1.5" />
              </Button>
            </Link>
            <Link to="/worker/assessments">
              <Button size="sm" variant="outline" className="h-8 text-xs bg-white/10 text-white border-white/20 hover:bg-white/20">
                Verify Skills
              </Button>
            </Link>
            <Link to="/worker/portfolio">
              <Button size="sm" variant="outline" className="h-8 text-xs bg-white/10 text-white border-white/20 hover:bg-white/20">
                Portfolio
              </Button>
            </Link>
            <Link to="/worker/analytics">
              <Button size="sm" variant="outline" className="h-8 text-xs bg-white/10 text-white border-white/20 hover:bg-white/20">
                Analytics
              </Button>
            </Link>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-3 text-center">
            <p className="text-xl font-bold text-amber-400">{workerProfile?.overallRating?.toFixed(1) || '0.0'}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Rating</p>
          </div>
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-3 text-center">
            <p className="text-xl font-bold text-emerald-400">{workerProfile?.totalJobsCompleted || 0}</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Done</p>
          </div>
          <div className="rounded-lg bg-white/5 border border-white/10 px-4 py-3 text-center">
            <p className="text-xl font-bold text-orange-400">{workerProfile?.reliabilityScore || 0}%</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Reliable</p>
          </div>
        </div>
      </div>

      {/* Urgent Flash Task Radar */}
      <FlashTaskRadar />

      <OnboardingChecklist
        role="worker"
        steps={[
          { label: 'Add photo & headline', to: '/worker/profile', done: Boolean(user?.avatar && workerProfile?.headline) },
          { label: 'Verify at least 1 skill', to: '/worker/assessments', done: workerSkills.some((s) => s.verificationStatus && s.verificationStatus !== 'unverified') },
          { label: 'Browse & apply to a job', to: '/worker/jobs', done: (workerProfile?.totalJobsCompleted || 0) > 0 },
        ]}
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {statCards.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <span className="font-mono text-xs font-semibold text-primary block mb-2">{stat.num}</span>
              <p className="font-mono text-2xl font-bold text-foreground">
                {stat.value}{stat.suffix && <span className="text-sm text-muted-foreground font-normal">{stat.suffix}</span>}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Reputation Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 size={20} className="text-primary" />
            Reputation Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { label: 'Technical Skill', value: workerProfile?.technicalScore || 0, max: 5 },
              { label: 'Communication', value: workerProfile?.communicationScore || 0, max: 5 },
              { label: 'Work Quality', value: workerProfile?.qualityScore || 0, max: 5 },
              { label: 'Timeliness', value: workerProfile?.timelinessScore || 0, max: 5 },
            ].map((metric) => (
              <div key={metric.label} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{metric.label}</span>
                  <span className="font-medium">{metric.value.toFixed?.(1) || metric.value}/{metric.max}</span>
                </div>
                <Progress value={(metric.value / metric.max) * 100} className="h-2" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Skills Overview */}
      {workerSkills.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Award size={20} className="text-primary" />
              My Skills
            </CardTitle>
            <Link to="/worker/skills">
              <Button variant="ghost" size="sm" className="text-primary">
                View All <ArrowRight size={14} className="ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {workerSkills.map((ws) => (
                <Badge
                  key={ws._id}
                  variant={ws.verificationStatus !== 'unverified' ? 'success' : 'secondary'}
                  className="px-3 py-1 text-sm"
                >
                  {ws.verificationStatus !== 'unverified' && <CheckCircle size={12} className="mr-1" />}
                  {ws.skillId?.name || 'Unknown'} · {ws.proficiencyLevel}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Smart Recommendations */}
      {smartRecs.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2.5 mb-4">
            <h2 className="font-display text-xl font-bold">Matched Recommendations</h2>
            <Badge variant="outline">Ranked</Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {smartRecs.map((rec, i) => (
              <Link key={i} to={`/worker/jobs/${rec.job._id}`}>
                <Card className="h-full hover:border-foreground/40 cursor-pointer group">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-2 gap-2">
                      <div className="flex-1">
                        <h3 className="font-semibold group-hover:text-primary transition-colors line-clamp-1">{rec.job.title}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">{rec.job.employerId?.name || 'Company'}</p>
                      </div>
                      <Badge variant="default" className="font-mono shrink-0">
                        {rec.score}%
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {rec.reasons.map((reason, j) => (
                        <Badge key={j} variant="secondary" className="text-[10px]">
                          {reason}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-xs font-mono text-muted-foreground pt-2 border-t border-border">
                      <span>{rec.matchedSkills}/{rec.totalSkills} skills matched</span>
                      <span className="font-semibold text-foreground">₹{rec.job.budget?.toLocaleString()}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Jobs */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold">Open Jobs For You</h2>
          <Link to="/worker/jobs">
            <Button variant="ghost" size="sm" className="text-primary">
              View All <ArrowRight size={14} className="ml-1" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recommendedJobs.slice(0, 6).map((job) => (
            <Link key={job._id} to={`/worker/jobs/${job._id}`}>
              <Card className="h-full hover:border-primary/30 transition-all cursor-pointer group">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold group-hover:text-primary transition-colors line-clamp-1">{job.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {job.employerId?.name || 'Company'}
                      </p>
                    </div>
                    {job.matchInfo?.totalScore > 0 && (
                      <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                        <Target size={12} className="text-emerald-400" />
                        <span className="text-xs font-bold text-emerald-400">{Math.round(job.matchInfo.totalScore)}%</span>
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{job.description}</p>

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {job.requiredSkills?.slice(0, 3).map((rs, i) => (
                      <Badge key={i} variant="outline" className="text-xs">
                        {rs.skillId?.name || 'Skill'}
                      </Badge>
                    ))}
                    {job.requiredSkills?.length > 3 && (
                      <Badge variant="outline" className="text-xs">+{job.requiredSkills.length - 3}</Badge>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock size={12} /> {job.duration}</span>
                    <span className="font-semibold text-foreground">{job.currency}{job.budget?.toLocaleString()}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {recommendedJobs.length === 0 && (
          <Card className="p-8 text-center">
            <Briefcase size={40} className="mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No jobs available yet. Check back soon!</p>
          </Card>
        )}
      </div>
    </div>
  );
}
