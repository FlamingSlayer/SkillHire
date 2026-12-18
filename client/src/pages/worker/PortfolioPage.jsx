import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  FolderOpen, Plus, ExternalLink, Github, Pencil, Trash2, X, Globe, Code
} from 'lucide-react';
import { portfolioAPI, uploadAPI } from '@/services/api';
import { safeUrl } from '@/lib/utils';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import toast from 'react-hot-toast';

const CATEGORIES = [
  { value: 'web-app', label: 'Web App' },
  { value: 'mobile-app', label: 'Mobile App' },
  { value: 'api', label: 'API / Backend' },
  { value: 'ui-ux', label: 'UI/UX Design' },
  { value: 'data-science', label: 'Data Science' },
  { value: 'devops', label: 'DevOps' },
  { value: 'other', label: 'Other' },
];

export default function PortfolioPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', problem: '', solution: '', outcome: '', category: 'web-app', technologies: '',
    githubUrl: '', liveUrl: '', highlights: '', screenshots: [],
  });

  const handleScreenshotUpload = async (file) => {
    if (!file) return;
    setUploadingThumb(true);
    try {
      const res = await uploadAPI.uploadFile(file);
      const url = res.data?.data?.file?.url;
      if (url) {
        setForm((prev) => ({ ...prev, screenshots: [...(prev.screenshots || []), url].slice(0, 4) }));
        toast.success('Screenshot uploaded!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingThumb(false);
    }
  };

  useEffect(() => { fetchProjects(); }, []);

  const fetchProjects = async () => {
    try {
      const res = await portfolioAPI.getMyProjects();
      setProjects(res.data.data.projects || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Title is required'); return; }

    const payload = {
      ...form,
      technologies: form.technologies.split(',').map((t) => t.trim()).filter(Boolean),
      highlights: form.highlights.split('\n').filter(Boolean),
    };

    try {
      if (editing) {
        await portfolioAPI.update(editing, payload);
        toast.success('Project updated');
      } else {
        await portfolioAPI.create(payload);
        toast.success('Project added');
      }
      resetForm();
      fetchProjects();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error saving project');
    }
  };

  const handleDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      await portfolioAPI.delete(confirmDeleteId);
      toast.success('Project deleted');
      setConfirmDeleteId(null);
      fetchProjects();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const editProject = (project) => {
    setEditing(project._id);
    setForm({
      title: project.title,
      description: project.description || '',
      problem: project.problem || '',
      solution: project.solution || '',
      outcome: project.outcome || '',
      category: project.category,
      technologies: (project.technologies || []).join(', '),
      githubUrl: project.githubUrl || '',
      liveUrl: project.liveUrl || '',
      highlights: (project.highlights || []).join('\n'),
      screenshots: Array.isArray(project.screenshots) ? project.screenshots : [],
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm({ title: '', description: '', problem: '', solution: '', outcome: '', category: 'web-app', technologies: '', githubUrl: '', liveUrl: '', highlights: '', screenshots: [] });
  };

  const getCategoryColor = (cat) => {
    const colors = {
      'web-app': 'bg-blue-500/10 text-blue-400 border-blue-500/30',
      'mobile-app': 'bg-green-500/10 text-green-400 border-green-500/30',
      'api': 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      'ui-ux': 'bg-pink-500/10 text-pink-400 border-pink-500/30',
      'data-science': 'bg-secondary text-foreground border-border',
      'devops': 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
      'other': 'bg-secondary text-muted-foreground',
    };
    return colors[cat] || colors['other'];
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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FolderOpen size={24} className="text-primary" />
          <h1 className="text-2xl font-bold">Portfolio</h1>
          <Badge variant="outline">{projects.length} projects</Badge>
        </div>
        <Button onClick={() => { resetForm(); setShowForm(true); }}>
          <Plus size={16} className="mr-2" /> Add Project
        </Button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <Card className="border-primary/30">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{editing ? 'Edit Project' : 'Add New Project'}</CardTitle>
              <Button variant="ghost" size="icon" onClick={resetForm}><X size={18} /></Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">Project Title *</label>
                  <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="My Awesome Project" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm">
                    {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Description</label>
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3} className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm resize-none"
                  placeholder="What does this project do?" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Case Study: Problem</label>
                  <textarea value={form.problem} onChange={(e) => setForm({ ...form, problem: e.target.value })}
                    rows={2} className="w-full px-3 py-2 rounded-md border border-input bg-background text-xs resize-none"
                    placeholder="What challenge did you solve?" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Case Study: Solution</label>
                  <textarea value={form.solution} onChange={(e) => setForm({ ...form, solution: e.target.value })}
                    rows={2} className="w-full px-3 py-2 rounded-md border border-input bg-background text-xs resize-none"
                    placeholder="How did you build it?" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Case Study: Outcome</label>
                  <textarea value={form.outcome} onChange={(e) => setForm({ ...form, outcome: e.target.value })}
                    rows={2} className="w-full px-3 py-2 rounded-md border border-input bg-background text-xs resize-none"
                    placeholder="Measurable result or impact" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Technologies (comma-separated)</label>
                <Input value={form.technologies} onChange={(e) => setForm({ ...form, technologies: e.target.value })}
                  placeholder="React, Node.js, MongoDB" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">GitHub URL</label>
                  <Input value={form.githubUrl} onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                    placeholder="https://github.com/..." />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Live URL</label>
                  <Input value={form.liveUrl} onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                    placeholder="https://myproject.com" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Project Screenshot / Thumbnail (optional)</label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-background text-xs font-medium hover:bg-secondary">
                    <Plus size={13} />
                    {uploadingThumb ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        handleScreenshotUpload(f);
                      }}
                    />
                  </label>
                  {(form.screenshots || []).map((src, i) => (
                    <div key={i} className="relative h-12 w-16 rounded overflow-hidden border border-border">
                      <img src={src} alt="preview" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, screenshots: prev.screenshots.filter((_, idx) => idx !== i) }))}
                        className="absolute top-0 right-0 bg-black/70 text-white p-0.5"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Key Highlights (one per line)</label>
                <textarea value={form.highlights} onChange={(e) => setForm({ ...form, highlights: e.target.value })}
                  rows={3} className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm resize-none"
                  placeholder="Built a REST API with 20+ endpoints&#10;Integrated payment gateway&#10;99.9% uptime" />
              </div>
              <div className="flex gap-3">
                <Button type="submit">{editing ? 'Update Project' : 'Add Project'}</Button>
                <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <FolderOpen size={48} className="mb-4 opacity-30" />
            <p className="font-medium">No projects yet</p>
            <p className="text-sm mt-1">Showcase your work to stand out from other workers</p>
            <Button className="mt-4" onClick={() => setShowForm(true)}>
              <Plus size={16} className="mr-2" /> Add Your First Project
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((project) => (
            <Card key={project._id} className="group hover:border-primary/30 transition-all duration-300 overflow-hidden">
              {project.screenshots?.[0] && (
                <img src={project.screenshots[0]} alt={project.title} className="h-40 w-full object-cover border-b border-border" />
              )}
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Code size={16} className="text-primary" />
                      <h3 className="font-semibold">{project.title}</h3>
                    </div>
                    <Badge className={`text-xs ${getCategoryColor(project.category)}`}>
                      {CATEGORIES.find((c) => c.value === project.category)?.label || project.category}
                    </Badge>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => editProject(project)}>
                      <Pencil size={14} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setConfirmDeleteId(project._id)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>

                {project.description && (
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{project.description}</p>
                )}
                {(project.problem || project.solution || project.outcome) && (
                  <div className="mb-3 p-2.5 rounded bg-secondary/30 border border-border/60 text-xs space-y-1">
                    {project.problem && <p><strong>Problem:</strong> {project.problem}</p>}
                    {project.solution && <p><strong>Solution:</strong> {project.solution}</p>}
                    {project.outcome && <p><strong>Outcome:</strong> {project.outcome}</p>}
                  </div>
                )}

                {project.technologies?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {project.technologies.map((tech, i) => (
                      <Badge key={i} variant="outline" className="text-xs py-0">{tech}</Badge>
                    ))}
                  </div>
                )}

                {project.highlights?.length > 0 && (
                  <ul className="text-xs text-muted-foreground space-y-1 mb-3">
                    {project.highlights.slice(0, 3).map((h, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-primary mt-0.5">•</span> {h}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="flex gap-2 pt-2 border-t border-border/50">
                  {safeUrl(project.githubUrl) && (
                    <a href={safeUrl(project.githubUrl)} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                      <Github size={14} /> GitHub
                    </a>
                  )}
                  {safeUrl(project.liveUrl) && (
                    <a href={safeUrl(project.liveUrl)} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                      <Globe size={14} /> Live Demo
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!confirmDeleteId}
        onOpenChange={(open) => { if (!open) setConfirmDeleteId(null); }}
        title="Delete portfolio project?"
        description="This removes the project entry from your profile."
        confirmText="Delete Project"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  );
}
