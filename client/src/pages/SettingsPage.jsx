import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { authAPI } from '@/services/api';
import { disconnectSocket } from '@/lib/socket';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { Lock, ShieldAlert, Settings } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) return toast.error('New password must be at least 6 characters');
    if (newPassword !== confirmPassword) return toast.error('Passwords do not match');

    setSavingPw(true);
    try {
      await authAPI.changePassword({ currentPassword, newPassword });
      toast.success('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setSavingPw(false);
    }
  };

  const handleDeactivate = async () => {
    setDeactivating(true);
    try {
      await authAPI.deactivateAccount();
      toast.success('Account deactivated');
      disconnectSocket();
      logout();
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not deactivate account');
    } finally {
      setDeactivating(false);
      setDeactivateOpen(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings size={22} /> Account Settings
        </h1>
        <p className="text-sm text-muted-foreground">Manage security and account preferences for {user?.email}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Lock size={18} /> Change Password
          </CardTitle>
          <CardDescription>
            {user?.authProvider && user.authProvider !== 'local'
              ? `Signed in via ${user.authProvider}. You can set a local password below.`
              : 'Use at least 6 characters for a strong password.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            {(!user?.authProvider || user.authProvider === 'local') && (
              <div className="space-y-1.5">
                <Label>Current Password</Label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>New Password</Label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Confirm New Password</Label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>
            <Button type="submit" disabled={savingPw}>
              {savingPw ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {user?.role !== 'admin' && (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-lg text-destructive flex items-center gap-2">
              <ShieldAlert size={18} /> Deactivate Account
            </CardTitle>
            <CardDescription>
              Deactivating hides your profile and prevents sign-in until reactivated by an administrator.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="destructive" onClick={() => setDeactivateOpen(true)}>
              Deactivate My Account
            </Button>
          </CardContent>
        </Card>
      )}

      <ConfirmDialog
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title="Deactivate your account?"
        description="You will be signed out immediately and your profile will no longer be visible."
        confirmLabel={deactivating ? 'Deactivating...' : 'Yes, Deactivate'}
        onConfirm={handleDeactivate}
      />
    </div>
  );
}
