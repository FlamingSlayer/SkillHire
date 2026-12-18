import { useState, useEffect } from 'react';
import { skillAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, CheckCircle, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function WorkerSkillsPage() {
  const [allSkillsGrouped, setAllSkillsGrouped] = useState({});
  const [mySkills, setMySkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [proficiency, setProficiency] = useState('beginner');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [allRes, myRes] = await Promise.all([
        skillAPI.getAll(),
        skillAPI.getMySkills(),
      ]);
      setAllSkillsGrouped(allRes.data.data.grouped || {});
      setMySkills(myRes.data.data.skills || []);
    } catch (error) {
      toast.error('Failed to load skills');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    if (!selectedSkillId) return toast.error('Please select a skill');

    try {
      await skillAPI.addWorkerSkill({ skillId: selectedSkillId, proficiencyLevel: proficiency });
      toast.success('Skill added to profile!');
      setSelectedSkillId('');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add skill');
    }
  };

  const handleRemoveSkill = async (id) => {
    try {
      await skillAPI.removeWorkerSkill(id);
      toast.success('Skill removed');
      fetchData();
    } catch (error) {
      toast.error('Failed to remove skill');
    }
  };

  const handleUpdateSkillLevel = async (id, proficiencyLevel) => {
    try {
      await skillAPI.updateWorkerSkill(id, { proficiencyLevel });
      toast.success('Skill proficiency updated');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update skill');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const existingSkillIds = mySkills.map((s) => s.skillId?._id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">Skill Management</h1>
          <p className="text-sm text-muted-foreground">Add skills and get verified through assessments</p>
        </div>
      </div>

      {/* Add Skill Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Plus size={18} className="text-primary" /> Add New Skill
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddSkill} className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1 space-y-2 w-full">
              <label className="text-xs font-medium">Select Skill</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                value={selectedSkillId}
                onChange={(e) => setSelectedSkillId(e.target.value)}
              >
                <option value="">-- Select a Skill --</option>
                {Object.entries(allSkillsGrouped).map(([category, skills]) => (
                  <optgroup key={category} label={category}>
                    {skills
                      .filter((s) => !existingSkillIds.includes(s._id))
                      .map((s) => (
                        <option key={s._id} value={s._id}>{s.name}</option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div className="w-full sm:w-48 space-y-2">
              <label className="text-xs font-medium">Proficiency Level</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background/50 px-3 py-2 text-sm"
                value={proficiency}
                onChange={(e) => setProficiency(e.target.value)}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="expert">Expert</option>
              </select>
            </div>

            <Button type="submit" className="w-full sm:w-auto">Add Skill</Button>
          </form>
        </CardContent>
      </Card>

      {/* Active Skills List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {mySkills.map((ws) => (
          <Card key={ws._id} className="hover:border-primary/30 transition-all">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{ws.skillId?.name}</span>
                  <Badge variant="outline" className="text-xs capitalize">{ws.proficiencyLevel}</Badge>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground">Verification:</span>
                  <Badge variant={ws.verificationStatus !== 'unverified' ? 'success' : 'secondary'} className="capitalize">
                    {ws.verificationStatus !== 'unverified' && <CheckCircle size={10} className="mr-1" />}
                    {ws.verificationStatus.replace('-', ' ')}
                  </Badge>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label={`Proficiency for ${ws.skillId?.name || 'skill'}`}
                  value={ws.proficiencyLevel}
                  onChange={(e) => handleUpdateSkillLevel(ws._id, e.target.value)}
                  className="h-8 px-2 rounded-md border border-input bg-background text-xs capitalize"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="expert">Expert</option>
                </select>
                <Button variant="ghost" size="icon" onClick={() => handleRemoveSkill(ws._id)} className="text-muted-foreground hover:text-destructive">
                  <Trash2 size={16} />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {mySkills.length === 0 && (
          <div className="col-span-2 text-center py-8 text-muted-foreground">
            No skills added to your profile yet.
          </div>
        )}
      </div>
    </div>
  );
}
