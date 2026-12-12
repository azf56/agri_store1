import { Router } from 'express';
import { authenticateToken, requireExpertOrAdmin, requireAdmin } from '../middleware/auth.js';
import {
  createRecommendation,
  getMyRecommendations,
  acceptRecommendation,
  adminGetAllRecommendations,
  getFarmersListForExpert,
} from '../controllers/recommendationController.js';

const router = Router();

// Farmer routes
router.get('/my', authenticateToken, getMyRecommendations);
router.post('/:id/accept', authenticateToken, acceptRecommendation);

// Expert routes
router.post('/', authenticateToken, requireExpertOrAdmin, createRecommendation);
router.get('/farmers', authenticateToken, requireExpertOrAdmin, getFarmersListForExpert);

// Admin route
router.get('/admin', authenticateToken, requireAdmin, adminGetAllRecommendations);

export default router;
