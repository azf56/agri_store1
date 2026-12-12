import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  PackageCheck,
  MapPin,
  RefreshCw,
  Sparkles,
  ShoppingBag,
  Truck,
  CreditCard,
  Percent,
  CheckCircle2,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { CartData, CartItem, User, OrderShippingMethod, OrderPaymentMethod } from '../types/api.js';
import { resolveMediaUrl, apiFetch } from '../config/api.js';

interface CartManagerProps {
  cart: CartData | null;
  loading: boolean;
  currentUser: User | null;
  authToken: string | null;
  onRefreshCart: () => void;
  onUpdateQuantity: (itemId: number, newQty: number) => Promise<void>;
  onRemoveItem: (itemId: number) => Promise<void>;
  onClearCart: () => Promise<void>;
  onPlaceOrder: (
    shippingAddress: string,
    shippingMethod?: OrderShippingMethod,
    paymentMethod?: OrderPaymentMethod,
    couponCode?: string
  ) => Promise<{ success: boolean; orderId?: number }>;
  onNavigateToCatalog: () => void;
  onNavigateToAuth: () => void;
}

export const CartManager: React.FC<CartManagerProps> = ({
  cart,
  loading,
  currentUser,
  authToken,
  onRefreshCart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onPlaceOrder,
  onNavigateToCatalog,
  onNavigateToAuth,
}) => {
  const [shippingAddress, setShippingAddress] = useState(currentUser?.farm_location || '');
  const [shippingMethod, setShippingMethod] = useState<OrderShippingMethod>('freight');
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>('online');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Payment redirection state
  const [paymentRedirectUrl, setPaymentRedirectUrl] = useState<string | null>(null);
  const [placedOrderId, setPlacedOrderId] = useState<number | null>(null);

  useEffect(() => {
    if (authToken) {
      onRefreshCart();
    }
  }, [authToken]);

  useEffect(() => {
    if (currentUser?.farm_location && !shippingAddress) {
      setShippingAddress(currentUser.farm_location);
    }
  }, [currentUser]);

  // Coupon State
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount_amount: number;
    discount_type: 'percent' | 'fixed';
    discount_value: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

  const formatPrice = (price: number) => {
    return Number(price).toLocaleString('fa-IR') + ' تومان';
  };

  // Shipping cost in Tomans
  const getShippingCost = (method: OrderShippingMethod): number => {
    switch (method) {
      case 'post':
        return 45000;
      case 'courier':
        return 80000;
      case 'freight':
      default:
        return 0; // پس‌کرایه در بارنامه مقصد
    }
  };

  const currentShippingCost = getShippingCost(shippingMethod);
  const itemsTotal = cart?.summary.total_price || 0;
  const couponDiscount = appliedCoupon ? appliedCoupon.discount_amount : 0;
  const grandTotal = Math.max(0, itemsTotal - couponDiscount) + currentShippingCost;

  const handleApplyCoupon = async () => {
    if (!couponCodeInput.trim() || !authToken) return;
    setCouponLoading(true);
    setCouponError(null);
    setCouponSuccess(null);
    try {
      const res = await apiFetch('/api/v1/coupons/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          code: couponCodeInput.trim().toUpperCase(),
          order_amount: itemsTotal,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAppliedCoupon({
          code: data.data.code,
          discount_amount: data.data.discount_amount,
          discount_type: data.data.discount_type,
          discount_value: data.data.discount_value,
        });
        setCouponSuccess(`کد تخفیف ${data.data.code} با موفقیت اعمال شد.`);
      } else {
        setCouponError(data.message || 'کد تخفیف معتبر نیست.');
      }
    } catch (err: any) {
      setCouponError(err.message || 'خطا در اعتبارسنجی کد تخفیف');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCodeInput('');
    setCouponSuccess(null);
    setCouponError(null);
  };

  const handleQuantityChange = async (item: CartItem, delta: number) => {
    const newQty = item.quantity + delta;
    if (newQty < 1) return;

    if (item.product && newQty > item.product.stock) {
      setErrorMessage(`حداکثر موجودی کالای «${item.product.name}» در انبار ${item.product.stock} عدد می‌باشد.`);
      return;
    }

    setErrorMessage(null);
    setActionLoadingId(item.id);
    try {
      await onUpdateQuantity(item.id, newQty);
    } catch (err: any) {
      setErrorMessage(err.message || 'خطا در تغییر تعداد کالا در پایگاه داده');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRemove = async (itemId: number) => {
    setErrorMessage(null);
    setActionLoadingId(itemId);
    try {
      await onRemoveItem(itemId);
    } catch (err: any) {
      setErrorMessage(err.message || 'خطا در حذف آیتم از سبد خرید');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingOrder) return;

    if (!cart || cart.items.length === 0) {
      setErrorMessage('سبد خرید شما در پایگاه داده خالی است.');
      return;
    }

    if (!shippingAddress.trim()) {
      setErrorMessage('لطفاً آدرس دقیق مزرعه یا محل تحویل سفارش را وارد نمایید.');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setPaymentRedirectUrl(null);
    setIsSubmittingOrder(true);

    try {
      const result = await onPlaceOrder(shippingAddress.trim(), shippingMethod, paymentMethod, appliedCoupon?.code);
      if (result.success && result.orderId) {
        setPlacedOrderId(result.orderId);

        // If online payment is selected, request payment gateway session
        if (paymentMethod === 'online') {
          try {
            const payRes = await apiFetch('/api/v1/payment/request', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify({
                order_id: result.orderId,
                gateway: 'zarinpal',
              }),
            });

            const payData = await payRes.json();
            if (payRes.ok && payData.success && payData.payment_url) {
              setPaymentRedirectUrl(payData.payment_url);
              setSuccessMessage('سفارش شما با موفقیت ثبت شد. جهت تکمیل خرید، وارد درگاه بانکی شوید:');
              // Automatically navigate after short moment or let user click
              window.open(payData.payment_url, '_blank');
            } else {
              setSuccessMessage(`سفارش شماره #${result.orderId} ثبت شد. (جهت پرداخت به بخش سفارشات مراجعه نمایید)`);
            }
          } catch (payErr: any) {
            console.error('Payment request error:', payErr);
            setSuccessMessage(`سفارش شماره #${result.orderId} با موفقیت ثبت شد اما درگاه پرداخت در دسترس نبود.`);
          }
        } else if (paymentMethod === 'card_to_card') {
          setSuccessMessage(`سفارش شماره #${result.orderId} با روش کارت‌به‌کارت با موفقیت ثبت شد. مشخصات حساب بانکی جهت واریز در کادر زیر درج گردیده است:`);
        } else {
          setSuccessMessage(`سفارش شماره #${result.orderId} با روش پرداخت در محل / هنگام تحویل بار با موفقیت در سیستم ثبت گردید.`);
        }
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'خطا در ثبت سفارش');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  if (!authToken || !currentUser) {
    return (
      <div className="bg-white rounded-3xl border border-[#E5E1D8] shadow-xs p-8 sm:p-12 text-center max-w-xl mx-auto space-y-5 my-8">
        <div className="w-16 h-16 bg-[#FDF4EE] rounded-2xl flex items-center justify-center mx-auto text-[#C27E47] border border-[#F7E5D9]">
          <ShoppingCart className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#2D4F3E] mb-2">
            ورود به حساب کاربری جهت مشاهده سبد خرید
          </h3>
          <p className="text-xs sm:text-sm text-[#6B685E] max-w-md mx-auto leading-relaxed">
            سبد خرید در این سیستم به صورت امن در پایگاه داده ذخیره می‌شود. برای ثبت سفارش و استفاده از تخفیف‌های عمده، لطفاً وارد شوید.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            id="cart-login-prompt-btn"
            onClick={onNavigateToAuth}
            className="w-full sm:w-auto px-6 py-2.5 rounded-2xl bg-[#2D4F3E] hover:bg-[#234032] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            ورود پیامکی (OTP) یا کلمه عبور
          </button>
          <button
            onClick={onNavigateToCatalog}
            className="w-full sm:w-auto px-6 py-2.5 rounded-2xl bg-[#F4F1EA] hover:bg-[#EBE7DE] text-[#3C3A33] text-xs sm:text-sm font-semibold border border-[#DCD7CB] transition-colors cursor-pointer"
          >
            مشاهده کاتالوگ محصولات
          </button>
        </div>
      </div>
    );
  }

  const items = cart?.items || [];
  const summary = cart?.summary || {
    total_items: 0,
    total_quantity: 0,
    total_price: 0,
    currency: 'تومان',
    total_price_formatted: '۰ تومان',
    total_savings: 0,
    total_savings_formatted: '۰ تومان',
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-[#E5E1D8] shadow-xs p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-base sm:text-lg font-extrabold text-[#2D4F3E] flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#C27E47]" />
              <span>سبد خرید، قیمت عمده و تسویه سفارش</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#E8F0EC] text-[#2D4F3E] border border-[#D2E3D8]">
              {items.length} کالا
            </span>
            {summary.total_savings && summary.total_savings > 0 ? (
              <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] flex items-center gap-1">
                <Percent className="w-3 h-3" />
                <span>شامل تخفیف عمده</span>
              </span>
            ) : null}
          </div>
          <p className="text-xs text-[#6B685E]">
            محاسبه خودکار تخفیف پله‌ای عمده‌فروشی • انتخاب شیوه ارسال نهاده • درگاه بانکی شاپرک/زرین‌پال
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <button
            id="refresh-cart-btn"
            onClick={onRefreshCart}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F9F8F6] hover:bg-[#EBE7DE] text-[#3C3A33] text-xs font-semibold border border-[#DCD7CB] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>به‌روزرسانی سبد</span>
          </button>

          {items.length > 0 && (
            <button
              id="clear-all-cart-btn"
              onClick={onClearCart}
              disabled={loading}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FEF2F2] hover:bg-[#FCDADA] text-[#B04A4A] text-xs font-semibold border border-[#FCDADA] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>تخلیه سبد خرید</span>
            </button>
          )}
        </div>
      </div>

      {/* Alerts */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FCDADA] text-[#991B1B] text-xs sm:text-sm flex items-center gap-2.5 shadow-xs">
          <AlertCircle className="w-5 h-5 text-[#B04A4A] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-4 rounded-2xl bg-[#E8F0EC] border border-[#A9C4A6] text-[#234032] text-xs sm:text-sm space-y-2 shadow-xs">
          <div className="flex items-center gap-2.5 font-bold">
            <ShieldCheck className="w-5 h-5 text-[#2D4F3E] shrink-0" />
            <span>{successMessage}</span>
          </div>
          {paymentRedirectUrl && (
            <div className="pt-2 flex items-center gap-3">
              <a
                href={paymentRedirectUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2D4F3E] hover:bg-[#234032] text-white text-xs font-bold transition-all shadow-xs"
              >
                <CreditCard className="w-4 h-4" />
                <span>ورود به درگاه پرداخت زرین‌پال / شبیه‌ساز بانکی</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <span className="text-[11px] text-[#6B685E]">
                (درگاه آزمایشی / شبیه‌ساز به صورت خودکار تایید و پرداخت موفق صادر می‌کند)
              </span>
            </div>
          )}

          {placedOrderId && paymentMethod === 'card_to_card' && (
            <div className="mt-3 p-3.5 rounded-xl bg-white border border-amber-300 text-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                <span>حساب واریز کارت به کارت:</span>
                <span className="font-mono text-emerald-800">مبلغ: {formatPrice(grandTotal)}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="p-2 bg-amber-50 rounded-lg border border-amber-200">
                  <span className="text-slate-500 block text-[11px]">شماره کارت بانکی:</span>
                  <span className="font-mono font-bold text-sm tracking-wider text-slate-900 select-all" dir="ltr">
                    6037 - 9975 - 9999 - 1111
                  </span>
                </div>
                <div className="p-2 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-slate-500 block text-[11px]">بانک و نام صاحب حساب:</span>
                  <span className="font-bold text-slate-800">بانک ملی ایران - بنام فروشگاه آوینیا</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-600">
                لطفاً پس از واریز، شماره پیگیری فیش بانکی را به پشتیبانی واتساپ یا پیامک شماره ۰۹۱۲۰۰۰۰۰۰۰ با ذکر کد رهگیری سفارش ارسال نمایید.
              </p>
            </div>
          )}
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-[#E5E1D8]">
          <div className="w-8 h-8 border-3 border-[#2D4F3E] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-[#8C887D]">در حال واکشی سبد خرید از دیتابیس...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E5E1D8] shadow-xs p-10 sm:p-14 text-center space-y-4">
          <div className="w-16 h-16 bg-[#F9F8F6] rounded-2xl flex items-center justify-center mx-auto text-[#8C887D] border border-[#EBE7DE]">
            <ShoppingCart className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#3C3A33]">سبد خرید شما در حال حاضر خالی است</h3>
            <p className="text-xs text-[#8C887D] max-w-sm mx-auto leading-relaxed">
              نهاده‌های مورد نیاز زراعت و باغبانی خود را از کاتالوگ انتخاب و به سبد خرید اضافه نمایید. با خرید کارتنی یا کیسه‌ای از تخفیف‌های ویژه عمده بهره‌مند شوید.
            </p>
          </div>
          <button
            id="browse-catalog-from-empty-cart-btn"
            onClick={onNavigateToCatalog}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-[#C27E47] hover:bg-[#A96D3C] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            <span>مشاهده کاتالوگ و انتخاب نهاده‌ها</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Items List */}
          <div className="lg:col-span-8 space-y-3.5">
            {items.map((item) => {
              const product = item.product;
              const isActionLoading = actionLoadingId === item.id;
              const hasWholesaleDiscount = !!item.applied_tier;

              return (
                <div
                  key={item.id}
                  id={`cart-item-${item.id}`}
                  className={`bg-white rounded-3xl border p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs transition-all ${
                    hasWholesaleDiscount ? 'border-[#8BA888] bg-[#FAFDF9]' : 'border-[#E5E1D8] hover:border-[#8BA888]/60'
                  }`}
                >
                  {/* Product Info */}
                  <div className="flex items-center gap-3.5 flex-1">
                    <img
                      src={
                        resolveMediaUrl(product?.image_url) ||
                        'https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=800&auto=format&fit=crop&q=80'
                      }
                      alt={product?.name || 'محصول'}
                      className="w-16 h-16 rounded-2xl object-cover border border-[#EBE7DE] shrink-0 bg-[#F9F8F6]"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLElement).setAttribute(
                          'src',
                          'https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=800&auto=format&fit=crop&q=80'
                        );
                      }}
                    />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#F4F1EA] text-[#6B685E] border border-[#DCD7CB] font-semibold">
                          {product?.product_type || 'نهاده'}
                        </span>
                        {product?.brand && (
                          <span className="text-xs text-[#C27E47] font-semibold">{product.brand}</span>
                        )}
                        {hasWholesaleDiscount && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#E8F0EC] text-[#2D4F3E] border border-[#D2E3D8] font-bold flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-[#2D4F3E]" />
                            <span>{item.applied_tier?.discount_label || 'تخفیف عمده اعمال شد'}</span>
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm font-extrabold text-[#2D4F3E] line-clamp-1">
                        {product?.name || `محصول #${item.product_id}`}
                      </h4>

                      <div className="flex items-center gap-3 text-xs text-[#6B685E]">
                        <span>
                          قیمت واحد:
                          {item.base_price && item.base_price > item.unit_price ? (
                            <>
                              <span className="line-through text-[#8C887D] mx-1">
                                {formatPrice(item.base_price)}
                              </span>
                              <span className="font-bold text-[#2D4F3E]">
                                {formatPrice(item.unit_price)}
                              </span>
                            </>
                          ) : (
                            <span className="font-semibold text-[#3C3A33] mr-1">
                              {formatPrice(item.unit_price)}
                            </span>
                          )}
                        </span>
                        {product && (
                          <span className={`font-semibold ${product.stock < 5 ? 'text-[#B04A4A]' : 'text-[#2D4F3E]'}`}>
                            (موجودی انبار: {product.stock})
                          </span>
                        )}
                      </div>

                      {/* Savings notice */}
                      {item.savings && item.savings > 0 ? (
                        <p className="text-[11px] text-[#2D4F3E] font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-[#2D4F3E]" />
                          <span>سود شما از خرید عمده این کالا: {formatPrice(item.savings)}</span>
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {/* Quantity and Actions */}
                  <div className="flex items-center justify-between sm:justify-end gap-5 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-[#F0EEE8]">
                    {/* Quantity Controller */}
                    <div className="flex items-center border border-[#DCD7CB] rounded-xl bg-[#F9F8F6] p-1 shadow-2xs">
                      <button
                        id={`cart-item-${item.id}-increase-btn`}
                        onClick={() => handleQuantityChange(item, 1)}
                        disabled={isActionLoading || (product ? item.quantity >= product.stock : false)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-white hover:bg-[#EBE7DE] text-[#3C3A33] disabled:opacity-30 transition-colors cursor-pointer"
                        title="افزایش تعداد"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>

                      <span className="w-9 text-center text-xs sm:text-sm font-bold text-[#2D4F3E]">
                        {item.quantity.toLocaleString('fa-IR')}
                      </span>

                      <button
                        id={`cart-item-${item.id}-decrease-btn`}
                        onClick={() => handleQuantityChange(item, -1)}
                        disabled={isActionLoading || item.quantity <= 1}
                        className="w-7 h-7 flex items-center justify-center rounded-lg bg-white hover:bg-[#EBE7DE] text-[#3C3A33] disabled:opacity-30 transition-colors cursor-pointer"
                        title="کاهش تعداد"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Line Total */}
                    <div className="text-left min-w-[110px]">
                      <div className="text-[11px] text-[#8C887D]">مجموع ردیف:</div>
                      <div className="text-xs sm:text-sm font-extrabold text-[#2D4F3E]">
                        {formatPrice(item.line_total)}
                      </div>
                    </div>

                    {/* Delete Button */}
                    <button
                      id={`cart-item-${item.id}-delete-btn`}
                      onClick={() => handleRemove(item.id)}
                      disabled={isActionLoading}
                      className="p-2 rounded-xl text-[#B04A4A] hover:bg-[#FEF2F2] border border-transparent hover:border-[#FCDADA] transition-colors cursor-pointer"
                      title="حذف از سبد"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Shipping, Payment & Checkout */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-3xl border border-[#E5E1D8] shadow-xs p-5 space-y-5 sticky top-24">
              <h3 className="text-sm sm:text-base font-extrabold text-[#2D4F3E] border-b border-[#F0EEE8] pb-3 flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-[#C27E47]" />
                <span>خلاصه فاکتور و انتخاب روش ارسال</span>
              </h3>

              {/* Shipping Method Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#3C3A33] flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#2D4F3E]" />
                  <span>شیوه ارسال نهاده کشاورزی:</span>
                </label>
                <div className="space-y-2">
                  <label
                    className={`flex items-start justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                      shippingMethod === 'freight'
                        ? 'border-[#2D4F3E] bg-[#F4F8F5]'
                        : 'border-[#E5E1D8] bg-[#F9F8F6] hover:bg-[#F4F1EA]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="shipping_method"
                        value="freight"
                        checked={shippingMethod === 'freight'}
                        onChange={() => setShippingMethod('freight')}
                        className="mt-0.5 text-[#2D4F3E] focus:ring-[#2D4F3E]"
                      />
                      <div>
                        <div className="text-xs font-bold text-[#2D4F3E]">باربری بین‌شهری (پس‌کرایه)</div>
                        <div className="text-[11px] text-[#6B685E] mt-0.5">
                          مناسب کیسه‌های سنگین کود و کارتن‌های سموم (کرایه در بارنامه مقصد)
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#2D4F3E] shrink-0">پس‌کرایه</span>
                  </label>

                  <label
                    className={`flex items-start justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                      shippingMethod === 'post'
                        ? 'border-[#2D4F3E] bg-[#F4F8F5]'
                        : 'border-[#E5E1D8] bg-[#F9F8F6] hover:bg-[#F4F1EA]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="shipping_method"
                        value="post"
                        checked={shippingMethod === 'post'}
                        onChange={() => setShippingMethod('post')}
                        className="mt-0.5 text-[#2D4F3E] focus:ring-[#2D4F3E]"
                      />
                      <div>
                        <div className="text-xs font-bold text-[#2D4F3E]">پست پیشتاز سراسری</div>
                        <div className="text-[11px] text-[#6B685E] mt-0.5">تحویل درب منزل / باغ (بسته‌های کمتر از ۵ کیلو)</div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#3C3A33] shrink-0">۴۵,۰۰۰ تومان</span>
                  </label>

                  <label
                    className={`flex items-start justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                      shippingMethod === 'courier'
                        ? 'border-[#2D4F3E] bg-[#F4F8F5]'
                        : 'border-[#E5E1D8] bg-[#F9F8F6] hover:bg-[#F4F1EA]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="shipping_method"
                        value="courier"
                        checked={shippingMethod === 'courier'}
                        onChange={() => setShippingMethod('courier')}
                        className="mt-0.5 text-[#2D4F3E] focus:ring-[#2D4F3E]"
                      />
                      <div>
                        <div className="text-xs font-bold text-[#2D4F3E]">پیک اختصاصی / وانت شهری</div>
                        <div className="text-[11px] text-[#6B685E] mt-0.5">ارسال فوری در محدوده انبار و حومه</div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#3C3A33] shrink-0">۸۰,۰۰۰ تومان</span>
                  </label>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#3C3A33] flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#2D4F3E]" />
                  <span>روش پرداخت سفارش:</span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('online')}
                    className={`p-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                      paymentMethod === 'online'
                        ? 'border-[#2D4F3E] bg-[#2D4F3E] text-white shadow-xs'
                        : 'border-[#E5E1D8] bg-[#F9F8F6] text-[#3C3A33] hover:bg-[#F4F1EA]'
                    }`}
                  >
                    <span>پرداخت آنلاین</span>
                    <span className="text-[10px] font-normal opacity-90">درگاه زرین‌پال</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card_to_card')}
                    className={`p-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                      paymentMethod === 'card_to_card'
                        ? 'border-[#2D4F3E] bg-[#2D4F3E] text-white shadow-xs'
                        : 'border-[#E5E1D8] bg-[#F9F8F6] text-[#3C3A33] hover:bg-[#F4F1EA]'
                    }`}
                  >
                    <span>کارت به کارت</span>
                    <span className="text-[10px] font-normal opacity-90">انتقال بانکی شتاب</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash_on_delivery')}
                    className={`p-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                      paymentMethod === 'cash_on_delivery'
                        ? 'border-[#2D4F3E] bg-[#2D4F3E] text-white shadow-xs'
                        : 'border-[#E5E1D8] bg-[#F9F8F6] text-[#3C3A33] hover:bg-[#F4F1EA]'
                    }`}
                  >
                    <span>پرداخت در محل</span>
                    <span className="text-[10px] font-normal opacity-90">تحویل باربری</span>
                  </button>
                </div>

                {paymentMethod === 'card_to_card' && (
                  <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 text-xs text-amber-950 space-y-1">
                    <div className="font-bold flex items-center justify-between">
                      <span>شماره کارت بانک ملی:</span>
                      <span className="font-mono text-sm tracking-wide select-all" dir="ltr">6037-9975-9999-1111</span>
                    </div>
                    <div className="text-[11px] text-amber-800">
                      بنام: فروشگاه نهاده‌های کشاورزی آوینیا • پس از ثبت، فیش واریزی را ارسال نمایید.
                    </div>
                  </div>
                )}
              </div>

              {/* Coupon / Discount Code Box */}
              <div className="pt-3 border-t border-[#F0EEE8] space-y-2">
                <label className="block text-xs font-bold text-[#3C3A33] flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-[#2D4F3E]" />
                  <span>کد تخفیف:</span>
                </label>

                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-800 text-xs uppercase">{appliedCoupon.code}</span>
                      <span className="text-[11px] text-emerald-700">
                        ({appliedCoupon.discount_type === 'percent' ? `${appliedCoupon.discount_value}٪ تخفیف` : `${appliedCoupon.discount_value.toLocaleString('fa-IR')} تومان`})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-xs text-red-600 hover:text-red-800 font-medium px-2 py-1 rounded hover:bg-red-50 transition"
                    >
                      حذف کد
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCodeInput}
                        onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                        placeholder="کد تخفیف خود را وارد کنید..."
                        className="flex-1 px-3 py-2 text-xs border border-[#DCD7CB] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8BA888]/40 uppercase font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={couponLoading || !couponCodeInput.trim()}
                        className="px-4 py-2 bg-[#2D4F3E] hover:bg-[#234032] text-white text-xs font-bold rounded-xl transition disabled:opacity-50"
                      >
                        {couponLoading ? 'بررسی...' : 'اعمال کد'}
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-[11px] text-red-600 font-medium">{couponError}</p>
                    )}
                    {couponSuccess && (
                      <p className="text-[11px] text-emerald-600 font-medium">{couponSuccess}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Price Details */}
              <div className="space-y-2.5 text-xs sm:text-sm pt-2 border-t border-[#F0EEE8]">
                <div className="flex items-center justify-between text-[#6B685E]">
                  <span>مجموع ارزش اقلام:</span>
                  <span className="font-bold text-[#3C3A33]">{formatPrice(itemsTotal)}</span>
                </div>

                {summary.total_savings && summary.total_savings > 0 ? (
                  <div className="flex items-center justify-between text-[#2D4F3E] font-bold">
                    <span>تخفیف عمده محاسبه‌شده:</span>
                    <span>- {formatPrice(summary.total_savings)}</span>
                  </div>
                ) : null}

                {appliedCoupon && appliedCoupon.discount_amount > 0 && (
                  <div className="flex items-center justify-between text-rose-600 font-bold bg-rose-50 px-2 py-1 rounded-lg">
                    <span>تخفیف کوپن ({appliedCoupon.code}):</span>
                    <span>- {formatPrice(appliedCoupon.discount_amount)}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[#6B685E]">
                  <span>هزینه روش ارسال انتخابی:</span>
                  <span className="font-bold text-[#3C3A33]">
                    {currentShippingCost > 0 ? formatPrice(currentShippingCost) : 'پس‌کرایه (رایگان ثبت)'}
                  </span>
                </div>

                <div className="pt-3 border-t border-[#EBE7DE] flex items-center justify-between text-sm sm:text-base font-black text-[#2D4F3E]">
                  <span>مبلغ نهایی قابل پرداخت:</span>
                  <span className="text-[#C27E47] font-bold font-mono">{formatPrice(grandTotal)}</span>
                </div>
              </div>

              {/* Shipping Address Form */}
              <form onSubmit={handleSubmitOrder} className="space-y-4 pt-3 border-t border-[#F0EEE8]">
                <div>
                  <label className="block text-xs font-bold text-[#3C3A33] mb-1.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#2D4F3E]" />
                    <span>آدرس دقیق مزرعه / تحویل باربری:</span>
                  </label>
                  <textarea
                    id="order-shipping-address-input"
                    rows={2}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="استان، شهرستان، نام روستا، آدرس مزرعه یا باغ..."
                    required
                    className="w-full p-2.5 rounded-2xl border border-[#DCD7CB] bg-[#F9F8F6] text-xs sm:text-sm text-[#3C3A33] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8BA888]/30 focus:border-[#2D4F3E] transition-all"
                  />
                </div>

                {/* Submit / Pay Button */}
                <button
                  id="submit-order-transaction-btn"
                  type="submit"
                  disabled={isSubmittingOrder || items.length === 0}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#2D4F3E] hover:bg-[#234032] text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-md disabled:opacity-50 transition-all cursor-pointer"
                >
                  {isSubmittingOrder ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>در حال ثبت سفارش و اتصال به درگاه...</span>
                    </>
                  ) : paymentMethod === 'online' ? (
                    <>
                      <CreditCard className="w-4 h-4 text-[#A2D9A1]" />
                      <span>پرداخت آنلاین بانکی و ثبت نهایی</span>
                    </>
                  ) : paymentMethod === 'card_to_card' ? (
                    <>
                      <CreditCard className="w-4 h-4 text-amber-300" />
                      <span>ثبت سفارش (انتقال کارت به کارت)</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-[#A2D9A1]" />
                      <span>ثبت سفارش (پرداخت هنگام تحویل)</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
