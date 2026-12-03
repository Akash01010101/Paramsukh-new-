import express from 'express';
import { adminAuth, requireAdminOperation } from '../../middleware/adminAuth.js';
import {
  createCoupon,
  getAllCoupons,
  getCouponById,
  updateCoupon,
  deleteCoupon
} from '../../controller/coupons/admin.coupons.controller.js';

const router = express.Router();

router.post('/', adminAuth, requireAdminOperation('coupons', 'create'), createCoupon);
router.get('/', adminAuth, requireAdminOperation('coupons', 'view'), getAllCoupons);
router.get('/:id', adminAuth, requireAdminOperation('coupons', 'view'), getCouponById);
router.put('/:id', adminAuth, requireAdminOperation('coupons', 'edit'), updateCoupon);
router.delete('/:id', adminAuth, requireAdminOperation('coupons', 'delete'), deleteCoupon);

export default router;
