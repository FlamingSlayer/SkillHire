import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { employerAPI } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import BrandMark from '@/components/BrandMark';
import {
  Building2, MapPin, Globe, CheckCircle2, Briefcase,
  Star, ArrowLeft, Clock, Users,
} from 'lucide-react';
import { formatCurrency, timeAgo } from '@/lib/utils';

export default function PublicEmployerProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    employerAPI
      .getEmployerById(id)
      .then((res) => {
        if (active) setData(res.data?.data || res.data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Company profile not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data?.user) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center space-y-4">
        <Building2 size={40} className="text-muted-foreground" />
        <h1 className="text-2xl font-bold">{error || 'Employer not found'}</h1>
        <Link to="/">
          <Button variant="outline">Back to Home</Button>
        </Link>
      </div>
    );
  }

  const { user: empUser, profile, stats = {}, trustScore = null, openJobs = [], reviews = [] } = data;
  const companyName = profile?.companyName || empUser.name;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg">
            <BrandMark />
            <span>SkillHire</span>
          </Link>
          <div className="flex items-center gap-3">
            {user?.role === 'worker' ? (
              <Link to="/worker/jobs">
                <Button variant="outline" size="sm">
                  <ArrowLeft size={14} className="mr-1.5" /> Browse Jobs
                </Button>
              </Link>
            ) : (
              <Link to="/login">
                <Button size="sm">Sign in</Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <Card className="overflow-hidden">
          {profile?.bannerUrl && (
            <div
              className="h-32 sm:h-40 w-full bg-cover bg-center border-b border-border"
              style={{ backgroundImage: `url(${profile.bannerUrl})` }}
            />
          )}
          <CardContent className="p-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              {profile?.logo || empUser.avatar ? (
                <img
                  src={profile?.logo || empUser.avatar}
                  alt={companyName}
                  className="h-16 w-16 rounded-md object-cover border border-border shrink-0"
                />
              ) : (
                <div className="h-16 w-16 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Building2 size={30} />
                </div>
              )}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold">{companyName}</h1>
                  {empUser.isVerified && (
                    <Badge className="bg-emerald-500/10 text-emerald-700 border-emerald-200 dark:text-emerald-400">
                      <CheckCircle2 size={12} className="mr-1" /> Verified Company
                    </Badge>
                  )}
                </div>
                {profile?.tagline && <p className="text-sm font-medium text-foreground">{profile.tagline}</p>}
                <p className="text-sm text-muted-foreground">
                  {profile?.industry || 'Technology & Services'}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                  {(profile?.headquarters || empUser.location) && (
                    <span className="flex items-center gap-1"><MapPin size={13} /> {profile?.headquarters || empUser.location}</span>
                  )}
                  {profile?.foundedYear && <span>Founded {profile.foundedYear}</span>}
                  {profile?.companySize && (
                    <span className="flex items-center gap-1"><Users size={13} /> {profile.companySize} employees</span>
                  )}
                  {profile?.website && (
                    <a
                      href={profile.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-primary hover:underline"
                    >
                      <Globe size={13} /> Website
                    </a>
                  )}
                  <span className="flex items-center gap-1">
                    <Clock size={13} /> Member {timeAgo(empUser.createdAt)}
                  </span>
                </div>
                {Array.isArray(profile?.benefits) && profile.benefits.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {profile.benefits.map((b) => (
                      <Badge key={b} variant="secondary" className="text-[10px]">{b}</Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-3 shrink-0">
              <div className="p-3 rounded-md bg-secondary/50 text-center">
                <p className="text-lg font-bold">{stats.jobsPosted || 0}</p>
                <p className="text-[11px] text-muted-foreground">Jobs Posted</p>
              </div>
              <div className="p-3 rounded-md bg-secondary/50 text-center">
                <p className="text-lg font-bold">{stats.completionRate || 0}%</p>
                <p className="text-[11px] text-muted-foreground">Completion</p>
              </div>
              <div className="p-3 rounded-md bg-secondary/50 text-center">
                <p className="text-lg font-bold">{stats.openJobsCount || 0}</p>
                <p className="text-[11px] text-muted-foreground">Open Now</p>
              </div>
              <div className="p-3 rounded-md bg-secondary/50 text-center">
                <p className="text-lg font-bold flex items-center justify-center gap-1">
                  {stats.avgRating !== null && stats.avgRating !== undefined ? (
                    <>
                      <Star size={14} className="text-amber-500 fill-amber-500" />
                      {stats.avgRating}
                    </>
                  ) : '—'}
                </p>
                <p className="text-[11px] text-muted-foreground">{stats.reviewCount || 0} Reviews</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {trustScore && (
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle className="text-lg">Hiring Integrity &amp; Trust Score</CardTitle>
                <Badge variant={trustScore.score >= 85 ? 'success' : trustScore.score >= 65 ? 'outline' : 'warning'}>
                  {trustScore.label} · {trustScore.score}/100
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="rounded-md border border-border p-3 bg-secondary/20">
                <p className="text-muted-foreground">Escrow Funded</p>
                <p className="text-base font-bold text-foreground mt-0.5">{trustScore.escrowRate}%</p>
              </div>
              <div className="rounded-md border border-border p-3 bg-secondary/20">
                <p className="text-muted-foreground">Dispute Rate</p>
                <p className="text-base font-bold text-foreground mt-0.5">{trustScore.disputeRate}%</p>
              </div>
              <div className="rounded-md border border-border p-3 bg-secondary/20">
                <p className="text-muted-foreground">Jobs Completed</p>
                <p className="text-base font-bold text-foreground mt-0.5">{trustScore.completedJobs}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {profile?.description && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">About {companyName}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-line">{profile.description}</p>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Briefcase size={18} /> Open Jobs ({openJobs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {openJobs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No open positions right now.</p>
            ) : (
              openJobs.map((job) => (
                <div
                  key={job._id}
                  className="p-4 border border-border rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="font-semibold">{job.title}</h3>
                    <div className="flex flex-wrap gap-2 mt-1.5 text-xs text-muted-foreground">
                      <Badge variant="outline" className="capitalize">{job.workType || 'remote'}</Badge>
                      {job.duration && <span>{job.duration}</span>}
                      <span>Posted {timeAgo(job.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-primary">{formatCurrency(job.budget)}</span>
                    <Link to={user?.role === 'worker' ? `/worker/jobs/${job._id}` : '/register'}>
                      <Button size="sm">{user?.role === 'worker' ? 'View Job' : 'Apply'}</Button>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Star size={18} /> Worker Reviews ({reviews.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">No revealed worker reviews yet.</p>
            ) : (
              reviews.map((rev) => (
                <div key={rev._id} className="border-b border-border last:border-0 pb-3 last:pb-0">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{rev.fromUserId?.name || 'Worker'}</span>
                    <span className="text-xs font-semibold text-amber-600 flex items-center gap-1">
                      <Star size={12} className="fill-amber-500 text-amber-500" /> {rev.overallRating}/5
                    </span>
                  </div>
                  {rev.jobId?.title && (
                    <p className="text-xs text-muted-foreground mt-0.5">Project: {rev.jobId.title}</p>
                  )}
                  {rev.comment && <p className="text-sm mt-1.5">{rev.comment}</p>}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
