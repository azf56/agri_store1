import React, { useState, useEffect } from 'react';
import {
  X,
  Stethoscope,
  User as UserIcon,
  Package,
  FileText,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Plus,
  MapPin,
  Sprout
} from 'lucide-react';
import { Product, User } from '../../types/api.js';
import { apiFetch } from '../../config/api.js';

interface ExpertRecommendationModalProps {
  isOpen: boolean;
  token: string | null;
  products: Product[];
  onClose: () => void;
  onSuccess?: () => void;
  onPrescriptionSuccess?: () => void;
  showToast?: (msg: string, type?: 'success' | 'error') => void;
}

export const ExpertRecommendationModal = ({
  isOpen,
  token,
  products,
  onClose,
  onSuccess,
  onPrescriptionSuccess,
  showToast,
}: ExpertRecommendationModalProps) => {
  const [farmers, setFarmers] = useState<User[]>([]);
  const [loadingFarmers, setLoadingFarmers] = useState(false);
  const [selectedFarmerId, setSelectedFarmerId] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [note, setNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && token) {
      fetchFarmers();
    }
  }, [isOpen, token]);

  const fetchFarmers = async () => {
    setLoadingFarmers(true);
    setError(null);
    try {
      const res = await apiFetch('/api/v1/recommendations/farmers', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFarmers(data.data || []);
        if (data.data?.length > 0 && !selectedFarmerId) {
          setSelectedFarmerId(String(data.data[0].id));
        }
      } else {
        setError(data.message || 'خطا در دریافت لیست کشاورزان');
      }
    } catch (err: any) {
      setError(err.message || 'خطای شبکه در اتصال به سرور');
    } finally {
      setLoadingFarmers(false);
    }
  };

  if (!isOpen) return null;

  const selectedFarmer = farmers.find((f) => String(f.id) === selectedFarmerId);
  const selectedProduct = products.find((p) => String(p.id) === selectedProductId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarmerId || !selectedProductId) {
      setError('لطفاً کشاورز و محصول مورد نظر را انتخاب فرمایید');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await apiFetch('/api/v1/recommendations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          farmer_id: Number(selectedFarmerId),
          product_id: Number(selectedProductId),
          quantity: Number(quantity) || 1,
          note: note.trim(),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        if (showToast) showToast('نسخه و توصیه گیاه‌پزشکی با موفقیت برای کشاورز ارسال شد', 'success');
        if (onSuccess) onSuccess();
        if (onPrescriptionSuccess) onPrescriptionSuccess();
        onClose();
        setNote('');
        setQuantity(1);
      } else {
        setError(data.message || 'خطا در ثبت توصیه');
      }
    } catch (err: any) {
      setError(err.message || 'خطای ارتباط با سرور');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto" dir="rtl">
      <div className="relative w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50 to-teal-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <Stethoscope className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-emerald-950">ثبت توصیه فنی و نسخه گیاه‌پزشکی</h3>
              <p className="text-[11px] text-emerald-700">اتصال به سامانه نظارت کشاورزی و راهنمایی کشاورز</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Farmer Selection */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5 text-emerald-600" />
              <span>انتخاب کشاورز / باغدار طرف قرارداد:</span>
            </label>
            {loadingFarmers ? (
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                <span>در حال دریافت لیست کشاورزان...</span>
              </div>
            ) : (
              <select
                value={selectedFarmerId}
                onChange={(e) => setSelectedFarmerId(e.target.value)}
                required
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
              >
                <option value="">-- انتخاب کشاورز --</option>
                {farmers.map((farmer) => (
                  <option key={farmer.id} value={farmer.id}>
                    {farmer.full_name} ({farmer.phone_number}) {farmer.farm_location ? `- ${farmer.farm_location}` : ''}
                  </option>
                ))}
              </select>
            )}

            {/* Selected Farmer Info Card */}
            {selectedFarmer && (
              <div className="p-2.5 bg-emerald-50/70 rounded-xl border border-emerald-200/70 text-[11px] text-emerald-950 space-y-1 mt-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1">
                    <Sprout className="w-3.5 h-3.5 text-emerald-700" />
                    <span>محصول اصلی کشت: {selectedFarmer.main_crop || 'نامشخص'}</span>
                  </span>
                  <span>سطح زیر کشت: {selectedFarmer.land_area ? `${selectedFarmer.land_area} هکتار` : 'نامشخص'}</span>
                </div>
                {selectedFarmer.farm_location && (
                  <div className="flex items-center gap-1 text-slate-600">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    <span className="truncate">{selectedFarmer.farm_location}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Product Selection */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-emerald-600" />
              <span>انتخاب نهاده کشاورزی (کود / سم / بذر):</span>
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              required
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
            >
              <option value="">-- انتخاب نهاده از انبار --</option>
              {products.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  [{prod.product_type}] {prod.name} ({Number(prod.price).toLocaleString('fa-IR')} تومان) - موجودی: {prod.stock}
                </option>
              ))}
            </select>
          </div>

          {/* Quantity */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-emerald-600" />
              <span>تعداد / بسته توصیه شده:</span>
            </label>
            <input
              type="number"
              min="1"
              max={selectedProduct?.stock || 500}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
              required
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono text-xs"
            />
          </div>

          {/* Diagnosis & Note */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              <span>دستورالعمل، دوز مصرف در هکتار و نکات فنی مصرف:</span>
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثال: جهت پیشگیری از سفیدک پودری، به نسبت ۲ در هزار همراه با آب اول آبیاری محلول‌پاشی گردد..."
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              <span>ثبت قطعی توصیه گیاه‌پزشک</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
