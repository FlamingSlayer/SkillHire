import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { assessmentAPI } from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Award, CheckCircle, Copy, Printer, ArrowLeft, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function VerifyCertificatePage() {
  const { certificateId } = useParams();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    assessmentAPI
      .verifyCertificate(certificateId)
      .then((res) => setCert(res.data.data.certificate))
      .catch((err) => setError(err.response?.data?.message || 'Certificate not found'))
      .finally(() => setLoading(false));
  }, [certificateId]);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Verification link copied');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !cert) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
        <AlertTriangle size={40} className="text-rose-500" />
        <h1 className="text-xl font-bold">Certificate Not Found</h1>
        <p className="text-sm text-muted-foreground max-w-md">{error || 'This credential ID could not be verified.'}</p>
        <Link to="/">
          <Button variant="outline"><ArrowLeft size={14} className="mr-2" />Back to Home</Button>
        </Link>
      </div>
    );
  }

  const diffEntries = Object.entries(cert.difficultyBreakdown || {}).filter(([, v]) => v?.total > 0);

  return (
    <div className="min-h-screen bg-background py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <Link to="/">
            <Button variant="outline" size="sm"><ArrowLeft size={14} className="mr-2" />SkillHire</Button>
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={copyLink}>
              <Copy size={14} className="mr-2" />Copy Verify Link
            </Button>
            <Button size="sm" onClick={() => window.print()}>
              <Printer size={14} className="mr-2" />Print / Save PDF
            </Button>
          </div>
        </div>

        <Card className="border-2 border-primary/40 bg-card overflow-hidden print:border-black print:shadow-none">
          <div className="bg-zinc-950 text-white px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-primary/20 text-primary">
                <Award size={28} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-zinc-400">SkillHire Verified Credential</p>
                <h1 className="text-2xl font-bold">Certificate of Skill Verification</h1>
              </div>
            </div>
            <Badge variant={cert.status === 'active' ? 'success' : 'warning'} className="w-fit text-xs">
              <CheckCircle size={12} className="mr-1" />
              {cert.status === 'active' ? 'Active Credential' : 'Renewal Due'}
            </Badge>
          </div>

          <CardContent className="p-8 space-y-6">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Awarded to</p>
              <p className="text-3xl font-bold text-foreground">{cert.workerName}</p>
              {cert.workerLocation && (
                <p className="text-sm text-muted-foreground">{cert.workerLocation}</p>
              )}
            </div>

            <div className="space-y-1 border-t border-b border-border py-5">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">For passing the proctored assessment</p>
              <p className="text-xl font-semibold text-foreground">{cert.assessmentTitle}</p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Badge variant="outline">{cert.skillName}</Badge>
                <span className="text-sm font-semibold text-foreground">Score: {cert.scorePercentage}%</span>
                <span className="text-xs text-muted-foreground">(Pass threshold: {cert.passingScore}%)</span>
              </div>
            </div>

            {diffEntries.length > 0 && (
              <div className="grid grid-cols-3 gap-3">
                {diffEntries.map(([level, stat]) => (
                  <div key={level} className="rounded-lg border border-border p-3 bg-secondary/20 text-center">
                    <p className="text-xs capitalize text-muted-foreground">{level}</p>
                    <p className="text-lg font-mono font-bold text-foreground">{stat.correct}/{stat.total}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
              <div>
                <p className="text-muted-foreground uppercase tracking-wider">Credential ID</p>
                <p className="font-mono font-semibold text-foreground mt-0.5">{cert.certificateId}</p>
              </div>
              <div>
                <p className="text-muted-foreground uppercase tracking-wider">Issued Date</p>
                <p className="font-medium text-foreground mt-0.5">{new Date(cert.issuedAt).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-muted-foreground uppercase tracking-wider">Valid Until</p>
                <p className="font-medium text-foreground mt-0.5">{new Date(cert.validUntil).toLocaleDateString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
