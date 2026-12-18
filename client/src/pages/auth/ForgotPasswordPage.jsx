import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import BrandMark from '@/components/BrandMark';
import CopyButton from '@/components/common/CopyButton';
import { ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { authAPI } from '@/services/api';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devResetToken, setDevResetToken] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!email.trim() || !email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await authAPI.forgotPassword(email.trim());
      setDevResetToken(res.data?.data?.devResetToken || '');
      setSent(true);
      toast.success('If an account exists, a reset link has been sent.');
    } catch (error) {
      const msg = error.response?.data?.message || 'Unable to process reset request right now.';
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
            <CardTitle className="text-2xl">Reset your password</CardTitle>
            <CardDescription>
              {sent ? 'Check your email for reset instructions' : "Enter your email and we'll send you a reset link"}
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {!sent ? (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {formError && (
                <div role="alert" className="p-3 rounded-sm bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </Button>
            </form>
          ) : (
            <div role="status" className="py-2 space-y-4">
              <div className="p-3 rounded-sm bg-emerald-500/10 border border-emerald-600/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2">
                <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                <span>
                  Reset instructions dispatched for <strong className="text-foreground">{email}</strong>.
                </span>
              </div>

              {devResetToken && (
                <div className="p-3 rounded-sm bg-secondary/60 border border-border space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-xs font-semibold text-foreground">Demo Reset Token</p>
                    <CopyButton text={devResetToken} label="Copy token" />
                  </div>
                  <p className="font-mono text-[11px] break-all text-muted-foreground">{devResetToken}</p>
                  <Link
                    to={`/reset-password?token=${encodeURIComponent(devResetToken)}`}
                    className="inline-block text-xs font-semibold text-primary hover:underline"
                  >
                    Proceed to Reset Password →
                  </Link>
                </div>
              )}

              <div className="flex justify-center gap-2">
                <Link to="/reset-password">
                  <Button size="sm">Enter Reset Token</Button>
                </Link>
                <Button size="sm" variant="outline" onClick={() => setSent(false)}>Send again</Button>
              </div>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link to="/login" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
              <ArrowLeft size={14} /> Back to login
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
