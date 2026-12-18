import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bookmark, Briefcase, MapPin, Clock, Trash2 } from 'lucide-react';
import { bookmarkAPI } from '@/services/api';
import toast from 'react-hot-toast';

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchBookmarks(); }, []);

  const fetchBookmarks = async () => {
    try {
      const res = await bookmarkAPI.getMyBookmarks();
      setBookmarks(res.data.data.bookmarks || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const removeBookmark = async (jobId) => {
    try {
      await bookmarkAPI.toggle(jobId);
      setBookmarks((prev) => prev.filter((b) => b.jobId?._id !== jobId));
      toast.success('Bookmark removed');
    } catch (error) {
      toast.error('Failed to remove');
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
      <div className="flex items-center gap-2">
        <Bookmark size={24} className="text-primary" />
        <h1 className="text-2xl font-bold">Saved Jobs</h1>
        <Badge variant="outline">{bookmarks.length} saved</Badge>
      </div>

      {bookmarks.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Bookmark size={48} className="mb-4 opacity-30" />
            <p className="font-medium">No saved jobs yet</p>
            <p className="text-sm mt-1">Bookmark jobs while browsing to save them for later</p>
            <Link to="/worker/jobs">
              <Button className="mt-4"><Briefcase size={16} className="mr-2" /> Browse Jobs</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {bookmarks.map((bm) => {
            const job = bm.jobId;
            if (!job) return null;

            return (
              <Card key={bm._id} className="group hover:border-primary/30 transition-all duration-300">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <Link to={`/worker/jobs/${job._id}`} className="hover:text-primary transition-colors">
                        <h3 className="font-semibold mb-1">{job.title}</h3>
                      </Link>
                      <p className="text-sm text-muted-foreground mb-2">{job.employerId?.name || 'Unknown Employer'}</p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeBookmark(job._id)}>
                      <Trash2 size={16} />
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {job.requiredSkills?.slice(0, 4).map((rs, i) => (
                      <Badge key={i} variant="outline" className="text-xs py-0">
                        {rs.skillId?.name || 'Skill'}
                      </Badge>
                    ))}
                    {job.requiredSkills?.length > 4 && (
                      <Badge variant="outline" className="text-xs py-0">+{job.requiredSkills.length - 4}</Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><span className="text-primary font-semibold">₹{job.budget?.toLocaleString()}</span></span>
                    <span className="flex items-center gap-1"><Clock size={12} /> {job.duration}</span>
                    {job.location && <span className="flex items-center gap-1"><MapPin size={12} /> {job.location}</span>}
                    <Badge className="text-[10px] capitalize">{job.type}</Badge>
                  </div>

                  <div className="mt-3 pt-3 border-t border-border/50 flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">
                      Saved {new Date(bm.createdAt).toLocaleDateString()}
                    </span>
                    <Link to={`/worker/jobs/${job._id}`}>
                      <Button size="sm" variant="outline" className="text-xs h-7">View Details</Button>
                    </Link>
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
