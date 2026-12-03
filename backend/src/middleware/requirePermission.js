import { getAdminFromRequest, isValidAdminApiKey } from './adminAuth.js';

/**
 * Restrict an admin route to one or more permissions.
 *
 * - Requests authenticated with the server-side ADMIN_API_KEY are trusted.
 * - super_admin always passes.
 * - Regular admins pass when they hold at least one listed permission.
 *
 * Can run after adminAuth (reusing req.admin / req.isAdminApiKey) or standalone.
 */
const LEGACY_PERMISSION_TO_MODULES = {
  manage_users: ['users', 'memberships', 'plans'],
  manage_courses: ['courses', 'live_sessions'],
  manage_events: ['events'],
  manage_community: ['community'],
  manage_mentor_groups: ['mentor_groups'],
  manage_shop: ['products', 'coupons', 'offers'],
  manage_orders: ['orders'],
  manage_content: ['podcasts', 'blogs', 'bookings', 'counseling', 'support', 'notifications', 'certificates'],
  manage_admins: ['settings'],
  view_analytics: ['analytics', 'revenue'],
};

export const requirePermission = (...permissions) => {
  return async (req, res, next) => {
    try {
      if (!req.admin && !req.isAdminApiKey) {
        const admin = await getAdminFromRequest(req);
        if (admin) {
          req.admin = admin;
        } else if (isValidAdminApiKey(req)) {
          req.isAdminApiKey = true;
        }
      }

      if (req.isAdminApiKey) return next();

      if (!req.admin) {
        return res.status(401).json({ success: false, message: 'Not authorized' });
      }

      if (req.admin.role === 'super_admin') return next();

      if (permissions.includes('super_admin')) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Super admin role required.'
        });
      }

      const adminPermissions = req.admin.permissions || [];
      let allowed = permissions.some((permission) => adminPermissions.includes(permission));

      if (!allowed && typeof req.admin.hasOperationPermission === 'function') {
        const opPerms = req.admin.operationPermissions || {};
        allowed = permissions.some((permission) => {
          const mods = LEGACY_PERMISSION_TO_MODULES[permission] || [];
          return mods.some((mod) => {
            const cfg = opPerms[mod];
            return cfg && typeof cfg === 'object' && Object.values(cfg).some((v) => v === true);
          });
        });
      }

      if (!allowed) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to perform this action'
        });
      }

      return next();
    } catch (error) {
      console.error('Admin permission error:', error);
      return res.status(500).json({ success: false, message: 'Permission check failed' });
    }
  };
};
