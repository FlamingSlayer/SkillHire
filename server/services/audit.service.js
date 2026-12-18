const AdminAuditLog = require('../models/AdminAuditLog');

const logAdminAction = async ({ adminId, action, targetType = 'system', targetId = '', details = '', metadata = {} }) => {
  try {
    if (!adminId || !action) return null;
    return await AdminAuditLog.create({
      adminId,
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      details,
      metadata,
    });
  } catch (err) {
    console.warn('Admin audit log write failed:', err.message);
    return null;
  }
};

module.exports = { logAdminAction };
