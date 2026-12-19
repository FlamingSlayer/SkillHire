import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { workerAPI, jobAPI, employerAPI, interviewAPI } from '@/services/api';
import { safeUrl, downloadIcsInvite } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import BrandMark from '@/components/BrandMark';
import ProfileCredentialsEditor from '@/components/profile/ProfileCredentialsEditor';
import {
  ArrowLeft, MapPin, Star, CheckCircle2, Github, Linkedin,
  ExternalLink, MessageSquare, Send, Briefcase, Award, Code, ThumbsUp, Calendar, Sparkles
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function PublicWorkerProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, isEmployer } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openJobs, setOpenJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [inviteNote, setInviteNote] = useState('');
  const [inviting, setInviting] = useState(false);
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewLink, setInterviewLink] = useState('');
  const [scheduling, setScheduling] = useState(false);

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!interviewDate) return toast.error('Pick a date and time');
    setScheduling(true);
    try {
      await interviewAPI.schedule({
        workerId: id,
        jobId: selectedJobId || undefined,
        scheduledFor: interviewDate,
        durationMinutes: 30,
        meetingLink: interviewLink,
      });
      toast.success('Interview proposed!');
      downloadIcsInvite({
        title: `SkillHire Interview — ${data?.user?.name || 'Candidate'}`,
        startDate: interviewDate,
        durationMinutes: 30,
        location: interviewLink || 'Online',
        description: `Screening interview scheduled via SkillHire.`,
      });
      setInterviewDate('');
      setInterviewLink('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule interview');
    } finally {
      setScheduling(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    workerAPI
      .getWorkerById(id)
      .then((res) => setData(res.data?.data))
      .catch(() => toast.error('Specialist profile not found'))
      .finally(() => setLoading(false));

    if (isEmployer) {
      jobAPI
        .getMyJobs({ status: 'open', limit: 25 })
        .then((res) => {
          const jobs = res.data?.data?.jobs || [];
          setOpenJobs(jobs);
          if (jobs.length > 0) setSelectedJobId(jobs[0]._id);
        })
        .catch(() => {});
    }
  }, [id, isEmployer]);

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!selectedJobId) return toast.error('Select an open job first');
    setInviting(true);
    try {
      const res = await employerAPI.inviteWorker({
        workerId: id,
        jobId: selectedJobId,
        note: inviteNote,
      });
      toast.success(res.data?.message || 'Invitation sent!');
      setInviteNote('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send invite');
    } finally {
      setInviting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!data?.user) {
    return (
      <div className="max-w-3xl mx-auto p-6 text-center space-y-4">
        <p className="text-lg font-semibold">Specialist profile could not be loaded.</p>
        <Button onClick={() => navigate(-1)} variant="outline">
          <ArrowLeft size={14} className="mr-2" /> Go Back
        </Button>
      </div>
    );
  }

  const { user, profile = {}, skills = [], proofOfWork = [], portfolioProjects = [], revealedFeedbacks = [], endorsements = [], certificates = [], screeningSummary } = data;
  const ghLink = safeUrl(profile?.githubUrl);
  const liLink = safeUrl(profile?.linkedinUrl);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {!currentUser && (
        <header className="border-b border-border bg-card">
          <div className="max-w-5xl mx-auto h-14 px-4 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 font-display font-bold text-lg">
              <BrandMark size={20} />
              <span>SkillHire</span>
            </Link>
            <div className="flex items-center gap-2">
              <Link to="/login"><Button variant="ghost" size="sm">Sign in</Button></Link>
              <Link to="/register"><Button size="sm">Open account</Button></Link>
            </div>
          </div>
        </header>
      )}

      <main id="main-content" className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1.5">
          <ArrowLeft size={14} /> Back
        </Button>

        {/* Hero Summary with Cover Banner & Avatar */}
        <Card className="border-border bg-card overflow-hidden">
          {profile?.bannerUrl && (
            <div
              className="h-32 sm:h-40 w-full bg-cover bg-center border-b border-border"
              style={{ backgroundImage: `url(${profile.bannerUrl})` }}
            />
          )}
          <CardContent className="p-6 flex flex-col md:flex-row justify-between items-start gap-6">
            <div className="flex items-start gap-4">
              <Avatar className="h-20 w-20 border-2 border-primary/30 shrink-0">
                {user.avatar && <AvatarImage src={user.avatar} alt={user.name} className="object-cover" />}
                <AvatarFallback className="text-2xl">{user.name?.charAt(0)?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-bold">{user.name}</h1>
                  {profile?.hourlyRate > 0 && (
                    <Badge variant="secondary" className="text-xs font-semibold">₹{Number(profile.hourlyRate).toLocaleString()}/hr</Badge>
                  )}
                  <Badge variant={profile?.availability === 'available' ? 'success' : 'secondary'} className="capitalize">
                    {profile?.availability || 'available'}
                  </Badge>
                  {profile?.githubStats?.isVerified && (
                    <Badge variant="outline" className="text-xs gap-1">
                      <Github size={12} /> @{profile.githubStats.username} Verified
                    </Badge>
                  )}
                </div>
                {profile?.headline && <p className="text-sm font-medium text-foreground">{profile.headline}</p>}
                <p className="text-sm text-muted-foreground max-w-xl">
                  {profile?.bio || 'Verified technical specialist on SkillHire.'}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground pt-1">
                  {user.location && (
                    <span className="flex items-center gap-1"><MapPin size={13} /> {user.location}</span>
                  )}
                  <span className="flex items-center gap-1 text-amber-500 font-semibold">
                    <Star size={13} className="fill-amber-500" /> {(profile?.overallRating || 0).toFixed(1)} / 5
                  </span>
                  <span>{profile?.totalJobsCompleted || 0} completed jobs</span>
                  <span>{profile?.reliabilityScore || 0}% reliability</span>
                  {profile?.yearsExperience > 0 && <span>{profile.yearsExperience} yrs exp</span>}
                  {profile?.languages?.length > 0 && <span>{profile.languages.join(', ')}</span>}
                  {profile?.resumeUrl && (
                    <a href={profile.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
                      Download CV
                    </a>
                  )}
                  {ghLink && (
                    <a href={ghLink} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                      <Github size={13} /> GitHub
                    </a>
                  )}
                  {liLink && (
                    <a href={liLink} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                      <Linkedin size={13} /> LinkedIn
                    </a>
                  )}
                </div>
              </div>
            </div>

            {isEmployer && (
              <div className="flex flex-col gap-2 w-full md:w-auto shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    navigate(`/employer/chat?with=${user._id}&name=${encodeURIComponent(user.name)}&role=worker`)
                  }
                  className="gap-1.5"
                >
                  <MessageSquare size={14} /> Message Specialist
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Evidence-Backed Screening Summary Card */}
        {screeningSummary && (
          <Card className="bg-secondary/30 border-border">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Sparkles size={13} /> Screening Summary
                </p>
                <p className="text-sm font-medium">{screeningSummary.headline}</p>
                {screeningSummary.topVerifiedSkills?.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Top verified: {screeningSummary.topVerifiedSkills.join(', ')}
                  </p>
                )}
              </div>
              <div className="text-xs text-muted-foreground sm:text-right shrink-0">
                <p>Availability: <strong className="text-foreground capitalize">{screeningSummary.availability}</strong></p>
                <p>{screeningSummary.weeklyHoursAvailable}h/wk · {screeningSummary.timezone}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Direct Employer Invite-to-Job Panel */}
        {isEmployer && (
          <Card className="border-primary/30 bg-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Briefcase size={16} className="text-primary" />
                Invite {user.name} to an Open Job
              </CardTitle>
              <CardDescription>Send a direct job invitation notification for an active listing.</CardDescription>
            </CardHeader>
            <CardContent>
              {openJobs.length === 0 ? (
                <div className="text-xs text-muted-foreground flex items-center justify-between">
                  <span>You have no open jobs right now.</span>
                  <Link to="/employer/post-job"><Button size="sm" variant="outline">Post a Job</Button></Link>
                </div>
              ) : (
                <form onSubmit={handleSendInvite} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                  <div className="flex-1 space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Open Job</label>
                    <select
                      value={selectedJobId}
                      onChange={(e) => setSelectedJobId(e.target.value)}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                    >
                      {openJobs.map((j) => (
                        <option key={j._id} value={j._id}>
                          {j.title} (₹{Number(j.budget || 0).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex-1 space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">Optional Note</label>
                    <input
                      type="text"
                      value={inviteNote}
                      onChange={(e) => setInviteNote(e.target.value)}
                      placeholder="Short note about scope or timeline..."
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                    />
                  </div>
                  <Button type="submit" size="sm" disabled={inviting} className="h-9 gap-1.5">
                    <Send size={13} />
                    {inviting ? 'Sending...' : 'Send Invite'}
                  </Button>
                </form>
              )}

              <form onSubmit={handleScheduleInterview} className="mt-4 pt-4 border-t border-border flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div className="flex-1 space-y-1">
                  <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                    <Calendar size={12} /> Book 30-min Screening Call (.ics)
                  </label>
                  <input
                    type="datetime-local"
                    value={interviewDate}
                    onChange={(e) => setInterviewDate(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                  />
                </div>
                <div className="flex-1 space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">Meeting Link (optional)</label>
                  <input
                    type="url"
                    value={interviewLink}
                    onChange={(e) => setInterviewLink(e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm"
                  />
                </div>
                <Button type="submit" size="sm" variant="outline" disabled={scheduling} className="h-9 gap-1.5">
                  <Calendar size={13} />
                  {scheduling ? 'Booking...' : 'Schedule'}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Verified Skills */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Award size={18} className="text-primary" /> Verified Skills ({skills.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {skills.length === 0 ? (
              <p className="text-sm text-muted-foreground">No skills listed yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {skills.map((ws) => (
                  <div key={ws._id} className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border bg-secondary/30 text-xs">
                    <span className="font-semibold text-foreground">{ws.skillId?.name || 'Skill'}</span>
                    <Badge variant="outline" className="capitalize text-[10px]">{ws.proficiencyLevel}</Badge>
                    <Badge variant={ws.verificationStatus !== 'unverified' ? 'success' : 'secondary'} className="capitalize text-[10px]">
                      {ws.verificationStatus !== 'unverified' && <CheckCircle2 size={10} className="mr-1" />}
                      {ws.verificationStatus.replace('-', ' ')}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Proof of Work & Portfolio */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Verified Proof of Work ({proofOfWork.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {proofOfWork.length === 0 ? (
                <p className="text-sm text-muted-foreground">No completed platform Proof of Work yet.</p>
              ) : (
                proofOfWork.map((pow) => (
                  <div key={pow._id} className="p-3 rounded-lg border border-border bg-secondary/20 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-foreground">{pow.title}</span>
                      {pow.clientRating > 0 && <span className="font-mono font-bold text-amber-500">{Number(pow.clientRating).toFixed(1)}/5</span>}
                    </div>
                    <p className="text-muted-foreground">{pow.description}</p>
                    {safeUrl(pow.githubLink) && (
                      <a href={safeUrl(pow.githubLink)} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                        <ExternalLink size={11} /> Repository
                      </a>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {certificates.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Award size={18} className="text-emerald-500" /> Verified Certificates ({certificates.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {certificates.map((cert) => (
                  <Link
                    key={cert.certificateId}
                    to={`/verify/${cert.certificateId}`}
                    className="inline-flex items-center gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/5 px-3 py-1.5 text-xs hover:bg-emerald-500/10 transition-colors"
                  >
                    <span className="font-semibold text-foreground">{cert.skillName}</span>
                    <span className="font-mono text-emerald-700 dark:text-emerald-400">{cert.scorePercentage}%</span>
                    <ExternalLink size={11} className="text-muted-foreground" />
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Code size={18} className="text-primary" /> Portfolio Projects ({portfolioProjects.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {portfolioProjects.length === 0 ? (
                <p className="text-sm text-muted-foreground">No portfolio projects published yet.</p>
              ) : (
                portfolioProjects.map((proj) => (
                  <div key={proj._id} className="p-3 rounded-lg border border-border bg-secondary/20 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-foreground">{proj.title}</span>
                      <Badge variant="outline" className="text-[10px]">{proj.category}</Badge>
                    </div>
                    {proj.description && <p className="text-muted-foreground">{proj.description}</p>}
                    <div className="flex gap-3">
                      {safeUrl(proj.githubUrl) && (
                        <a href={safeUrl(proj.githubUrl)} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                          <Github size={11} /> Code
                        </a>
                      )}
                      {safeUrl(proj.liveUrl) && (
                        <a href={safeUrl(proj.liveUrl)} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                          <ExternalLink size={11} /> Live
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Endorsements & Revealed Client Reviews */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Revealed Client Reviews ({revealedFeedbacks.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {revealedFeedbacks.length === 0 ? (
                <p className="text-sm text-muted-foreground">No revealed client reviews yet.</p>
              ) : (
                revealedFeedbacks.map((fb) => (
                  <div key={fb._id} className="p-3 rounded-lg border border-border bg-secondary/20 space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{fb.jobId?.title || 'Completed Contract'}</span>
                      <span className="font-mono font-bold text-amber-500">{fb.overallRating}/5</span>
                    </div>
                    {fb.writtenFeedback && <p className="text-muted-foreground italic">"{fb.writtenFeedback}"</p>}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ThumbsUp size={16} className="text-primary" /> Endorsements ({endorsements.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {endorsements.length === 0 ? (
                <p className="text-sm text-muted-foreground">No peer/client endorsements yet.</p>
              ) : (
                endorsements.map((end) => (
                  <div key={end._id} className="p-2.5 rounded-lg border border-border text-xs space-y-0.5">
                    <div className="font-semibold">
                      {end.skillId?.name || 'Technical Skill'} · endorsed by {end.endorsedBy?.name || 'Client'}
                    </div>
                    {end.comment && <p className="text-muted-foreground">"{end.comment}"</p>}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <ProfileCredentialsEditor profile={profile} readOnly />
      </main>
    </div>
  );
}
