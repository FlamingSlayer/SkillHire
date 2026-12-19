const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const stripUnsafeKeys = (value) => {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      value[i] = stripUnsafeKeys(value[i]);
    }
    return value;
  }

  for (const key of Object.keys(value)) {
    if (BLOCKED_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
      delete value[key];
      continue;
    }
    value[key] = stripUnsafeKeys(value[key]);
  }
  return value;
};

const sanitizeRequest = (req, _res, next) => {
  if (req.body) stripUnsafeKeys(req.body);
  if (req.query) stripUnsafeKeys(req.query);
  if (req.params) stripUnsafeKeys(req.params);
  next();
};

module.exports = { sanitizeRequest };
