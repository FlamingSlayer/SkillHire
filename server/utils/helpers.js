/**
 * Async handler to wrap controller functions and catch errors
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Create a standardized API response
 */
const apiResponse = (res, statusCode, success, message, data = null) => {
  const response = { success, message };
  if (data !== null) response.data = data;
  return res.status(statusCode).json(response);
};

/**
 * Paginate query results
 */
const paginate = (page = 1, limit = 10) => {
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (safePage - 1) * safeLimit;
  return { skip, limit: safeLimit, page: safePage };
};

/**
 * Safely escape user strings before passing to MongoDB $regex
 */
const escapeRegex = (value) => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Validate and normalize HTTP/HTTPS URLs to prevent javascript:/data: XSS
 */
const sanitizeHttpUrl = (value) => {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return '';
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
};

module.exports = { asyncHandler, apiResponse, paginate, escapeRegex, sanitizeHttpUrl };
