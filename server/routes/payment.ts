import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import * as paymentController from '../controllers/paymentController.js';

const router = Router();

// 1. POST /api/v1/payment/request - Initiate ZarinPal payment for an order
router.post('/request', authenticateToken, paymentController.requestPayment);

// 2. GET /api/v1/payment/verify - Payment gateway callback endpoint (Public for Shaparak redirect)
router.get('/verify', paymentController.verifyPayment);

export default router;
