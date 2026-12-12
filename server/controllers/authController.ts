import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { Secret, SignOptions } from 'jsonwebtoken';
import { Op } from 'sequelize';
import { User, UserAttributes, OtpVerification } from '../models/index.js';
import { AuthenticatedRequest } from '../middleware/auth.js';
import { JWT_SECRET, JWT_EXPIRES_IN, devError } from '../config/env.js';
import { SmsService } from '../services/smsService.js';


/**
 * 1. Register a new user in the MySQL database
 * Route: POST /api/auth/register
 */
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { phone_number, password, full_name, farm_location } = req.body;

    // Check if phone_number is already registered in MySQL users table
    const existingUser = await User.findOne({
      where: { phone_number },
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: 'این شماره موبایل قبلاً در پایگاه داده ثبت شده است. لطفاً وارد شوید.',
      });
      return;
    }

    // Hash password with bcrypt (10 salt rounds)
    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);

    // Save new user in MySQL database
    const newUser = await User.create({
      phone_number,
      password_hash,
      full_name,
      farm_location: farm_location || null,
      role: 'customer',
    });

    // Generate JWT token
    const token = jwt.sign(
      {
        id: newUser.id,
        phone_number: newUser.phone_number,
        role: newUser.role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.status(201).json({
      success: true,
      message: 'حساب کاربری کشاورز با موفقیت در پایگاه داده MySQL ایجاد شد',
      token,
      user: {
        id: newUser.id,
        phone_number: newUser.phone_number,
        full_name: newUser.full_name,
        farm_location: newUser.farm_location,
        role: newUser.role,
        created_at: newUser.created_at,
        updated_at: newUser.updated_at,
      },
    });
  } catch (error: any) {
    console.error('❌ Error during user registration:', error);
    res.status(500).json({
      success: false,
      message: 'خطای سرور در ثبت‌نام کاربر در دیتابیس',
      ...devError(error),
    });
  }
};

/**
 * 2. Login user and return JWT token
 * Route: POST /api/auth/login
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { phone_number, password } = req.body;

    // Search user in MySQL database by phone_number
    const user = await User.findOne({
      where: { phone_number },
    });

    // If user not found, return generic message (prevent user enumeration)
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'شماره موبایل یا رمز عبور اشتباه است',
      });
      return;
    }

    // Compare password with stored bcrypt hash
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: 'شماره موبایل یا رمز عبور اشتباه است',
      });
      return;
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        phone_number: user.phone_number,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.status(200).json({
      success: true,
      message: 'ورود موفقیت‌آمیز بود',
      token,
      user: {
        id: user.id,
        phone_number: user.phone_number,
        full_name: user.full_name,
        farm_location: user.farm_location,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at,
      },
    });
  } catch (error: any) {
    console.error('❌ Error during user login:', error);
    res.status(500).json({
      success: false,
      message: 'خطای سرور در بررسی اطلاعات ورود',
      ...devError(error),
    });
  }
};

/**
 * 3. Get current authenticated user profile directly from MySQL
 * Route: GET /api/auth/me
 */
export const getMe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        message: 'کاربر احراز هویت نشده است',
      });
      return;
    }

    // Query MySQL database directly to always get the latest real state
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password_hash'] },
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'کاربر در پایگاه داده MySQL یافت نشد',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'اطلاعات کاربر با موفقیت از پایگاه داده دریافت شد',
      user: user.toJSON(),
    });
  } catch (error: any) {
    console.error('❌ Error fetching user profile:', error);
    res.status(500).json({
      success: false,
      message: 'خطای سرور در دریافت اطلاعات کاربر',
      ...devError(error),
    });
  }
};

/**
 * 4. Update authenticated user profile in MySQL
 * Route: PUT /api/auth/profile
 */
export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({
        success: false,
        message: 'کاربر احراز هویت نشده است',
      });
      return;
    }

    const { full_name, farm_location, land_area, main_crop } = req.body;

    const user = await User.findByPk(req.user.id);
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'کاربر در پایگاه داده یافت نشد',
      });
      return;
    }

    // Update in MySQL
    await user.update({
      full_name: full_name !== undefined ? full_name : user.full_name,
      farm_location: farm_location !== undefined ? farm_location : user.farm_location,
      land_area: land_area !== undefined ? (land_area === null || land_area === '' ? null : Number(land_area)) : user.land_area,
      main_crop: main_crop !== undefined ? main_crop : user.main_crop,
    });

    // Re-fetch clean updated record from database
    const updatedUser = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password_hash'] },
    });

    res.status(200).json({
      success: true,
      message: 'اطلاعات پروفایل با موفقیت در پایگاه داده MySQL ذخیره شد',
      user: updatedUser?.toJSON(),
    });
  } catch (error: any) {
    console.error('❌ Error updating profile in MySQL:', error);
    res.status(500).json({
      success: false,
      message: 'خطای سرور در ویرایش پروفایل',
      ...devError(error),
    });
  }
};

/**
 * Helper: List all registered users (for database verification workbench & admin)
 * Route: GET /api/auth/users
 */
