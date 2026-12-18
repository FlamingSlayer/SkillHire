import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { TrendingUp, AlertCircle, CheckCircle, ArrowRight, Target, Zap, BookOpen } from 'lucide-react';
import { leaderboardAPI } from '@/services/api';

const LEVEL_COLORS = {
  beginner: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  intermediate: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  advanced: 'bg-secondary text-foreground border-border',
  expert: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
};

export default function SkillGapPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await leaderboardAPI.getSkillGapAnalysis();
        setData(res.data.data.analysis);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return <div className="text-center text-muted-foreground py-20">Unable to load skill gap analysis.</div>;

  const { summary, missingSkills, upgradeSkills, strongSkills } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <h1 className="font-display text-2xl font-bold">Skill Gap Analysis</h1>
      </div>

      {/* Summary Banner */}
      <div className="rounded-md bg-card border border-border p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <p className="font-mono text-3xl font-bold text-primary">{summary.coveragePercentage}%</p>
            <p className="text-xs text-muted-foreground mt-1">Market Coverage</p>
          </div>
          <div className="text-center">
            <p className="font-mono text-3xl font-bold text-emerald-600 dark:text-emerald-400">{summary.strongSkillCount}</p>
            <p className="text-xs text-muted-foreground mt-1">Strong Skills</p>
          </div>
          <div className="text-center">
            <p className="font-mono text-3xl font-bold text-amber-600 dark:text-amber-400">{summary.skillsToUpgrade}</p>
            <p className="text-xs text-muted-foreground mt-1">Need Upgrade</p>
          </div>
          <div className="text-center">
            <p className="font-mono text-3xl font-bold text-destructive">{summary.skillsMissing}</p>
            <p className="text-xs text-muted-foreground mt-1">Missing Skills</p>
          </div>
        </div>
        <div className="mt-4">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Skill Coverage</span>
            <span>{summary.skillsCovered} / {summary.totalInDemandSkills} in-demand skills</span>
          </div>
          <Progress value={summary.coveragePercentage} className="h-2" />
        </div>
      </div>

      {/* Missing Skills */}
      {missingSkills.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertCircle size={16} className="text-red-400" />
              Skills to Learn
              <Badge variant="outline" className="ml-auto">{missingSkills.length} skills</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {missingSkills.map((skill, i) => (
                <div key={i} className="p-4 rounded-lg bg-red-500/5 border border-red-500/15 hover:border-red-500/30 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-sm">{skill.name}</h4>
                    <Badge variant="outline" className="text-[10px]">{skill.category}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">
                    <Zap size={12} className="inline mr-1 text-amber-400" />
                    Unlocks <span className="font-medium text-foreground">{skill.potentialJobs}</span> more jobs
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Avg. budget: <span className="font-medium text-emerald-400">₹{skill.avgBudget?.toLocaleString()}</span>
                  </p>
                  <div className="mt-2 pt-2 border-t border-border/50">
                    <div className="text-[10px] text-muted-foreground">
                      Recommended: <Badge className={`text-[10px] ${LEVEL_COLORS[skill.recommendedLevel]} ml-1`}>{skill.recommendedLevel}</Badge>
                    </div>
                  </div>
                  <Link to="/worker/skills">
                    <Button size="sm" variant="outline" className="w-full mt-2 text-xs h-7">
                      Add Skill <ArrowRight size={12} className="ml-1" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Skills to Upgrade */}
      {upgradeSkills.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp size={16} className="text-amber-400" />
              Skills to Upgrade
              <Badge variant="outline" className="ml-auto">{upgradeSkills.length} skills</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {upgradeSkills.map((skill, i) => (
                <div key={i} className="p-4 rounded-lg bg-amber-500/5 border border-amber-500/15 hover:border-amber-500/30 transition-colors">
                  <h4 className="font-medium text-sm mb-2">{skill.name}</h4>
                  <div className="flex items-center gap-2 text-xs mb-2">
                    <Badge className={`text-[10px] ${LEVEL_COLORS[skill.currentLevel]}`}>{skill.currentLevel}</Badge>
                    <ArrowRight size={12} className="text-muted-foreground" />
                    <Badge className={`text-[10px] ${LEVEL_COLORS[skill.recommendedLevel]}`}>{skill.recommendedLevel}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {skill.demandCount} jobs require this • Avg ₹{skill.avgBudget?.toLocaleString()}
                  </p>
                  <Link to="/worker/assessments">
                    <Button size="sm" variant="outline" className="w-full mt-2 text-xs h-7">
                      <BookOpen size={12} className="mr-1" /> Take Assessment
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Strong Skills */}
      {strongSkills.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle size={16} className="text-emerald-400" />
              Your Strong Skills
              <Badge variant="outline" className="ml-auto">{strongSkills.length} skills</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {strongSkills.map((skill, i) => (
                <div key={i} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                  <CheckCircle size={14} className="text-emerald-400" />
                  <span className="text-sm font-medium">{skill.name}</span>
                  <Badge className={`text-[10px] ${LEVEL_COLORS[skill.currentLevel]}`}>{skill.currentLevel}</Badge>
                  {skill.verified && <Badge className="bg-emerald-500/10 text-emerald-400 text-[10px]">Verified</Badge>}
                  <span className="text-xs text-muted-foreground">{skill.demandCount} jobs</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
