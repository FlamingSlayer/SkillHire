import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { jobAPI } from '@/services/api';
import { formatCurrency } from '@/lib/utils';
import BrandMark from '@/components/BrandMark';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Briefcase } from 'lucide-react';

export default function PublicBrowseJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [workType, setWorkType] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      jobAPI
        .getPublic({ search, workType })
        .then((res) => setJobs(res.data?.data?.jobs || []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [search, workType]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg">
            <BrandMark />
            <span>SkillHire</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/talent"><Button variant="ghost" size="sm">Browse Talent</Button></Link>
            <Link to="/login"><Button variant="outline" size="sm">Sign in</Button></Link>
            <Link to="/register"><Button size="sm">Get Started</Button></Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Open Contracts & Short-Term Jobs</h1>
          <p className="text-sm text-muted-foreground mt-1">Explore live projects before creating your account. 0% worker commission.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search jobs..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select value={workType} onChange={(e) => setWorkType(e.target.value)} className="h-10 px-3 rounded-md border border-input bg-background text-sm">
            <option value="">All Work Types</option>
            <option value="remote">Remote</option>
            <option value="onsite">Onsite</option>
            <option value="hybrid">Hybrid</option>
          </select>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading open jobs...</div>
        ) : jobs.length === 0 ? (
          <Card className="p-10 text-center text-muted-foreground">
            <Briefcase size={36} className="mx-auto mb-2 opacity-40" />
            <p>No matching open jobs right now.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {jobs.map((job) => (
              <Card key={job._id}>
                <CardContent className="p-5 flex flex-col justify-between h-full space-y-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-semibold text-base">{job.title}</h2>
                      <span className="font-bold text-primary shrink-0">{formatCurrency(job.budget)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{job.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      <Badge variant="outline" className="capitalize text-[10px]">{job.workType || 'remote'}</Badge>
                      <Badge variant="secondary" className="text-[10px]">{job.duration}</Badge>
                      {job.requiredSkills?.slice(0, 3).map((rs, i) => (
                        <Badge key={i} variant="outline" className="text-[10px]">{rs.skillId?.name}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-border/60">
                    <Link to={`/employers/${job.employerId?._id}`} className="text-xs text-muted-foreground hover:text-primary hover:underline">
                      {job.employerId?.name || 'Employer'}
                    </Link>
                    <Link to="/register">
                      <Button size="sm" className="h-7 text-xs">Apply Now</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
