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
      className="no-print fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-sm text-card-foreground border-t border-border shadow-md px-4 py-2.5"
    >
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:pr-28">
        <p className="text-xs text-muted-foreground leading-snug">
          We use essential storage for sign-in sessions and optional referral analytics.{' '}
          <Link to="/privacy-policy" className="text-primary font-semibold hover:underline">
            Privacy Policy
          </Link>
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <Button size="sm" className="h-7 text-xs px-3" onClick={() => handleChoice('all')}>
            Accept all
          </Button>
          <Button size="sm" variant="outline" className="h-7 text-xs px-3" onClick={() => handleChoice('essential')}>
            Essential only
          </Button>
        </div>
      </div>
    </aside>
  );
}
