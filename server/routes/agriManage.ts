import { Router } from 'express';
import {
  getStoreProducts,
  getFarmerPrescriptions,
  syncOrderWebhook,
  getSyncLogs,
  getIntegrationConfig,
  updateIntegrationConfig,
} from '../controllers/agriManageController.js';
import { authenticateToken, requireAdmin, optionalAuth } from '../middleware/auth.js';

const router = Router();

// ==========================================
// 1. Store Live Catalog API (Consumed by AgriManage)
// ==========================================
// GET /api/v1/store/products
router.get('/store/products', getStoreProducts);

// ==========================================
// 2. Farmer Prescriptions & Recommendations from AgriManage
// ==========================================
// GET /api/v1/agrimanage/prescriptions
router.get('/prescriptions', optionalAuth, getFarmerPrescriptions);

// ==========================================
// 3. Order Settlement Sync Webhook
// ==========================================
// POST /api/v1/agrimanage/sync-order/:orderId
router.post('/sync-order/:orderId', authenticateToken, syncOrderWebhook);

// ==========================================
// 4. Monitoring & Logs (Admin / Owner)
// ==========================================
// GET /api/v1/agrimanage/logs
router.get('/logs', authenticateToken, getSyncLogs);

// ==========================================
// 5. Config Settings
// ==========================================
// GET /api/v1/agrimanage/config
router.get('/config', optionalAuth, getIntegrationConfig);

// POST /api/v1/agrimanage/config
router.post('/config', authenticateToken, requireAdmin, updateIntegrationConfig);

export default router;
