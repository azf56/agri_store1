import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { Order, PaymentTransaction, User } from '../models/index.js';
import { PaymentService } from '../services/paymentService.js';
import { AgriManageService } from '../services/agriManageService.js';
import { devError } from '../config/env.js';

/**
 * 1. Request Payment (ZarinPal Gateway)
 * Route: POST /api/v1/payment/request
 */
export const requestPayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { order_id } = req.body;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'برای پرداخت آنلاین ابتدا وارد حساب کاربری خود شوید.',
      });
      return;
    }

    if (!order_id) {
      res.status(400).json({
        success: false,
        message: 'شناسه سفارش (order_id) الزامی است.',
      });
      return;
    }

    const order = await Order.findByPk(order_id);
    if (!order) {
      res.status(404).json({
        success: false,
        message: 'سفارش مورد نظر یافت نشد.',
      });
      return;
    }

    if (order.user_id !== userId && req.user?.role !== 'admin') {
      res.status(403).json({
        success: false,
        message: 'دسترسی غیرمجاز به پرداخت این سفارش.',
      });
      return;
    }

    if (order.payment_status === 'paid') {
      res.status(400).json({
        success: false,
        message: 'این سفارش قبلاً پرداخت شده است.',
      });
      return;
    }

    const amount = Number(order.total_price);
    const description = `پرداخت سفارش نهاده‌های کشاورزی کد ${order.tracking_code}`;
    
    // Construct Callback URL
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.get('host') || 'localhost:3000';
    const callbackUrl = `${protocol}://${host}/api/v1/payment/verify`;

    const paymentResult = await PaymentService.requestPayment(
      amount,
      description,
      callbackUrl,
      req.user?.phone_number
    );

    if (!paymentResult.success || !paymentResult.authority) {
      res.status(400).json({
        success: false,
        message: paymentResult.message || 'خطا در ایجاد درخواست پرداخت درگاه بانکی.',
      });
      return;
    }

    // Save transaction record in database
    await PaymentTransaction.create({
      order_id: order.id,
      user_id: userId,
      amount,
      gateway: 'zarinpal',
      authority: paymentResult.authority,
      status: 'pending',
    });

    res.status(200).json({
      success: true,
      message: 'درگاه پرداخت آماده انتقال است.',
      payment_url: paymentResult.paymentUrl,
      authority: paymentResult.authority,
      amount,
      tracking_code: order.tracking_code,
    });
  } catch (error: any) {
    console.error('❌ Error requesting payment:', error);
    res.status(500).json({
      success: false,
      message: 'خطای سرور در اتصال به درگاه پرداخت',
      ...devError(error),
    });
  }
};

/**
 * 2. Verify Payment Callback (From ZarinPal / Shaparak)
 * Route: GET /api/v1/payment/verify
 */
