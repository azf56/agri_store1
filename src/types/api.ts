export interface Category {
  id: number;
  name: string;
  description: string | null;
  products_count?: number;
  created_at?: string;
  updated_at?: string;
}

export type ProductType = 'کود' | 'سم' | 'بذر';

export interface ProductTierPrice {
  id?: number;
  product_id?: number;
  min_quantity: number;
  unit_price: number;
  discount_label?: string | null;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  category_id: number;
  image_url: string | null;
  product_type: ProductType;
  required_permit_number: string | null;
  msds_file_url: string | null;
  brand: string | null;
  package_size: string | null;
  is_active?: boolean;
  tier_prices?: ProductTierPrice[];
  created_at?: string;
  updated_at?: string;
  category?: Category;
}

export interface DatabaseStatus {
  connected: boolean;
  dialect: string;
  host: string;
  port: number | string;
  database_name: string;
  connection_pool: {
    max: number;
    min: number;
    idle: number;
  };
}

export interface SystemStats {
  categories_count: number;
  products_count: number;
  users_count: number;
  orders_count: number;
}

export interface SystemStatusResponse {
  success: boolean;
  database: DatabaseStatus;
  stats: SystemStats;
  environment: {
    node_env: string;
    port: number | string;
    cpanel_compatible: boolean;
  };
}

export type UserRole = 'customer' | 'admin' | 'expert';

export interface User {
  id: number;
  phone_number: string;
  full_name: string;
  farm_location: string | null;
  land_area?: number | null;
  main_crop?: string | null;
  role: UserRole;
  created_at?: string;
  updated_at?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: User;
  error?: string;
}

export interface OtpSendResponse {
  success: boolean;
  message: string;
  expires_in_seconds?: number;
  dev_code?: string; // Only present in dev/staging mode
  error?: string;
}

export interface OtpVerifyResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: User;
  is_new_user?: boolean;
  error?: string;
}

export interface CartItemProduct {
  id: number;
  name: string;
  price: number;
  stock: number;
  category_id: number;
  category_name?: string;
  product_type: ProductType;
  brand?: string | null;
  package_size?: string | null;
  required_permit_number?: string | null;
  image_url: string | null;
  in_stock: boolean;
}

export interface CartItem {
  id: number;
  user_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  base_price?: number;
  line_total: number;
  savings?: number;
  applied_tier?: {
    min_quantity: number;
    unit_price: number;
    discount_label?: string | null;
  } | null;
  available_tiers?: ProductTierPrice[];
  created_at?: string;
  updated_at?: string;
  product: CartItemProduct | null;
}

export interface CartSummary {
  total_items: number;
  total_quantity: number;
  total_price: number;
  currency: string;
  total_price_formatted: string;
  total_savings?: number;
  total_savings_formatted?: string;
}

export interface CartData {
  items: CartItem[];
  summary: CartSummary;
}

export interface CartResponse {
  success: boolean;
  message?: string;
  data: CartData;
}

export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type OrderPaymentStatus = 'unpaid' | 'paid' | 'failed' | 'refunded';
export type OrderPaymentMethod = 'online' | 'cash_on_delivery' | 'card_to_card';
export type OrderShippingMethod = 'courier' | 'freight' | 'post';

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  created_at?: string;
  updated_at?: string;
  product?: Product;
}

export interface Order {
  id: number;
  user_id: number;
  total_price: number;
  status: OrderStatus;
  payment_status: OrderPaymentStatus;
  payment_method: OrderPaymentMethod;
  shipping_method: OrderShippingMethod;
  shipping_cost: number;
  shipping_address: string | null;
  tracking_code: string | null;
  payment_ref_id?: string | null;
  coupon_id?: number | null;
  coupon_code?: string | null;
  discount_amount?: number;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  user?: User;
}

export interface OrdersResponse {
  success: boolean;
  message?: string;
  data: Order[];
}

export interface PaymentRequestResponse {
  success: boolean;
  message: string;
  payment_url?: string;
  authority?: string;
  order_id?: number;
  error?: string;
}

export interface AdminDashboardStats {
  total_orders: number;
  total_revenue: number;
  low_stock_count: number;
  new_users_30d: number;
  total_products: number;
  total_users: number;
  orders_by_status: {
    pending: number;
    confirmed: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
  };
  low_stock_products: Array<{
    id: number;
    name: string;
    stock: number;
    price: number;
    brand: string | null;
    product_type: ProductType;
  }>;
  unpaid_orders_count?: number;
  pending_recommendations_count?: number;
  active_coupons_count?: number;
  calculated_at: string;
}

export interface AdminOrdersResponse {
  success: boolean;
  total_count: number;
  total_pages: number;
  current_page: number;
  limit: number;
  data: Order[];
}

// ==========================================
// RECOMMENDATIONS (AGRICULTURE MONITORING INTEGRATION)
// ==========================================
export type RecommendationStatus = 'pending' | 'accepted' | 'ordered' | 'rejected';

export interface Recommendation {
  id: number;
  expert_id: number;
  farmer_id: number;
  product_id: number;
  quantity: number;
  note: string | null;
  status: RecommendationStatus;
  created_at: string;
  updated_at?: string;
  product?: Product;
  farmer?: User;
  expert?: User;
}

// ==========================================
// COUPONS & DISCOUNTS
// ==========================================
export type CouponDiscountType = 'percent' | 'fixed';

export interface Coupon {
  id: number;
  code: string;
  discount_type: CouponDiscountType;
  discount_value: number;
  min_order_amount: number;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

// ==========================================
// WISHLIST (FAVORITES)
// ==========================================
export interface WishlistItem {
  id: number;
  user_id: number;
  product_id: number;
  created_at: string;
  product?: Product;
}

// ==========================================
// AGRIMANAGE (ORCHARD MANAGEMENT INTEGRATION)
// ==========================================
export type ScientificCategory = 'nutrition' | 'pest_control';

export interface MatchedStoreProduct {
  product_id: number;
  name: string;
  product_type: string;
  brand: string | null;
  package_size: string | null;
  price: number;
  stock: number;
  image_url: string | null;
  package_unit_amount: number;
  suggested_packages: number;
  effective_unit_price: number;
  estimated_total_price: number;
  has_tier_discount: boolean;
  tier_savings?: number;
  tier_discount_label?: string | null;
  match_score: number;
  match_reason: string;
}

export interface AgriManagePrescription {
  id: string;
  plot_name: string;
  land_area: number;
  title: string;
  scientific_category: ScientificCategory;
  target_issue: string;
  dose_per_hectare: number;
  total_required_amount: number;
  unit: string;
  date: string;
  expert_notes: string;
  matched_products?: MatchedStoreProduct[];
}

export interface StoreLiveProduct {
  id: number;
  title: string;
  category: string;
  price: number;
  stockQuantity: number;
  unit: string;
  activeIngredient: string;
  brand: string | null;
  productType: string;
  imageUrl: string | null;
  tierPrices?: Array<{
    minQuantity: number;
    unitPrice: number;
    discountLabel?: string | null;
  }>;
}

export interface AgriManageSyncLogItem {
  id: number;
  order_id: number | null;
  mobile: string;
  sync_type: string;
  status: 'success' | 'failed' | 'simulated';
  http_status: number | null;
  request_payload: string | null;
  response_payload: string | null;
  error_message: string | null;
  created_at: string;
  order?: {
    id: number;
    tracking_code: string;
    total_price: number;
    status: OrderStatus;
    payment_status: string;
  };
}

export interface AgriManageConfig {
  apiUrl: string;
  hasApiKey: boolean;
  apiKeyMasked: string | null;
  isSimulation: boolean;
}




