import { useState } from 'react';
import { workerAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Briefcase, GraduationCap, Award, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfileCredentialsEditor({ profile, onUpdated, readOnly = false }) {
  const [expForm, setExpForm] = useState({ title: '', company: '', period: '', description: '' });
  const [eduForm, setEduForm] = useState({ degree: '', institution: '', year: '' });
  const [certForm, setCertForm] = useState({ name: '', issuer: '', year: '' });
  const [saving, setSaving] = useState('');

  const experience = Array.isArray(profile?.experience) ? profile.experience : [];
  const education = Array.isArray(profile?.education) ? profile.education : [];
  const certifications = Array.isArray(profile?.certifications) ? profile.certifications : [];

  const saveField = async (field, nextList, label) => {
    setSaving(field);
    try {
      await workerAPI.updateProfile({ [field]: nextList });
      toast.success(`${label} updated`);
      if (typeof onUpdated === 'function') onUpdated();
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to update ${label.toLowerCase()}`);
    } finally {
      setSaving('');
    }
  };

  if (readOnly && experience.length === 0 && education.length === 0 && certifications.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Experience */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Briefcase size={16} className="text-primary" /> Experience ({experience.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {experience.length === 0 ? (
            <p className="text-muted-foreground">No work experience added yet.</p>
          ) : (
            experience.map((item, idx) => (
              <div key={item._id || idx} className="p-2.5 rounded border border-border bg-secondary/20 flex justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{item.title}</p>
                  <p className="text-muted-foreground">{item.company}{item.period ? ` · ${item.period}` : ''}</p>
                  {item.description && <p className="mt-1 text-muted-foreground">{item.description}</p>}
                </div>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => saveField('experience', experience.filter((_, i) => i !== idx), 'Experience')}
                    className="text-muted-foreground hover:text-destructive shrink-0"
                    title="Remove"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))
          )}
          {!readOnly && (
            <form
              className="space-y-2 pt-2 border-t border-border"
              onSubmit={(e) => {
                e.preventDefault();
                if (!expForm.title.trim() || !expForm.company.trim()) return;
                saveField('experience', [...experience, expForm], 'Experience').then(() =>
                  setExpForm({ title: '', company: '', period: '', description: '' })
                );
              }}
            >
              <Input className="h-8 text-xs" placeholder="Role title *" value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} />
              <div className="grid grid-cols-2 gap-1.5">
                <Input className="h-8 text-xs" placeholder="Company *" value={expForm.company} onChange={(e) => setExpForm({ ...expForm, company: e.target.value })} />
                <Input className="h-8 text-xs" placeholder="2023 - Present" value={expForm.period} onChange={(e) => setExpForm({ ...expForm, period: e.target.value })} />
              </div>
              <Button type="submit" size="sm" variant="outline" className="w-full h-8 text-xs" disabled={saving === 'experience'}>
                <Plus size={12} className="mr-1" /> Add Experience
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Education */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <GraduationCap size={16} className="text-primary" /> Education ({education.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {education.length === 0 ? (
            <p className="text-muted-foreground">No education added yet.</p>
          ) : (
            education.map((item, idx) => (
              <div key={item._id || idx} className="p-2.5 rounded border border-border bg-secondary/20 flex justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{item.degree}</p>
                  <p className="text-muted-foreground">{item.institution}{item.year ? ` · ${item.year}` : ''}</p>
                </div>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => saveField('education', education.filter((_, i) => i !== idx), 'Education')}
                    className="text-muted-foreground hover:text-destructive shrink-0"
                    title="Remove"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))
          )}
          {!readOnly && (
            <form
              className="space-y-2 pt-2 border-t border-border"
              onSubmit={(e) => {
                e.preventDefault();
                if (!eduForm.degree.trim() || !eduForm.institution.trim()) return;
                saveField('education', [...education, eduForm], 'Education').then(() =>
                  setEduForm({ degree: '', institution: '', year: '' })
                );
              }}
            >
              <Input className="h-8 text-xs" placeholder="Degree (e.g. B.Tech CS) *" value={eduForm.degree} onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })} />
              <div className="grid grid-cols-2 gap-1.5">
                <Input className="h-8 text-xs" placeholder="Institution *" value={eduForm.institution} onChange={(e) => setEduForm({ ...eduForm, institution: e.target.value })} />
                <Input className="h-8 text-xs" placeholder="Year" value={eduForm.year} onChange={(e) => setEduForm({ ...eduForm, year: e.target.value })} />
              </div>
              <Button type="submit" size="sm" variant="outline" className="w-full h-8 text-xs" disabled={saving === 'education'}>
                <Plus size={12} className="mr-1" /> Add Education
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Certifications */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Award size={16} className="text-primary" /> Certifications ({certifications.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          {certifications.length === 0 ? (
            <p className="text-muted-foreground">No certifications added yet.</p>
          ) : (
            certifications.map((item, idx) => (
              <div key={item._id || idx} className="p-2.5 rounded border border-border bg-secondary/20 flex justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm">{item.name}</p>
                  <p className="text-muted-foreground">{item.issuer}{item.year ? ` · ${item.year}` : ''}</p>
                </div>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => saveField('certifications', certifications.filter((_, i) => i !== idx), 'Certifications')}
                    className="text-muted-foreground hover:text-destructive shrink-0"
                    title="Remove"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))
          )}
          {!readOnly && (
            <form
              className="space-y-2 pt-2 border-t border-border"
              onSubmit={(e) => {
                e.preventDefault();
                if (!certForm.name.trim()) return;
                saveField('certifications', [...certifications, certForm], 'Certifications').then(() =>
                  setCertForm({ name: '', issuer: '', year: '' })
                );
              }}
            >
              <Input className="h-8 text-xs" placeholder="Certificate name *" value={certForm.name} onChange={(e) => setCertForm({ ...certForm, name: e.target.value })} />
              <div className="grid grid-cols-2 gap-1.5">
                <Input className="h-8 text-xs" placeholder="Issuer (e.g. AWS)" value={certForm.issuer} onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })} />
                <Input className="h-8 text-xs" placeholder="Year" value={certForm.year} onChange={(e) => setCertForm({ ...certForm, year: e.target.value })} />
              </div>
              <Button type="submit" size="sm" variant="outline" className="w-full h-8 text-xs" disabled={saving === 'certifications'}>
                <Plus size={12} className="mr-1" /> Add Certification
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
