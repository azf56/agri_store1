import React, { useState, useEffect } from 'react';
import { WishlistItem } from '../types/api.js';
import { apiFetch, resolveMediaUrl } from '../config/api.js';
import { Heart, Trash2, ShoppingCart, Package } from 'lucide-react';

interface WishlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string | null;
  onAddToCart?: (productId: number, quantity: number) => Promise<void>;
  onWishlistChanged?: () => void;
}

export const WishlistModal: React.FC<WishlistModalProps> = ({
  isOpen,
  onClose,
  token,
  onAddToCart,
  onWishlistChanged,
}) => {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const fetchWishlist = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/v1/wishlist', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (data.success) {
        setItems(data.data || []);
      } else {
        setError(data.message || 'خطا در بارگذاری لیست علاقه‌مندی‌ها');
      }
    } catch {
      setError('خطا در برقراری ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchWishlist();
    }
  }, [isOpen]);

  const handleRemove = async (productId: number) => {
    if (!token) return;
    setActionLoadingId(productId);
    try {
      const res = await apiFetch(`/api/v1/wishlist/${productId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (data.success) {
        setItems((prev) => prev.filter((item) => item.product_id !== productId));
        if (onWishlistChanged) onWishlistChanged();
      } else {
        alert(data.message || 'خطا در حذف');
      }
    } catch {
      alert('خطا در برقراری ارتباط با سرور');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleAddToCart = async (productId: number) => {
    if (!onAddToCart) return;
    setActionLoadingId(productId);
    try {
      await onAddToCart(productId, 1);
    } finally {
      setActionLoadingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 w-full max-w-3xl p-6 relative max-h-[85vh] overflow-y-auto text-right">
        {/* Header */}
        <div className="flex items-center justify-between border-b pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Heart className="w-6 h-6 fill-rose-500" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">لیست علاقه‌مندی‌های من</h2>
              <p className="text-sm text-gray-500">کودها، سموم و بذرهای ذخیره‌شده برای خریدهای آتی</p>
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

        {loading ? (
          <div className="py-12 text-center text-gray-500">
            <div className="w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            در حال بارگذاری اقلام علاقه‌مندی...
          </div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-300">
            <Heart className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="font-semibold text-gray-700">لیست علاقه‌مندی‌های شما خالی است</p>
            <p className="text-xs text-gray-400 mt-1">با کلیک روی آیکون قلب روی هر محصول، آن را برای بررسی‌های بعدی ذخیره کنید.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {items.map((item) => {
              const product = item.product;
              if (!product) return null;
              const hasTiers = product.tier_prices && product.tier_prices.length > 0;

              return (
                <div key={item.id} className="py-4 flex flex-col sm:flex-row items-center justify-between gap-4 hover:bg-gray-50/50 p-2 rounded-xl transition">
                  <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="w-20 h-20 bg-gray-100 rounded-xl overflow-hidden shrink-0 border border-gray-200 flex items-center justify-center">
                      {product.image_url ? (
                        <img
                          src={resolveMediaUrl(product.image_url)}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 text-base">{product.name}</h4>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-gray-500">
                        {product.brand && <span>برند: {product.brand}</span>}
                        {product.package_size && <span>• بسته‌بندی: {product.package_size}</span>}
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="font-bold text-emerald-700 text-base">
                          {Number(product.price).toLocaleString('fa-IR')} تومان
                        </span>
                        {hasTiers && (
                          <span className="text-[11px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-medium">
                            تخفیف عمده
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    <button
                      onClick={() => handleRemove(product.id)}
                      disabled={actionLoadingId === product.id}
                      className="p-2.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition border border-gray-200"
                      title="حذف از علاقه‌مندی‌ها"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleAddToCart(product.id)}
                      disabled={actionLoadingId === product.id || product.stock <= 0}
                      className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-medium transition shadow-sm disabled:opacity-50"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>{product.stock <= 0 ? 'ناموجود' : 'افزودن به سبد'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
