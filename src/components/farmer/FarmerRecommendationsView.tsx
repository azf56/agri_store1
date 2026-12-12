import { useState, useEffect } from 'react';
import {
  Stethoscope,
  ShoppingCart,
  CheckCircle2,
  Clock,
  User as UserIcon,
  Phone,
  RefreshCw,
  Package,
  FileText,
  AlertCircle,
  Tag
} from 'lucide-react';
import { Recommendation } from '../../types/api.js';
import { apiFetch, resolveMediaUrl } from '../../config/api.js';

interface FarmerRecommendationsViewProps {
  token: string | null;
  isOpen?: boolean;
  onClose?: () => void;
  onRefreshCart?: () => void;
  onNavigateToCatalog?: () => void;
  onAddToCart?: (productId: number, quantity?: number) => Promise<void>;
  onRecommendationsUpdated?: () => void;
  showToast?: (msg: string, type?: 'success' | 'error') => void;
}

export const FarmerRecommendationsView = ({
  token,
  isOpen,
  onClose,
  onRefreshCart,
  onNavigateToCatalog,
  onAddToCart,
  onRecommendationsUpdated,
  showToast,
}: FarmerRecommendationsViewProps) => {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (token) {
      fetchRecommendations();
    }
  }, [token]);

  const fetchRecommendations = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/v1/recommendations/my', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRecommendations(data.data || []);
      } else {
        setError(data.message || 'خطا در دریافت توصیه‌های گیاه‌پزشکی');
      }
    } catch (err: any) {
      setError(err.message || 'خطای شبکه در اتصال به سرور');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptRecommendation = async (rec: Recommendation) => {
    if (!token || acceptingId !== null) return;
    setAcceptingId(rec.id);
    try {
      const res = await apiFetch(`/api/v1/recommendations/${rec.id}/accept`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (showToast) {
          showToast(data.message || 'محصول با موفقیت به سبد خرید افزوده شد', 'success');
        }
        if (onRefreshCart) onRefreshCart();
        if (onRecommendationsUpdated) onRecommendationsUpdated();
        fetchRecommendations();
      } else {
        if (showToast) {
          showToast(data.message || 'خطا در افزودن به سبد', 'error');
        }
      }
    } catch (err: any) {
      if (showToast) {
        showToast(err.message || 'خطای اتصال به سرور', 'error');
      }
    } finally {
      setAcceptingId(null);
    }
  };

  const formatPrice = (price: number) => {
    return Number(price).toLocaleString('fa-IR') + ' تومان';
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Intl.DateTimeFormat('fa-IR', {
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  if (isOpen === false) return null;

  const content = (
    <div className="space-y-5 text-right" dir="rtl">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-base sm:text-lg font-extrabold text-[#2D4F3E] flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-emerald-600" />
              <span>نسخه‌ها و توصیه‌های گیاه‌پزشک</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
              {recommendations.length} نسخه
            </span>
          </div>
          <p className="text-xs text-slate-600">
            توصیه‌های صادرشده توسط کارشناسان متصل به سامانه پایش و نظارت کشاورزی برای مزرعه شما
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onClose && (
            <button
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
            >
              بستن پنجره
            </button>
          )}
          <button
            onClick={fetchRecommendations}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
            <span>به‌روزرسانی نسخه‌ها</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {loading && recommendations.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
          <RefreshCw className="w-6 h-6 animate-spin text-emerald-600 mx-auto mb-2" />
          <span className="text-xs text-slate-500">در حال دریافت نسخه‌های کشاورزی...</span>
        </div>
      ) : recommendations.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
            <Stethoscope className="w-7 h-7" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">هنوز توصیه‌ای برای مزرعه شما ثبت نشده است</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            کارشناسان و کلینیک‌های گیاه‌پزشکی پس از بازدید از مزرعه یا باغ، توصیه‌های مصرف کود و سم را به صورت نسخه دیجیتال در این بخش قرار می‌دهند.
          </p>
          <button
            onClick={onNavigateToCatalog}
            className="px-5 py-2 rounded-xl bg-[#2D4F3E] text-white text-xs font-bold hover:bg-[#234032] transition-colors"
          >
            مشاهده کاتالوگ عمومی نهاده‌ها
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec) => {
            const product = rec.product;
            const isAccepted = rec.status === 'accepted' || rec.status === 'ordered';

            return (
              <div
                key={rec.id}
                className={`bg-white rounded-3xl border p-5 shadow-xs space-y-4 transition-all ${
                  isAccepted ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200 hover:border-emerald-400'
                }`}
              >
                {/* Meta Bar */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500">تاریخ ثبت نسخه:</span>
                    <span className="text-xs font-semibold text-slate-700">{formatDate(rec.created_at)}</span>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1 ${
                      isAccepted
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900 border border-amber-200'
                    }`}
                  >
                    {isAccepted ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                        <span>پذیرفته‌شده در سبد</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3 h-3 text-amber-700" />
                        <span>در انتظار بررسی کشاورز</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Expert Info */}
                <div className="flex items-center justify-between text-xs p-2.5 bg-slate-50 rounded-2xl border border-slate-200/60">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                      <UserIcon className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">کارشناس ناظر گیاه‌پزشک:</span>
                      <span className="font-bold text-slate-800">{rec.expert?.full_name || 'کارشناس سامانه'}</span>
                    </div>
                  </div>

                  {rec.expert?.phone_number && (
                    <div className="flex items-center gap-1 text-[11px] text-slate-600 font-mono" dir="ltr">
                      <Phone className="w-3 h-3 text-emerald-600" />
                      <span>{rec.expert.phone_number}</span>
                    </div>
                  )}
                </div>

                {/* Recommended Product Box */}
                <div className="flex items-start gap-3 p-3 bg-emerald-50/50 rounded-2xl border border-emerald-100">
                  <img
                    src={resolveMediaUrl(product?.image_url) || 'https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?w=300&auto=format&fit=crop&q=80'}
                    alt={product?.name || 'محصول'}
                    className="w-16 h-16 rounded-xl object-cover border border-emerald-200 shrink-0"
                  />
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        {product?.product_type || 'نهاده'}
                      </span>
                      {product?.brand && (
                        <span className="text-[10px] text-slate-500 font-medium">برند: {product.brand}</span>
                      )}
                    </div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-[#2D4F3E] line-clamp-1">
                      {product?.name}
                    </h4>
                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="text-slate-600 font-bold">
                        تعداد توصیه شده: <strong className="text-emerald-700 font-mono text-sm">{rec.quantity} عدد</strong>
                      </span>
                      <span className="font-mono font-bold text-emerald-800">
                        {product?.price ? formatPrice(product.price * rec.quantity) : '-'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Prescription Technical Note */}
                {rec.note && (
                  <div className="p-3 bg-amber-50/60 rounded-2xl border border-amber-200 text-xs text-amber-950 space-y-1">
                    <div className="font-bold flex items-center gap-1.5 text-amber-900">
                      <FileText className="w-3.5 h-3.5 text-amber-700" />
                      <span>دستور مصرف گیاه‌پزشک:</span>
                    </div>
                    <p className="text-[11px] text-amber-900/90 leading-relaxed whitespace-pre-line">{rec.note}</p>
                  </div>
                )}

                {/* One Click Add To Cart */}
                <div>
                  <button
                    onClick={() => handleAcceptRecommendation(rec)}
                    disabled={acceptingId === rec.id}
                    className={`w-full py-2.5 rounded-2xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer ${
                      isAccepted
                        ? 'bg-slate-100 hover:bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-[#2D4F3E] hover:bg-[#234032] text-white shadow-sm'
                    }`}
                  >
                    {acceptingId === rec.id ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>در حال افزودن به سبد...</span>
                      </>
                    ) : isAccepted ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>افزودن مجدد به سبد خرید</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-4 h-4" />
                        <span>تأیید نسخه و افزودن به سبد خرید</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  if (isOpen !== undefined) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto" dir="rtl">
        <div className="relative w-full max-w-4xl bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 overflow-y-auto max-h-[90vh] my-auto">
          {content}
        </div>
      </div>
    );
  }

  return content;
};
