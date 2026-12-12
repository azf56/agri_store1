import React, { useState, useEffect } from 'react';
import { Layers, X, Plus, Trash2, Edit2, RefreshCw, Check, Sparkles, Tag, AlertCircle } from 'lucide-react';
import { Product, ProductTierPrice } from '../../types/api';
import { apiFetch } from '../../config/api';

interface AdminTierPriceModalProps {
  product: Product | null;
  isOpen: boolean;
  token: string | null;
  onClose: () => void;
  onSuccess: (updatedTiers: ProductTierPrice[]) => void;
  showToast: (message: string, type: 'success' | 'error') => void;
}

export const AdminTierPriceModal: React.FC<AdminTierPriceModalProps> = ({
  product,
  isOpen,
  token,
  onClose,
  onSuccess,
  showToast,
}) => {
  const [tiers, setTiers] = useState<ProductTierPrice[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Form State
  const [editingTierId, setEditingTierId] = useState<number | null>(null);
  const [minQuantity, setMinQuantity] = useState<string>('');
  const [unitPrice, setUnitPrice] = useState<string>('');
  const [discountLabel, setDiscountLabel] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  // Fetch tiers whenever product changes or modal opens
  useEffect(() => {
    if (isOpen && product && token) {
      fetchTiers();
      resetForm();
    }
  }, [isOpen, product, token]);

  const fetchTiers = async () => {
    if (!product || !token) return;
    setLoading(true);
    try {
      const res = await apiFetch(`/api/v1/admin/products/${product.id}/tier-prices`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        setTiers(data.data);
      } else {
        // Fallback to product.tier_prices if already in product object
        setTiers(product.tier_prices || []);
      }
    } catch (err: any) {
      console.error('Error fetching tiers:', err);
      setTiers(product.tier_prices || []);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEditingTierId(null);
    setMinQuantity('');
    setUnitPrice('');
    setDiscountLabel('');
    setFormError(null);
  };

  if (!isOpen || !product) return null;

  const basePrice = Number(product.price);

  const handleEditClick = (tier: ProductTierPrice) => {
    setEditingTierId(tier.id || null);
    setMinQuantity(String(tier.min_quantity));
    setUnitPrice(String(tier.unit_price));
    setDiscountLabel(tier.discount_label || '');
    setFormError(null);
  };

  const handleDeleteTier = async (tierId: number) => {
    if (!token) return;
    setDeletingId(tierId);
    try {
      const res = await apiFetch(`/api/v1/admin/tier-prices/${tierId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('پله قیمت عمده با موفقیت حذف گردید.', 'success');
        const updated = tiers.filter((t) => t.id !== tierId);
        setTiers(updated);
        onSuccess(updated);
        if (editingTierId === tierId) resetForm();
      } else {
        showToast(data.message || 'خطا در حذف پله قیمت عمده', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'خطا در ارتباط با سرور', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !product) return;
    setFormError(null);

    const minQty = parseInt(minQuantity, 10);
    const price = parseFloat(unitPrice);

    if (isNaN(minQty) || minQty < 2) {
      setFormError('حداقل تعداد خرید باید حداقل ۲ عدد باشد.');
      return;
    }

    if (isNaN(price) || price <= 0) {
      setFormError('قیمت واحد عمده باید مقداری مثبت باشد.');
      return;
    }

    if (price >= basePrice) {
      setFormError(`قیمت عمده باید کمتر از قیمت تک‌فروشی (${basePrice.toLocaleString('fa-IR')} تومان) باشد.`);
      return;
    }

    setSubmitting(true);
    try {
      if (editingTierId) {
        // Update existing tier
        const res = await apiFetch(`/api/v1/admin/tier-prices/${editingTierId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
          body: JSON.stringify({
            min_quantity: minQty,
            unit_price: price,
            discount_label: discountLabel.trim() || null,
          }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          showToast('پله قیمت عمده با موفقیت ویرایش شد.', 'success');
          await fetchTiers();
          resetForm();
          onSuccess(tiers);
        } else {
          setFormError(data.message || 'خطا در به‌روزرسانی پله قیمت');
        }
      } else {
        // Add new tier
        const res = await apiFetch(`/api/v1/admin/products/${product.id}/tier-prices`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
          body: JSON.stringify({
            min_quantity: minQty,
            unit_price: price,
            discount_label: discountLabel.trim() || null,
          }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          showToast('پله قیمت عمده جدید با موفقیت اضافه شد.', 'success');
          await fetchTiers();
          resetForm();
          onSuccess(tiers);
        } else {
          setFormError(data.message || 'خطا در افزودن پله قیمت');
        }
      }
    } catch (err: any) {
      setFormError(err.message || 'خطا در برقراری ارتباط با سرور');
    } finally {
      setSubmitting(false);
    }
  };

  const calculatedDiscountPercent = unitPrice && parseFloat(unitPrice) < basePrice
    ? Math.round(((basePrice - parseFloat(unitPrice)) / basePrice) * 100)
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl border border-[#E5E1D8] shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EBE7DE] bg-[#F9F8F6]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#E8F0EC] text-[#2D4F3E]">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#2D4F3E]">
                قیمت‌گذاری پلکانی و عمده‌فروشی
              </h3>
              <p className="text-xs text-[#8C887D]">
                کالا: <strong className="text-[#3C3A33]">{product.name}</strong> • قیمت تک‌فروشی: {basePrice.toLocaleString('fa-IR')} تومان
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#8C887D] hover:text-[#3C3A33] hover:bg-[#EBE7DE] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Existing Tiers Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#2D4F3E] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#C27E47]" />
                <span>پله‌های قیمت عمده فعال در سیستم ({tiers.length} پله)</span>
              </h4>
              {loading && <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#8C887D]" />}
            </div>

            {tiers.length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-[#DCD7CB] bg-[#FAF9F6] text-center">
                <p className="text-xs text-[#8C887D]">
                  هیچ پله تخفیف عمده‌ای برای این محصول تعریف نشده است. از فرم زیر برای افزودن اولین پله استفاده کنید.
                </p>
              </div>
            ) : (
              <div className="border border-[#EBE7DE] rounded-2xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-right text-xs">
                  <thead className="bg-[#F9F8F6] text-[#6B685E] border-b border-[#EBE7DE]">
                    <tr>
                      <th className="p-3 font-semibold">حداقل تعداد (کیسه/عدد)</th>
                      <th className="p-3 font-semibold">قیمت واحد عمده</th>
                      <th className="p-3 font-semibold">درصد تخفیف</th>
                      <th className="p-3 font-semibold">عنوان تخفیف</th>
                      <th className="p-3 font-semibold text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EEE8]">
                    {tiers.map((t) => {
                      const discountPct = Math.round(((basePrice - Number(t.unit_price)) / basePrice) * 100);
                      const isEditing = editingTierId === t.id;

                      return (
                        <tr
                          key={t.id || t.min_quantity}
                          className={`hover:bg-[#F9F8F6]/60 transition-colors ${
                            isEditing ? 'bg-[#F4F8F5]' : ''
                          }`}
                        >
                          <td className="p-3 font-bold text-[#2D4F3E] font-mono">
                            از {t.min_quantity.toLocaleString('fa-IR')} عدد به بالا
                          </td>
                          <td className="p-3 font-bold font-mono text-[#3C3A33]">
                            {Number(t.unit_price).toLocaleString('fa-IR')} تومان
                          </td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
                              %{discountPct.toLocaleString('fa-IR')} تخفیف
                            </span>
                          </td>
                          <td className="p-3 text-[#6B685E]">
                            {t.discount_label || 'تخفیف عمده'}
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleEditClick(t)}
                                className="p-1.5 rounded-lg text-[#2D4F3E] hover:bg-[#E8F0EC] transition-colors cursor-pointer"
                                title="ویرایش پله"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => t.id && handleDeleteTier(t.id)}
                                disabled={deletingId === t.id}
                                className="p-1.5 rounded-lg text-[#B04A4A] hover:bg-[#FEF2F2] transition-colors cursor-pointer disabled:opacity-40"
                                title="حذف پله"
                              >
                                {deletingId === t.id ? (
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Add / Edit Tier Form */}
          <form onSubmit={handleSubmit} className="p-4 sm:p-5 rounded-2xl border border-[#DCD7CB] bg-[#F9F8F6] space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#2D4F3E] flex items-center gap-1.5">
                {editingTierId ? <Edit2 className="w-4 h-4 text-[#C27E47]" /> : <Plus className="w-4 h-4 text-[#2D4F3E]" />}
                <span>{editingTierId ? 'ویرایش پله تخفیف انتخابی' : 'افزودن پله قیمت عمده جدید'}</span>
              </h4>
              {editingTierId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-[#8C887D] hover:underline cursor-pointer"
                >
                  انصراف از ویرایش
                </button>
              )}
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCDADA] text-[#991B1B] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#B04A4A] shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                  حداقل تعداد خرید (min_quantity) <span className="text-[#B04A4A]">*</span>
                </label>
                <input
                  type="number"
                  min={2}
                  value={minQuantity}
                  onChange={(e) => setMinQuantity(e.target.value)}
                  placeholder="مثال: ۵ یا ۱۰"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCD7CB] bg-white text-xs text-[#3C3A33] outline-none font-mono"
                />
                <span className="text-[10px] text-[#8C887D] mt-1 block">
                  خرید از این تعداد به بالا مشمول این قیمت می‌شود
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                  قیمت واحد عمده (تومان) <span className="text-[#B04A4A]">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={basePrice - 1}
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  placeholder={`کمتر از ${basePrice.toLocaleString('fa-IR')}`}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCD7CB] bg-white text-xs text-[#3C3A33] outline-none font-mono"
                />
                {calculatedDiscountPercent > 0 && (
                  <span className="text-[11px] text-[#2D4F3E] font-bold mt-1 block">
                    ✓ تخفیف نسبت به تک‌فروشی: %{calculatedDiscountPercent.toLocaleString('fa-IR')} (سود کشاورز: {(basePrice - parseFloat(unitPrice)).toLocaleString('fa-IR')} تومان در هر عدد)
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3C3A33] mb-1">
                عنوان یا برچسب پله تخفیف (اختیاری)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={discountLabel}
                  onChange={(e) => setDiscountLabel(e.target.value)}
                  placeholder="مثال: تخفیف کارتنی ۱۰ عددی یا خرید عمده ۵ کیسه به بالا"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCD7CB] bg-white text-xs text-[#3C3A33] outline-none"
                />
                <Tag className="w-4 h-4 text-[#8C887D] absolute left-3 top-3" />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-[#2D4F3E] hover:bg-[#234032] text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>در حال ذخیره...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{editingTierId ? 'ذخیره تغییرات پله' : 'افزودن پله به کاتالوگ'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#EBE7DE] bg-[#F9F8F6] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white border border-[#DCD7CB] text-[#3C3A33] text-xs font-bold hover:bg-[#EBE7DE] transition-colors cursor-pointer"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};
