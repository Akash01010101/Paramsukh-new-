import express from 'express';
import { protectedRoutes } from '../../middleware/protectedRoutes.js';
import { getMyCoupons } from '../../controller/coupons/user.coupons.controller.js';
import { getAvailableCoupons } from '../../controller/coupons/admin.coupons.controller.js';

const router = express.Router();

router.use(protectedRoutes);

router.get('/mine', getMyCoupons);
router.get('/available', getAvailableCoupons);

export default router;
