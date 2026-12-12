import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Lock,
  Phone,
  MapPin,
  User as UserIcon,
  ShieldCheck,
  LogOut,
  Key,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Edit3,
  Copy,
  Check,
  Database,
  ArrowRight,
  MessageSquare,
  Sprout,
  Compass,
  Timer
} from 'lucide-react';
import { User, AuthResponse, OtpSendResponse, OtpVerifyResponse } from '../types/api.js';
import { apiFetch } from '../config/api.js';

interface AuthManagerProps {
  currentUser: User | null;
  authToken: string | null;
  onLoginSuccess: (token: string, user: User) => void;
  onLogout: () => void;
  onUserUpdated: (user: User) => void;
}

export const AuthManager: React.FC<AuthManagerProps> = ({
  currentUser,
  authToken,
  onLoginSuccess,
  onLogout,
  onUserUpdated,
}) => {
  const [activeMode, setActiveMode] = useState<'otp' | 'login' | 'register'>('otp');

  // OTP flow state
  const [otpPhone, setOtpPhone] = useState('');
  const [otpStep, setOtpStep] = useState<'phone' | 'verify'>('phone');
  const [otpCode, setOtpCode] = useState('');
  const [otpFullName, setOtpFullName] = useState('');
  const [otpFarmLocation, setOtpFarmLocation] = useState('');
  const [otpMainCrop, setOtpMainCrop] = useState('');
  const [otpLandArea, setOtpLandArea] = useState<string>('');
  const [otpDevCode, setOtpDevCode] = useState<string | null>(null);
  const [otpCountdown, setOtpCountdown] = useState(0);

  // Registration form state
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regFarmLocation, setRegFarmLocation] = useState('');

  // Password login form state
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Edit profile state
  const [editFullName, setEditFullName] = useState('');
  const [editFarmLocation, setEditFarmLocation] = useState('');
  const [editLandArea, setEditLandArea] = useState<string>('');
  const [editMainCrop, setEditMainCrop] = useState('');
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Status & loading states
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);

  // Live /api/auth/me inspector state
  const [liveMeData, setLiveMeData] = useState<any | null>(null);
  const [inspectingMe, setInspectingMe] = useState(false);

  // OTP Timer effect
  useEffect(() => {
    if (otpCountdown <= 0) return;
    const interval = setInterval(() => {
      setOtpCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [otpCountdown]);

  useEffect(() => {
    if (currentUser) {
      setEditFullName(currentUser.full_name || '');
      setEditFarmLocation(currentUser.farm_location || '');
      setEditLandArea(currentUser.land_area ? String(currentUser.land_area) : '');
      setEditMainCrop(currentUser.main_crop || '');
    }
  }, [currentUser]);

  const setFlashSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setErrorMsg(null);
    setTimeout(() => setSuccessMsg(null), 6000);
  };

  const setFlashError = (msg: string) => {
    setErrorMsg(msg);
    setSuccessMsg(null);
    setTimeout(() => setErrorMsg(null), 6000);
  };

  // 1. Send OTP (POST /api/v1/auth/otp/send)
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const phoneRegex = /^09[0-9]{9}$/;
    if (!phoneRegex.test(otpPhone.trim())) {
      setFlashError('شماره موبایل باید ۱۱ رقم و با 09 شروع شود (مثال: 09121234567)');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone_number: otpPhone.trim() }),
      });

      const data: OtpSendResponse = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'خطا در ارسال پیامک کد تایید');
      }

      setOtpStep('verify');
      setOtpCountdown(data.expires_in_seconds || 120);
      if (data.dev_code) {
        setOtpDevCode(data.dev_code);
        setOtpCode(data.dev_code); // Auto-fill for convenience in test environment
      }

      setFlashSuccess(data.message || 'کد تایید ۵ رقمی پیامک شد');
    } catch (err: any) {
      setFlashError(err.message || 'خطا در برقراری ارتباط با سرویس پیامک');
    } finally {
      setLoading(false);
    }
  };

  // 2. Verify OTP (POST /api/v1/auth/otp/verify)
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!otpCode || otpCode.trim().length !== 5) {
      setFlashError('لطفاً کد تایید ۵ رقمی را به صورت کامل وارد کنید');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/api/v1/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone_number: otpPhone.trim(),
          code: otpCode.trim(),
          full_name: otpFullName.trim() || undefined,
          farm_location: otpFarmLocation.trim() || undefined,
          main_crop: otpMainCrop.trim() || undefined,
          land_area: otpLandArea ? Number(otpLandArea) : undefined,
        }),
      });

      const data: OtpVerifyResponse = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'کد تایید نامعتبر یا منقضی شده است');
      }

      setFlashSuccess(data.message || 'احراز هویت با پیامک موفقیت‌آمیز بود!');
      if (data.token && data.user) {
        onLoginSuccess(data.token, data.user);
      }
    } catch (err: any) {
      setFlashError(err.message || 'خطا در اعتبارسنجی کد پیامکی');
    } finally {
      setLoading(false);
    }
  };

  // 3. Handle Registration with Password (POST /api/auth/register)
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const phoneRegex = /^09[0-9]{9}$/;
    if (!phoneRegex.test(regPhone)) {
      setFlashError('شماره موبایل باید ۱۱ رقم و با 09 شروع شود (مثال: 09121234567)');
      return;
    }

    if (regPassword.length < 6) {
      setFlashError('کلمه عبور باید حداقل ۶ کاراکتر باشد');
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone_number: regPhone.trim(),
          password: regPassword,
          full_name: regFullName.trim(),
          farm_location: regFarmLocation.trim() || null,
        }),
      });

      const data: AuthResponse = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'خطا در ثبت‌نام کاربر');
      }

      setFlashSuccess(`ثبت‌نام با موفقیت انجام شد! کاربر در جدول users ذخیره و توکن صادر شد.`);
      if (data.token && data.user) {
        onLoginSuccess(data.token, data.user);
      }
      setRegPassword('');
    } catch (err: any) {
      setFlashError(err.message || 'خطا در برقراری ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  };

  // 4. Handle Password Login (POST /api/auth/login)
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone_number: loginPhone.trim(),
          password: loginPassword,
        }),
      });

      const data: AuthResponse = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'شماره موبایل یا رمز عبور اشتباه است');
      }

      setFlashSuccess(`ورود با موفقیت انجام شد. خوش‌آمدید، ${data.user?.full_name}`);
      if (data.token && data.user) {
        onLoginSuccess(data.token, data.user);
      }
    } catch (err: any) {
      setFlashError(err.message || 'خطا در ورود به سامانه');
    } finally {
      setLoading(false);
    }
  };

  // 5. Test Live GET /api/auth/me
  const handleInspectMe = async () => {
    if (!authToken) return;
    setInspectingMe(true);
    try {
      const res = await apiFetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      setLiveMeData({
        httpStatus: res.status,
        timestamp: new Date().toLocaleTimeString('fa-IR'),
        response: data,
      });
      if (data.success && data.user) {
        onUserUpdated(data.user);
      }
    } catch (err: any) {
      setLiveMeData({
        httpStatus: 500,
        error: err.message,
      });
    } finally {
      setInspectingMe(false);
    }
  };

  // 6. Handle Profile Update (PUT /api/auth/profile)
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          full_name: editFullName.trim(),
          farm_location: editFarmLocation.trim() || null,
          land_area: editLandArea ? Number(editLandArea) : null,
          main_crop: editMainCrop.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'خطا در به‌روزرسانی پروفایل');
      }

      setFlashSuccess('مشخصات کشاورز و اطلاعات مزرعه با موفقیت ذخیره شد.');
      if (data.user) {
        onUserUpdated(data.user);
      }
      setIsEditingProfile(false);
    } catch (err: any) {
      setFlashError(err.message || 'خطا در به‌روزرسانی پروفایل');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-white rounded-2xl border border-[#E5E1D8] shadow-xs p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-[#E8F0EC] text-[#2D4F3E] border border-[#D2E3D8]">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2D4F3E] flex items-center gap-2">
                سیستم احراز هویت پیامکی کشاورزان (OTP) و کلمه عبور
              </h2>
              <p className="text-xs text-[#8C887D] mt-0.5">
                ورود سریع کشاورزان با پیامک ۵ رقمی • پشتیبانی از رمز عبور اختیاری • ذخیره اطلاعات تخصصی مزرعه
              </p>
            </div>
          </div>

          {currentUser && (
            <button
              id="logout-btn"
              onClick={onLogout}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FEF2F2] hover:bg-[#FCDADA] text-[#B04A4A] border border-[#FCDADA] text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج از حساب کاربری</span>
            </button>
          )}
        </div>

        {/* Global Notifications */}
        {successMsg && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#E8F0EC] border border-[#D2E3D8] text-[#2D4F3E] text-xs flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#2D4F3E] shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FCDADA] text-[#B04A4A] text-xs flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#B04A4A] shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Left Section: Active User Profile OR Login/OTP Tabs */}
        <div className="lg:col-span-7 space-y-6">
          {currentUser ? (
            /* Logged in state card */
            <div className="bg-white rounded-2xl border border-[#E5E1D8] p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-[#EBE7DE]">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#E8F0EC] border border-[#D2E3D8] flex items-center justify-center text-[#2D4F3E] font-bold text-lg">
                    {currentUser.full_name?.charAt(0) || 'ک'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[#2D4F3E]">{currentUser.full_name}</h3>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${
                          currentUser.role === 'admin'
                            ? 'bg-[#2D4F3E] text-white'
                            : currentUser.role === 'expert'
                            ? 'bg-[#4B6B94] text-white'
                            : 'bg-[#C27E47] text-white'
                        }`}
                      >
                        {currentUser.role === 'admin'
                          ? 'مدیر سامانه'
                          : currentUser.role === 'expert'
                          ? 'کارشناس کشاورزی (ناظر)'
                          : 'کشاورز / خریدار'}
                      </span>
                    </div>
                    <p className="text-xs text-[#8C887D] mt-0.5 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-[#2D4F3E]" />
                      <span className="font-mono">{currentUser.phone_number}</span>
                    </p>
                  </div>
                </div>

                <button
                  id="toggle-edit-profile-btn"
                  onClick={() => setIsEditingProfile(!isEditingProfile)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F4F1EA] hover:bg-[#EBE7DE] text-[#3C3A33] border border-[#DCD7CB] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#C27E47]" />
                  <span>{isEditingProfile ? 'انصراف' : 'تکمیل مشخصات مزرعه'}</span>
                </button>
              </div>

              {/* Edit Profile Form */}
              {isEditingProfile ? (
                <form onSubmit={handleUpdateProfile} className="bg-[#F9F8F6] p-4 rounded-xl border border-[#E5E1D8] space-y-3.5">
                  <h4 className="text-xs font-bold text-[#2D4F3E] flex items-center gap-1.5">
                    <Sprout className="w-4 h-4 text-[#2D4F3E]" />
                    <span>تکمیل و غنی‌سازی پرونده زراعی کشاورز</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                        نام و نام خانوادگی <span className="text-[#B04A4A]">*</span>
                      </label>
                      <input
                        type="text"
                        value={editFullName}
                        onChange={(e) => setEditFullName(e.target.value)}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-[#DCD7CB] bg-white text-xs text-[#3C3A33] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                        مساحت باغ / زمین (هکتار)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={editLandArea}
                        onChange={(e) => setEditLandArea(e.target.value)}
                        placeholder="مثال: ۱۵.۵"
                        className="w-full px-3 py-2 rounded-xl border border-[#DCD7CB] bg-white text-xs text-[#3C3A33] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                        نوع محصول اصلی
                      </label>
                      <input
                        type="text"
                        value={editMainCrop}
                        onChange={(e) => setEditMainCrop(e.target.value)}
                        placeholder="مثال: باغات پسته، گندم، گوجه فرنگی"
                        className="w-full px-3 py-2 rounded-xl border border-[#DCD7CB] bg-white text-xs text-[#3C3A33] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                        موقعیت و آدرس مزرعه
                      </label>
                      <input
                        type="text"
                        value={editFarmLocation}
                        onChange={(e) => setEditFarmLocation(e.target.value)}
                        placeholder="مثال: استان کرمان، شهرستان رفسنجان"
                        className="w-full px-3 py-2 rounded-xl border border-[#DCD7CB] bg-white text-xs text-[#3C3A33] outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-3 py-1.5 rounded-lg border border-[#DCD7CB] bg-white text-xs text-[#3C3A33] cursor-pointer"
                    >
                      انصراف
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-4 py-1.5 rounded-lg bg-[#2D4F3E] hover:bg-[#234032] text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {loading ? 'در حال ذخیره...' : 'ذخیره در پرونده'}
                    </button>
                  </div>
                </form>
              ) : (
                /* Profile attributes details */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div className="p-3 rounded-xl bg-[#F9F8F6] border border-[#E5E1D8]">
                    <span className="text-[#8C887D] block mb-1">مساحت اراضی:</span>
                    <span className="font-bold text-[#2D4F3E] flex items-center gap-1.5">
                      <Sprout className="w-3.5 h-3.5 text-[#2D4F3E]" />
                      {currentUser.land_area ? `${currentUser.land_area} هکتار` : 'ثبت نشده'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F9F8F6] border border-[#E5E1D8]">
                    <span className="text-[#8C887D] block mb-1">محصول اصلی کشت:</span>
                    <span className="font-bold text-[#3C3A33]">
                      {currentUser.main_crop || 'مشخص نشده'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F9F8F6] border border-[#E5E1D8]">
                    <span className="text-[#8C887D] block mb-1">موقعیت مزرعه / اقلیم:</span>
                    <span className="font-semibold text-[#3C3A33] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#C27E47]" />
                      {currentUser.farm_location || 'ثبت نشده'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F9F8F6] border border-[#E5E1D8]">
                    <span className="text-[#8C887D] block mb-1">نقش دسترسی در سامانه:</span>
                    <span className="text-[#2D4F3E] font-medium font-mono">{currentUser.role}</span>
                  </div>
                </div>
              )}

              {/* Active Session Status Indicator */}
              <div className="bg-[#E8F0EC] p-3.5 rounded-xl border border-[#D2E3D8] flex items-center justify-between text-xs text-[#2D4F3E]">
                <div className="flex items-center gap-2 font-semibold">
                  <Key className="w-4 h-4 text-[#2D4F3E]" />
                  <span>نشست فعال کشاورز: معتبر با توکن JWT امن</span>
                </div>
                <span className="text-[11px] font-mono bg-white px-2 py-0.5 rounded-md border border-[#D2E3D8] text-[#2D4F3E]">
                  اعتبار: ۷ روز
                </span>
              </div>

              {/* Test Live GET /api/auth/me */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#2D4F3E]">بررسی اتصال احراز هویت با بک‌اند:</span>
                  <button
                    id="test-auth-me-btn"
                    onClick={handleInspectMe}
                    disabled={inspectingMe}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2D4F3E] hover:bg-[#234032] text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${inspectingMe ? 'animate-spin' : ''}`} />
                    <span>اجرای GET /api/auth/me</span>
                  </button>
                </div>

                {liveMeData && (
                  <div className="bg-[#F9F8F6] border border-[#E5E1D8] p-3 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between text-[#8C887D] text-[11px] border-b border-[#EBE7DE] pb-1">
                      <span>پاسخ سرور در زمان {liveMeData.timestamp}</span>
                      <span className="font-mono text-[#2D4F3E] font-bold">HTTP {liveMeData.httpStatus}</span>
                    </div>
                    <pre className="font-mono text-[11px] text-[#2D4F3E] direction-ltr text-left overflow-x-auto pt-1">
                      {JSON.stringify(liveMeData.response || liveMeData.error, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Login & OTP Tabs */
            <div className="bg-white rounded-2xl border border-[#E5E1D8] shadow-xs overflow-hidden">
              {/* Tab Switcher */}
              <div className="flex items-center border-b border-[#EBE7DE] bg-[#F4F1EA]">
                <button
                  id="tab-otp-mode-btn"
                  onClick={() => setActiveMode('otp')}
                  className={`flex-1 py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                    activeMode === 'otp'
                      ? 'border-[#2D4F3E] text-[#2D4F3E] bg-white'
                      : 'border-transparent text-[#8C887D] hover:text-[#3C3A33]'
                  }`}
                >
                  <MessageSquare className="w-4 h-4 text-[#2D4F3E]" />
                  <span>ورود پیامکی OTP (سریع)</span>
                </button>

                <button
                  id="tab-login-mode-btn"
                  onClick={() => setActiveMode('login')}
                  className={`flex-1 py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                    activeMode === 'login'
                      ? 'border-[#2D4F3E] text-[#2D4F3E] bg-white'
                      : 'border-transparent text-[#8C887D] hover:text-[#3C3A33]'
                  }`}
                >
                  <Lock className="w-4 h-4" />
                  <span>ورود با رمز عبور</span>
                </button>

                <button
                  id="tab-register-mode-btn"
                  onClick={() => setActiveMode('register')}
                  className={`flex-1 py-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                    activeMode === 'register'
                      ? 'border-[#2D4F3E] text-[#2D4F3E] bg-white'
                      : 'border-transparent text-[#8C887D] hover:text-[#3C3A33]'
                  }`}
                >
                  <UserCheck className="w-4 h-4" />
                  <span>ثبت‌نام کشاورز</span>
                </button>
              </div>

              {/* Form Content */}
              <div className="p-5 sm:p-6">
                {activeMode === 'otp' ? (
                  /* OTP FORM */
                  <div className="space-y-4">
                    {otpStep === 'phone' ? (
                      <form onSubmit={handleSendOtp} className="space-y-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                            شماره موبایل کشاورز <span className="text-[#B04A4A]">*</span>
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              value={otpPhone}
                              onChange={(e) => setOtpPhone(e.target.value)}
                              placeholder="09121234567"
                              className="w-full px-3.5 py-2.5 pl-10 rounded-xl border border-[#DCD7CB] bg-[#F9F8F6] text-xs text-[#3C3A33] focus:bg-white focus:ring-2 focus:ring-[#8BA888]/30 focus:border-[#2D4F3E] outline-none direction-ltr text-left"
                              required
                            />
                            <Phone className="w-4 h-4 text-[#8C887D] absolute left-3 top-3" />
                          </div>
                          <p className="text-[11px] text-[#8C887D] mt-1.5">
                            کد تایید ۵ رقمی از طریق پیامک برای این شماره ارسال خواهد شد. در صورت عدم ثبت‌نام قبلی، حساب به صورت خودکار ایجاد می‌شود.
                          </p>
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full py-2.5 rounded-xl bg-[#2D4F3E] hover:bg-[#234032] text-white text-xs sm:text-sm font-bold shadow-xs transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>{loading ? 'در حال ارسال پیامک...' : 'ارسال کد تایید پیامکی (OTP)'}</span>
                        </button>
                      </form>
                    ) : (
                      /* OTP Step 2: Code Verification */
                      <form onSubmit={handleVerifyOtp} className="space-y-4">
                        <div className="bg-[#F4F1EA] p-3 rounded-xl border border-[#DCD7CB] flex items-center justify-between text-xs">
                          <div>
                            <span className="text-[#8C887D]">ارسال به شماره: </span>
                            <span className="font-bold text-[#2D4F3E] font-mono">{otpPhone}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setOtpStep('phone');
                              setOtpCode('');
                            }}
                            className="text-[#C27E47] text-xs font-semibold hover:underline cursor-pointer"
                          >
                            تغییر شماره
                          </button>
                        </div>

                        {otpDevCode && (
                          <div className="p-3 bg-[#E8F0EC] border border-[#D2E3D8] rounded-xl text-xs flex items-center justify-between">
                            <span className="text-[#2D4F3E]">
                              🧪 <strong>کد آزمایشی سرور:</strong> <span className="font-mono text-sm font-black">{otpDevCode}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setOtpCode(otpDevCode)}
                              className="px-2 py-0.5 bg-[#2D4F3E] text-white rounded text-[11px] cursor-pointer"
                            >
                              درج خودکار
                            </button>
                          </div>
                        )}

                        <div>
                          <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                            کد ۵ رقمی پیامک‌شده <span className="text-[#B04A4A]">*</span>
                          </label>
                          <input
                            type="text"
                            maxLength={5}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            placeholder="12345"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCD7CB] bg-[#F9F8F6] text-center font-mono text-lg font-bold tracking-widest text-[#2D4F3E] outline-none"
                            required
                          />
                        </div>

                        {/* Optional profile fields for quick onboarding */}
                        <div className="pt-2 border-t border-[#EBE7DE] space-y-3">
                          <p className="text-[11px] font-bold text-[#2D4F3E]">
                            مشخصات اختیاری (جهت درج در فاکتور نهاده و پرونده نظارت):
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              value={otpFullName}
                              onChange={(e) => setOtpFullName(e.target.value)}
                              placeholder="نام و نام خانوادگی"
                              className="px-3 py-2 rounded-xl border border-[#DCD7CB] text-xs bg-white"
                            />
                            <input
                              type="text"
                              value={otpMainCrop}
                              onChange={(e) => setOtpMainCrop(e.target.value)}
                              placeholder="محصول اصلی (پسته، گندم، و...)"
                              className="px-3 py-2 rounded-xl border border-[#DCD7CB] text-xs bg-white"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs text-[#8C887D]">
                          <div className="flex items-center gap-1">
                            <Timer className="w-3.5 h-3.5" />
                            <span>
                              {otpCountdown > 0 ? (
                                `ارسال مجدد تا ${Math.floor(otpCountdown / 60)}:${(otpCountdown % 60)
                                  .toString()
                                  .padStart(2, '0')}`
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSendOtp()}
                                  className="text-[#2D4F3E] font-bold underline cursor-pointer"
                                >
                                  ارسال مجدد پیامک
                                </button>
                              )}
                            </span>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full py-2.5 rounded-xl bg-[#2D4F3E] hover:bg-[#234032] text-white text-xs sm:text-sm font-bold shadow-xs transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>{loading ? 'در حال بررسی کد...' : 'تایید کد و ورود به حساب'}</span>
                        </button>
                      </form>
                    )}
                  </div>
                ) : activeMode === 'login' ? (
                  /* Password Login Form */
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                        شماره موبایل کشاورز <span className="text-[#B04A4A]">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={loginPhone}
                          onChange={(e) => setLoginPhone(e.target.value)}
                          placeholder="09121234567"
                          className="w-full px-3.5 py-2.5 pl-10 rounded-xl border border-[#DCD7CB] bg-[#F9F8F6] text-xs text-[#3C3A33] focus:bg-white focus:ring-2 focus:ring-[#8BA888]/30 focus:border-[#2D4F3E] outline-none direction-ltr text-left"
                          required
                        />
                        <Phone className="w-4 h-4 text-[#8C887D] absolute left-3 top-3" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                        کلمه عبور <span className="text-[#B04A4A]">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="password"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3.5 py-2.5 pl-10 rounded-xl border border-[#DCD7CB] bg-[#F9F8F6] text-xs text-[#3C3A33] focus:bg-white focus:ring-2 focus:ring-[#8BA888]/30 focus:border-[#2D4F3E] outline-none direction-ltr text-left"
                          required
                        />
                        <Lock className="w-4 h-4 text-[#8C887D] absolute left-3 top-3" />
                      </div>
                    </div>

                    <button
                      type="submit"
                      id="submit-login-btn"
                      disabled={loading}
                      className="w-full py-2.5 rounded-xl bg-[#2D4F3E] hover:bg-[#234032] text-white text-xs sm:text-sm font-bold shadow-xs transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>{loading ? 'در حال بررسی در پایگاه داده...' : 'ورود با کلمه عبور'}</span>
                    </button>
                  </form>
                ) : (
                  /* Registration Form */
                  <form onSubmit={handleRegister} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                        نام و نام خانوادگی کشاورز / خریدار <span className="text-[#B04A4A]">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={regFullName}
                          onChange={(e) => setRegFullName(e.target.value)}
                          placeholder="مثال: مهندس بهرام رضایی"
                          className="w-full px-3.5 py-2.5 pl-10 rounded-xl border border-[#DCD7CB] bg-[#F9F8F6] text-xs text-[#3C3A33] focus:bg-white focus:ring-2 focus:ring-[#8BA888]/30 focus:border-[#2D4F3E] outline-none"
                          required
                        />
                        <UserIcon className="w-4 h-4 text-[#8C887D] absolute left-3 top-3" />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                          شماره موبایل (۱۱ رقم) <span className="text-[#B04A4A]">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={regPhone}
                            onChange={(e) => setRegPhone(e.target.value)}
                            placeholder="09131112233"
                            className="w-full px-3.5 py-2.5 pl-10 rounded-xl border border-[#DCD7CB] bg-[#F9F8F6] text-xs text-[#3C3A33] focus:bg-white focus:ring-2 focus:ring-[#8BA888]/30 focus:border-[#2D4F3E] outline-none direction-ltr text-left"
                            required
                          />
                          <Phone className="w-4 h-4 text-[#8C887D] absolute left-3 top-3" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                          کلمه عبور (حداقل ۶ کاراکتر) <span className="text-[#B04A4A]">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="password"
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="حداقل ۶ کاراکتر"
                            className="w-full px-3.5 py-2.5 pl-10 rounded-xl border border-[#DCD7CB] bg-[#F9F8F6] text-xs text-[#3C3A33] focus:bg-white focus:ring-2 focus:ring-[#8BA888]/30 focus:border-[#2D4F3E] outline-none direction-ltr text-left"
                            required
                          />
                          <Lock className="w-4 h-4 text-[#8C887D] absolute left-3 top-3" />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                        موقعیت مزرعه یا باغ (استان و شهر)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={regFarmLocation}
                          onChange={(e) => setRegFarmLocation(e.target.value)}
                          placeholder="مثال: استان قزوین، بوئین‌زهرا، باغات پسته"
                          className="w-full px-3.5 py-2.5 pl-10 rounded-xl border border-[#DCD7CB] bg-[#F9F8F6] text-xs text-[#3C3A33] focus:bg-white focus:ring-2 focus:ring-[#8BA888]/30 focus:border-[#2D4F3E] outline-none"
                        />
                        <MapPin className="w-4 h-4 text-[#8C887D] absolute left-3 top-3" />
                      </div>
                    </div>

                    <button
                      type="submit"
                      id="submit-register-btn"
                      disabled={loading}
                      className="w-full py-2.5 rounded-xl bg-[#C27E47] hover:bg-[#A96D3C] text-white text-xs sm:text-sm font-bold shadow-xs transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>{loading ? 'در حال ثبت در دیتابیس...' : 'ثبت‌نام با رمز عبور'}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Section: System Architecture & Integration Readiness */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-[#E5E1D8] shadow-xs p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center gap-2 pb-2 border-b border-[#EBE7DE]">
              <Sprout className="w-4 h-4 text-[#2D4F3E]" />
              <h3 className="text-xs font-bold text-[#2D4F3E]">یکپارچگی با سامانه نظارت کشاورزی</h3>
            </div>

            <p className="text-xs text-[#6B685E] leading-relaxed">
              پروفایل کشاورزان شامل فیلدهای تخصصی مساحت اراضی و نوع محصول است. با ورود از طریق شماره موبایل (OTP)، اتصال دوطرفه به سامانه نظارت و نسخه‌های کودی/سمی کارشناسان بدون نیاز به کلمه عبور میسر خواهد بود.
            </p>

            <div className="space-y-2.5 pt-1">
              <div className="p-3 rounded-xl bg-[#F9F8F6] border border-[#E5E1D8] text-xs">
                <div className="font-bold text-[#2D4F3E] mb-1">ورود سریع پیامکی (بدون دغدغه فراموشی رمز)</div>
                <div className="text-[11px] text-[#6B685E] leading-relaxed">
                  کشاورزان در مزرعه با وارد کردن شماره تماس و دریافت پیامک ۵ رقمی در عرض چند ثانیه به سیستم وارد می‌شوند.
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#F9F8F6] border border-[#E5E1D8] text-xs">
                <div className="font-bold text-[#2D4F3E] mb-1">نقش سوم کارشناس (Expert)</div>
                <div className="text-[11px] text-[#6B685E] leading-relaxed">
                  علاوه بر مشتری و ادمین، نقش کارشناس کشاورزی برای ثبت نسخه‌های توصیه‌ای و نظارت میدانی در دیتابیس تعبیه شده است.
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#2D4F3E] text-white rounded-2xl p-5 border border-[#234032] space-y-3">
            <h4 className="text-xs font-bold text-[#A2D9A1] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>امنیت و پایداری در هاست اشتراکی cPanel</span>
            </h4>
            <ul className="text-xs text-[#D7E9D6] space-y-2 list-disc list-inside leading-relaxed">
              <li>
                <strong>کد تایید یکبار مصرف (OTP):</strong> تولید تصادفی ۵ رقمی با انقضای ۱۲۰ ثانیه و حداکثر ۵ بار تلاش مجاز.
              </li>
              <li>
                <strong>تراکنش‌های پایگاه داده:</strong> تضمین کامل همگام‌سازی MySQL با متغیرهای محیطی در cPanel.
              </li>
              <li>
                <strong>اعتبارسنجی توکن JWT:</strong> بدون ذخیره‌سازی داده‌های حساس در کلاینت، دسترسی به داده‌ها با کلید اختصاصی سرور محافظت می‌شود.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
