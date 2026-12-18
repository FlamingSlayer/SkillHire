import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Trophy, Medal, Star, Briefcase, Shield, TrendingUp, MapPin } from 'lucide-react';
import { leaderboardAPI } from '@/services/api';

const SKILL_CATEGORIES = ['All', 'Development', 'Database', 'Design', 'Testing', 'DevOps', 'Data Science', 'Mobile'];

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('');
  const [sortBy, setSortBy] = useState('rating');

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const params = { sortBy };
        if (category) params.category = category;
        const res = await leaderboardAPI.getLeaderboard(params);
        setLeaderboard(res.data.data.leaderboard || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [category, sortBy]);

  const getRankIcon = (rank) => {
    if (rank === 1) return <Trophy size={24} className="text-amber-400" />;
    if (rank === 2) return <Medal size={24} className="text-gray-400" />;
    if (rank === 3) return <Medal size={24} className="text-amber-600" />;
    return <span className="text-lg font-bold text-muted-foreground w-6 text-center">#{rank}</span>;
  };

  const getPodiumStyle = (rank) => {
    if (rank === 1) return 'border-amber-600/50 bg-amber-500/10';
    if (rank === 2) return 'border-foreground/30 bg-secondary/50';
    if (rank === 3) return 'border-amber-800/40 bg-amber-700/10';
    return '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-bold text-foreground">Leaderboard</h1>
          <Badge variant="outline">Top Specialists</Badge>
        </div>
        <span className="font-mono text-xs text-muted-foreground">Live Rankings</span>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex gap-2 flex-wrap">
          {SKILL_CATEGORIES.map((cat) => (
            <Button key={cat} size="sm" variant={category === (cat === 'All' ? '' : cat) ? 'default' : 'outline'}
              onClick={() => setCategory(cat === 'All' ? '' : cat)} className="text-xs">
              {cat}
            </Button>
          ))}
        </div>
        <div className="flex gap-2 sm:ml-auto">
          <Button size="sm" variant={sortBy === 'rating' ? 'default' : 'outline'} onClick={() => setSortBy('rating')} className="text-xs">
            <Star size={12} className="mr-1" /> Rating
          </Button>
          <Button size="sm" variant={sortBy === 'jobs' ? 'default' : 'outline'} onClick={() => setSortBy('jobs')} className="text-xs">
            <Briefcase size={12} className="mr-1" /> Jobs
          </Button>
          <Button size="sm" variant={sortBy === 'reliability' ? 'default' : 'outline'} onClick={() => setSortBy('reliability')} className="text-xs">
            <Shield size={12} className="mr-1" /> Reliability
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      ) : leaderboard.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Trophy size={48} className="mb-4 opacity-30" />
            <p>No workers to display yet</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {leaderboard.slice(0, 3).map((entry) => (
              <Card key={entry.rank} className={`${getPodiumStyle(entry.rank)} hover:scale-[1.02] transition-all duration-300`}>
                <CardContent className="p-6 text-center">
                  <div className="flex justify-center mb-3">
                    {getRankIcon(entry.rank)}
                  </div>
                  <Avatar className="h-16 w-16 mx-auto mb-3">
                    {entry.user.avatar && <AvatarImage src={entry.user.avatar} alt={entry.user.name} className="object-cover" />}
                    <AvatarFallback className="text-xl font-bold">{entry.user.name?.charAt(0)?.toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <Link to={`/workers/${entry.user._id}`} className="hover:text-primary transition-colors">
                    <h3 className="font-bold text-lg">{entry.user.name}</h3>
                  </Link>
                  {entry.user.location && (
                    <p className="text-xs text-muted-foreground flex items-center justify-center gap-1 mt-1">
                      <MapPin size={10} /> {entry.user.location}
                    </p>
                  )}
                  <div className="flex items-center justify-center gap-1 mt-2">
                    <Star size={16} className="text-amber-400 fill-amber-400" />
                    <span className="text-2xl font-bold">{entry.metrics.overallRating?.toFixed(1)}</span>
                    <span className="text-sm text-muted-foreground">/5</span>
                  </div>
                  <div className="flex justify-center gap-4 mt-3 text-xs text-muted-foreground">
                    <span><span className="font-medium text-foreground">{entry.metrics.totalJobsCompleted}</span> Jobs</span>
                    <span><span className="font-medium text-foreground">{entry.metrics.reliabilityScore}%</span> Reliable</span>
                  </div>
                  {entry.topSkills?.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1 mt-3">
                      {entry.topSkills.slice(0, 3).map((skill, i) => (
                        <Badge key={i} variant="outline" className="text-[10px] py-0">{skill.name}</Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Rest of Leaderboard */}
          {leaderboard.length > 3 && (
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border text-xs text-muted-foreground">
                        <th className="p-3 text-left">Rank</th>
                        <th className="p-3 text-left">Worker</th>
                        <th className="p-3 text-center">Rating</th>
                        <th className="p-3 text-center">Jobs</th>
                        <th className="p-3 text-center">Reliability</th>
                        <th className="p-3 text-left">Top Skills</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.slice(3).map((entry) => (
                        <tr key={entry.rank} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                          <td className="p-3">
                            <span className="font-bold text-muted-foreground">#{entry.rank}</span>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="text-xs">{entry.user.name?.charAt(0)?.toUpperCase()}</AvatarFallback>
                              </Avatar>
                              <div>
                                <Link to={`/workers/${entry.user._id}`} className="hover:text-primary transition-colors">
                                  <p className="text-sm font-medium">{entry.user.name}</p>
                                </Link>
                                {entry.user.location && (
                                  <p className="text-[10px] text-muted-foreground">{entry.user.location}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <Star size={12} className="text-amber-400 fill-amber-400" />
                              <span className="font-medium">{entry.metrics.overallRating?.toFixed(1)}</span>
                            </div>
                          </td>
                          <td className="p-3 text-center font-medium">{entry.metrics.totalJobsCompleted}</td>
                          <td className="p-3 text-center">
                            <Badge variant="outline" className="text-xs">{entry.metrics.reliabilityScore}%</Badge>
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1">
                              {entry.topSkills?.slice(0, 3).map((skill, i) => (
                                <Badge key={i} variant="outline" className="text-[10px] py-0">{skill.name}</Badge>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
