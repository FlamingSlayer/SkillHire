import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  captureUtmParams,
  clearOptionalTrackingData,
  getCookieConsentLevel,
  setBrowserCookie,
  trackEvent,
} from '@/lib/utm';

const COOKIE_KEY = 'skillhire_cookie_consent';

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const level = getCookieConsentLevel();
    if (!level) {
      setVisible(true);
    }
  }, []);

  const handleChoice = (level) => {
    localStorage.setItem(COOKIE_KEY, JSON.stringify({ level, savedAt: new Date().toISOString() }));
    setBrowserCookie(COOKIE_KEY, level, 60 * 60 * 24 * 365);

    if (level === 'all') {
      captureUtmParams();
      trackEvent('cookie_consent', { level });
    } else {
      clearOptionalTrackingData();
    }

    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      role="region"
      aria-label="Cookie preferences"
      data-no-print="true"
      className="no-print fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-40 rounded-md bg-card text-card-foreground border border-border shadow-lg p-5"
    >
      <div className="space-y-3">
        <div>
          <p className="font-display text-sm font-bold text-foreground">Cookie preferences</p>
          <p className="text-xs text-muted-foreground leading-relaxed mt-1">
            We use essential storage for sign-in sessions and optional campaign attribution to measure referrals.{' '}
            <Link to="/privacy-policy" className="text-primary font-semibold hover:underline">
              Privacy Policy
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => handleChoice('all')}>
            Accept all
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleChoice('essential')}>
            Essential only
          </Button>
        </div>
      </div>
    </aside>
  );
}
