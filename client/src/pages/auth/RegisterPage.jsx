import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import BrandMark from '@/components/BrandMark';
import OAuthButtons from '@/components/auth/OAuthButtons';
import { Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { getUtmAttribution, trackEvent } from '@/lib/utm';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const [role, setRole] = useState('worker');
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', password: '', confirmPassword: '',
    location: '', companyName: '', industry: '', preferredWorkType: 'remote',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!formData.name.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setFormError('Please provide a valid email address.');
      return;
    }
    if (formData.password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const utm = getUtmAttribution();
      await register({ ...formData, role, utm: utm?.lastTouch || undefined });
      trackEvent('user_registered', { role });
      setFormSuccess('Account created successfully. Opening your workspace...');
      toast.success('Account created');
      navigate(role === 'worker' ? '/worker/dashboard' : '/employer/dashboard');
    } catch (error) {
      const msg = error.response?.data?.message || 'Registration failed.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen flex items-center justify-center p-4 bg-background focus:outline-none">
      <Card className="w-full max-w-lg">
        <CardHeader className="space-y-3 border-b border-border">
          <Link to="/" className="inline-flex items-center gap-2 text-foreground w-fit">
            <BrandMark size={22} />
            <span className="font-display font-bold text-lg">SkillHire</span>
          </Link>
          <div>
            <CardTitle className="text-2xl">Open an account</CardTitle>
            <CardDescription>Choose your role and set up your profile</CardDescription>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <Tabs value={role} onValueChange={setRole} className="mb-5">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="worker">Specialist / Worker</TabsTrigger>
              <TabsTrigger value="employer">Client / Employer</TabsTrigger>
            </TabsList>
          </Tabs>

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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">{role === 'employer' ? 'Contact Name' : 'Full Name'}</Label>
                <Input id="name" name="name" value={formData.name} onChange={handleChange} placeholder="Your name" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" required />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 9876543210" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="location">Location</Label>
                <Input id="location" name="location" value={formData.location} onChange={handleChange} placeholder="City, Country" />
              </div>
            </div>

            {role === 'employer' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input id="companyName" name="companyName" value={formData.companyName} onChange={handleChange} placeholder="Your company" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="industry">Industry</Label>
                  <Input id="industry" name="industry" value={formData.industry} onChange={handleChange} placeholder="e.g. Software" />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input id="password" name="password" type={showPassword ? 'text' : 'password'} value={formData.password} onChange={handleChange} placeholder="Min 6 characters" className="pr-10" required />
                  <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <div className="relative">
                  <Input id="confirmPassword" name="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} value={formData.confirmPassword} onChange={handleChange} placeholder="Confirm password" className="pr-10" required />
                  <button type="button" aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? 'Creating account...' : `Create ${role === 'worker' ? 'Worker' : 'Employer'} Account`}
            </Button>
          </form>

          <OAuthButtons role={role} />

          <div className="mt-5 text-center text-sm text-muted-foreground">
            Already registered?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">Sign in</Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
