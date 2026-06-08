/**
 * Super Admin Routes - Full system control, analytics, user management, K8s monitoring
 */
const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const axios = require('axios');
const { User, Role, Order, Cake, Branch, AuditLog, sequelize } = require('../models');
const { authenticate, authorize, auditAction } = require('../middleware/auth');
const logger = require('../utils/logger');

router.use(authenticate, authorize('super_admin'));

// ─── User Management ──────────────────────────────────────────────────────────

/**
 * GET /api/super-admin/users
 * All users with role filter
 */
router.get('/users', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role, search, status } = req.query;
    const where = {};
    if (status === 'active') where.isActive = true;
    if (status === 'suspended') where.isActive = false;
    if (search) {
      where[Op.or] = [
        { firstName: { [Op.iLike]: `%${search}%` } },
        { lastName: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const include = [{ model: Role, attributes: ['id', 'name', 'permissions'] }];
    if (role) {
      include[0].where = { name: role };
    }

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password', 'refreshToken', 'passwordResetToken'] },
      include,
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit)
    });

    res.json({ users: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / parseInt(limit)) });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/super-admin/users/admin
 * Create a new admin user
 */
router.post('/users/admin', auditAction('CREATE_ADMIN'), async (req, res, next) => {
  try {
    const { firstName, lastName, email, password, branchId } = req.body;
    const bcrypt = require('bcryptjs');

    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(409).json({ message: 'Email already in use' });

    const adminRole = await Role.findOne({ where: { name: 'admin' } });
    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      firstName, lastName, email, password: hashedPassword,
      roleId: adminRole.id, branchId: branchId || null,
      isEmailVerified: true, isActive: true
    });

    logger.info(`Admin created: ${user.email} by super admin ${req.user.id}`);
    res.status(201).json({ message: 'Admin created', user: { ...user.toJSON(), password: undefined } });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/super-admin/users/:id/suspend
 * Suspend or reactivate user
 */
router.patch('/users/:id/suspend', auditAction('SUSPEND_USER'), async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.id === req.user.id) return res.status(400).json({ message: 'Cannot suspend yourself' });
    await user.update({ isActive: !user.isActive });
    res.json({ message: `User ${user.isActive ? 'reactivated' : 'suspended'}`, isActive: user.isActive });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/super-admin/users/:id
 * Delete user account
 */
router.delete('/users/:id', auditAction('DELETE_USER'), async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.id === req.user.id) return res.status(400).json({ message: 'Cannot delete yourself' });
    await user.destroy();
    res.json({ message: 'User deleted' });
  } catch (err) {
    next(err);
  }
});

// ─── Branch Management ────────────────────────────────────────────────────────

router.get('/branches', async (req, res, next) => {
  try {
    const branches = await Branch.findAll({ include: [{ model: User, as: 'staff', attributes: ['id', 'firstName', 'lastName', 'email'] }] });
    res.json(branches);
  } catch (err) {
    next(err);
  }
});

router.post('/branches', auditAction('CREATE_BRANCH'), async (req, res, next) => {
  try {
    const branch = await Branch.create(req.body);
    res.status(201).json(branch);
  } catch (err) {
    next(err);
  }
});

router.put('/branches/:id', auditAction('UPDATE_BRANCH'), async (req, res, next) => {
  try {
    const branch = await Branch.findByPk(req.params.id);
    if (!branch) return res.status(404).json({ message: 'Branch not found' });
    await branch.update(req.body);
    res.json(branch);
  } catch (err) {
    next(err);
  }
});

// ─── Revenue Analytics ────────────────────────────────────────────────────────

/**
 * GET /api/super-admin/analytics
 * Full revenue and performance analytics
 */
router.get('/analytics', async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const dateFilter = {};
    if (from) dateFilter[Op.gte] = new Date(from);
    if (to) dateFilter[Op.lte] = new Date(to);
    const hasDateFilter = Object.keys(dateFilter).length > 0;

    const [
      totalRevenue, totalOrders, totalUsers, totalCakes,
      monthlyRevenue, branchRevenue, topCakes
    ] = await Promise.all([
      Order.sum('totalAmount', { where: { status: 'delivered', ...(hasDateFilter ? { createdAt: dateFilter } : {}) } }),
      Order.count({ where: { ...(hasDateFilter ? { createdAt: dateFilter } : {}) } }),
      User.count(),
      Cake.count({ where: { isActive: true } }),
      // Monthly trend (last 12 months)
      sequelize.query(`
        SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') as month,
               COUNT(*) as orders,
               COALESCE(SUM(CASE WHEN status='delivered' THEN total_amount END), 0) as revenue
        FROM orders
        WHERE created_at >= NOW() - INTERVAL '12 months'
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY DATE_TRUNC('month', created_at) ASC
      `, { type: sequelize.QueryTypes.SELECT }),
      // Revenue by branch
      sequelize.query(`
        SELECT b.name as branch, 
               COUNT(o.id) as orders,
               COALESCE(SUM(o.total_amount), 0) as revenue
        FROM branches b
        LEFT JOIN orders o ON o.branch_id = b.id AND o.status='delivered'
        GROUP BY b.id, b.name
        ORDER BY revenue DESC
      `, { type: sequelize.QueryTypes.SELECT }),
      // Top selling cakes
      sequelize.query(`
        SELECT c.id, c.name, c.category, c.images[1] as image,
               COUNT(oi.id) as units_sold,
               COALESCE(SUM(oi.total_price), 0) as revenue
        FROM cakes c
        JOIN order_items oi ON oi.cake_id = c.id
        JOIN orders o ON oi.order_id = o.id
        WHERE o.status = 'delivered'
        GROUP BY c.id, c.name, c.category, c.images
        ORDER BY units_sold DESC
        LIMIT 10
      `, { type: sequelize.QueryTypes.SELECT })
    ]);

    res.json({ totalRevenue: totalRevenue || 0, totalOrders, totalUsers, totalCakes, monthlyRevenue, branchRevenue, topCakes });
  } catch (err) {
    next(err);
  }
});

