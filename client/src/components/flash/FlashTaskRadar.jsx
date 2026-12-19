import { useState, useEffect } from 'react';
import { flashJobAPI } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Zap, Clock, AlertTriangle, ArrowRight, CheckCircle2, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { getSocket } from '@/lib/socket';

export default function FlashTaskRadar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [flashTasks, setFlashTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState(null);

  useEffect(() => {
    fetchActiveFlashTasks();
    const interval = setInterval(fetchActiveFlashTasks, 20000); // Polling fallback

    let socket;
    if (user?._id) {
      socket = getSocket(user._id);
      if (socket) {
        socket.on('flash-task-created', fetchActiveFlashTasks);
        socket.on('flash-task-claimed', fetchActiveFlashTasks);
      }
    }

    return () => {
      clearInterval(interval);
      if (socket) {
        socket.off('flash-task-created', fetchActiveFlashTasks);
        socket.off('flash-task-claimed', fetchActiveFlashTasks);
      }
    };
  }, [user?._id]);

  const fetchActiveFlashTasks = async () => {
    try {
      const res = await flashJobAPI.getActive();
      setFlashTasks(res.data.data.flashJobs || []);
    } catch (err) {
      // quiet fail on background poll
    } finally {
      setLoading(false);
    }
  };

  const handleClaim = async (taskId) => {
    setClaimingId(taskId);
    try {
      const res = await flashJobAPI.claim(taskId);
      toast.success('Flash Task claimed. You are assigned immediately.');
      fetchActiveFlashTasks();
      navigate('/worker/active-jobs');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not claim flash task');
      fetchActiveFlashTasks();
    } finally {
      setClaimingId(null);
    }
  };

  if (loading || flashTasks.length === 0) {
    return null; // Don't take space while loading or if no urgent flash tasks currently active
  }

  return (
    <Card className="border-primary/40 bg-card overflow-hidden">
      <CardHeader className="py-3.5 px-5 border-b border-border flex flex-row items-center justify-between bg-secondary/40">
        <div>
          <CardTitle className="text-sm font-bold text-foreground">
            Urgent Micro-Task Dispatch
          </CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Immediate dispatch tasks with 1-click claim and locked escrow.
          </p>
        </div>
        <Badge variant="default" className="font-mono text-xs px-2.5">
          {flashTasks.length} Active
        </Badge>
      </CardHeader>

      <CardContent className="p-4 space-y-3">
        {flashTasks.map((task) => (
          <div
            key={task._id}
            className="p-3.5 rounded-xl bg-card border border-amber-500/25 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-amber-500/50 transition-all"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="border-rose-500/40 text-rose-400 text-[10px] font-bold uppercase tracking-wider">
                  Urgent Turnaround ({task.durationHours || 2}h)
                </Badge>
                <h4 className="font-semibold text-sm text-foreground line-clamp-1">
                  {task.title.replace(/^⚡\s*/, '').replace(/^\[FLASH\]\s*/i, '')}
                </h4>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2 max-w-2xl">
                {task.description}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                <span className="font-bold text-emerald-400">
                  {task.currency || '₹'}{task.budget}
                </span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground flex items-center gap-1">
                  <Shield size={11} className="text-emerald-400" />
                  Escrow Guaranteed
                </span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground">By {task.employerId?.name || 'Verified Client'}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end md:self-center">
              {user?.role === 'worker' ? (
                <Button
                  size="sm"
                  onClick={() => handleClaim(task._id)}
                  disabled={claimingId === task._id}
                  className="bg-amber-500 hover:bg-amber-600 text-black font-semibold text-xs h-8 gap-1.5 shadow-md shadow-amber-500/20"
                >
                  <Zap size={13} className={claimingId === task._id ? 'animate-spin' : ''} />
                  {claimingId === task._id ? 'Securing Task...' : 'Claim & Start Task'}
                </Button>
              ) : (
                <Badge variant="outline" className="text-xs text-muted-foreground">
                  Broadcasting to Workers
                </Badge>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
