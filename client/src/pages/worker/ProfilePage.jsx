import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { workerAPI, endorsementAPI, uploadAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { User, MapPin, Mail, Phone, Globe, Github, Linkedin, Star, Award, CheckCircle, Shield, Edit3, Save, Download, ThumbsUp, Camera, FileText, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import GithubSyncCard from '@/components/profile/GithubSyncCard';
import ProfileCredentialsEditor from '@/components/profile/ProfileCredentialsEditor';

export default function WorkerProfilePage() {
  const { user, profile: authProfile, updateUser, updateProfile } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [endorsements, setEndorsements] = useState([]);
  const [uploadingField, setUploadingField] = useState('');
  const [form, setForm] = useState({
    name: '', bio: '', headline: '', phone: '', location: '',
    hourlyRate: '', yearsExperience: '', languages: '', websiteUrl: '',
    avatar: '', bannerUrl: '', resumeUrl: '', resumeName: '',
    availability: 'available', preferredWorkType: 'remote', preferredHours: '',
    githubUrl: '', linkedinUrl: '',
    showEmail: false, showPhone: false, showLocation: true,
  });

  const handleAssetUpload = async (field, file) => {
    if (!file) return;
    setUploadingField(field);
    try {
      const res = await uploadAPI.uploadFile(file);
      const uploaded = res.data?.data?.file;
      if (!uploaded?.url) throw new Error('Upload failed');
      if (field === 'resume') {
        setForm((prev) => ({ ...prev, resumeUrl: uploaded.url, resumeName: uploaded.originalName || file.name }));
        await workerAPI.updateProfile({ resumeUrl: uploaded.url, resumeName: uploaded.originalName || file.name });
        toast.success('Resume uploaded!');
      } else {
        setForm((prev) => ({ ...prev, [field]: uploaded.url }));
        const updateRes = await workerAPI.updateProfile({ [field]: uploaded.url });
        if (field === 'avatar' && updateRes.data?.data?.user) {
          updateUser(updateRes.data.data.user);
        }
        toast.success(field === 'avatar' ? 'Profile picture updated!' : 'Cover banner updated!');
      }
      fetchProfile();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingField('');
    }
  };

  useEffect(() => {
    fetchProfile();
    if (user?._id) fetchEndorsements();
  }, []);

  const fetchEndorsements = async () => {
    try {
      const res = await endorsementAPI.getWorkerEndorsements(user._id);
      setEndorsements(res.data.data.endorsements || []);
    } catch (error) {
      console.error('Error fetching endorsements:', error);
    }
  };

  const escapeHtml = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const exportAsPDF = () => {
    const printWindow = window.open('', '_blank');
    const data = profileData;
    if (!data || !printWindow) return;

    const skills = data.skills?.map(s =>
      `<tr><td style="padding:6px 12px;border-bottom:1px solid #333;">${escapeHtml(s.skillId?.name || 'Skill')}</td><td style="padding:6px 12px;border-bottom:1px solid #333;text-transform:capitalize;">${escapeHtml(s.proficiencyLevel)}</td><td style="padding:6px 12px;border-bottom:1px solid #333;text-transform:capitalize;">${escapeHtml(s.verificationStatus)}</td></tr>`
    ).join('') || '<tr><td colspan="3" style="padding:12px;text-align:center;">No skills added</td></tr>';

    printWindow.document.write(`
      <html><head><title>${escapeHtml(data.user?.name || 'Worker')} - SkillHire Profile</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #e2e8f0; background: #0e1225; }
        h1 { color: #7c5cfc; margin-bottom: 4px; } h2 { color: #7c5cfc; border-bottom: 2px solid #7c5cfc; padding-bottom: 8px; margin-top: 32px; }
        .badge { display: inline-block; padding: 2px 10px; border-radius: 12px; font-size: 12px; background: #7c5cfc22; color: #7c5cfc; border: 1px solid #7c5cfc44; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; } th { background: #1e293b; padding: 8px 12px; text-align: left; font-size: 13px; }
        .metric { display: inline-block; width: 30%; text-align: center; padding: 12px; margin: 4px; background: #1e293b; border-radius: 8px; }
        .metric-value { font-size: 24px; font-weight: bold; color: #7c5cfc; } .metric-label { font-size: 12px; color: #94a3b8; }
        @media print { body { background: white; color: #1e293b; } .metric { background: #f1f5f9; } th { background: #e2e8f0; } .badge { background: #ede9fe; color: #7c5cfc; } }
      </style></head><body>
      <h1>${escapeHtml(data.user?.name || 'Worker')}</h1>
      <p style="color:#94a3b8;margin-top:4px;">${escapeHtml(data.user?.email || '')} ${data.user?.location ? '• ' + escapeHtml(data.user.location) : ''}</p>
      ${data.profile?.bio ? `<p style="margin-top:12px;line-height:1.6;">${escapeHtml(data.profile.bio)}</p>` : ''}
      <h2>Performance Metrics</h2>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <div class="metric"><div class="metric-value">${data.profile?.overallRating?.toFixed(1) || '0.0'}</div><div class="metric-label">Rating</div></div>
        <div class="metric"><div class="metric-value">${data.profile?.totalJobsCompleted || 0}</div><div class="metric-label">Jobs Done</div></div>
        <div class="metric"><div class="metric-value">${data.profile?.reliabilityScore || 0}%</div><div class="metric-label">Reliability</div></div>
      </div>
      <h2>Skills</h2>
      <table><thead><tr><th>Skill</th><th>Level</th><th>Verification</th></tr></thead><tbody>${skills}</tbody></table>
      <div style="margin-top:40px;padding-top:16px;border-top:1px solid #333;color:#64748b;font-size:12px;text-align:center;">Generated from SkillHire • ${new Date().toLocaleDateString()}</div>
      </body></html>
    `);
    printWindow.document.close();
    setTimeout(() => { printWindow.print(); }, 300);
  };

  const fetchProfile = async () => {
    try {
      const res = await workerAPI.getProfile();
      const data = res.data.data;
      setProfileData(data);
      setForm({
        name: data.user?.name || '',
        bio: data.profile?.bio || '',
        headline: data.profile?.headline || '',
        phone: data.user?.phone || '',
        location: data.user?.location || '',
        hourlyRate: data.profile?.hourlyRate || '',
        yearsExperience: data.profile?.yearsExperience || '',
        languages: Array.isArray(data.profile?.languages) ? data.profile.languages.join(', ') : '',
        websiteUrl: data.profile?.websiteUrl || '',
        avatar: data.user?.avatar || '',
        bannerUrl: data.profile?.bannerUrl || '',
        resumeUrl: data.profile?.resumeUrl || '',
        resumeName: data.profile?.resumeName || '',
        availability: data.profile?.availability || 'available',
        preferredWorkType: data.profile?.preferredWorkType || 'remote',
        preferredHours: data.profile?.preferredHours || '',
        githubUrl: data.profile?.githubUrl || '',
        linkedinUrl: data.profile?.linkedinUrl || '',
        showEmail: data.profile?.showEmail || false,
        showPhone: data.profile?.showPhone || false,
        showLocation: data.profile?.showLocation ?? true,
      });
    } catch (error) {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await workerAPI.updateProfile({
        name: form.name, bio: form.bio, headline: form.headline, phone: form.phone, location: form.location,
        hourlyRate: Number(form.hourlyRate) || 0,
        yearsExperience: Number(form.yearsExperience) || 0,
        languages: form.languages ? form.languages.split(',').map((l) => l.trim()).filter(Boolean) : [],
        websiteUrl: form.websiteUrl,
        availability: form.availability, preferredWorkType: form.preferredWorkType,
        preferredHours: form.preferredHours, githubUrl: form.githubUrl, linkedinUrl: form.linkedinUrl,
      });
      await workerAPI.updatePrivacy({
        showEmail: form.showEmail, showPhone: form.showPhone, showLocation: form.showLocation,
      });
      if (res.data?.data?.user) {
        updateUser(res.data.data.user);
      }
      if (res.data?.data?.profile) {
        updateProfile(res.data.data.profile);
      }
      toast.success('Profile updated successfully!');
      setEditing(false);
      fetchProfile();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Update failed');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const p = profileData?.profile || {};
  const skills = profileData?.skills || [];
  const proofOfWork = profileData?.proofOfWork || [];

  return (
    <div className="space-y-6">
      {/* Header Banner with Cover Photo & Avatar Upload */}
      <Card className="border-border bg-card overflow-hidden">
        <div
          className="h-32 sm:h-40 w-full bg-gradient-to-r from-primary/20 via-orange-200/40 to-amber-100/50 dark:from-primary/30 dark:via-orange-950/40 dark:to-background relative bg-cover bg-center"
          style={p.bannerUrl ? { backgroundImage: `url(${p.bannerUrl})` } : undefined}
        >
          <label className="absolute right-3 bottom-3 cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-background/90 border border-border text-xs font-medium hover:bg-background shadow-sm">
            <Camera size={13} />
            {uploadingField === 'bannerUrl' ? 'Uploading...' : 'Change Cover'}
            <input
              type="file"
              accept=".png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                handleAssetUpload('bannerUrl', f);
              }}
            />
          </label>
        </div>
        <CardContent className="p-6 md:p-8 pt-0 -mt-12 relative">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="relative group shrink-0">
                <Avatar className="h-24 w-24 border-4 border-card shadow-md bg-card">
                  {profileData?.user?.avatar || user?.avatar ? (
                    <AvatarImage src={profileData?.user?.avatar || user?.avatar} alt={user?.name} className="object-cover" />
                  ) : null}
                  <AvatarFallback className="text-2xl font-bold">{user?.name?.charAt(0)?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <label
                  title="Upload profile picture"
                  className="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center cursor-pointer shadow border-2 border-card hover:opacity-90"
                >
                  <Camera size={14} />
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      handleAssetUpload('avatar', f);
                    }}
                  />
                </label>
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold">{user?.name}</h1>
                  {p.hourlyRate > 0 && (
                    <Badge variant="secondary" className="text-xs font-semibold">₹{Number(p.hourlyRate).toLocaleString()}/hr</Badge>
                  )}
                  <Badge variant="outline" className="text-xs border-primary/40 text-primary">Verified Profile</Badge>
                </div>
                {p.headline && <p className="text-sm font-medium text-foreground mt-0.5">{p.headline}</p>}
                <p className="text-sm text-muted-foreground mt-1 max-w-lg">{p.bio || 'No bio added yet.'}</p>
                <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><MapPin size={14} /> {user?.location || 'Remote'}</span>
                  <Badge variant={p.availability === 'available' ? 'success' : 'secondary'} className="capitalize">
                    {p.availability}
                  </Badge>
                  {p.yearsExperience > 0 && <span>{p.yearsExperience} yrs exp</span>}
                  <span className="capitalize">{p.preferredWorkType} work</span>
                  {p.resumeUrl && (
                    <a href={p.resumeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline font-medium">
                      <FileText size={13} /> {p.resumeName || 'View Resume'}
                    </a>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-border bg-card text-xs font-medium hover:bg-secondary">
                <Upload size={14} />
                {uploadingField === 'resume' ? 'Uploading...' : (p.resumeUrl ? 'Update CV' : 'Upload CV')}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    handleAssetUpload('resume', f);
                  }}
                />
              </label>
              <Button onClick={() => setEditing(!editing)} variant={editing ? 'secondary' : 'default'}>
                {editing ? 'Cancel' : <><Edit3 size={16} className="mr-2" /> Edit Profile</>}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {editing ? (
        /* Edit Form */
        <Card>
          <CardHeader>
            <CardTitle>Edit Resume-Free Profile</CardTitle>
            <CardDescription>Update your skills details, contact, and preferences</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Mumbai, India or Remote" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 9876543210" />
                </div>
                <div className="space-y-2">
                  <Label>Preferred Weekly Hours</Label>
                  <Input value={form.preferredHours} onChange={(e) => setForm({ ...form, preferredHours: e.target.value })} placeholder="e.g. 20-30 hrs/week" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Professional Headline</Label>
                <Input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="e.g. Full-Stack React & Node.js Engineer" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Hourly Rate (₹/hr)</Label>
                  <Input type="number" min="0" value={form.hourlyRate} onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })} placeholder="e.g. 800" />
                </div>
                <div className="space-y-2">
                  <Label>Years of Experience</Label>
                  <Input type="number" min="0" max="60" value={form.yearsExperience} onChange={(e) => setForm({ ...form, yearsExperience: e.target.value })} placeholder="e.g. 3" />
                </div>
                <div className="space-y-2">
                  <Label>Languages (comma-separated)</Label>
                  <Input value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} placeholder="English, Hindi" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Personal Website / Portfolio URL</Label>
                <Input value={form.websiteUrl} onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })} placeholder="https://yourportfolio.dev" />
              </div>

              <div className="space-y-2">
                <Label>Bio / Summary</Label>
                <Input value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Tell employers about your tech strengths..." />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Availability</Label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                    value={form.availability}
                    onChange={(e) => setForm({ ...form, availability: e.target.value })}
                  >
                    <option value="available">Available</option>
                    <option value="busy">Busy</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Preferred Work Type</Label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                    value={form.preferredWorkType}
                    onChange={(e) => setForm({ ...form, preferredWorkType: e.target.value })}
                  >
                    <option value="remote">Remote</option>
                    <option value="onsite">Onsite</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>GitHub URL</Label>
                  <Input value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })} placeholder="https://github.com/username" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>LinkedIn URL</Label>
                <Input value={form.linkedinUrl} onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })} placeholder="https://linkedin.com/in/username" />
              </div>

              <div className="p-4 rounded-lg bg-secondary/30 border border-border/50 space-y-2">
                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Privacy Settings</Label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.showEmail}
                      onChange={(e) => setForm({ ...form, showEmail: e.target.checked })}
                      className="rounded border-border text-primary focus:ring-primary"
                    />
                    <span>Show Email publicly</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.showPhone}
                      onChange={(e) => setForm({ ...form, showPhone: e.target.checked })}
                      className="rounded border-border text-primary focus:ring-primary"
                    />
                    <span>Show Phone publicly</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.showLocation}
                      onChange={(e) => setForm({ ...form, showLocation: e.target.checked })}
                      className="rounded border-border text-primary focus:ring-primary"
                    />
                    <span>Show Location publicly</span>
                  </label>
                </div>
              </div>

              <Button type="submit" className="mt-4"><Save size={16} className="mr-2" /> Save Changes</Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        /* View Mode */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left Column: Stats & Performance */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Star className="text-amber-400" size={18} /> Performance Score
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-sm">Overall Rating</span>
                  <span className="font-mono font-bold text-xl text-amber-600 dark:text-amber-400">{p.overallRating?.toFixed(1) || '0.0'} / 5</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-sm">Jobs Completed</span>
                  <span className="font-semibold">{p.totalJobsCompleted || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-sm">Completion Rate</span>
                  <span className="font-semibold">{p.completionRate || 0}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-sm">On-Time Delivery</span>
                  <span className="font-semibold">{p.onTimeRate || 0}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-sm">Reliability Score</span>
                  <span className="font-semibold text-primary">{p.reliabilityScore || 0}%</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Shield size={18} className="text-primary" /> Verified Skill Metrics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { label: 'Technical Ability', score: p.technicalScore },
                  { label: 'Quality of Work', score: p.qualityScore },
                  { label: 'Communication', score: p.communicationScore },
                  { label: 'Timeliness', score: p.timelinessScore },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span>{item.label}</span>
                      <span>{item.score?.toFixed(1) || '0.0'} / 5.0</span>
                    </div>
                    <Progress value={((item.score || 0) / 5) * 100} className="h-1.5" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Skills & Proof of Work */}
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Award size={18} className="text-primary" /> Verified Skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                {skills.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {skills.map((s) => (
                      <div key={s._id} className="p-3 rounded-lg bg-secondary/40 border border-border flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{s.skillId?.name}</p>
                          <p className="text-xs text-muted-foreground capitalize">{s.proficiencyLevel}</p>
                        </div>
                        <Badge variant={s.verificationStatus !== 'unverified' ? 'success' : 'outline'} className="capitalize text-xs">
                          {s.verificationStatus !== 'unverified' && <CheckCircle size={10} className="mr-1" />}
                          {s.verificationStatus.replace('-', ' ')}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">No skills added yet.</p>
                )}
              </CardContent>
            </Card>

            {/* GitHub Deep-Sync & Verifiable Proof of Work */}
            <GithubSyncCard
              githubStats={p?.githubStats || authProfile?.githubStats}
              onSynced={fetchProfile}
            />

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Proof of Work (Portfolio Alternative)</CardTitle>
                <CardDescription>Verified deliverables and employer reviews</CardDescription>
              </CardHeader>
              <CardContent>
                {proofOfWork.length > 0 ? (
                  <div className="space-y-4">
                    {proofOfWork.map((pow) => (
                      <div key={pow._id} className="p-4 rounded-lg bg-secondary/30 border border-border space-y-2">
                        <div className="flex justify-between items-start">
                          <h4 className="font-semibold">{pow.title}</h4>
                          <span className="font-mono text-amber-600 dark:text-amber-400 font-bold text-sm">{pow.clientRating} / 5</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{pow.description}</p>
                        {pow.clientFeedback && (
                          <div className="p-2 rounded bg-background/50 border border-border/50 text-xs italic">
                            "{pow.clientFeedback}"
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">No proof of work logged yet.</p>
                )}
              </CardContent>
            </Card>

            {/* Skill Endorsements Section */}
            <Card className="bg-card/50 border border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <ThumbsUp size={16} className="text-primary" /> Skill Endorsements
                  <Badge variant="outline" className="ml-auto">{endorsements.reduce((s, e) => s + e.count, 0)} total</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {endorsements.length > 0 ? (
                  <div className="space-y-4">
                    {endorsements.map((group, i) => (
                      <div key={i} className="p-3 rounded-lg bg-secondary/30 border border-border/50">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{group.skill?.name}</span>
                            <Badge variant="outline" className="text-[10px]">{group.skill?.category}</Badge>
                          </div>
                          <Badge className="bg-primary/10 text-primary border-primary/30 text-xs">
                            {group.count} endorsement{group.count > 1 ? 's' : ''}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {group.endorsements.map((e, j) => (
                            <div key={j} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Avatar className="h-5 w-5">
                                <AvatarFallback className="text-[9px]">{e.endorser?.name?.charAt(0)}</AvatarFallback>
                              </Avatar>
                              <span>{e.endorser?.name}</span>
                              {e.comment && <span className="italic">: "{e.comment}"</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">No endorsements yet. Endorsements from employers and peers will appear here.</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Experience, Education & Certifications */}
          <div className="md:col-span-3">
            <ProfileCredentialsEditor profile={p} onUpdated={fetchProfile} />
          </div>

          {/* Export PDF Button */}
          <div className="md:col-span-3 flex justify-center mt-2">
            <Button variant="outline" onClick={exportAsPDF} className="gap-2">
              <Download size={16} /> Export Profile as PDF
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