export const verifyPayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { Authority, Status } = req.query;

    if (!Authority) {
      res.status(400).send(`
        <html dir="rtl"><body style="font-family:sans-serif;text-align:center;padding:50px;">
          <h2 style="color:#d9534f;">خطا: شناسه تراکنش (Authority) یافت نشد.</h2>
          <a href="/" style="color:#2D4F3E;">بازگشت به فروشگاه</a>
        </body></html>
      `);
      return;
    }

    const transaction = await PaymentTransaction.findOne({
      where: { authority: String(Authority) },
      include: [{ model: Order, as: 'order' }],
    });

    if (!transaction) {
      res.status(404).send(`
        <html dir="rtl"><body style="font-family:sans-serif;text-align:center;padding:50px;">
          <h2 style="color:#d9534f;">تراکنش یافت نشد یا معتبر نیست.</h2>
          <a href="/" style="color:#2D4F3E;">بازگشت به فروشگاه</a>
        </body></html>
      `);
      return;
    }

    // Check if user cancelled at gateway
    if (Status !== 'OK') {
      await transaction.update({ status: 'failed' });
      res.send(`
        <!DOCTYPE html>
        <html lang="fa" dir="rtl">
        <head>
          <meta charset="UTF-8">
          <title>پرداخت ناموفق</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css" />
          <style>
            body { font-family: 'Vazirmatn', sans-serif; background: #F4F1EA; color: #3C3A33; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
            .card { background: white; max-width: 480px; width: 100%; padding: 32px; border-radius: 20px; box-shadow: 0 10px 25px rgba(0,0,0,0.06); text-align: center; }
            .icon { font-size: 48px; color: #DC2626; margin-bottom: 16px; }
            h2 { margin: 0 0 12px; color: #991B1B; }
            p { color: #6B7280; font-size: 14px; line-height: 1.6; }
            .btn { display: inline-block; margin-top: 24px; padding: 12px 28px; background: #2D4F3E; color: white; text-decoration: none; border-radius: 12px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="icon">❌</div>
            <h2>تراکنش پرداخت انجام نشد</h2>
            <p>فرآیند پرداخت در درگاه بانکی توسط کاربر لغو شد یا با خطا مواجه گردید. مبلغی از حساب شما کسر نشده است.</p>
            <a href="/" class="btn">بازگشت به فروشگاه و تلاش مجدد</a>
          </div>
        </body>
        </html>
      `);
      return;
    }

    // Call ZarinPal Verify API
    const verifyResult = await PaymentService.verifyPayment(String(Authority), Number(transaction.amount));

    if (verifyResult.success && verifyResult.refId) {
      // Mark transaction successful
      await transaction.update({
        status: 'success',
        ref_id: verifyResult.refId,
        card_pan: verifyResult.cardPan || null,
      });

      // Update Order status
      const order = await Order.findByPk(transaction.order_id);
      if (order) {
        order.payment_status = 'paid';
        order.status = 'confirmed';
        order.payment_ref_id = verifyResult.refId;
        await order.save();

        // 🌿 Trigger AgriManage Orchard Settlement Webhook
        AgriManageService.syncOrderToAgriManage(order.id).catch((syncErr) => {
          console.error('⚠️ [AgriManage Webhook Sync Error]:', syncErr.message);
        });
      }

      res.send(`
        <!DOCTYPE html>
        <html lang="fa" dir="rtl">
        <head>
          <meta charset="UTF-8">
          <title>پرداخت موفق سفارش نهاده کشاورزی</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css" />
          <style>
            body { font-family: 'Vazirmatn', sans-serif; background: #F4F1EA; color: #3C3A33; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
            .card { background: white; max-width: 500px; width: 100%; padding: 36px; border-radius: 24px; box-shadow: 0 12px 30px rgba(0,0,0,0.06); text-align: center; }
            .icon { font-size: 54px; color: #16A34A; margin-bottom: 12px; }
            h2 { margin: 0 0 10px; color: #15803D; font-size: 22px; }
            .amount { font-size: 24px; font-weight: 800; color: #2D4F3E; margin: 16px 0; }
            .info-box { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 14px; padding: 16px; margin: 20px 0; text-align: right; font-size: 13px; line-height: 2; }
            .btn { display: inline-block; width: 100%; box-sizing: border-box; padding: 14px 20px; background: #2D4F3E; color: white; text-decoration: none; border-radius: 12px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="icon">✅</div>
            <h2>پرداخت با موفقیت انجام شد</h2>
            <div class="amount">${Number(transaction.amount).toLocaleString('fa-IR')} تومان</div>
            <div class="info-box">
              <div><strong>کد پیگیری بانکی شاپرک:</strong> <span style="direction:ltr;display:inline-block;font-family:monospace;">${verifyResult.refId}</span></div>
              <div><strong>کد سفارش فروشگاه:</strong> ${order?.tracking_code || '---'}</div>
              <div><strong>وضعیت سفارش:</strong> تایید شده و در صف آماده‌سازی انبار</div>
            </div>
            <a href="/" class="btn">بازگشت به حساب و پیگیری سفارش</a>
          </div>
        </body>
        </html>
      `);
    } else {
      await transaction.update({ status: 'failed' });
      res.send(`
        <!DOCTYPE html>
        <html lang="fa" dir="rtl">
        <head>
          <meta charset="UTF-8">
          <title>خطا در تایید پرداخت</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css" />
          <style>
            body { font-family: 'Vazirmatn', sans-serif; background: #F4F1EA; color: #3C3A33; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }
            .card { background: white; max-width: 480px; width: 100%; padding: 32px; border-radius: 20px; box-shadow: 0 10px 25px rgba(0,0,0,0.06); text-align: center; }
            .icon { font-size: 48px; color: #DC2626; margin-bottom: 16px; }
            h2 { margin: 0 0 12px; color: #991B1B; }
            p { color: #6B7280; font-size: 14px; line-height: 1.6; }
            .btn { display: inline-block; margin-top: 24px; padding: 12px 28px; background: #2D4F3E; color: white; text-decoration: none; border-radius: 12px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="icon">⚠️</div>
            <h2>خطا در تایید تراکنش</h2>
            <p>${verifyResult.message}</p>
            <a href="/" class="btn">بازگشت به فروشگاه</a>
          </div>
        </body>
        </html>
      `);
    }
  } catch (error: any) {
    console.error('❌ Error in payment verify callback:', error);
    res.status(500).send('خطای داخلی سرور در تایید تراکنش.');
  }
};
