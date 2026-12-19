import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { interviewAPI } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { downloadIcsInvite } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Download, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

export default function InterviewsPage() {
  const { user } = useAuth();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    interviewAPI
      .getMy()
      .then((res) => setInterviews(res.data?.data?.interviews || []))
      .catch(() => toast.error('Failed to load interviews'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      await interviewAPI.updateStatus(id, status);
      toast.success(`Interview marked as ${status}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Calendar size={22} /> Scheduled Interviews
        </h1>
        <p className="text-sm text-muted-foreground">Manage upcoming screening calls and download calendar invites.</p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading interviews...</div>
      ) : interviews.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center space-y-3">
            <p className="font-medium text-foreground">No screening interviews scheduled yet</p>
            <p className="text-muted-foreground text-xs">
              {user?.role === 'employer'
                ? 'Open any specialist profile to propose a 30-minute screening call.'
                : 'When a client proposes a screening call, it will appear here with a calendar invite.'}
            </p>
            <Link to={user?.role === 'employer' ? '/employer/recommended-workers' : '/worker/jobs'}>
              <Button size="sm" variant="outline">
                {user?.role === 'employer' ? 'Find Specialists' : 'Browse Open Jobs'}
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {interviews.map((item) => {
            const other = user?.role === 'employer' ? item.workerId : item.employerId;
            return (
              <Card key={item._id}>
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">{other?.name || 'Participant'}</span>
                      <Badge variant="outline" className="capitalize text-[10px]">{item.status}</Badge>
                    </div>
                    {item.jobId?.title && <p className="text-xs text-muted-foreground">Job: {item.jobId.title}</p>}
                    <p className="text-xs text-muted-foreground">
                      {new Date(item.scheduledFor).toLocaleString()} · {item.durationMinutes} min ({item.timezone})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.meetingLink && (
                      <a href={item.meetingLink} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" variant="outline" className="h-8 text-xs gap-1">
                          <ExternalLink size={12} /> Join
                        </Button>
                      </a>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs gap-1"
                      onClick={() =>
                        downloadIcsInvite({
                          title: `SkillHire Interview — ${other?.name || 'Call'}`,
                          startDate: item.scheduledFor,
                          durationMinutes: item.durationMinutes,
                          location: item.meetingLink || 'Online',
                        })
                      }
                    >
                      <Download size={12} /> .ics
                    </Button>
                    {item.status === 'proposed' && (
                      <Button size="sm" className="h-8 text-xs" onClick={() => updateStatus(item._id, 'confirmed')}>
                        Confirm
                      </Button>
                    )}
                    {item.status === 'confirmed' && (
                      <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => updateStatus(item._id, 'completed')}>
                        Complete
                      </Button>
                    )}
                    {(item.status === 'proposed' || item.status === 'confirmed') && (
                      <Button size="sm" variant="ghost" className="h-8 text-xs text-destructive" onClick={() => updateStatus(item._id, 'cancelled')}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
