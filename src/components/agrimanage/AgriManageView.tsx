import React, { useState, useEffect, useCallback } from 'react';
import {
  Sprout,
  Droplets,
  Bug,
  ShoppingCart,
  RefreshCw,
  Copy,
  Check,
  Send,
  Terminal,
  ShieldCheck,
  AlertTriangle,
  Info,
  Calendar,
  Layers,
  ArrowRight,
  TrendingDown,
  Building2,
  PhoneCall
} from 'lucide-react';
import {
  User,
  AgriManagePrescription,
  MatchedStoreProduct,
  StoreLiveProduct,
  AgriManageSyncLogItem,
  AgriManageConfig,
  Order
} from '../../types/api.js';
import { apiFetch } from '../../config/api.js';

interface AgriManageViewProps {
  currentUser: User | null;
  authToken: string | null;
  onAddToCart: (productId: number, quantity?: number) => Promise<boolean>;
  onNavigateToCart: () => void;
  onNavigateToAuth: () => void;
}

export const AgriManageView: React.FC<AgriManageViewProps> = ({
  currentUser,
  authToken,
  onAddToCart,
  onNavigateToCart,
  onNavigateToAuth,
}) => {
  // Active sub-tab
  const [activeSubTab, setActiveSubTab] = useState<'prescriptions' | 'live_catalog' | 'sync_logs' | 'config'>('prescriptions');

  // Config & State
  const [config, setConfig] = useState<AgriManageConfig | null>(null);
  const [configUrlInput, setConfigUrlInput] = useState('');
  const [configKeyInput, setConfigKeyInput] = useState('');
  const [configSimulation, setConfigSimulation] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMessage, setConfigMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Farmer / Orchard identity for query
  const [mobileInput, setMobileInput] = useState(currentUser?.mobile || '09131234567');
  const [orchardCrop, setOrchardCrop] = useState(currentUser?.main_crop || 'پسته اکبری');
  const [orchardArea, setOrchardArea] = useState(currentUser?.land_area ? String(currentUser.land_area) : '12');

  // Prescriptions data
  const [prescriptions, setPrescriptions] = useState<AgriManagePrescription[]>([]);
  const [loadingPrescriptions, setLoadingPrescriptions] = useState(false);
  const [prescriptionError, setPrescriptionError] = useState<string | null>(null);

  // Live Products API Preview
  const [liveProducts, setLiveProducts] = useState<StoreLiveProduct[]>([]);
  const [loadingLiveProducts, setLoadingLiveProducts] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Sync Logs & Order Webhook
  const [syncLogs, setSyncLogs] = useState<AgriManageSyncLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [selectedOrderIdToSync, setSelectedOrderIdToSync] = useState<string>('');
  const [syncingOrderId, setSyncingOrderId] = useState<number | null>(null);
  const [manualSyncMessage, setManualSyncMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedLogPayload, setSelectedLogPayload] = useState<AgriManageSyncLogItem | null>(null);

  // Adding to cart indicators
  const [addingProductId, setAddingProductId] = useState<number | null>(null);
  const [addedProductIds, setAddedProductIds] = useState<Record<number, boolean>>({});

  // Fetch integration configuration
  const fetchConfig = useCallback(async () => {
    try {
      const res = await apiFetch('/api/v1/agrimanage/config', {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setConfig(json.data);
          setConfigUrlInput(json.data.apiUrl || '');
          setConfigSimulation(Boolean(json.data.isSimulation));
        }
      }
    } catch (err) {
      console.error('Error fetching AgriManage config:', err);
    }
  }, [authToken]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setSavingConfig(true);
    setConfigMessage(null);
    try {
      const res = await apiFetch('/api/v1/agrimanage/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          apiUrl: configUrlInput.trim(),
          ...(configKeyInput.trim() ? { apiKey: configKeyInput.trim() } : {}),
          isSimulation: configSimulation,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setConfig(json.data);
        setConfigKeyInput('');
        setConfigMessage({ type: 'success', text: json.message || 'تنظیمات با موفقیت ذخیره شد.' });
      } else {
        setConfigMessage({ type: 'error', text: json.message || 'خطا در ذخیره تنظیمات' });
      }
    } catch {
      setConfigMessage({ type: 'error', text: 'خطا در ارتباط با سرور هنگام ذخیره تنظیمات' });
    } finally {
      setSavingConfig(false);
    }
  };

  // Fetch Prescriptions for the current farmer mobile
  const fetchPrescriptions = useCallback(async () => {
    const targetMobile = mobileInput.trim() || currentUser?.mobile;
    if (!targetMobile) {
      setPrescriptionError('لطفاً شماره موبایل باغدار را وارد کنید.');
      return;
    }

    setLoadingPrescriptions(true);
    setPrescriptionError(null);
    try {
      const queryParams = new URLSearchParams({
        mobile: targetMobile,
        crop: orchardCrop,
        area: orchardArea || '12',
      });

      const res = await apiFetch(`/api/v1/agrimanage/prescriptions?${queryParams.toString()}`, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setPrescriptions(json.data || []);
      } else {
        setPrescriptionError(json.message || 'خطا در دریافت نسخه‌های باغبانی');
      }
    } catch {
      setPrescriptionError('عدم برقراری ارتباط با سرویس باغات AgriManage');
    } finally {
      setLoadingPrescriptions(false);
    }
  }, [mobileInput, currentUser?.mobile, orchardCrop, orchardArea, authToken]);

  // Fetch Live Store Catalog formatted for AgriManage
  const fetchLiveProducts = useCallback(async () => {
    setLoadingLiveProducts(true);
    try {
      const res = await apiFetch('/api/v1/store/products');
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setLiveProducts(json.data);
        }
      }
    } catch (err) {
      console.error('Error fetching live products:', err);
    } finally {
      setLoadingLiveProducts(false);
    }
  }, []);

  // Fetch Sync Logs
  const fetchSyncLogs = useCallback(async () => {
    if (!authToken) {
      setSyncLogs([]);
      return;
    }
    setLoadingLogs(true);
    try {
      const res = await apiFetch('/api/v1/agrimanage/logs', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setSyncLogs(json.data);
        }
      }
    } catch (err) {
      console.error('Error fetching sync logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  }, [authToken]);

  // Fetch user orders to allow manual sync testing
  const fetchUserOrders = useCallback(async () => {
    if (!authToken) return;
    try {
      const res = await apiFetch('/api/v1/orders', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setUserOrders(json.data);
          if (json.data.length > 0 && !selectedOrderIdToSync) {
            setSelectedOrderIdToSync(String(json.data[0].id));
          }
        }
      }
    } catch (err) {
      console.error('Error fetching user orders for webhook testing:', err);
    }
  }, [authToken, selectedOrderIdToSync]);

  // Trigger manual order sync webhook
  const handleTriggerSync = async () => {
    if (!selectedOrderIdToSync) return;
    const orderIdNum = parseInt(selectedOrderIdToSync, 10);
    setSyncingOrderId(orderIdNum);
    setManualSyncMessage(null);
    try {
      const res = await apiFetch(`/api/v1/agrimanage/sync-order/${orderIdNum}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setManualSyncMessage({
          type: 'success',
          text: `وب‌هوک با موفقیت اجرا شد. شناسه لاگ: #${json.syncLogId || 'NEW'} (${json.message || 'ثبت در سامانه باغات'})`,
        });
        fetchSyncLogs();
      } else {
        setManualSyncMessage({
          type: 'error',
          text: json.message || 'خطا در ارسال وب‌هوک سفارش به سامانه باغات',
        });
      }
    } catch {
      setManualSyncMessage({
        type: 'error',
        text: 'خطا در اتصال به سرور جهت ارسال وب‌هوک تسویه سفارش.',
      });
    } finally {
      setSyncingOrderId(null);
    }
  };

  // Initial load
  useEffect(() => {
    fetchConfig();
    fetchPrescriptions();
    if (authToken) {
      fetchUserOrders();
      fetchSyncLogs();
    }
  }, [fetchConfig, fetchPrescriptions, fetchUserOrders, fetchSyncLogs, authToken]);

  // Sync mobile input if user changes
  useEffect(() => {
    if (currentUser?.mobile) {
      setMobileInput(currentUser.mobile);
    }
    if (currentUser?.main_crop) {
      setOrchardCrop(currentUser.main_crop);
    }
    if (currentUser?.land_area) {
      setOrchardArea(String(currentUser.land_area));
    }
  }, [currentUser]);

  // Copy Live API link
  const handleCopyApiLink = () => {
    const fullUrl = `${window.location.origin}/api/v1/store/products`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Add matched product with calculated required packages
  const handleAddMatchedToCart = async (matched: MatchedStoreProduct) => {
    setAddingProductId(matched.product_id);
    const success = await onAddToCart(matched.product_id, matched.suggested_packages);
    setAddingProductId(null);
    if (success) {
      setAddedProductIds((prev) => ({ ...prev, [matched.product_id]: true }));
      setTimeout(() => {
        setAddedProductIds((prev) => ({ ...prev, [matched.product_id]: false }));
      }, 3000);
    }
  };

  return (
    <div className="space-y-6 pb-12 font-[vazirmatn]">
      
      {/* Top Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1C3D2F] via-[#2A5240] to-[#1E362A] text-white p-6 sm:p-8 shadow-xl border border-emerald-500/20">
        <div className="absolute top-0 left-0 -mt-8 -ml-8 w-48 h-48 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 -mb-8 -mr-8 w-56 h-56 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                سرویس یکپارچه‌سازی با سامانه مدیریت باغات (AgriManage)
              </span>
              {config && (
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium flex items-center gap-1 ${
                  config.isSimulation
                    ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                    : 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/40'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${config.isSimulation ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'}`} />
                  {config.isSimulation ? 'حالت شبیه‌ساز باغات پسته فعال' : 'اتصال زنده به سرور مرکزی'}
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              دریافت نسخه‌های فنی باغبانی و همگام‌سازی سفارشات کشاورز
            </h1>

            <p className="text-sm text-emerald-100/90 leading-relaxed max-w-3xl">
              این ماژول، فروشگاه نهاده‌ها را مستقیماً به نسخه الکترونیک سامانه مدیریت باغات متصل می‌کند.
              بر اساس مساحت دقیق باغ شما و توصیه کارشناس، اقلام موجود در انبار به صورت هوشمند محاسبه، بسته‌بندی متناظر تعیین و تخفیف‌های عمده لحاظ می‌گردد.
            </p>
          </div>

          {/* Quick Farmer/Connection Status Card */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 min-w-[280px]">
            <div className="text-xs text-emerald-200 font-bold mb-2 flex items-center justify-between">
              <span>شناسه اتصال باغدار (Mobile)</span>
              <span className="text-[10px] bg-emerald-950/60 text-emerald-300 px-2 py-0.5 rounded-md">کلید مشترک</span>
            </div>
            
            <div className="flex items-center gap-2 bg-[#172E23]/80 p-2.5 rounded-xl border border-white/10 text-sm font-mono text-emerald-100 font-bold">
              <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{mobileInput || 'ثبت نشده'}</span>
            </div>

            <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-emerald-200/90">
              <span>نوع محصول و مساحت:</span>
              <span className="font-bold text-white">{orchardCrop} • {orchardArea} هکتار</span>
            </div>
          </div>
        </div>

        {/* Sub-Tabs Navigation */}
        <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveSubTab('prescriptions')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeSubTab === 'prescriptions'
                ? 'bg-amber-500 text-slate-950 shadow-md scale-100'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Sprout className="w-4 h-4" />
            <span>نسخه‌های باغبانی و خرید هوشمند</span>
            {prescriptions.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-slate-950 text-amber-300 font-mono text-xs">
                {prescriptions.length}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setActiveSubTab('live_catalog');
              if (liveProducts.length === 0) fetchLiveProducts();
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeSubTab === 'live_catalog'
                ? 'bg-amber-500 text-slate-950 shadow-md scale-100'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>کاتالوگ زنده اقلام (API فروشگاه)</span>
          </button>

          <button
            onClick={() => {
              setActiveSubTab('sync_logs');
              fetchSyncLogs();
              fetchUserOrders();
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeSubTab === 'sync_logs'
                ? 'bg-amber-500 text-slate-950 shadow-md scale-100'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>وب‌هوک تسویه و لاگ‌های ارسال</span>
            {syncLogs.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-slate-950 text-amber-300 font-mono text-xs">
                {syncLogs.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveSubTab('config')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeSubTab === 'config'
                ? 'bg-amber-500 text-slate-950 shadow-md scale-100'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>تنظیمات و پارامترهای اتصال</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: PRESCRIPTIONS & DYNAMIC STORE MATCHING */}
      {activeSubTab === 'prescriptions' && (
        <div className="space-y-6">
          
          {/* Filter / Query Bar */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-stone-200">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="flex flex-col">
                  <label className="text-[11px] font-bold text-stone-500 mb-1">شماره همراه باغدار (جهت استعلام نسخه):</label>
                  <input
                    type="text"
                    value={mobileInput}
                    onChange={(e) => setMobileInput(e.target.value)}
                    placeholder="09131234567"
                    className="px-3 py-1.5 rounded-lg border border-stone-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="flex flex-col">
                  <label className="text-[11px] font-bold text-stone-500 mb-1">نوع محصول باغ:</label>
                  <input
                    type="text"
                    value={orchardCrop}
                    onChange={(e) => setOrchardCrop(e.target.value)}
                    placeholder="پسته اکبری"
                    className="px-3 py-1.5 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="flex flex-col">
                  <label className="text-[11px] font-bold text-stone-500 mb-1">مساحت قطعه (هکتار):</label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={orchardArea}
                    onChange={(e) => setOrchardArea(e.target.value)}
                    className="w-24 px-3 py-1.5 rounded-lg border border-stone-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                <button
                  onClick={fetchPrescriptions}
                  disabled={loadingPrescriptions}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingPrescriptions ? 'animate-spin' : ''}`} />
                  <span>استعلام نسخه‌های باغدار</span>
                </button>
              </div>
            </div>

            {/* Quick reminder for login */}
            {!currentUser && (
              <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600 bg-amber-50/70 p-2.5 rounded-xl border border-amber-200/60">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>برای همگام‌سازی خودکار سوابق و اعمال اطلاعات قطعات شخصی خود، پیشنهاد می‌کنیم وارد حساب کاربری شوید.</span>
                </div>
                <button
                  onClick={onNavigateToAuth}
                  className="text-emerald-700 hover:text-emerald-900 font-bold underline whitespace-nowrap"
                >
                  ورود یا ثبت‌نام
                </button>
              </div>
            )}
          </div>

          {/* Prescriptions List */}
          {loadingPrescriptions ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-stone-200">
              <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto mb-3" />
              <p className="text-sm font-bold text-stone-700">در حال دریافت نسخه‌های فنی از سامانه مدیریت باغات و تطبیق با موجودی انبار...</p>
              <p className="text-xs text-stone-500 mt-1">محاسبه بر اساس مساحت {orchardArea} هکتار و بسته‌بندی‌های استاندارد فروشگاه</p>
            </div>
          ) : prescriptionError ? (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-rose-800">
              <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
              <p className="font-bold">{prescriptionError}</p>
              <button
                onClick={fetchPrescriptions}
                className="mt-3 px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                تلاش مجدد
              </button>
            </div>
          ) : prescriptions.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-stone-200">
              <Sprout className="w-12 h-12 text-stone-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-stone-800 mb-1">نسخه فعالی برای این شماره موبایل یافت نشد</h3>
              <p className="text-xs text-stone-500 max-w-md mx-auto">
                هیچ نسخه تجویز شده‌ای از کارشناسان سامانه AgriManage برای شماره فوق ثبت نشده است. برای مشاهده نمونه، روی «استعلام نسخه‌های باغدار» کلیک کنید.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {prescriptions.map((prescription) => (
                <div
                  key={prescription.id}
                  className="bg-white rounded-3xl p-6 shadow-sm border border-stone-200 hover:border-emerald-500/40 transition-all space-y-5"
                >
                  {/* Prescription Header */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-stone-100">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 ${
                          prescription.scientific_category === 'nutrition'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-amber-100 text-amber-800 border border-amber-300'
                        }`}>
                          {prescription.scientific_category === 'nutrition' ? (
                            <>
                              <Droplets className="w-3.5 h-3.5" />
                              تغذیه و کوددهی (Nutrition)
                            </>
                          ) : (
                            <>
                              <Bug className="w-3.5 h-3.5" />
                              کنترل آفات و بیماری‌ها (Pest Control)
                            </>
                          )}
                        </span>

                        <span className="text-xs text-stone-500 flex items-center gap-1 bg-stone-100 px-2.5 py-0.5 rounded-full">
                          <Calendar className="w-3 h-3" />
                          تاریخ ثبت:{' '}
                          {Number.isNaN(Date.parse(prescription.date))
                            ? prescription.date
                            : new Date(prescription.date).toLocaleDateString('fa-IR')}
                        </span>

                        <span className="text-xs font-mono font-bold text-stone-400">
                          کد نسخه: {prescription.id}
                        </span>
                      </div>

                      <h2 className="text-lg font-black text-stone-900">
                        {prescription.title}
                      </h2>

                      <div className="text-xs text-stone-600 flex flex-wrap items-center gap-3">
                        <span className="font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                          موقعیت: {prescription.plot_name} ({prescription.land_area} هکتار)
                        </span>
                        <span>
                          عامل خسارت‌زا / هدف: <strong className="text-stone-800">{prescription.target_issue}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Prescription Dosage Metric */}
                    <div className="bg-stone-50 rounded-2xl p-3.5 border border-stone-200/80 flex items-center gap-4 text-center shrink-0">
                      <div>
                        <div className="text-[10px] text-stone-500 font-bold">دز مصرفی در هکتار</div>
                        <div className="text-sm font-black text-stone-800 font-mono mt-0.5">
                          {prescription.dose_per_hectare} {prescription.unit}/ha
                        </div>
                      </div>
                      <div className="w-px h-8 bg-stone-200" />
                      <div>
                        <div className="text-[10px] text-emerald-700 font-bold">کل ماده مورد نیاز قطعه</div>
                        <div className="text-base font-black text-emerald-700 font-mono mt-0.5">
                          {prescription.total_required_amount} {prescription.unit}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Expert Advice Note */}
                  {prescription.expert_notes && (
                    <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-2xl p-3.5 text-xs text-emerald-900 flex items-start gap-2.5">
                      <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <div className="leading-relaxed">
                        <strong className="font-bold">توصیه کارشناس سامانه باغات: </strong>
                        {prescription.expert_notes}
                      </div>
                    </div>
                  )}

                  {/* Matched Real Store Products Section */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-600" />
                        <h3 className="text-xs sm:text-sm font-black text-stone-800">
                          کالاهای متناظر و موجود در انبار فروشگاه (محاسبه شده بر اساس مساحت باغ)
                        </h3>
                      </div>
                      <span className="text-[11px] text-stone-500 font-medium">
                        تطبیق پویا بر اساس دسته‌بندی و فرمولاسیون
                      </span>
                    </div>

                    {!prescription.matched_products || prescription.matched_products.length === 0 ? (
                      <div className="bg-stone-50 rounded-xl p-4 text-center text-xs text-stone-500">
                        موردی منطبق با این نسخه در انبار موجود نیست یا موجودی کالا به پایان رسیده است.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {prescription.matched_products.map((matched) => {
                          const isAdding = addingProductId === matched.product_id;
                          const isAdded = !!addedProductIds[matched.product_id];

                          return (
                            <div
                              key={matched.product_id}
                              className="border border-stone-200 hover:border-emerald-500/60 rounded-2xl p-4 bg-white transition-all shadow-sm flex flex-col justify-between space-y-3.5"
                            >
                              <div className="flex items-start gap-3.5">
                                {/* Product Image */}
                                <div className="w-16 h-16 rounded-xl bg-stone-100 overflow-hidden shrink-0 border border-stone-200">
                                  {matched.image_url ? (
                                    <img
                                      src={matched.image_url}
                                      alt={matched.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-stone-400">
                                      <Sprout className="w-7 h-7" />
                                    </div>
                                  )}
                                </div>

                                {/* Product Info */}
                                <div className="flex-1 min-w-0 space-y-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[10px] px-2 py-0.5 rounded bg-stone-100 text-stone-600 font-bold">
                                      {matched.product_type} {matched.brand ? `• ${matched.brand}` : ''}
                                    </span>
                                    {matched.has_tier_discount && (
                                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black flex items-center gap-1 animate-pulse">
                                        <TrendingDown className="w-3 h-3" />
                                        {matched.tier_discount_label || 'تخفیف عمده'}
                                      </span>
                                    )}
                                  </div>

                                  <h4 className="text-xs sm:text-sm font-bold text-stone-900 truncate" title={matched.name}>
                                    {matched.name}
                                  </h4>

                                  <div className="text-[11px] text-stone-500">
                                    بسته‌بندی: <strong className="text-stone-700">{matched.package_size || 'استاندارد'}</strong> • موجودی انبار: <strong className="text-stone-700 font-mono">{matched.stock}</strong>
                                  </div>
                                </div>
                              </div>

                              {/* Required Package Calculation Box */}
                              <div className="bg-[#FAF7F0] rounded-xl p-3 border border-[#E9E4D7] text-xs space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-stone-600">محاسبه برای {prescription.land_area} هکتار:</span>
                                  <span className="font-bold text-emerald-800 font-mono">
                                    {matched.suggested_packages} بسته ({matched.package_size || 'واحد'})
                                  </span>
                                </div>

                                <div className="flex items-center justify-between text-stone-500 text-[11px]">
                                  <span>قیمت واحد هر بسته:</span>
                                  <div className="flex items-center gap-1">
                                    {matched.has_tier_discount && (
                                      <span className="line-through text-stone-400 font-mono">
                                        {matched.price.toLocaleString('fa-IR')}
                                      </span>
                                    )}
                                    <span className="font-bold text-stone-800 font-mono">
                                      {matched.effective_unit_price.toLocaleString('fa-IR')} تومان
                                    </span>
                                  </div>
                                </div>

                                <div className="pt-1.5 border-t border-[#E0DBCF] flex items-center justify-between font-bold">
                                  <span className="text-stone-800">مجموع هزینه تخمینی:</span>
                                  <span className="text-emerald-700 font-mono text-sm">
                                    {matched.estimated_total_price.toLocaleString('fa-IR')} تومان
                                  </span>
                                </div>

                                {matched.has_tier_discount && matched.tier_savings && matched.tier_savings > 0 && (
                                  <div className="text-[10px] text-amber-700 font-bold bg-amber-100/70 px-2 py-0.5 rounded text-center">
                                    سود شما از خرید عمده این بسته: {matched.tier_savings.toLocaleString('fa-IR')} تومان
                                  </div>
                                )}
                              </div>

                              {/* Add to Cart Action */}
                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  onClick={() => handleAddMatchedToCart(matched)}
                                  disabled={isAdding || matched.stock === 0}
                                  className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
                                    isAdded
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-[#2D4F3E] hover:bg-[#234032] text-white disabled:opacity-50'
                                  }`}
                                >
                                  {isAdding ? (
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  ) : isAdded ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      <span>به سبد خرید افزوده شد</span>
                                    </>
                                  ) : (
                                    <>
                                      <ShoppingCart className="w-3.5 h-3.5" />
                                      <span>افزودن به سبد خرید ({matched.suggested_packages} بسته)</span>
                                    </>
                                  )}
                                </button>

                                {isAdded && (
                                  <button
                                    onClick={onNavigateToCart}
                                    className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center gap-1 shadow-sm animate-pulse"
                                  >
                                    <span>مشاهده سبد</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: STORE LIVE PRODUCTS API */}
      {activeSubTab === 'live_catalog' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-stone-200 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-stone-100">
              <div>
                <h2 className="text-base sm:text-lg font-black text-stone-900 flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-emerald-700" />
                  اندپوینت کاتالوگ زنده اقلام فروشگاه (Store Live Products Feed)
                </h2>
                <p className="text-xs text-stone-600 mt-1">
                  سامانه مدیریت باغات AgriManage این اندپوینت را فراخوانی می‌کند تا موجودی زنده، قیمت‌های لحظه‌ای و تخفیف‌های عمده را برای تجویز کارشناسان بخواند.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyApiLink}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-stone-300 hover:bg-stone-50 text-xs font-bold text-stone-700 transition-colors"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLink ? 'لینک کپی شد' : 'کپی آدرس API'}</span>
                </button>

                <button
                  onClick={fetchLiveProducts}
                  disabled={loadingLiveProducts}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingLiveProducts ? 'animate-spin' : ''}`} />
                  <span>بروزرسانی داده‌ها</span>
                </button>
              </div>
            </div>

            {/* Endpoint Spec Card */}
            <div className="bg-[#1C2C24] text-emerald-300 rounded-2xl p-4 font-mono text-xs flex items-center justify-between gap-3 overflow-x-auto">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-emerald-500 text-slate-950 font-black">GET</span>
                <span className="text-white font-bold">{window.location.origin}/api/v1/store/products</span>
              </div>
              <span className="text-emerald-400/80 text-[11px]">بدون نیاز به احراز هویت (Public Feed)</span>
            </div>

            {/* Live Products Grid */}
            {loadingLiveProducts ? (
              <div className="py-12 text-center text-xs text-stone-500">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-600" />
                در حال بارگذاری کاتالوگ زنده محصولات...
              </div>
            ) : liveProducts.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-500">
                هیچ محصول فعالی در فروشگاه یافت نشد.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-stone-600 font-bold">
                  <span>تعداد اقلام قابل دسترس برای سامانه باغات: {liveProducts.length} محصول</span>
                  <span className="text-[11px] text-emerald-700">فرم داده منطبق با قرارداد AgriManage API</span>
                </div>

                <div className="overflow-x-auto border border-stone-200 rounded-2xl">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-stone-50 text-stone-600 font-bold border-b border-stone-200">
                      <tr>
                        <th className="p-3">شناسه</th>
                        <th className="p-3">عنوان کالا</th>
                        <th className="p-3">دسته‌بندی</th>
                        <th className="p-3">ماده مؤثره / پروانه</th>
                        <th className="p-3">موجودی انبار</th>
                        <th className="p-3">قیمت واحد</th>
                        <th className="p-3">پله‌های تخفیف عمده</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 font-mono">
                      {liveProducts.map((p) => (
                        <tr key={p.id} className="hover:bg-emerald-50/40 transition-colors">
                          <td className="p-3 text-stone-500 font-bold">#{p.id}</td>
                          <td className="p-3 font-sans font-bold text-stone-900">
                            {p.title}
                            {p.brand && <span className="text-stone-500 font-normal mr-1.5">({p.brand})</span>}
                          </td>
                          <td className="p-3 font-sans">
                            <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 text-[11px]">
                              {p.category}
                            </span>
                          </td>
                          <td className="p-3 font-sans text-stone-600 text-[11px] max-w-xs truncate" title={p.activeIngredient}>
                            {p.activeIngredient || '—'}
                          </td>
                          <td className="p-3">
                            <span className={`font-bold ${p.stockQuantity <= 5 ? 'text-rose-600' : 'text-emerald-700'}`}>
                              {p.stockQuantity} {p.unit}
                            </span>
                          </td>
                          <td className="p-3 font-bold text-stone-800">
                            {p.price.toLocaleString('fa-IR')} ت
                          </td>
                          <td className="p-3 font-sans text-[11px]">
                            {p.tierPrices && p.tierPrices.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {p.tierPrices.map((tp, idx) => (
                                  <span key={idx} className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200 font-mono text-[10px]">
                                    از {tp.minQuantity} تا: {tp.unitPrice.toLocaleString('fa-IR')}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-stone-400 font-sans">تک‌نرخی</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: ORDER SETTLEMENT WEBHOOK & LOGS */}
      {activeSubTab === 'sync_logs' && (
        <div className="space-y-6">
          
          {/* Webhook Test & Trigger Card */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-stone-200 space-y-4">
            <div className="flex items-center gap-2">
              <Send className="w-5 h-5 text-emerald-700" />
              <h2 className="text-base font-black text-stone-900">
                ارسال وب‌هوک تسویه سفارش به سامانه باغات (Order Settlement Webhook)
              </h2>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              هنگامی که کشاورز سفارشی را ثبت و پرداخت می‌کند، فروشگاه به صورت خودکار اندپوینت{' '}
              <code className="text-emerald-800 font-mono font-bold bg-stone-100 px-1 rounded">POST /api/v1/integration/order-sync</code>{' '}
              در سامانه مدیریت باغات را فراخوانی می‌کند تا خرید نهاده در پرونده باغبانی ثبت گردد.
            </p>

            {/* Manual Trigger Form */}
            <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-3">
              <div className="text-xs font-bold text-stone-700">تست و ارسال دستی فاکتور به سامانه باغات:</div>
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <select
                  value={selectedOrderIdToSync}
                  onChange={(e) => setSelectedOrderIdToSync(e.target.value)}
                  className="w-full sm:w-80 px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="">انتخاب سفارش جهت ارسال...</option>
                  {userOrders.map((o) => (
                    <option key={o.id} value={o.id}>
                      سفارش #{o.id} • {o.total_price.toLocaleString('fa-IR')} تومان ({o.status})
                    </option>
                  ))}
                </select>

                <button
                  onClick={handleTriggerSync}
                  disabled={!selectedOrderIdToSync || syncingOrderId !== null}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all disabled:opacity-50"
                >
                  {syncingOrderId !== null ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>ارسال وب‌هوک سفارش به سامانه باغات</span>
                </button>
              </div>

              {manualSyncMessage && (
                <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                  manualSyncMessage.type === 'success'
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    : 'bg-rose-100 text-rose-900 border border-rose-300'
                }`}>
                  {manualSyncMessage.type === 'success' ? <Check className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                  <span>{manualSyncMessage.text}</span>
                </div>
              )}
            </div>
          </div>

          {/* Sync Logs Table */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-stone-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-700" />
                <h3 className="text-sm font-black text-stone-900">تاریخچه تراکنش‌های ارسالی به AgriManage</h3>
              </div>
              <button
                onClick={fetchSyncLogs}
                disabled={loadingLogs}
                className="text-xs text-emerald-700 hover:text-emerald-900 font-bold flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                <span>بروزرسانی لاگ‌ها</span>
              </button>
            </div>

            {!authToken ? (
              <div className="py-8 text-center text-xs text-stone-600 space-y-3">
                <p>برای مشاهده تاریخچه همگام‌سازی و ارسال دستی وب‌هوک سفارش‌ها، ابتدا وارد حساب کاربری شوید.</p>
                <button
                  onClick={onNavigateToAuth}
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                >
                  ورود به حساب کاربری
                </button>
              </div>
            ) : loadingLogs ? (
              <div className="py-8 text-center text-xs text-stone-500">در حال دریافت تاریخچه وب‌هوک‌ها...</div>
            ) : syncLogs.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-500">
                تاکنون هیچ تراکنشی به سامانه باغات ارسال نشده است.
              </div>
            ) : (
              <div className="overflow-x-auto border border-stone-200 rounded-2xl">
                <table className="w-full text-right text-xs">
                  <thead className="bg-stone-50 text-stone-600 font-bold border-b border-stone-200">
                    <tr>
                      <th className="p-3">شناسه لاگ</th>
                      <th className="p-3">شماره سفارش</th>
                      <th className="p-3">موبایل مشترک</th>
                      <th className="p-3">نوع همگام‌سازی</th>
                      <th className="p-3">وضعیت</th>
                      <th className="p-3">کد HTTP</th>
                      <th className="p-3">تاریخ و ساعت</th>
                      <th className="p-3">جزئیات پیام</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-mono">
                    {syncLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-stone-50 transition-colors">
                        <td className="p-3 font-bold text-stone-500">#{log.id}</td>
                        <td className="p-3 font-bold text-stone-800">
                          {log.order_id ? `سفارش #${log.order_id}` : '—'}
                        </td>
                        <td className="p-3 text-stone-700">{log.mobile}</td>
                        <td className="p-3 font-sans text-[11px] text-stone-600">{log.sync_type}</td>
                        <td className="p-3 font-sans">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            log.status === 'success'
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.status === 'simulated'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}>
                            {log.status === 'success' ? 'موفق' : log.status === 'simulated' ? 'شبیه‌سازی' : 'ناموفق'}
                          </span>
                        </td>
                        <td className="p-3 font-bold">
                          <span className={log.http_status === 200 ? 'text-emerald-700' : 'text-stone-500'}>
                            {log.http_status || '—'}
                          </span>
                        </td>
                        <td className="p-3 text-stone-500 font-sans text-[11px]">
                          {new Date(log.created_at).toLocaleString('fa-IR')}
                        </td>
                        <td className="p-3 font-sans">
                          <button
                            onClick={() => setSelectedLogPayload(log)}
                            className="px-2 py-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-bold"
                          >
                            مشاهده Payload
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: INTEGRATION CONFIG */}
      {activeSubTab === 'config' && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-stone-200 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-stone-100">
            <Terminal className="w-5 h-5 text-emerald-700" />
            <h2 className="text-base font-black text-stone-900">
              تنظیمات متغیرهای اتصال (Environment & API Specs)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
              <span className="text-[11px] font-bold text-stone-500">آدرس سرور سامانه مدیریت باغات:</span>
              <div className="font-mono text-xs font-bold text-stone-800 bg-white p-2.5 rounded-xl border border-stone-300">
                {config?.apiUrl || 'تعریف نشده در .env'}
              </div>
              <p className="text-[11px] text-stone-500">
                در فایل <code className="text-emerald-800 font-bold">.env</code> از کلید <code className="text-emerald-800 font-bold">AGRIMANAGE_API_URL</code> خوانده می‌شود.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2">
              <span className="text-[11px] font-bold text-stone-500">کلید احراز هویت امن (API Key):</span>
              <div className="font-mono text-xs font-bold text-stone-800 bg-white p-2.5 rounded-xl border border-stone-300 flex items-center justify-between">
                <span>{config?.apiKeyMasked || 'ثبت نشده'}</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${config?.hasApiKey ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-600'}`}>
                  {config?.hasApiKey ? 'موجود' : 'خالی'}
                </span>
              </div>
              <p className="text-[11px] text-stone-500">
                در فایل <code className="text-emerald-800 font-bold">.env</code> با متغیر <code className="text-emerald-800 font-bold">AGRIMANAGE_API_KEY</code> ست می‌گردد.
              </p>
            </div>
          </div>

          {currentUser?.role === 'admin' && (
            <form onSubmit={handleSaveConfig} className="bg-stone-50 rounded-2xl p-5 border border-stone-200 space-y-4">
              <div className="text-xs font-black text-stone-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>ویرایش پویا و آنی تنظیمات اتصال (ویژه مدیر سامانه)</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">آدرس وب‌سرویس AgriManage (URL):</label>
                  <input
                    type="url"
                    value={configUrlInput}
                    onChange={(e) => setConfigUrlInput(e.target.value)}
                    placeholder="https://agrimanage.example.com"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 mb-1">کلید جدید API Key (اختیاری جهت تغییر):</label>
                  <input
                    type="password"
                    value={configKeyInput}
                    onChange={(e) => setConfigKeyInput(e.target.value)}
                    placeholder="در صورت خالی ماندن، کلید قبلی حفظ می‌شود"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs font-bold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={configSimulation}
                    onChange={(e) => setConfigSimulation(e.target.checked)}
                    className="rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>فعال بودن حالت شبیه‌ساز باغات پسته (Simulation Mode)</span>
                </label>

                <button
                  type="submit"
                  disabled={savingConfig}
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all disabled:opacity-50"
                >
                  {savingConfig ? 'در حال ذخیره...' : 'ذخیره تنظیمات اتصال'}
                </button>
              </div>

              {configMessage && (
                <div className={`p-3 rounded-xl text-xs font-bold ${
                  configMessage.type === 'success'
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                    : 'bg-rose-100 text-rose-900 border border-rose-300'
                }`}>
                  {configMessage.text}
                </div>
              )}
            </form>
          )}

          {/* Technical Specs Accordion */}
          <div className="bg-emerald-950 text-emerald-200 rounded-2xl p-5 font-mono text-xs space-y-3">
            <div className="text-amber-400 font-bold font-sans text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              مستندات پروتکل یکپارچه‌سازی AgriManage
            </div>

            <div className="space-y-2 text-[11px] leading-relaxed">
              <div>
                <strong className="text-white">۱. دریافت نسخه‌ها: </strong>
                <code>GET /api/v1/integration/prescriptions?mobile=0913...</code>
                <br />
                شامل عنوان، مساحت هکتار، عامل بیماری و تطبیق مستقیم با جدول <code className="text-amber-300">products</code> دیتابیس بدون هیچ نام یا قیمت هاردکد شده.
              </div>

              <div>
                <strong className="text-white">۲. فید محصولات فروشگاه: </strong>
                <code>GET /api/v1/store/products</code>
                <br />
                ارائه قیمت‌های زنده، موجودی واقعی انبار و پله‌های تخفیف عمده به صورت بلادرنگ به سامانه باغات.
              </div>

              <div>
                <strong className="text-white">۳. وب‌هوک تسویه فاکتور: </strong>
                <code>POST /api/v1/integration/order-sync</code>
                <br />
                ارسال پس از پرداخت سفارش و ذخیره کامل در جدول <code className="text-amber-300">agrimanage_sync_logs</code> جهت رهگیری و ممیزی مالی.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: View Log Payload */}
      {selectedLogPayload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-emerald-700" />
                <h3 className="text-sm font-black text-stone-900">
                  جزئیات وب‌هوک تراکنش لاگ #{selectedLogPayload.id}
                </h3>
              </div>
              <button
                onClick={() => setSelectedLogPayload(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 text-xs font-mono">
              <div>
                <div className="font-bold text-stone-700 font-sans mb-1">Request Payload (ارسال شده به باغات):</div>
                <pre className="bg-[#1C2C24] text-emerald-300 p-3 rounded-xl overflow-x-auto text-[11px]">
                  {selectedLogPayload.request_payload || 'خالی'}
                </pre>
              </div>

              <div>
                <div className="font-bold text-stone-700 font-sans mb-1">Response Payload (پاسخ دریافتی):</div>
                <pre className="bg-stone-100 text-stone-800 p-3 rounded-xl overflow-x-auto text-[11px] border border-stone-300">
                  {selectedLogPayload.response_payload || selectedLogPayload.error_message || 'خالی'}
                </pre>
              </div>
            </div>

            <div className="pt-3 border-t border-stone-100 flex justify-end">
              <button
                onClick={() => setSelectedLogPayload(null)}
                className="px-5 py-2 rounded-xl bg-stone-800 hover:bg-stone-900 text-white text-xs font-bold font-sans"
              >
                بستن پنجره
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
