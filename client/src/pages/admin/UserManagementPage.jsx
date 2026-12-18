import { useState, useEffect } from 'react';
import { adminAPI, skillAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Ban, CheckCircle, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/common/ConfirmDialog';

export function AdminUserManagementPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmUser, setConfirmUser] = useState(null);
  const [updatingUser, setUpdatingUser] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await adminAPI.getUsers();
      setUsers(res.data.data.users || []);
    } catch (error) {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSuspend = async (userId, isActive) => {
    setUpdatingUser(true);
    try {
      if (isActive) {
        await adminAPI.suspendUser(userId);
        toast.success('User suspended');
      } else {
        await adminAPI.activateUser(userId);
        toast.success('User activated');
      }
      setConfirmUser(null);
      fetchUsers();
    } catch (error) {
      toast.error('Failed to update user status');
    } finally {
      setUpdatingUser(false);
    }
  };

  if (loading) {
    const handleDeleteSkill = async (skillId) => {
    if (!skillId) return;
    setDeletingSkill(true);
    try {
      await skillAPI.delete(skillId);
      toast.success('Skill deactivated');
      setConfirmSkill(null);
      fetchSkills();
    } catch {
      toast.error('Failed to deactivate skill');
    } finally {
      setDeletingSkill(false);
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const handleDeleteSkill = async (skillId) => {
    if (!skillId) return;
    setDeletingSkill(true);
    try {
      await skillAPI.delete(skillId);
      toast.success('Skill deactivated');
      setConfirmSkill(null);
      fetchSkills();
    } catch {
      toast.error('Failed to deactivate skill');
    } finally {
      setDeletingSkill(false);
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
      <div>
        <h1 className="text-2xl font-bold">User Management</h1>
        <p className="text-sm text-muted-foreground">Manage workers, employers, and admin access</p>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary/40 border-b border-border text-muted-foreground">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-secondary/20 transition-colors">
                    <td className="p-4 font-medium">{u.name}</td>
                    <td className="p-4 text-muted-foreground">{u.email}</td>
                    <td className="p-4"><Badge variant="outline" className="capitalize">{u.role}</Badge></td>
                    <td className="p-4">
                      <Badge variant={u.isActive ? 'success' : 'destructive'}>
                        {u.isActive ? 'Active' : 'Suspended'}
                      </Badge>
                    </td>
                    <td className="p-4 text-right">
                      {u.role !== 'admin' && (
                        <Button
                          size="sm"
                          variant={u.isActive ? 'destructive' : 'outline'}
                          onClick={() => setConfirmUser(u)}
                        >
                          {u.isActive ? <><Ban size={14} className="mr-1" /> Suspend</> : <><CheckCircle size={14} className="mr-1" /> Activate</>}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
      <ConfirmDialog
        open={!!confirmUser}
        onOpenChange={(open) => { if (!open) setConfirmUser(null); }}
        title={confirmUser?.isActive ? `Suspend ${confirmUser?.name}?` : `Activate ${confirmUser?.name}?`}
        description={
          confirmUser?.isActive
            ? 'Suspended users cannot sign in or access active contracts until reactivated.'
            : 'This restores workspace access for this user.'
        }
        confirmText={confirmUser?.isActive ? 'Suspend User' : 'Activate User'}
        variant={confirmUser?.isActive ? 'destructive' : 'default'}
        loading={updatingUser}
        onConfirm={() => handleToggleSuspend(confirmUser._id, confirmUser.isActive)}
      />
    </div>
  );
}

export function AdminSkillManagementPage() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Development');
  const [confirmSkill, setConfirmSkill] = useState(null);
  const [deletingSkill, setDeletingSkill] = useState(false);

  useEffect(() => {
    fetchSkills();
  }, []);

  const fetchSkills = async () => {
    try {
      const res = await skillAPI.getAll();
      setSkills(res.data.data.skills || []);
    } catch (error) {
      toast.error('Failed to load skills');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSkill = async (e) => {
    e.preventDefault();
    if (!name) return;
    try {
      await skillAPI.create({ name, category });
      toast.success('Skill category created!');
      setName('');
      fetchSkills();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create skill');
    }
  };

  const handleDeleteSkill = async (skillId) => {
    if (!skillId) return;
    setDeletingSkill(true);
    try {
      await skillAPI.delete(skillId);
      toast.success('Skill deactivated');
      setConfirmSkill(null);
      fetchSkills();
    } catch {
      toast.error('Failed to deactivate skill');
    } finally {
      setDeletingSkill(false);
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
      <div>
        <h1 className="text-2xl font-bold">Skill Taxonomy Management</h1>
        <p className="text-sm text-muted-foreground">Add and organize skills available across the platform</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Plus size={18} className="text-primary" /> Create New Skill
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateSkill} className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1 space-y-2 w-full">
              <Label>Skill Name</Label>
              <Input placeholder="e.g. Next.js" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>

            <div className="w-full sm:w-48 space-y-2">
              <Label>Category</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Development">Development</option>
                <option value="Database">Database</option>
                <option value="Design">Design</option>
                <option value="Testing">Testing</option>
                <option value="DevOps">DevOps</option>
                <option value="Data Science">Data Science</option>
                <option value="Mobile">Mobile</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <Button type="submit">Create Skill</Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {skills.map((s) => (
          <div key={s._id} className="p-3 rounded-lg bg-card border border-border flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">{s.name}</p>
              <p className="text-xs text-muted-foreground">{s.category}</p>
            </div>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setConfirmSkill(s)}
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
              title="Deactivate skill"
            >
              <Trash2 size={14} />
            </Button>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={!!confirmSkill}
        onOpenChange={(open) => { if (!open) setConfirmSkill(null); }}
        title={`Deactivate "${confirmSkill?.name}"?`}
        description="Workers will no longer see this skill when adding new skills to their profiles."
        confirmText="Deactivate"
        variant="destructive"
        loading={deletingSkill}
        onConfirm={() => handleDeleteSkill(confirmSkill._id)}
      />
    </div>
  );
}
