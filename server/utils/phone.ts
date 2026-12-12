/**
 * Utilities for normalizing and validating Iranian mobile numbers
 * Key identifier between Agri Inputs Store and AgriManage (Orchard Management System)
 */

/**
 * Normalizes any Iranian mobile number into standard 11-digit format: 09xxxxxxxxx
 *
 * Supports:
 * - Persian and Arabic digits: ۰۱۲۳۴۵۶۷۸۹ / ٠١٢٣٤٥٦٧٨٩ -> 0123456789
 * - International prefix: +989... -> 09...
 * - Long prefix: 00989... -> 09...
 * - Country code without plus: 989... -> 09...
 * - 10-digit without leading zero: 9123456789 -> 09123456789
 * - Non-numeric characters (spaces, hyphens, parentheses) are removed
 */
export function normalizeIranianMobile(phone: string | null | undefined): string {
  if (!phone) return '';

  // 1. Convert Persian & Arabic numbers to English
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  let cleaned = String(phone).trim();

  for (let i = 0; i < 10; i++) {
    cleaned = cleaned
      .replace(new RegExp(persianDigits[i], 'g'), String(i))
      .replace(new RegExp(arabicDigits[i], 'g'), String(i));
  }

  // 2. Remove all non-digit characters except leading plus
  cleaned = cleaned.replace(/[^0-9+]/g, '');

  // 3. Strip leading '+'
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }

  // 4. Handle 0098 prefix
  if (cleaned.startsWith('0098')) {
    cleaned = cleaned.substring(4);
  }

  // 5. Handle 98 prefix (e.g. 989123456789)
  if (cleaned.startsWith('98') && cleaned.length >= 12) {
    cleaned = cleaned.substring(2);
  }

  // 6. Ensure leading zero
  if (!cleaned.startsWith('0') && cleaned.startsWith('9') && cleaned.length === 10) {
    cleaned = '0' + cleaned;
  }

  // 7. If it already starts with 09 and is 11 digits
  if (/^09[0-9]{9}$/.test(cleaned)) {
    return cleaned;
  }

  // Return best effort clean digits
  return cleaned;
}

/**
 * Checks if two mobile numbers represent the same user/farmer
 */
export function isSameMobile(mobileA: string | null | undefined, mobileB: string | null | undefined): boolean {
  const normA = normalizeIranianMobile(mobileA);
  const normB = normalizeIranianMobile(mobileB);
  if (!normA || !normB) return false;
  return normA === normB;
}

/**
 * Validates if string matches Iranian mobile pattern (09xxxxxxxxx)
 */
export function isValidIranianMobile(phone: string | null | undefined): boolean {
  const norm = normalizeIranianMobile(phone);
  return /^09[0-9]{9}$/.test(norm);
}
