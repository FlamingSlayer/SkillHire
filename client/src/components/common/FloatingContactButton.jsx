import { useState } from 'react';
import { MessageCircle, CheckCircle2, AlertCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import CopyButton from '@/components/common/CopyButton';
import { getUtmAttribution, trackEvent } from '@/lib/utm';

export default function FloatingContactButton() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', topic: 'General Support', message: '' });
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!form.email.trim() || !form.email.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }
    if (form.message.trim().length < 10) {
      setError('Please include at least 10 characters describing your question.');
      return;
    }

    const utm = getUtmAttribution();
    trackEvent('contact_support_submitted', {
      topic: form.topic,
      hasUtm: !!utm?.lastTouch,
    });

    setSubmitted(true);
    setForm({ name: '', email: '', topic: 'General Support', message: '' });
  };

  return (
    <>
      <button
        type="button"
        data-no-print="true"
        onClick={() => {
          setSubmitted(false);
          setError('');
          setOpen(true);
        }}
        aria-label="Open support contact dialog"
        className="no-print fixed bottom-5 right-5 z-40 h-11 inline-flex items-center gap-2 rounded-sm bg-primary text-primary-foreground border border-primary px-4 text-sm font-semibold shadow-md hover:bg-foreground hover:text-background hover:border-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <MessageCircle size={16} />
        <span>Contact Support</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Contact SkillHire Support</DialogTitle>
            <DialogDescription>
              Questions about escrow contracts, skill verification, or account access? Send a note below.
            </DialogDescription>
          </DialogHeader>

          <div className="mb-4 p-3 rounded-sm bg-secondary/50 border border-border flex items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                Direct Email
              </span>
              <span className="text-sm font-semibold text-foreground">support@skillhire.example</span>
            </div>
            <CopyButton text="support@skillhire.example" label="Copy email" />
          </div>

          {submitted ? (
            <div role="status" className="p-4 rounded-sm bg-emerald-500/10 border border-emerald-600/30 space-y-3">
              <div className="flex items-start gap-2 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold">Inquiry recorded</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Thank you. Your support request has been logged and our team will reply by email.
                  </p>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={() => setSubmitted(false)}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
              {error && (
                <div role="alert" className="p-3 rounded-sm bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="contact-name">Your Name</Label>
                  <Input
                    id="contact-name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Full name"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="contact-email">Email</Label>
                  <Input
                    id="contact-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="contact-topic">Topic</Label>
                <select
                  id="contact-topic"
                  value={form.topic}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  className="flex h-10 w-full rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:border-foreground focus-visible:ring-1 focus-visible:ring-foreground"
                >
                  <option value="General Support">General Support</option>
                  <option value="Escrow & Payouts">Escrow & Payouts</option>
                  <option value="Assessments & Verification">Assessments & Verification</option>
                  <option value="Bug Report">Bug Report</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="contact-message">Message</Label>
                <textarea
                  id="contact-message"
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Describe how we can help..."
                  className="flex w-full rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-foreground focus-visible:ring-1 focus-visible:ring-foreground"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Send Message</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
