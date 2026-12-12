import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { AgriManageService } from '../services/agriManageService.js';
import { devError } from '../config/env.js';
import { normalizeIranianMobile } from '../utils/phone.js';
import { User, Order } from '../models/index.js';

/**
 * 1. Live Products Catalog API for AgriManage
 * Route: GET /api/v1/store/products
 * Open endpoint consumed by AgriManage system
 */
export const getStoreProducts = async (_req: Request, res: Response): Promise<void> => {
  try {
    const products = await AgriManageService.getStoreLiveProducts();

    res.status(200).json({
      success: true,
      timestamp: new Date().toISOString(),
      store_name: 'فروشگاه آنلاین نهاده‌های کشاورزی آوینیا',
      count: products.length,
      data: products,
    });
  } catch (error: any) {
    console.error('❌ Error exporting store products for AgriManage:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در واکشی کاتالوگ محصولات فروشگاه',
      ...devError(error),
    });
  }
};

/**
 * 2. Get Prescriptions from AgriManage for logged-in Farmer
 * Route: GET /api/v1/agrimanage/prescriptions
 * Matches scientific prescriptions with current real store inventory
 */
export const getFarmerPrescriptions = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const queryMobile = typeof req.query.mobile === 'string' ? req.query.mobile.trim() : null;
    let targetMobile = queryMobile;
    let userCrop = typeof req.query.crop === 'string' ? req.query.crop.trim() : null;
    let userArea = req.query.area ? Number(req.query.area) : null;
    let farmLocation: string | null = null;

    if (req.user) {
      const dbUser = await User.findByPk(req.user.id);
      if (dbUser) {
        if (!targetMobile) targetMobile = dbUser.phone_number;
        if (!userCrop) userCrop = dbUser.main_crop;
        if (!userArea) userArea = dbUser.land_area;
        farmLocation = dbUser.farm_location || null;
      }
    }

    if (!targetMobile) {
      res.status(400).json({
        success: false,
        message: 'لطفاً شماره موبایل باغدار را جهت استعلام نسخه باغبانی وارد کنید یا وارد حساب کاربری شوید.',
      });
      return;
    }

    const result = await AgriManageService.fetchFarmerPrescriptions(targetMobile, userCrop, userArea);

    res.status(200).json({
      success: true,
      message: result.message || 'نسخه‌ها با موفقیت دریافت و با موجودی انبار تطبیق داده شدند.',
      simulated: result.simulated,
      mobile: result.mobile,
      orchard_info: {
        crop: userCrop || 'باغ پسته',
        land_area: userArea || 12,
        farm_location: farmLocation || null,
      },
      data: result.prescriptions,
    });
  } catch (error: any) {
    console.error('❌ Error fetching farmer prescriptions from AgriManage:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در ارتباط با سامانه مدیریت باغات AgriManage',
      ...devError(error),
    });
  }
};

/**
 * 3. Manual / Triggered Order Settlement Webhook to AgriManage
 * Route: POST /api/v1/agrimanage/sync-order/:orderId
 */
export const syncOrderWebhook = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const orderId = parseInt(req.params.orderId, 10);
    if (!orderId || isNaN(orderId)) {
      res.status(400).json({
        success: false,
        message: 'شناسه سفارش نامعتبر است.',
      });
      return;
    }

    const order = await Order.findByPk(orderId);
    if (!order) {
      res.status(404).json({
        success: false,
        message: 'سفارش مورد نظر در پایگاه داده یافت نشد.',
      });
      return;
    }

    // Security check: only order owner or admin/expert
    if (req.user?.role !== 'admin' && req.user?.id !== order.user_id) {
      res.status(403).json({
        success: false,
        message: 'دسترسی غیرمجاز برای همگام‌سازی این سفارش.',
      });
      return;
    }

    const syncResult = await AgriManageService.syncOrderToAgriManage(orderId);

    res.status(200).json({
      success: syncResult.success,
      message: syncResult.message,
      simulated: syncResult.simulated,
      status: syncResult.status,
      http_status: syncResult.httpStatus,
      syncLogId: syncResult.syncLogId,
      payload: syncResult.payload,
    });
  } catch (error: any) {
    console.error('❌ Error in syncOrderWebhook:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'خطا در همگام‌سازی سفارش با AgriManage',
      ...devError(error),
    });
  }
};

/**
 * 4. Get Integration Sync Logs (Admin sees all, Farmer sees own mobile)
 * Route: GET /api/v1/agrimanage/logs
 */
export const getSyncLogs = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'برای مشاهده تاریخچه همگام‌سازی ابتدا وارد حساب کاربری شوید.',
      });
      return;
    }

    const mobileFilter = req.user.role === 'admin' ? undefined : req.user.phone_number;
    const logs = await AgriManageService.getSyncLogs(50, mobileFilter);
    res.status(200).json({
      success: true,
      data: logs,
    });
  } catch (error: any) {
    console.error('❌ Error fetching AgriManage sync logs:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در واکشی لاگ‌های همگام‌سازی',
      ...devError(error),
    });
  }
};

/**
 * 5. Get and Update Integration Configuration
 * Route: GET /api/v1/agrimanage/config
 * Route: POST /api/v1/agrimanage/config
 */
export const getIntegrationConfig = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    data: AgriManageService.getConfig(),
  });
};

export const updateIntegrationConfig = (req: AuthenticatedRequest, res: Response): void => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: 'فقط مدیر سامانه مجاز به تغییر تنظیمات ارتباطی است.',
    });
    return;
  }

  const { apiUrl, apiKey, isSimulation } = req.body;
  AgriManageService.updateConfig({ apiUrl, apiKey, isSimulation });

  res.status(200).json({
    success: true,
    message: 'تنظیمات ارتباط با سامانه AgriManage با موفقیت ذخیره شد.',
    data: AgriManageService.getConfig(),
  });
};
