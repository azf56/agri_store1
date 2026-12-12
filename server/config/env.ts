import dotenv from 'dotenv';
import { Secret, SignOptions } from 'jsonwebtoken';

dotenv.config();

export const NODE_ENV = process.env.NODE_ENV || 'development';
export const IS_PRODUCTION = NODE_ENV === 'production';

// Strict validation of JWT_SECRET in production: Must crash if not configured
if (IS_PRODUCTION && (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim() === '')) {
  console.error('\n❌ ==============================================================');
  console.error('❌ [FATAL SECURITY ERROR] JWT_SECRET is NOT defined in production!');
  console.error('❌ Set JWT_SECRET in your cPanel environment variables or .env file.');
  console.error('❌ Server startup aborted to prevent insecure token generation.');
  console.error('❌ ==============================================================\n');
  process.exit(1);
}

// Single shared source of truth for JWT configuration
export const JWT_SECRET: Secret =
  process.env.JWT_SECRET || 'agri_dev_secret_key_only_for_local_debugging_not_production_2026';
export const JWT_EXPIRES_IN: SignOptions['expiresIn'] = (process.env.JWT_EXPIRES_IN ||
  '7d') as SignOptions['expiresIn'];

export const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
  : [];

// ZarinPal Payment Gateway configuration
export const ZARINPAL_MERCHANT_ID =
  process.env.ZARINPAL_MERCHANT_ID || '00000000-0000-0000-0000-000000000000';
export const ZARINPAL_SANDBOX = process.env.ZARINPAL_SANDBOX !== 'false';

// SMS Gateway configuration
export const SMS_PROVIDER = (process.env.SMS_PROVIDER || 'mock').toLowerCase().trim();
export const KAVENEGAR_API_KEY = process.env.KAVENEGAR_API_KEY || process.env.SMS_API_KEY || '';
export const KAVENEGAR_TEMPLATE = process.env.KAVENEGAR_TEMPLATE || 'agri-otp';
export const FARAZSMS_API_KEY = process.env.FARAZSMS_API_KEY || process.env.MELIPAYAMAK_API_KEY || '';
export const FARAZSMS_SENDER = process.env.FARAZSMS_SENDER || '3000505';
export const FARAZSMS_PATTERN_CODE = process.env.FARAZSMS_PATTERN_CODE || 'agri_otp';

// ==========================================
// AgriManage Orchard Management Integration
// ==========================================
export const AGRIMANAGE_API_URL = process.env.AGRIMANAGE_API_URL || 'https://api.agrimanage.ir';
export const AGRIMANAGE_API_KEY = process.env.AGRIMANAGE_API_KEY || '';
export const AGRIMANAGE_SIMULATION_MODE =
  process.env.AGRIMANAGE_SIMULATION_MODE === 'true' || !process.env.AGRIMANAGE_API_KEY;

/**
 * Returns error details only in non-production mode to prevent internal info leakage
 */
export const devError = (err: any): { error?: string; validationErrors?: any[] } => {
  if (!IS_PRODUCTION && err) {
    const errorDetails = err?.errors?.map((e: any) => ({
      field: e.path,
      message: e.message,
      validatorKey: e.validatorKey,
    }));
    return {
      error: err?.message || String(err),
      ...(errorDetails?.length ? { validationErrors: errorDetails } : {}),
    };
  }
  return {};
};
