import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { authAPI } from '@/services/api';
import { Github } from 'lucide-react';
import toast from 'react-hot-toast';

export default function OAuthButtons({ role = 'worker' }) {
  const [providers, setProviders] = useState({ google: false, github: false });

  useEffect(() => {
    authAPI
      .getOAuthProviders()
      .then((res) => {
        if (res.data?.data) setProviders(res.data.data);
      })
      .catch(() => {});
  }, []);

  const handleOAuth = (provider) => {
    if (!providers[provider]) {
      toast.error(
        `${provider === 'google' ? 'Google' : 'GitHub'} OAuth keys are not configured in server/.env yet.`
      );
      return;
    }
    window.location.href = `/api/auth/oauth/${provider}?role=${encodeURIComponent(role)}`;
  };

  const hasGoogle = Boolean(providers.google);
  const hasGithub = Boolean(providers.github);
  if (!hasGoogle && !hasGithub) return null;

  return (
    <div className="space-y-3 pt-4">
      <div className="relative flex items-center justify-center text-xs uppercase text-muted-foreground">
        <span className="w-full border-t border-border" />
        <span className="bg-card px-2.5 shrink-0">Or continue with</span>
        <span className="w-full border-t border-border" />
      </div>

      <div className={`grid gap-2.5 ${hasGoogle && hasGithub ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {hasGoogle && (
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOAuth('google')}
            className="gap-2 text-xs"
          >
            <span aria-hidden="true" className="font-bold text-sm">G</span>
            <span>Google</span>
          </Button>
        )}

        {hasGithub && (
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOAuth('github')}
            className="gap-2 text-xs"
          >
            <Github size={14} />
            <span>GitHub</span>
          </Button>
        )}
      </div>
    </div>
  );
}
