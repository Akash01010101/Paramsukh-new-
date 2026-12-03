import express from 'express';
import { adminAuth, requireAdminOperation } from '../../middleware/adminAuth.js';
import { protectedRoutes } from '../../middleware/protectedRoutes.js';
import {
  createMembershipPlan,
  deleteMembershipPlan,
  getMembershipPlanById,
  listMembershipPlansAdmin,
  listMembershipPlansPublic,
  listMembershipPlansEligible,
  updateMembershipPlan,
  updateMembershipPlanStatus,
  getPlanEligibleCourses,
} from '../../controller/membership/membershipPlan.controller.js';
import {
  grantMembershipByAdmin,
  listAdminGrantedMemberships,
  revokeAdminGrantedMembership,
  extendAdminGrantedMembership,
} from '../../controller/membership/membershipGrant.controller.js';

const router = express.Router();

// Public plans for app/web purchase screens
router.get('/public', listMembershipPlansPublic);
// Authenticated plans annotated with per-user coverage (owned/included/upgrade)
router.get('/eligible', protectedRoutes, listMembershipPlansEligible);
router.get('/:planSlug/eligible-courses', getPlanEligibleCourses);

// Admin plan management
router.get('/', adminAuth, requireAdminOperation('plans', 'view'), listMembershipPlansAdmin);
router.post('/', adminAuth, requireAdminOperation('plans', 'create'), createMembershipPlan);
router.get('/admin/grants', adminAuth, requireAdminOperation('memberships', 'view'), listAdminGrantedMemberships);
router.post('/admin/grants', adminAuth, requireAdminOperation('memberships', 'create'), grantMembershipByAdmin);
router.patch('/admin/grants/:id/revoke', adminAuth, requireAdminOperation('memberships', 'edit'), revokeAdminGrantedMembership);
router.patch('/admin/grants/:id/extend', adminAuth, requireAdminOperation('memberships', 'edit'), extendAdminGrantedMembership);
router.get('/:id', adminAuth, requireAdminOperation('plans', 'view'), getMembershipPlanById);
router.patch('/:id', adminAuth, requireAdminOperation('plans', 'edit'), updateMembershipPlan);
router.patch('/:id/status', adminAuth, requireAdminOperation('plans', 'edit'), updateMembershipPlanStatus);
router.delete('/:id', adminAuth, requireAdminOperation('plans', 'delete'), deleteMembershipPlan);

export default router;
