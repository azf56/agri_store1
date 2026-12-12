import { Router } from 'express';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import {
  validateCoupon,
  adminGetAllCoupons,
  adminCreateCoupon,
  adminUpdateCoupon,
  adminDeleteCoupon,
} from '../controllers/couponController.js';

const router = Router();

// Public/Farmer coupon validation
router.post('/validate', authenticateToken, validateCoupon);

// Admin coupon management
router.get('/admin', authenticateToken, requireAdmin, adminGetAllCoupons);
router.post('/admin', authenticateToken, requireAdmin, adminCreateCoupon);
router.put('/admin/:id', authenticateToken, requireAdmin, adminUpdateCoupon);
router.delete('/admin/:id', authenticateToken, requireAdmin, adminDeleteCoupon);

export default router;
