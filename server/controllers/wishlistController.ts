import { Response } from 'express';
import { Wishlist, Product, Category } from '../models/index.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { devError } from '../config/env.js';

/**
 * 1. GET /api/v1/wishlist
 * Fetches the user's wishlist products
 */
export const getWishlist = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'لطفاً ابتدا وارد شوید' });
      return;
    }

    const items = await Wishlist.findAll({
      where: { user_id: userId },
      include: [
        {
          model: Product,
          as: 'product',
          include: [{ model: Category, as: 'category', attributes: ['id', 'name'] }],
        },
      ],
      order: [['created_at', 'DESC']],
    });

    res.json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error: any) {
    console.error('Error in getWishlist:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در واکشی لیست علاقه‌مندی‌ها',
      ...devError(error),
    });
  }
};

/**
 * 2. POST /api/v1/wishlist/:productId
 * Toggles product in user's wishlist (adds if not present, removes if present)
 */
export const toggleWishlist = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { productId } = req.params;

    if (!userId) {
      res.status(401).json({ success: false, message: 'لطفاً ابتدا وارد شوید' });
      return;
    }

    const product = await Product.findByPk(productId);
    if (!product) {
      res.status(404).json({ success: false, message: 'محصول یافت نشد' });
      return;
    }

    const existing = await Wishlist.findOne({
      where: {
        user_id: userId,
        product_id: productId,
      },
    });

    if (existing) {
      await existing.destroy();
      res.json({
        success: true,
        action: 'removed',
        message: 'محصول از لیست علاقه‌مندی‌ها حذف شد',
        product_id: Number(productId),
      });
    } else {
      await Wishlist.create({
        user_id: userId,
        product_id: Number(productId),
      });
      res.status(201).json({
        success: true,
        action: 'added',
        message: 'محصول به لیست علاقه‌مندی‌ها اضافه شد',
        product_id: Number(productId),
      });
    }
  } catch (error: any) {
    console.error('Error in toggleWishlist:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در تغییر وضعیت علاقه‌مندی',
      ...devError(error),
    });
  }
};

/**
 * 3. DELETE /api/v1/wishlist/:productId
 * Explicitly removes product from user's wishlist
 */
export const removeFromWishlist = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { productId } = req.params;

    if (!userId) {
      res.status(401).json({ success: false, message: 'لطفاً ابتدا وارد شوید' });
      return;
    }

    const item = await Wishlist.findOne({
      where: {
        user_id: userId,
        product_id: productId,
      },
    });

    if (item) {
      await item.destroy();
    }

    res.json({
      success: true,
      message: 'محصول از لیست علاقه‌مندی‌ها حذف شد',
      product_id: Number(productId),
    });
  } catch (error: any) {
    console.error('Error in removeFromWishlist:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در حذف از لیست علاقه‌مندی‌ها',
      ...devError(error),
    });
  }
};
