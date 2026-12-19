import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { authAPI } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MailCheck, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function EmailVerificationBanner() {
  const { user, updateUser } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [step, setStep] = useState('idle'); // idle | sent
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user || user.isVerified || user.role === 'admin' || dismissed) {
    return null;
  }

  const handleSend = async () => {
    setBusy(true);
    try {
      const res = await authAPI.sendEmailVerificationOtp();
      const devOtp = import.meta.env.DEV ? res.data?.data?.devOtp : null;
      setStep('sent');
      if (devOtp) {
        toast.success(`Verification code (dev): ${devOtp}`, { duration: 8000 });
      } else {
        toast.success('Verification code sent to your email.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send verification code');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      toast.error('Enter the 6-digit code');
      return;
    }
    setBusy(true);
    try {
      await authAPI.confirmEmailVerificationOtp(otp.trim());
      toast.success('Email verified!');
      updateUser({ ...user, isVerified: true });
      setDismissed(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired code');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-4 p-3 rounded-md border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-2.5 text-sm">
        <MailCheck size={18} className="text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
        <div>
          <p className="font-medium text-amber-900 dark:text-amber-200">
            Verify your email ({user.email})
          </p>
          <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
            Build trust with employers and unlock verified account badges.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {step === 'idle' ? (
          <Button size="sm" variant="outline" onClick={handleSend} disabled={busy}>
            {busy ? 'Sending...' : 'Send Code'}
          </Button>
        ) : (
          <form onSubmit={handleConfirm} className="flex items-center gap-2">
            <Input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6-digit OTP"
              className="w-28 h-8 text-xs font-mono bg-background"
            />
            <Button size="sm" type="submit" disabled={busy}>
              {busy ? 'Verifying...' : 'Verify'}
            </Button>
          </form>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="p-1 text-amber-700 hover:text-amber-900 dark:text-amber-400"
          aria-label="Dismiss verification notice"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
