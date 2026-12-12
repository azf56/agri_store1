import React, { useState, useEffect } from 'react';
import { Coupon, CouponDiscountType } from '../../types/api';
import { apiFetch } from '../../config/api';

interface AdminCouponModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
}

export const AdminCouponModal: React.FC<AdminCouponModalProps> = ({
  isOpen,
  onClose,
  token,
}) => {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form state
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('percent');
  const [discountValue, setDiscountValue] = useState<number>(10);
  const [minOrderAmount, setMinOrderAmount] = useState<number>(0);
  const [maxUses, setMaxUses] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCoupons = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/v1/coupons/admin', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (data.success) {
        setCoupons(data.data || []);
      } else {
        setError(data.message || 'خطا در دریافت لیست تخفیف‌ها');
      }
    } catch {
      setError('خطا در برقراری ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchCoupons();
    }
  }, [isOpen]);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!code.trim()) {
      setError('کد تخفیف الزامی است');
      return;
    }
    if (discountValue <= 0) {
      setError('مقدار تخفیف باید بیشتر از صفر باشد');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await apiFetch('/api/v1/coupons/admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discount_type: discountType,
          discount_value: Number(discountValue),
          min_order_amount: Number(minOrderAmount) || 0,
          max_uses: maxUses ? Number(maxUses) : null,
          expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
          is_active: true,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccessMsg('کد تخفیف با موفقیت ایجاد شد');
        setCode('');
        setDiscountValue(10);
        setMinOrderAmount(0);
        setMaxUses('');
        setExpiresAt('');
        fetchCoupons();
      } else {
        setError(data.message || 'خطا در ایجاد کد تخفیف');
      }
    } catch {
      setError('خطا در برقراری ارتباط با سرور');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (coupon: Coupon) => {
    if (!token) return;
    try {
      const res = await apiFetch(`/api/v1/coupons/admin/${coupon.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          is_active: !coupon.is_active,
        }),
      });
      const data = await res.json();
      if (data.success) {
        fetchCoupons();
      } else {
        alert(data.message || 'خطا در به‌روزرسانی کد');
      }
    } catch {
      alert('خطا در ارتباط با سرور');
    }
  };

  const handleDeleteCoupon = async (id: number) => {
    if (!token || !window.confirm('آیا از حذف این کد تخفیف اطمینان دارید؟')) return;
    try {
      const res = await apiFetch(`/api/v1/coupons/admin/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (data.success) {
        fetchCoupons();
      } else {
        alert(data.message || 'خطا در حذف کد');
      }
    } catch {
      alert('خطا در ارتباط با سرور');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-4xl p-6 relative max-h-[90vh] overflow-y-auto text-right">
        <div className="flex items-center justify-between border-b pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl font-bold">
              🏷️
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">مدیریت کدهای تخفیف</h2>
              <p className="text-sm text-gray-500">ایجاد و مدیریت کمپین‌های تبلیغاتی برای افزایش فروش کشاورزان</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 text-sm rounded-xl">
            {successMsg}
          </div>
        )}

        {/* Create Form */}
        <form onSubmit={handleCreateCoupon} className="bg-gray-50 p-4 rounded-xl border border-gray-200 mb-8">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span>➕</span> ایجاد کد تخفیف جدید
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">کد کوپن (انگلیسی)</label>
              <input
                type="text"
                placeholder="مثال: BAHAR1403"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border rounded-lg text-left uppercase font-mono tracking-wider focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">نوع تخفیف</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as CouponDiscountType)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500"
              >
                <option value="percent">درصدی (%)</option>
                <option value="fixed">مبلغ ثابت (تومان)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                {discountType === 'percent' ? 'درصد تخفیف (مثلا ۱۵)' : 'مبلغ تخفیف (تومان)'}
              </label>
              <input
                type="number"
                min="1"
                max={discountType === 'percent' ? '100' : undefined}
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">حداقل مبلغ سفارش (تومان)</label>
              <input
                type="number"
                min="0"
                placeholder="0 = بدون محدودیت"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(Number(e.target.value))}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">حداکثر دفعات استفاده (اختیاری)</label>
              <input
                type="number"
                min="1"
                placeholder="خالی = نامحدود"
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">تاریخ انقضا (اختیاری)</label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg shadow-sm transition disabled:opacity-50"
            >
              {submitting ? 'در حال ثبت...' : 'ثبت کد تخفیف'}
            </button>
          </div>
        </form>

        {/* Coupons List */}
        <div>
          <h3 className="font-bold text-gray-800 mb-3 flex items-center justify-between">
            <span>کدهای تخفیف تعریف‌شده ({coupons.length})</span>
            {loading && <span className="text-xs text-gray-500 font-normal">در حال بارگذاری...</span>}
          </h3>

          {coupons.length === 0 && !loading ? (
            <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed border-gray-300 text-gray-500">
              هنوز هیچ کد تخفیفی ثبت نشده است. از فرم بالا کد جدید اضافه کنید.
            </div>
          ) : (
            <div className="overflow-x-auto border rounded-xl">
              <table className="w-full text-right text-sm">
                <thead className="bg-gray-100 text-gray-700 border-b">
                  <tr>
                    <th className="py-3 px-4">کد تخفیف</th>
                    <th className="py-3 px-4">میزان تخفیف</th>
                    <th className="py-3 px-4">حداقل خرید</th>
                    <th className="py-3 px-4">استفاده</th>
                    <th className="py-3 px-4">انقضا</th>
                    <th className="py-3 px-4">وضعیت</th>
                    <th className="py-3 px-4 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {coupons.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-mono font-bold text-emerald-800">
                        {c.code}
                      </td>
                      <td className="py-3 px-4 font-medium">
                        {c.discount_type === 'percent'
                          ? `${c.discount_value}٪ درصد`
                          : `${c.discount_value.toLocaleString('fa-IR')} تومان`}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {c.min_order_amount > 0
                          ? `${c.min_order_amount.toLocaleString('fa-IR')} تومان`
                          : 'بدون محدودیت'}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {c.used_count.toLocaleString('fa-IR')} {c.max_uses ? `/ ${c.max_uses.toLocaleString('fa-IR')}` : 'بار'}
                      </td>
                      <td className="py-3 px-4 text-xs text-gray-500">
                        {c.expires_at ? new Date(c.expires_at).toLocaleDateString('fa-IR') : 'نامحدود'}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => handleToggleActive(c)}
                          className={`text-xs px-2.5 py-1 rounded-full font-medium transition ${
                            c.is_active
                              ? 'bg-green-100 text-green-800 hover:bg-green-200'
                              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                        >
                          {c.is_active ? 'فعال' : 'غیرفعال'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleDeleteCoupon(c.id)}
                          className="text-red-500 hover:text-red-700 text-xs font-semibold px-2 py-1 rounded hover:bg-red-50 transition"
                        >
                          حذف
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
    </div>
  );
};
