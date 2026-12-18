import { useState } from 'react';
import { workerAPI } from '@/services/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Github,
  Star,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  KeyRound,
  AlertTriangle,
  Unlink,
  Info,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function GithubSyncCard({ githubStats, onSynced }) {
  const [username, setUsername] = useState(githubStats?.username || '');
  const [loading, setLoading] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const [copied, setCopied] = useState(false);

  // Step 1: Request cryptographic ownership challenge token
  const handleRequestChallenge = async (e) => {
    e?.preventDefault();
    const clean = username.trim().replace(/^@/, '');
    if (!clean) {
      toast.error('Please enter a GitHub username');
      return;
    }

    setLoading(true);
    try {
      const res = await workerAPI.getGithubChallenge(clean);
      setChallenge(res.data.data);
      toast.success('Ownership verification code generated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not generate verification challenge');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify that the challenge code is in the target GitHub account's Bio or Gists
  const handleVerifyOwnership = async () => {
    const targetUser = challenge?.targetUsername || username.trim();
    if (!targetUser) return;

    setLoading(true);
    try {
      const res = await workerAPI.syncGithub(targetUser);
      toast.success(res.data.message || 'GitHub ownership cryptographically verified!');
      setChallenge(null);
      if (onSynced) onSynced(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed. Make sure the code is in your bio.');
    } finally {
      setLoading(false);
    }
  };

  // Direct Re-sync for already verified owner
  const handleResync = async () => {
    if (!githubStats?.username) return;
    setLoading(true);
    try {
      const res = await workerAPI.syncGithub(githubStats.username);
      toast.success('GitHub metrics and repositories refreshed!');
      if (onSynced) onSynced(res.data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to re-sync repositories');
    } finally {
      setLoading(false);
    }
  };

  // Unlink verified GitHub account
  const handleUnlink = async () => {
    if (!window.confirm('Are you sure you want to unlink this GitHub account from your profile?')) return;
    setLoading(true);
    try {
      await workerAPI.unlinkGithub();
      toast.success('GitHub account unlinked.');
      setUsername('');
      setChallenge(null);
      if (onSynced) onSynced({ githubStats: { isVerified: false, username: '' } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to unlink account');
    } finally {
      setLoading(false);
    }
  };

  const copyChallengeCode = () => {
    if (!challenge?.challengeCode) return;
    navigator.clipboard.writeText(challenge.challengeCode);
    setCopied(true);
    toast.success('Code copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const isVerified = githubStats?.isVerified;

  return (
    <Card className="border-border bg-card overflow-hidden">
      <CardHeader className="py-4 border-b border-border/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-secondary text-foreground">
              <Github size={20} />
            </span>
            <div>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                GitHub Deep-Sync Verification
                {isVerified ? (
                  <Badge className="bg-emerald-500/15 text-emerald-400 border-0 text-[10px] gap-1">
                    <CheckCircle2 size={11} /> Cryptographically Verified Owner
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] border-amber-500/40 text-amber-400 gap-1">
                    <KeyRound size={10} /> Proof of Ownership Required
                  </Badge>
                )}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Tamper-proof Proof of Work: verifies real account ownership, repos, and commit stats.
              </p>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {isVerified ? (
          /* ================= VERIFIED STATE ================= */
          <div className="space-y-4">
            {/* Stats Overview */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/50 text-center">
                <span className="text-xs text-muted-foreground block">Public Repos</span>
                <span className="text-lg font-bold text-foreground">{githubStats.publicRepos}</span>
              </div>
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/50 text-center">
                <span className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                  <Star size={11} className="text-amber-400" /> Total Stars
                </span>
                <span className="text-lg font-bold text-foreground">{githubStats.totalStars}</span>
              </div>
              <div className="p-3 rounded-xl bg-secondary/30 border border-border/50 text-center">
                <span className="text-xs text-muted-foreground block">Top Stacks</span>
                <span className="text-sm font-bold text-foreground truncate block">
                  {githubStats.topLanguages?.slice(0, 2).join(', ') || 'N/A'}
                </span>
              </div>
            </div>

            {/* Top Languages Tags */}
            {githubStats.topLanguages?.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-muted-foreground mr-1">Verified Languages:</span>
                {githubStats.topLanguages.map((lang) => (
                  <Badge key={lang} variant="secondary" className="text-[11px] px-2 py-0.5">
                    {lang}
                  </Badge>
                ))}
              </div>
            )}

            {/* Verification Proof Badge */}
            {githubStats.verificationHash && (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] flex items-center justify-between text-emerald-400 font-mono">
                <span className="truncate max-w-xs flex items-center gap-1.5">
                  <ShieldCheck size={14} className="shrink-0" />
                  Proof: {githubStats.verificationHash.substring(0, 24)}...
                </span>
                <span className="text-[10px] text-muted-foreground shrink-0 ml-2">HMAC-SHA256 (Anti-Fraud)</span>
              </div>
            )}

            {/* Controls */}
            <div className="flex items-center justify-between pt-1">
              <a
                href={`https://github.com/${githubStats.username}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-primary hover:underline flex items-center gap-1"
              >
                github.com/{githubStats.username} <ExternalLink size={12} />
              </a>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleResync}
                  disabled={loading}
                  className="h-7 text-xs gap-1.5 border-border"
                >
                  <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                  Re-sync Repos
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleUnlink}
                  disabled={loading}
                  className="h-7 text-xs text-destructive hover:bg-destructive/10 gap-1"
                >
                  <Unlink size={12} /> Unlink
                </Button>
              </div>
            </div>
          </div>
        ) : challenge ? (
          /* ================= STEP 2: OWNERSHIP CHALLENGE PROOF ================= */
          <div className="space-y-4 p-4 rounded-xl border border-primary/20 bg-primary/5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold flex items-center gap-1.5 text-foreground">
                  <KeyRound size={15} className="text-primary" /> Prove Ownership of @{challenge.targetUsername}
                </h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  To prevent unauthorized claims, please verify you own this GitHub account.
                </p>
              </div>
              <Badge variant="outline" className="text-[10px] border-primary/30 text-primary shrink-0">
                Expires in 15m
              </Badge>
            </div>

            {/* Challenge Token Box */}
            <div className="p-3 rounded-lg bg-background/80 border border-border flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] text-muted-foreground block uppercase font-mono tracking-wider">
                  Temporary Verification Code
                </span>
                <code className="text-sm font-bold text-primary font-mono select-all">
                  {challenge.challengeCode}
                </code>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={copyChallengeCode}
                className="h-8 gap-1.5 text-xs shrink-0"
              >
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                {copied ? 'Copied' : 'Copy Code'}
              </Button>
            </div>

            {/* Instruction Steps */}
            <div className="space-y-1.5 text-xs text-muted-foreground bg-background/50 p-3 rounded-lg border border-border/50">
              <p className="font-semibold text-foreground flex items-center gap-1">
                <Info size={13} className="text-primary" /> Follow these 2 quick steps:
              </p>
              <ol className="list-decimal list-inside space-y-1 pl-1 text-[11px]">
                <li>
                  Open{' '}
                  <a
                    href="https://github.com/settings/profile"
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary underline font-medium inline-flex items-center gap-0.5"
                  >
                    GitHub Profile Settings <ExternalLink size={10} />
                  </a>{' '}
                  and temporarily paste this code into your <strong>Bio</strong> (or create a public Gist).
                </li>
                <li>
                  Click the button below to cryptographically verify and fetch your real stats.
                  <em> (You can delete the code from your bio immediately after verification!)</em>
                </li>
              </ol>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button
                onClick={handleVerifyOwnership}
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs h-9 gap-1.5"
              >
                <CheckCircle2 size={14} />
                {loading ? 'Verifying with GitHub...' : 'Verify Ownership & Sync Repos'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setChallenge(null)}
                disabled={loading}
                className="text-xs h-9 text-muted-foreground"
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          /* ================= STEP 1: INITIAL INPUT ================= */
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-secondary/30 border border-border/50 flex items-start gap-2.5 text-xs text-muted-foreground">
              <ShieldCheck size={16} className="text-primary shrink-0 mt-0.5" />
              <span>
                <strong>Anti-Fraud Verification:</strong> Fake profiles cannot claim another developer's GitHub. A challenge code is verified against your GitHub account bio before syncing.
              </span>
            </div>

            <form onSubmit={handleRequestChallenge} className="flex flex-col sm:flex-row items-center gap-2">
              <div className="relative w-full">
                <Input
                  placeholder="Enter your GitHub username (e.g. torvalds)"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="bg-secondary/40 border-border text-sm"
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto shrink-0 gap-1.5 bg-foreground text-background hover:bg-foreground/90 font-medium text-xs h-9"
              >
                <KeyRound size={14} />
                {loading ? 'Checking...' : 'Start Verification'}
              </Button>
            </form>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
