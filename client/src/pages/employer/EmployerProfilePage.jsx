import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { employerAPI, uploadAPI } from '@/services/api';
import { safeUrl } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Building2, Globe, MapPin, Mail, Phone, Briefcase,
  CheckCircle, Star, Edit3, Save, ShieldCheck, Wallet, ArrowRight, Camera, ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function EmployerProfilePage() {
  const { user, updateUser } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [form, setForm] = useState({
    name: '',
    companyName: '',
    tagline: '',
    description: '',
    industry: '',
    website: '',
    companySize: '',
    location: '',
    headquarters: '',
    foundedYear: '',
    linkedinUrl: '',
    twitterUrl: '',
    benefits: '',
    logo: '',
    bannerUrl: '',
  });

  const handleAssetUpload = async (field, file) => {
    if (!file) return;
    setUploadingField(field);
    try {
      const res = await uploadAPI.uploadFile(file);
      const url = res.data?.data?.file?.url;
      if (!url) throw new Error('Upload failed');
      setForm((prev) => ({ ...prev, [field]: url }));
      const updateRes = await employerAPI.updateProfile({ [field]: url });
      if (field === 'logo' && updateRes.data?.data?.user) {
        updateUser(updateRes.data.data.user);
      }
      toast.success(field === 'logo' ? 'Company logo updated!' : 'Cover banner updated!');
      fetchProfile();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingField('');
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await employerAPI.getProfile();
      const data = res.data.data;
      setProfileData(data);
      setForm({
        name: data.user?.name || '',
        companyName: data.profile?.companyName || '',
        tagline: data.profile?.tagline || '',
        description: data.profile?.description || '',
        industry: data.profile?.industry || '',
        website: data.profile?.website || '',
        companySize: data.profile?.companySize || '',
        location: data.user?.location || '',
        headquarters: data.profile?.headquarters || '',
        foundedYear: data.profile?.foundedYear || '',
        linkedinUrl: data.profile?.linkedinUrl || '',
        twitterUrl: data.profile?.twitterUrl || '',
        benefits: Array.isArray(data.profile?.benefits) ? data.profile.benefits.join(', ') : '',
        logo: data.profile?.logo || data.user?.avatar || '',
        bannerUrl: data.profile?.bannerUrl || '',
      });
    } catch {
      toast.error('Failed to load employer profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await employerAPI.updateProfile({
        ...form,
        foundedYear: form.foundedYear ? Number(form.foundedYear) : null,
        benefits: form.benefits ? form.benefits.split(',').map((b) => b.trim()).filter(Boolean) : [],
      });
      if (res.data?.data?.user) {
        updateUser(res.data.data.user);
      }
      toast.success('Company profile updated successfully!');
      setEditing(false);
      fetchProfile();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update company profile');
    } finally {
      setSaving(false);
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
  const stats = profileData?.stats || {};
  const u = profileData?.user || user;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Profile Banner with Cover Photo & Logo Upload */}
      <Card className="border-border bg-card overflow-hidden">
        <div
          className="h-32 sm:h-40 w-full bg-gradient-to-r from-blue-600/20 via-primary/20 to-amber-100/50 dark:from-blue-950/50 dark:via-primary/20 dark:to-background relative bg-cover bg-center"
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
              <div className="relative shrink-0">
                <Avatar className="h-24 w-24 border-4 border-card shadow-md bg-card rounded-xl">
                  {p.logo || u?.avatar ? (
                    <AvatarImage src={p.logo || u?.avatar} alt={p.companyName || u?.name} className="object-cover" />
                  ) : null}
                  <AvatarFallback className="text-2xl bg-blue-500/10 text-blue-500 font-bold rounded-xl">
                    {(p.companyName || u?.name)?.charAt(0)?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <label
                  title="Upload company logo"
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
                      handleAssetUpload('logo', f);
                    }}
                  />
                </label>
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold">{p.companyName || u?.name}</h1>
                  <Badge variant="outline" className="text-xs border-blue-500/40 text-blue-500">
                    Verified Employer
                  </Badge>
                </div>
                {p.tagline && <p className="text-sm font-medium text-foreground mt-0.5">{p.tagline}</p>}
                <p className="text-sm text-muted-foreground mt-1 max-w-lg">
                  {p.description || 'No company bio provided yet.'}
                </p>
                <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground flex-wrap">
                  <span className="flex items-center gap-1">
                    <MapPin size={14} /> {p.headquarters || u?.location || 'Remote'}
                  </span>
                  {p.foundedYear && <span>Founded {p.foundedYear}</span>}
                  {p.industry && (
                    <span className="flex items-center gap-1">
                      <Building2 size={14} /> {p.industry}
                    </span>
                  )}
                  {safeUrl(p.website, { allowBareDomain: true }) && (
                    <a
                      href={safeUrl(p.website, { allowBareDomain: true })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-primary hover:underline"
                    >
                      <Globe size={14} /> {p.website}
                    </a>
                  )}
                  {u?._id && (
                    <a href={`/employers/${u._id}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                      <ExternalLink size={13} /> Public Page
                    </a>
                  )}
                </div>
                {Array.isArray(p.benefits) && p.benefits.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {p.benefits.map((b) => (
                      <Badge key={b} variant="secondary" className="text-[10px]">{b}</Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <Button onClick={() => setEditing(!editing)} variant={editing ? 'secondary' : 'default'}>
              {editing ? 'Cancel' : <><Edit3 size={16} className="mr-2" /> Edit Company Profile</>}
            </Button>
          </div>
        </CardContent>
      </Card>

      {editing ? (
        /* Edit Mode Form */
        <Card>
          <CardHeader>
            <CardTitle>Edit Company Profile</CardTitle>
            <CardDescription>Update your organization details visible to applicants and workers</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Company Name</Label>
                  <Input
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    placeholder="e.g. Acme Technologies"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Contact Person Name</Label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>About Company / Mission</Label>
                <textarea
                  className="w-full p-2.5 rounded-md border border-input bg-background/60 text-sm focus:ring-1 focus:ring-primary outline-none"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe your company culture, technology stack, and values..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Industry</Label>
                  <Input
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    placeholder="e.g. Fintech, SaaS, E-Commerce"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Company Size</Label>
                  <select
                    className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                    value={form.companySize}
                    onChange={(e) => setForm({ ...form, companySize: e.target.value })}
                  >
                    <option value="">Select size</option>
                    <option value="1-10">1-10 Employees (Startup)</option>
                    <option value="11-50">11-50 Employees</option>
                    <option value="51-200">51-200 Employees</option>
                    <option value="201-500">201-500 Employees</option>
                    <option value="500+">500+ Employees (Enterprise)</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Headquarters Location</Label>
                  <Input
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Bangalore, India"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Tagline</Label>
                <Input
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  placeholder="e.g. Building fast, secure fintech APIs for India"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Website URL</Label>
                  <Input
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                    placeholder="https://yourcompany.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Founded Year</Label>
                  <Input
                    type="number"
                    min="1800"
                    max="2100"
                    value={form.foundedYear}
                    onChange={(e) => setForm({ ...form, foundedYear: e.target.value })}
                    placeholder="e.g. 2022"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>LinkedIn URL</Label>
                  <Input
                    value={form.linkedinUrl}
                    onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                    placeholder="https://linkedin.com/company/..."
                  />
                </div>
                <div className="space-y-2">
                  <Label>X / Twitter URL</Label>
                  <Input
                    value={form.twitterUrl}
                    onChange={(e) => setForm({ ...form, twitterUrl: e.target.value })}
                    placeholder="https://x.com/..."
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Company Perks & Benefits (comma-separated)</Label>
                <Input
                  value={form.benefits}
                  onChange={(e) => setForm({ ...form, benefits: e.target.value })}
                  placeholder="Remote-First, Flexible Hours, Fast Payouts, Equity"
                />
              </div>

              <Button type="submit" disabled={saving} className="mt-4">
                <Save size={16} className="mr-2" />
                {saving ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        /* Profile Display Grid */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="space-y-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Briefcase size={16} className="text-blue-400" /> Platform Track Record
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Jobs Posted</span>
                <span className="font-bold text-foreground">{stats.jobsPosted || 0}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Completed Tasks</span>
                <span className="font-bold text-emerald-400">{stats.jobsCompleted || 0}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Employer Rating</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">{p.overallRating?.toFixed(1) || '5.0'} / 5.0</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Escrow Balance</span>
                <span className="font-bold text-primary">₹{(p.walletBalance ?? 0).toLocaleString()}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 size={16} className="text-primary" /> About Organization
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div>
                <span className="text-xs text-muted-foreground block mb-1">Company Description</span>
                <p className="text-foreground leading-relaxed">
                  {p.description || 'No description provided yet. Click "Edit Company Profile" above to share details about your team.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/50 text-xs">
                <div>
                  <span className="text-muted-foreground block mb-0.5">Industry Sector</span>
                  <span className="font-medium text-foreground">{p.industry || 'Tech & Software'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block mb-0.5">Company Size</span>
                  <span className="font-medium text-foreground">{p.companySize ? `${p.companySize} Employees` : 'Not specified'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block mb-0.5">Primary Contact</span>
                  <span className="font-medium text-foreground">{u?.name} ({u?.email})</span>
                </div>
                <div>
                  <span className="text-muted-foreground block mb-0.5">Official Website</span>
                  {safeUrl(p.website, { allowBareDomain: true }) ? (
                    <a
                      href={safeUrl(p.website, { allowBareDomain: true })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-primary hover:underline"
                    >
                      {p.website}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">Not provided</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
