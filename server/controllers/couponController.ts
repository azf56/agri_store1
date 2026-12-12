import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { Coupon } from '../models/index.js';
import { devError } from '../config/env.js';

/**
 * 1. POST /api/v1/coupons/validate
 * Validates a discount coupon code against order subtotal
 */
export const validateCoupon = async (req: Request, res: Response): Promise<void> => {
  try {
    const { code, order_amount } = req.body;

    if (!code || typeof code !== 'string') {
      res.status(400).json({
        success: false,
        message: 'کد تخفیف ارسالی نامعتبر است',
      });
      return;
    }

    const cleanCode = code.trim().toUpperCase();
    const subtotal = Math.max(0, Number(order_amount) || 0);

    const coupon = await Coupon.findOne({
      where: {
        code: cleanCode,
      },
    });

    if (!coupon) {
      res.status(404).json({
        success: false,
        message: 'کد تخفیف وارد شده معتبر نمی‌باشد',
      });
      return;
    }

    if (!coupon.is_active) {
      res.status(400).json({
        success: false,
        message: 'این کد تخفیف در حال حاضر غیرفعال شده است',
      });
      return;
    }

    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      res.status(400).json({
        success: false,
        message: 'مهلت استفاده از این کد تخفیف به پایان رسیده است',
      });
      return;
    }

    if (coupon.max_uses !== null && coupon.used_count >= coupon.max_uses) {
      res.status(400).json({
        success: false,
        message: 'ظرفیت استفاده از این کد تخفیف تکمیل شده است',
      });
      return;
    }

    if (subtotal < coupon.min_order_amount) {
      res.status(400).json({
        success: false,
        message: `حداقل مبلغ سفارش برای اعمال این کد ${Number(coupon.min_order_amount).toLocaleString('fa-IR')} تومان می‌باشد`,
      });
      return;
    }

    // Calculate discount amount
    let discountAmount = 0;
    if (coupon.discount_type === 'percent') {
      discountAmount = Math.round((subtotal * Number(coupon.discount_value)) / 100);
    } else {
      discountAmount = Math.min(Number(coupon.discount_value), subtotal);
    }

    res.json({
      success: true,
      message: 'کد تخفیف با موفقیت اعمال شد',
      data: {
        coupon_id: coupon.id,
        code: coupon.code,
        discount_type: coupon.discount_type,
        discount_value: Number(coupon.discount_value),
        discount_amount: discountAmount,
      },
    });
  } catch (error: any) {
    console.error('Error in validateCoupon:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در بررسی کد تخفیف',
      ...devError(error),
    });
  }
};

/**
 * 2. GET /api/v1/coupons/admin
 * Admin list all coupons
 */
export const adminGetAllCoupons = async (req: Request, res: Response): Promise<void> => {
  try {
    const coupons = await Coupon.findAll({
      order: [['created_at', 'DESC']],
    });

    res.json({
      success: true,
      count: coupons.length,
      data: coupons,
    });
  } catch (error: any) {
    console.error('Error in adminGetAllCoupons:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت لیست کدهای تخفیف',
      ...devError(error),
    });
  }
};

/**
 * 3. POST /api/v1/coupons/admin
 * Admin create a new coupon
 */
export const adminCreateCoupon = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      code,
      discount_type = 'percent',
      discount_value,
      min_order_amount = 0,
      max_uses,
      expires_at,
      is_active = true,
    } = req.body;

    if (!code || !discount_value) {
      res.status(400).json({
        success: false,
        message: 'کد تخفیف و مقدار تخفیف الزامی است',
      });
      return;
    }

    const cleanCode = String(code).trim().toUpperCase();

    const existing = await Coupon.findOne({ where: { code: cleanCode } });
    if (existing) {
      res.status(400).json({
        success: false,
        message: `کد تخفیف «${cleanCode}» قبلاً تعریف شده است`,
      });
      return;
    }

    const coupon = await Coupon.create({
      code: cleanCode,
      discount_type: discount_type === 'fixed' ? 'fixed' : 'percent',
      discount_value: Number(discount_value),
      min_order_amount: Math.max(0, Number(min_order_amount) || 0),
      max_uses: max_uses ? Number(max_uses) : null,
      used_count: 0,
      expires_at: expires_at ? new Date(expires_at) : null,
      is_active: Boolean(is_active),
    });

    res.status(201).json({
      success: true,
      message: 'کد تخفیف با موفقیت ایجاد شد',
      data: coupon,
    });
  } catch (error: any) {
    console.error('Error in adminCreateCoupon:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در ثبت کد تخفیف',
      ...devError(error),
    });
  }
};

/**
 * 4. PUT /api/v1/coupons/admin/:id
 * Admin updates an existing coupon
 */
export const adminUpdateCoupon = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const coupon = await Coupon.findByPk(id);

    if (!coupon) {
      res.status(404).json({
        success: false,
        message: `کد تخفیف با شناسه ${id} یافت نشد`,
      });
      return;
    }

    const {
      code,
      discount_type,
      discount_value,
      min_order_amount,
      max_uses,
      expires_at,
      is_active,
    } = req.body;

    if (code !== undefined) coupon.code = String(code).trim().toUpperCase();
    if (discount_type !== undefined) coupon.discount_type = discount_type;
    if (discount_value !== undefined) coupon.discount_value = Number(discount_value);
    if (min_order_amount !== undefined) coupon.min_order_amount = Number(min_order_amount);
    if (max_uses !== undefined) coupon.max_uses = max_uses ? Number(max_uses) : null;
    if (expires_at !== undefined) coupon.expires_at = expires_at ? new Date(expires_at) : null;
    if (is_active !== undefined) coupon.is_active = Boolean(is_active);

    await coupon.save();

    res.json({
      success: true,
      message: 'کد تخفیف با موفقیت به‌روزرسانی شد',
      data: coupon,
    });
  } catch (error: any) {
    console.error('Error in adminUpdateCoupon:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در به‌روزرسانی کد تخفیف',
      ...devError(error),
    });
  }
};

/**
 * 5. DELETE /api/v1/coupons/admin/:id
 * Admin deletes a coupon
 */
export const adminDeleteCoupon = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const coupon = await Coupon.findByPk(id);

    if (!coupon) {
      res.status(404).json({
        success: false,
        message: 'کد تخفیف یافت نشد',
      });
      return;
    }

    await coupon.destroy();

    res.json({
      success: true,
      message: 'کد تخفیف با موفقیت حذف گردید',
      data: { id: Number(id) },
    });
  } catch (error: any) {
    console.error('Error in adminDeleteCoupon:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در حذف کد تخفیف',
      ...devError(error),
    });
  }
};