export const listUsers = async (_req: Request, res: Response): Promise<void> => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password_hash'] },
      order: [['id', 'DESC']],
    });

    res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'خطا در دریافت لیست کاربران',
      ...devError(error),
    });
  }
};

/**
 * 6. Send OTP Verification Code via SMS
 * Route: POST /api/v1/auth/otp/send
 */
export const sendOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const { phone_number } = req.body;
    if (!phone_number || !/^09[0-9]{9}$/.test(phone_number.trim())) {
      res.status(400).json({
        success: false,
        message: 'شماره موبایل نامعتبر است. شماره باید ۱۱ رقمی و با 09 شروع شود (مثال: 09121234567)',
      });
      return;
    }

    const cleanPhone = phone_number.trim();

    // Check if an unexpired OTP was sent in the last 60 seconds (rate limiting / spam protection)
    const recentOtp = await OtpVerification.findOne({
      where: {
        phone_number: cleanPhone,
        is_used: false,
        expires_at: {
          [Op.gt]: new Date(),
        },
      },
      order: [['created_at', 'DESC']],
    });

    if (recentOtp) {
      const secondsLeft = Math.ceil((new Date(recentOtp.expires_at).getTime() - Date.now()) / 1000);
      if (secondsLeft > 60) {
        res.status(429).json({
          success: false,
          message: `کد تایید اخیراً ارسال شده است. لطفاً ${secondsLeft - 60} ثانیه دیگر مجدداً درخواست دهید.`,
          retry_after_seconds: secondsLeft - 60,
        });
        return;
      }
    }

    // Generate 5-digit code
    const code = SmsService.generateOtpCode();
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes

    // Save to database
    await OtpVerification.create({
      phone_number: cleanPhone,
      code,
      expires_at: expiresAt,
      is_used: false,
      attempts: 0,
    });

    // Send SMS via service
    const smsResult = await SmsService.sendOtp(cleanPhone, code);

    res.status(200).json({
      success: true,
      message: smsResult.message,
      expires_in_seconds: 120,
      ...(process.env.NODE_ENV !== 'production' && { dev_code: code }),
    });
  } catch (error: any) {
    console.error('❌ Error sending OTP:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در ارسال کد تایید پیامکی',
      ...devError(error),
    });
  }
};

/**
 * 7. Verify OTP Code and Login / Register farmer
 * Route: POST /api/v1/auth/otp/verify
 */
export const verifyOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const { phone_number, code, full_name, farm_location } = req.body;
    if (!phone_number || !code) {
      res.status(400).json({
        success: false,
        message: 'شماره موبایل و کد تایید الزامی هستند.',
      });
      return;
    }

    const cleanPhone = phone_number.trim();
    const cleanCode = code.trim();

    // Find valid OTP record
    const otpRecord = await OtpVerification.findOne({
      where: {
        phone_number: cleanPhone,
        is_used: false,
        expires_at: {
          [Op.gt]: new Date(),
        },
      },
      order: [['created_at', 'DESC']],
    });

    if (!otpRecord) {
      res.status(400).json({
        success: false,
        message: 'کد تایید منقضی شده یا درخواستی ثبت نشده است. لطفاً کد جدید دریافت کنید.',
      });
      return;
    }

    // Check attempts limit (max 5)
    if (otpRecord.attempts >= 5) {
      await otpRecord.update({ is_used: true });
      res.status(400).json({
        success: false,
        message: 'تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً مجدداً کد دریافت کنید.',
      });
      return;
    }

    if (otpRecord.code !== cleanCode) {
      await otpRecord.increment('attempts');
      res.status(400).json({
        success: false,
        message: 'کد تایید وارد شده نادرست است.',
      });
      return;
    }

    // Mark as used
    await otpRecord.update({ is_used: true });

    // Check if farmer user already exists
    let user = await User.findOne({ where: { phone_number: cleanPhone } });
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      // Generate a secure random placeholder hash for database schema compatibility (where password_hash is NOT NULL)
      const placeholderHash = await bcrypt.hash(`OTP_SECURE_AUTH_${cleanPhone}_${Date.now()}_${Math.random()}`, 10);
      user = await User.create({
        phone_number: cleanPhone,
        full_name: full_name ? full_name.trim() : 'کشاورز گرامی',
        farm_location: farm_location ? farm_location.trim() : null,
        role: 'customer',
        password_hash: placeholderHash,
      });
    }

    // Issue JWT Token
    const token = jwt.sign(
      {
        id: user.id,
        phone_number: user.phone_number,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.status(200).json({
      success: true,
      message: isNewUser
        ? 'ثبت‌نام کشاورز با کد پیامکی با موفقیت انجام شد. خوش آمدید!'
        : 'ورود با کد پیامکی با موفقیت انجام شد. خوش آمدید!',
      token,
      is_new_user: isNewUser,
      user: {
        id: user.id,
        phone_number: user.phone_number,
        full_name: user.full_name,
        farm_location: user.farm_location,
        land_area: user.land_area,
        main_crop: user.main_crop,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at,
      },
    });
  } catch (error: any) {
    console.error('❌ Error verifying OTP:', error);
    res.status(500).json({
      success: false,
      message: 'خطا در بررسی کد تایید و احراز هویت',
      ...devError(error),
    });
  }
};

