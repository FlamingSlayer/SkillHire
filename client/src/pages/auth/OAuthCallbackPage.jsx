import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import toast from 'react-hot-toast';

export default function OAuthCallbackPage() {
  const { completeOAuthLogin } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    const params = new URLSearchParams(hash);
    const accessToken = params.get('accessToken');
    const refreshToken = params.get('refreshToken');

    if (!accessToken || !refreshToken) {
      setError('Authentication response was incomplete.');
      return;
    }

    // Remove tokens from URL bar immediately
    window.history.replaceState(null, '', window.location.pathname);

    completeOAuthLogin(accessToken, refreshToken)
      .then((user) => {
        toast.success(`Signed in as ${user.name}`);
        if (user.role === 'employer') navigate('/employer/dashboard', { replace: true });
        else if (user.role === 'admin') navigate('/admin/dashboard', { replace: true });
        else navigate('/worker/dashboard', { replace: true });
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to complete OAuth sign-in.');
      });
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-sm font-medium text-destructive">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/login', { replace: true })}
          className="text-sm text-primary font-semibold hover:underline"
        >
          Back to Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-muted-foreground text-sm">
      <div className="h-8 w-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      <span>Completing sign-in...</span>
    </div>
  );
}
