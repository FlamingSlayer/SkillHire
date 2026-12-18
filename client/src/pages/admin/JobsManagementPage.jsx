import { useState, useEffect } from 'react';
import { adminAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Briefcase, Search, Trash2, Ban, Eye, Building2, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/common/ConfirmDialog';

export function AdminJobsManagementPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [confirmJobId, setConfirmJobId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchJobs();
  }, [statusFilter]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;
      const res = await adminAPI.getJobs(params);
      setJobs(res.data.data.jobs || []);
    } catch {
      toast.error('Failed to load platform jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchJobs();
  };

  const handleDeleteJob = async (jobId) => {
    if (!jobId) return;
    setDeleting(true);
    try {
      await adminAPI.deleteJob(jobId);
      toast.success('Job cancelled successfully');
      setConfirmJobId(null);
      fetchJobs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel job');
    } finally {
      setDeleting(false);
    }
  };

  if (loading && jobs.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase size={24} className="text-primary" />
            <h1 className="text-2xl font-bold">Platform Jobs Management</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Audit all job postings, enforce quality guidelines, and moderate listings.
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-muted-foreground" size={16} />
            <Input
              placeholder="Search jobs by title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Button type="submit" size="sm">Search</Button>
        </form>

        <div className="flex gap-1.5 flex-wrap">
          {['', 'open', 'in-progress', 'completed', 'cancelled'].map((status) => (
            <Button
              key={status}
              size="sm"
              variant={statusFilter === status ? 'default' : 'outline'}
              onClick={() => setStatusFilter(status)}
              className="capitalize text-xs"
            >
              {status || 'All Statuses'}
            </Button>
          ))}
        </div>
      </div>

      {/* Jobs Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary/40 border-b border-border text-muted-foreground">
                <tr>
                  <th className="p-4">Title</th>
                  <th className="p-4">Employer</th>
                  <th className="p-4">Budget</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Posted Date</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {jobs.map((job) => (
                  <tr key={job._id} className="hover:bg-secondary/20 transition-colors">
                    <td className="p-4 font-medium">
                      <div className="truncate max-w-xs">{job.title}</div>
                      <span className="text-[11px] text-muted-foreground capitalize">{job.workType || 'Remote'}</span>
                    </td>
                    <td className="p-4 text-muted-foreground">
                      {job.employerId?.name || 'Company'}
                    </td>
                    <td className="p-4 font-semibold text-foreground">
                      ₹{job.budget?.toLocaleString()}
                    </td>
                    <td className="p-4">
                      <Badge
                        variant={
                          job.status === 'open' ? 'success' :
                          job.status === 'in-progress' ? 'info' :
                          job.status === 'completed' ? 'secondary' : 'destructive'
                        }
                        className="capitalize text-xs"
                      >
                        {job.status}
                      </Badge>
                    </td>
                    <td className="p-4 text-muted-foreground text-xs">
                      {new Date(job.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmJobId(job._id)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 px-2"
                        title="Cancel Job"
                      >
                        <Trash2 size={15} />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {jobs.length === 0 && (
            <div className="py-12 text-center text-muted-foreground text-sm">
              No jobs matching criteria found.
            </div>
          )}
        </CardContent>
      </Card>
      <ConfirmDialog
        open={!!confirmJobId}
        onOpenChange={(open) => { if (!open) setConfirmJobId(null); }}
        title="Cancel this job posting?"
        description="This marks the job as cancelled and refunds any held escrow back to the employer."
        confirmText="Cancel Job"
        variant="destructive"
        loading={deleting}
        onConfirm={() => handleDeleteJob(confirmJobId)}
      />
    </div>
  );
}
export default AdminJobsManagementPage;
