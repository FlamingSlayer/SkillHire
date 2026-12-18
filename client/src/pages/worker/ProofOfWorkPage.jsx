import { useState, useEffect } from 'react';
import { workerAPI } from '@/services/api';
import { safeUrl } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Star, CheckCircle, ExternalLink, Github } from 'lucide-react';
import toast from 'react-hot-toast';

export function ProofOfWorkPage() {
  const [proofList, setProofList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProofOfWork();
  }, []);

  const fetchProofOfWork = async () => {
    try {
      const res = await workerAPI.getProfile();
      setProofList(res.data.data.proofOfWork || []);
    } catch (error) {
      toast.error('Failed to load proof of work');
    } finally {
      setLoading(false);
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
        <h1 className="text-2xl font-bold">Proof of Work (Alternative to Resume)</h1>
        <p className="text-sm text-muted-foreground">Every completed platform job automatically generates verified proof of work</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {proofList.map((pow) => (
          <Card key={pow._id} className="hover:border-primary/30 transition-all flex flex-col justify-between">
            <CardHeader>
              <div className="flex justify-between items-start">
                <Badge variant={pow.isVerified ? 'success' : 'secondary'}>
                  {pow.isVerified && <CheckCircle size={12} className="mr-1" />} Verified Task
                </Badge>
                {pow.clientRating > 0 && (
                  <span className="font-mono text-amber-600 dark:text-amber-400 font-bold text-sm">{Number(pow.clientRating).toFixed(1)} / 5</span>
                )}
              </div>
              <CardTitle className="text-lg mt-2">{pow.title}</CardTitle>
              <CardDescription>{pow.description}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-3">
              {pow.clientFeedback && (
                <div className="p-3 rounded-lg bg-secondary/40 border border-border/50 text-xs italic">
                  "{pow.clientFeedback}"
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {pow.skillsUsed?.map((skill, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    {skill.name || skill}
                  </Badge>
                ))}
              </div>

              {(safeUrl(pow.githubLink) || safeUrl(pow.demoLink)) && (
                <div className="flex flex-wrap gap-3 pt-2 border-t border-border/40 text-xs">
                  {safeUrl(pow.githubLink) && (
                    <a href={safeUrl(pow.githubLink)} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                      <Github size={13} /> Repository
                    </a>
                  )}
                  {safeUrl(pow.demoLink) && (
                    <a href={safeUrl(pow.demoLink)} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                      <ExternalLink size={13} /> Live Demo
                    </a>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}

        {proofList.length === 0 && (
          <div className="col-span-2 text-center py-12 text-muted-foreground">
            <BookOpen size={48} className="mx-auto mb-3 text-muted-foreground" />
            <p>No verified proof of work yet. Complete short-term jobs to automatically build your proof portfolio!</p>
          </div>
        )}
      </div>
    </div>
  );
}
