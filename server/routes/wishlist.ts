import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import {
  getWishlist,
  toggleWishlist,
  removeFromWishlist,
} from '../controllers/wishlistController.js';

const router = Router();

router.use(authenticateToken);

router.get('/', getWishlist);
router.post('/:productId', toggleWishlist);
router.delete('/:productId', removeFromWishlist);

export default router;
