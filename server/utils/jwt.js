const jwt = require('jsonwebtoken');

const ACCESS_COOKIE = 'accessToken';
const REFRESH_COOKIE = 'refreshToken';

const getCookieOptions = (maxAgeMs, cookiePath = '/') => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: cookiePath,
  maxAge: maxAgeMs,
});

const parseCookies = (cookieHeader = '') => {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
};

const generateAccessToken = (userId, tokenVersion = 0) =>
  jwt.sign({ id: userId, tv: tokenVersion }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '15m',
  });

const generateRefreshToken = (userId, tokenVersion = 0) =>
  jwt.sign({ id: userId, tv: tokenVersion }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d',
  });

const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie(ACCESS_COOKIE, accessToken, getCookieOptions(15 * 60 * 1000, '/'));
  res.cookie(REFRESH_COOKIE, refreshToken, getCookieOptions(7 * 24 * 60 * 60 * 1000, '/api/auth'));
};

const clearAuthCookies = (res) => {
  res.clearCookie(ACCESS_COOKIE, getCookieOptions(0, '/'));
  res.clearCookie(REFRESH_COOKIE, getCookieOptions(0, '/api/auth'));
};

const verifyAccessToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

const verifyRefreshToken = (token) => jwt.verify(token, process.env.JWT_REFRESH_SECRET);

module.exports = {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  parseCookies,
  generateAccessToken,
  generateRefreshToken,
  setAuthCookies,
  clearAuthCookies,
  verifyAccessToken,
  verifyRefreshToken,
};
