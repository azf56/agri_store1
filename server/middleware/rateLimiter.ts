import rateLimit from 'express-rate-limit';

/**
 * Rate Limiter for Login Endpoint to prevent brute-force credential stuffing
 * Max 20 attempts per 15 minutes per IP
 */
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    xForwardedForHeader: false,
    default: false,
  },
  message: {
    success: false,
    message: 'تعداد تلاش‌های ورود بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر مجدداً امتحان کنید.',
  },
});

/**
 * Rate Limiter for User Registration to prevent account creation spam & bots
 * Max 10 registration requests per 15 minutes per IP
 */
export const registerRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    xForwardedForHeader: false,
    default: false,
  },
  message: {
    success: false,
    message: 'تعداد درخواست‌های ثبت‌نام بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر مجدداً تلاش کنید.',
  },
});

/**
 * Rate Limiter for Sending OTP SMS to prevent SMS flood attacks & costs
 * Max 5 SMS requests per 10 minutes per IP
 */
export const otpSendRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    xForwardedForHeader: false,
    default: false,
  },
  message: {
    success: false,
    message: 'تعداد درخواست‌های ارسال پیامک بیش از حد مجاز است. لطفاً ۱۰ دقیقه دیگر مجدداً تلاش کنید.',
  },
});

/**
 * Rate Limiter for Verifying OTP to prevent brute-force guessing
 * Max 15 verification attempts per 10 minutes per IP
 */
export const otpVerifyRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    xForwardedForHeader: false,
    default: false,
  },
  message: {
    success: false,
    message: 'تعداد تلاش‌های اعتبارسنجی کد پیامکی بیش از حد مجاز است. لطفاً کمی صبر کرده و مجدداً کد دریافت نمایید.',
  },
});

/**
 * Rate Limiter for File Uploads (Product Images, MSDS documents)
 * Max 30 upload requests per 15 minutes per IP
 */
export const uploadRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    xForwardedForHeader: false,
    default: false,
  },
  message: {
    success: false,
    message: 'تعداد درخواست‌های آپلود فایل بیش از حد مجاز است. لطفاً کمی بعد مجدداً تلاش فرمایید.',
  },
});
