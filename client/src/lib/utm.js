const UTM_STORAGE_KEY = 'skillhire_utm_attribution';
const EVENTS_STORAGE_KEY = 'skillhire_analytics_events';
const COOKIE_CONSENT_KEY = 'skillhire_cookie_consent';
const UTM_COOKIE_NAME = 'skillhire_utm';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref'];

export function readBrowserCookie(name) {
  try {
    const cookies = document.cookie ? document.cookie.split('; ') : [];
    const prefix = `${encodeURIComponent(name)}=`;
    for (const part of cookies) {
      if (part.startsWith(prefix)) {
        return decodeURIComponent(part.slice(prefix.length));
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function setBrowserCookie(name, value, maxAgeSeconds = 31536000) {
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie write errors in restricted contexts
  }
}

export function deleteBrowserCookie(name) {
  setBrowserCookie(name, '', 0);
}

export function getCookieConsentLevel() {
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.level === 'all' || parsed?.level === 'essential') {
        return parsed.level;
      }
    }
  } catch {
    // Fallback to browser cookie
  }
  const cookieVal = readBrowserCookie(COOKIE_CONSENT_KEY);
  return cookieVal === 'all' || cookieVal === 'essential' ? cookieVal : null;
}

export function clearOptionalTrackingData() {
  try {
    localStorage.removeItem(UTM_STORAGE_KEY);
    sessionStorage.removeItem(EVENTS_STORAGE_KEY);
    deleteBrowserCookie(UTM_COOKIE_NAME);
  } catch {
    // Ignore storage cleanup errors
  }
}

export function captureUtmParams() {
  try {
    if (getCookieConsentLevel() !== 'all') {
      return null;
    }

    const params = new URLSearchParams(window.location.search);
    const captured = {};
    let hasUtm = false;

    for (const key of UTM_KEYS) {
      const val = params.get(key);
      if (val) {
        captured[key] = val.trim();
        hasUtm = true;
      }
    }

    if (hasUtm) {
      const existing = getUtmAttribution();
      const payload = {
        firstTouch: existing?.firstTouch || {
          ...captured,
          landingPath: window.location.pathname,
          capturedAt: new Date().toISOString(),
        },
        lastTouch: {
          ...captured,
          landingPath: window.location.pathname,
          capturedAt: new Date().toISOString(),
        },
      };
      localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(payload));
      setBrowserCookie(UTM_COOKIE_NAME, JSON.stringify(captured), 60 * 60 * 24 * 30);
      return payload;
    }

    return getUtmAttribution();
  } catch {
    return null;
  }
}

export function getUtmAttribution() {
  try {
    if (getCookieConsentLevel() !== 'all') {
      return null;
    }
    const raw = localStorage.getItem(UTM_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function trackEvent(eventName, metadata = {}) {
  try {
    if (getCookieConsentLevel() !== 'all') {
      return null;
    }

    const attribution = getUtmAttribution();
    const entry = {
      event: eventName,
      path: window.location.pathname,
      timestamp: new Date().toISOString(),
      utm: attribution?.lastTouch || null,
      ...metadata,
    };

    const existingRaw = sessionStorage.getItem(EVENTS_STORAGE_KEY);
    const existing = existingRaw ? JSON.parse(existingRaw) : [];
    const next = [...existing.slice(-49), entry];
    sessionStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(next));
    return entry;
  } catch {
    return null;
  }
}
