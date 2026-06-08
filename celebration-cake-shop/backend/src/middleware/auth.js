/**
 * Authentication & Authorization Middleware
 * JWT verification + Role-Based Access Control (RBAC)
 */

const jwt = require('jsonwebtoken');
const { User, Role } = require('../models');

/**
 * Verify JWT token and attach user to request
 */
const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Access token required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id, {
      include: [{ model: Role, as: 'role' }],
      attributes: { exclude: ['passwordHash', 'refreshToken'] },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'User not found or suspended' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
};

/**
 * Role-based access control factory
 * Usage: authorize('admin', 'super_admin')
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required' });
  if (!roles.includes(req.user.role?.name)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role: ${roles.join(' or ')}`,
    });
  }
  next();
};

/**
 * Check specific permission in role's permission object
 */
const hasPermission = (permission) => (req, res, next) => {
  const userPermissions = req.user?.role?.permissions || {};
  if (!userPermissions[permission] && req.user?.role?.name !== 'super_admin') {
    return res.status(403).json({ success: false, message: `Missing permission: ${permission}` });
  }
  next();
};

/**
 * Audit log middleware - records sensitive actions
 */
const auditAction = (action) => async (req, res, next) => {
  const { AuditLog } = require('../models');
  res.on('finish', async () => {
    if (res.statusCode < 400) {
      await AuditLog.create({
        userId: req.user?.id,
        action,
        resource: req.baseUrl.split('/').pop(),
        resourceId: req.params.id,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        requestId: req.id,
        metadata: { method: req.method, url: req.originalUrl, statusCode: res.statusCode },
      }).catch(() => {});
    }
  });
  next();
};

module.exports = { authenticate, authorize, hasPermission, auditAction };
