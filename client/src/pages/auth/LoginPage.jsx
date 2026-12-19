import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import BrandMark from '@/components/BrandMark';
import OAuthButtons from '@/components/auth/OAuthButtons';
import CopyButton from '@/components/common/CopyButton';
import { Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { trackEvent } from '@/lib/utm';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const oauthErr = searchParams.get('oauthError');
    if (oauthErr) setFormError(oauthErr);
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!email.trim() || !email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setFormError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      trackEvent('user_login', { role: user.role });
      setFormSuccess(`Signed in as ${user.name}. Redirecting to workspace...`);
      toast.success(`Signed in as ${user.name}`);
      switch (user.role) {
        case 'worker': navigate('/worker/dashboard'); break;
        case 'employer': navigate('/employer/dashboard'); break;
        case 'admin': navigate('/admin/dashboard'); break;
        default: navigate('/');
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Invalid email or password.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen flex items-center justify-center p-4 bg-background focus:outline-none">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-3 border-b border-border">
          <Link to="/" className="inline-flex items-center gap-2 text-foreground w-fit">
            <BrandMark size={22} />
            <span className="font-display font-bold text-lg">SkillHire</span>
          </Link>
          <div>
            <CardTitle className="text-2xl">Sign in</CardTitle>
            <CardDescription>Access your workspace and active contracts</CardDescription>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {formError && (
              <div role="alert" className="p-3 rounded-sm bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            {formSuccess && (
              <div role="status" className="p-3 rounded-sm bg-emerald-500/10 border border-emerald-600/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 size={15} className="shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!formError}
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <OAuthButtons />

          <div className="mt-5 text-center text-sm text-muted-foreground">
            New to SkillHire?{' '}
            <Link to="/register" className="text-primary font-semibold hover:underline">
              Create an account
            </Link>
          </div>

          {import.meta.env.DEV && (
            <div className="mt-5 p-3.5 rounded-sm bg-secondary/60 border border-border space-y-2.5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Demo Accounts
              </p>
              {[
                { role: 'Worker', email: 'priya@example.com', pass: 'password123' },
                { role: 'Employer', email: 'abc@example.com', pass: 'password123' },
                { role: 'Admin', email: 'admin@hiringplatform.com', pass: 'admin123' },
              ].map((acc) => (
                <div key={acc.role} className="flex items-center justify-between gap-2 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => { setEmail(acc.email); setPassword(acc.pass); setFormError(''); }}
                    className="text-left text-muted-foreground hover:text-primary transition-colors"
                  >
                    <span className="text-foreground font-semibold">{acc.role}:</span> {acc.email}
                  </button>
                  <CopyButton text={acc.email} label="Copy" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
