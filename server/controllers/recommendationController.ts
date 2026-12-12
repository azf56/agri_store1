import { Request, Response } from 'express';
import { Recommendation, Product, User, Cart } from '../models/index.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { devError } from '../config/env.js';

/**
 * 1. POST /api/v1/recommendations
 * Agricultural expert (or admin) submits a plant pathology / fertilizer recommendation for a farmer
 */
export const createRecommendation = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const expertId = req.user?.id;
    if (!expertId) {
      res.status(401).json({ success: false, message: 'لطفاً ابتدا وارد حساب کاربری خود شوید' });
      return;
    }

    const { farmer_id, product_id, quantity = 1, note } = req.body;

    if (!farmer_id || !product_id) {
      res.status(400).json({
        success: false,
        message: 'شناسه کشاورز (farmer_id) و شناسه نهاده کشاورزی (product_id) الزامی است',
      });
      return;
    }

    const farmer = await User.findByPk(farmer_id);
    if (!farmer) {
      res.status(404).json({
        success: false,
        message: `کشاورز با شناسه ${farmer_id} در پایگاه داده یافت نشد`,
      });
      return;
    }

    const product = await Product.findByPk(product_id);
    if (!product) {
      res.status(404).json({
        success: false,
        message: `نهاده کشاورزی با شناسه ${product_id} در انبار یافت نشد`,
      });
      return;
    }

    const parsedQty = Math.max(1, parseInt(quantity, 10) || 1);

    const recommendation = await Recommendation.create({
      expert_id: expertId,
      farmer_id: Number(farmer_id),
      product_id: Number(product_id),
      quantity: parsedQty,
      note: note ? String(note).trim() : null,
      status: 'pending',
    });

    const fullRecommendation = await Recommendation.findByPk(recommendation.id, {
      include: [
        { model: Product, as: 'product' },
        { model: User, as: 'farmer', attributes: ['id', 'full_name', 'phone_number', 'farm_location', 'main_crop', 'land_area'] },
        { model: User, as: 'expert', attributes: ['id', 'full_name', 'phone_number'] },
      ],
    });

    res.status(201).json({
      success: true,
      message: 'توصیه فنی و نسخه گیاه‌پزشکی با موفقیت برای کشاورز ثبت گردید',
      data: fullRecommendation,
    });
  } catch (error: any) {
    console.error('Error in createRecommendation:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در ثبت توصیه کارشناس در پایگاه داده',
      ...devError(error),
    });
  }
};

/**
 * 2. GET /api/v1/recommendations/my
 * Farmer fetches recommendations prescribed specifically for them
 */
export const getMyRecommendations = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const farmerId = req.user?.id;
    if (!farmerId) {
      res.status(401).json({ success: false, message: 'لطفاً ابتدا وارد حساب کاربری خود شوید' });
      return;
    }

    const recommendations = await Recommendation.findAll({
      where: { farmer_id: farmerId },
      include: [
        {
          model: Product,
          as: 'product',
          attributes: ['id', 'name', 'price', 'product_type', 'brand', 'package_size', 'image_url', 'stock'],
        },
        {
          model: User,
          as: 'expert',
          attributes: ['id', 'full_name', 'phone_number'],
        },
      ],
      order: [['created_at', 'DESC']],
    });

    res.json({
      success: true,
      count: recommendations.length,
      data: recommendations,
    });
  } catch (error: any) {
    console.error('Error in getMyRecommendations:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در واکشی توصیه‌های گیاه‌پزشکی کشاورز',
      ...devError(error),
    });
  }
};

/**
 * 3. POST /api/v1/recommendations/:id/accept
 * Farmer accepts an expert recommendation -> status changes to 'accepted' and adds directly to Cart!
 */
export const acceptRecommendation = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const farmerId = req.user?.id;
    const { id } = req.params;

    if (!farmerId) {
      res.status(401).json({ success: false, message: 'لطفاً ابتدا وارد شوید' });
      return;
    }

    const recommendation = await Recommendation.findOne({
      where: {
        id,
        farmer_id: farmerId,
      },
      include: [{ model: Product, as: 'product' }],
    });

    if (!recommendation) {
      res.status(404).json({
        success: false,
        message: 'توصیه مورد نظر برای حساب کاربری شما یافت نشد',
      });
      return;
    }

    // Check stock
    if (recommendation.product && recommendation.product.stock < recommendation.quantity) {
      res.status(400).json({
        success: false,
        message: `موجودی کالا در انبار (${recommendation.product.stock} عدد) کمتر از تعداد توصیه شده است`,
      });
      return;
    }

    // Add to cart or update quantity in cart
    let cartItem = await Cart.findOne({
      where: {
        user_id: farmerId,
        product_id: recommendation.product_id,
      },
    });

    if (cartItem) {
      cartItem.quantity += recommendation.quantity;
      await cartItem.save();
    } else {
      cartItem = await Cart.create({
        user_id: farmerId,
        product_id: recommendation.product_id,
        quantity: recommendation.quantity,
      });
    }

    // Update recommendation status
    recommendation.status = 'accepted';
    await recommendation.save();

    res.json({
      success: true,
      message: `توصیه کارشناس پذیرفته شد و ${recommendation.quantity} عدد «${recommendation.product?.name || 'کالا'}» به سبد خرید اضافه گردید`,
      data: {
        recommendation_id: recommendation.id,
        cart_item: cartItem,
      },
    });
  } catch (error: any) {
    console.error('Error in acceptRecommendation:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در افزودن توصیه به سبد خرید',
      ...devError(error),
    });
  }
};

/**
 * 4. GET /api/v1/admin/recommendations
 * Admin views all expert recommendations across the system
 */
export const adminGetAllRecommendations = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.query;
    const whereClause: any = {};
    if (status && status !== 'all') {
      whereClause.status = status;
    }

    const recommendations = await Recommendation.findAll({
      where: whereClause,
      include: [
        { model: Product, as: 'product', attributes: ['id', 'name', 'price', 'product_type', 'brand', 'stock'] },
        { model: User, as: 'farmer', attributes: ['id', 'full_name', 'phone_number', 'farm_location', 'main_crop', 'land_area'] },
        { model: User, as: 'expert', attributes: ['id', 'full_name', 'phone_number'] },
      ],
      order: [['created_at', 'DESC']],
    });

    res.json({
      success: true,
      count: recommendations.length,
      data: recommendations,
    });
  } catch (error: any) {
    console.error('Error in adminGetAllRecommendations:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در واکشی لیست کلی توصیه‌ها',
      ...devError(error),
    });
  }
};

/**
 * 5. GET /api/v1/experts/farmers
 * Returns farmers list for expert recommendation dropdown
 */
export const getFarmersListForExpert = async (req: Request, res: Response): Promise<void> => {
  try {
    const farmers = await User.findAll({
      attributes: ['id', 'full_name', 'phone_number', 'farm_location', 'land_area', 'main_crop', 'role'],
      order: [['full_name', 'ASC']],
    });

    res.json({
      success: true,
      count: farmers.length,
      data: farmers,
    });
  } catch (error: any) {
    console.error('Error in getFarmersListForExpert:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در واکشی فهرست کشاورزان',
      ...devError(error),
    });
  }
};