// ─── Audit Logs ───────────────────────────────────────────────────────────────

router.get('/audit-logs', async (req, res, next) => {
  try {
    const { page = 1, limit = 50, action, userId, from, to } = req.query;
    const where = {};
    if (action) where.action = { [Op.iLike]: `%${action}%` };
    if (userId) where.userId = userId;
    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt[Op.gte] = new Date(from);
      if (to) where.createdAt[Op.lte] = new Date(to);
    }

    const { count, rows } = await AuditLog.findAndCountAll({
      where,
      include: [{ model: User, attributes: ['firstName', 'lastName', 'email'] }],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit)
    });

    res.json({ logs: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / parseInt(limit)) });
  } catch (err) {
    next(err);
  }
});

// ─── System Monitoring ────────────────────────────────────────────────────────

/**
 * GET /api/super-admin/monitoring/health
 * Application health metrics
 */
router.get('/monitoring/health', async (req, res, next) => {
  try {
    const memUsage = process.memoryUsage();
    const uptime = process.uptime();

    // Check database
    let dbStatus = 'healthy';
    try {
      await sequelize.authenticate();
    } catch {
      dbStatus = 'unhealthy';
    }

    res.json({
      status: 'healthy',
      uptime: Math.floor(uptime),
      memory: {
        rss: Math.round(memUsage.rss / 1024 / 1024) + 'MB',
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + 'MB',
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + 'MB'
      },
      database: dbStatus,
      nodeVersion: process.version,
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/super-admin/monitoring/kubernetes
 * Kubernetes cluster overview (via K8s API)
 */
router.get('/monitoring/kubernetes', async (req, res, next) => {
  try {
    const K8S_API = process.env.K8S_API_URL || 'http://localhost:8001';
    const [podsRes, nodesRes, deploymentsRes] = await Promise.all([
      axios.get(`${K8S_API}/api/v1/namespaces/cake-shop/pods`).catch(() => null),
      axios.get(`${K8S_API}/api/v1/nodes`).catch(() => null),
      axios.get(`${K8S_API}/apis/apps/v1/namespaces/cake-shop/deployments`).catch(() => null)
    ]);

    const formatPods = (data) => (data?.items || []).map(p => ({
      name: p.metadata.name,
      status: p.status.phase,
      ready: p.status.containerStatuses?.every(c => c.ready) || false,
      restarts: p.status.containerStatuses?.reduce((s, c) => s + c.restartCount, 0) || 0,
      node: p.spec.nodeName,
      age: p.metadata.creationTimestamp
    }));

    res.json({
      pods: formatPods(podsRes?.data),
      nodes: (nodesRes?.data?.items || []).map(n => ({
        name: n.metadata.name,
        status: n.status.conditions?.find(c => c.type === 'Ready')?.status,
        cpu: n.status.capacity?.cpu,
        memory: n.status.capacity?.memory
      })),
      deployments: (deploymentsRes?.data?.items || []).map(d => ({
        name: d.metadata.name,
        replicas: d.status.replicas,
        ready: d.status.readyReplicas,
        available: d.status.availableReplicas
      }))
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/super-admin/monitoring/metrics
 * Prometheus metrics summary
 */
router.get('/monitoring/metrics', async (req, res, next) => {
  try {
    const PROM_URL = process.env.PROMETHEUS_URL || 'http://prometheus:9090';

    const queries = {
      httpRequestRate: `rate(http_requests_total[5m])`,
      errorRate: `rate(http_requests_total{status=~"5.."}[5m])`,
      avgLatency: `histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))`,
      memoryUsage: `process_resident_memory_bytes`
    };

    const results = {};
    for (const [key, query] of Object.entries(queries)) {
      try {
        const resp = await axios.get(`${PROM_URL}/api/v1/query`, { params: { query } });
        results[key] = resp.data?.data?.result?.[0]?.value?.[1] || 0;
      } catch {
        results[key] = null;
      }
    }

    res.json(results);
  } catch (err) {
    next(err);
  }
});

// ─── Role Management ──────────────────────────────────────────────────────────

router.get('/roles', async (req, res, next) => {
  try {
    const roles = await Role.findAll({ order: [['name', 'ASC']] });
    res.json(roles);
  } catch (err) {
    next(err);
  }
});

router.put('/roles/:id/permissions', auditAction('UPDATE_ROLE_PERMISSIONS'), async (req, res, next) => {
  try {
    const role = await Role.findByPk(req.params.id);
    if (!role) return res.status(404).json({ message: 'Role not found' });
    await role.update({ permissions: req.body.permissions });
    res.json(role);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
