import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { workerAPI } from '@/services/api';
import BrandMark from '@/components/BrandMark';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Star, MapPin } from 'lucide-react';

export default function PublicTalentPage() {
  const [workers, setWorkers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      workerAPI
        .getPublicWorkers({ search })
        .then((res) => setWorkers(res.data?.data?.workers || []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg">
            <BrandMark />
            <span>SkillHire</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/jobs"><Button variant="ghost" size="sm">Browse Jobs</Button></Link>
            <Link to="/login"><Button variant="outline" size="sm">Sign in</Button></Link>
            <Link to="/register"><Button size="sm">Get Started</Button></Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Verified Talent Directory</h1>
          <p className="text-sm text-muted-foreground mt-1">Discover specialists backed by assessments, coding challenges, and Proof-of-Work.</p>
        </div>

        <div className="relative max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by name, headline, or skill..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading specialists...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {workers.map(({ user, profile, skills }) => (
              <Card key={user._id}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12">
                      {user.avatar && <AvatarImage src={user.avatar} alt={user.name} className="object-cover" />}
                      <AvatarFallback>{user.name?.charAt(0)?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <Link to={`/workers/${user._id}`} className="font-semibold hover:text-primary block truncate">
                        {user.name}
                      </Link>
                      <p className="text-xs text-muted-foreground truncate">{profile?.headline || 'Technical Specialist'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 text-amber-500 font-semibold">
                      <Star size={12} className="fill-amber-500" /> {(profile?.overallRating || 0).toFixed(1)}
                    </span>
                    {user.location && (
                      <span className="flex items-center gap-1"><MapPin size={11} /> {user.location}</span>
                    )}
                    {profile?.hourlyRate > 0 && <span>₹{profile.hourlyRate}/hr</span>}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {skills.slice(0, 4).map((ws) => (
                      <Badge key={ws._id} variant="secondary" className="text-[10px]">
                        {ws.skillId?.name}
                      </Badge>
                    ))}
                  </div>
                  <Link to={`/workers/${user._id}`} className="block pt-1">
                    <Button size="sm" variant="outline" className="w-full h-8 text-xs">View Profile</Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
