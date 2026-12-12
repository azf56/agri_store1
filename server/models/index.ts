import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database.js';

// ==========================================
// 1. CATEGORY MODEL
// ==========================================
export interface CategoryAttributes {
  id: number;
  name: string;
  description?: string | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface CategoryCreationAttributes extends Optional<CategoryAttributes, 'id'> {}

export class Category extends Model<CategoryAttributes, CategoryCreationAttributes> implements CategoryAttributes {
  public id!: number;
  public name!: string;
  public description!: string | null;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Category.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true,
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'categories',
    timestamps: true,
    underscored: true,
  }
);

// ==========================================
// 2. PRODUCT MODEL
// ==========================================
export type ProductType = 'کود' | 'سم' | 'بذر';

export interface ProductAttributes {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  category_id: number;
  image_url?: string | null;
  product_type: ProductType;
  required_permit_number?: string | null; // شماره پروانه / مجوز ثبت
  msds_file_url?: string | null; // فایل برگه اطلاعات ایمنی مواد شیمیایی
  brand?: string | null;
  package_size?: string | null;
  is_active?: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface ProductCreationAttributes extends Optional<ProductAttributes, 'id'> {}

export class Product extends Model<ProductAttributes, ProductCreationAttributes> implements ProductAttributes {
  public id!: number;
  public name!: string;
  public description!: string | null;
  public price!: number;
  public stock!: number;
  public category_id!: number;
  public image_url!: string | null;
  public product_type!: ProductType;
  public required_permit_number!: string | null;
  public msds_file_url!: string | null;
  public brand!: string | null;
  public package_size!: string | null;
  public is_active!: boolean;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;

  // Association mixins
  public readonly category?: Category;
  public readonly tier_prices?: ProductTierPrice[];
}

Product.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    price: {
      type: DataTypes.DECIMAL(14, 0), // Prices in Iranian Tomans
      allowNull: false,
      validate: {
        min: 0,
      },
      get() {
        const rawValue = this.getDataValue('price');
        return rawValue ? Number(rawValue) : 0;
      },
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
      },
    },
    category_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'categories',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    },
    image_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    product_type: {
      type: DataTypes.ENUM('کود', 'سم', 'بذر'),
      allowNull: false,
      validate: {
        isIn: [['کود', 'سم', 'بذر']],
      },
    },
    required_permit_number: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'شماره مجوز سازمان حفظ نباتات یا موسسه تحقیقات خاک و آب',
    },
    msds_file_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: 'آدرس فایل برگه اطلاعات ایمنی مواد شیمیایی MSDS',
    },
    brand: {
      type: DataTypes.STRING(120),
      allowNull: true,
    },
    package_size: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'وضعیت فعال/غیرفعال بودن محصول در کاتالوگ',
    },
  },
  {
    sequelize,
    tableName: 'products',
    timestamps: true,
    underscored: true,
  }
);

// ==========================================
// 3. USER MODEL
// ==========================================
export type UserRole = 'customer' | 'admin' | 'expert';

export interface UserAttributes {
  id: number;
  phone_number: string;
  password_hash?: string | null;
  full_name: string;
  farm_location?: string | null;
  land_area?: number | null; // مساحت زمین/باغ به هکتار
  main_crop?: string | null; // نوع محصول اصلی (پسته، گندم، گوجه و ...)
  role?: UserRole;
  created_at?: Date;
  updated_at?: Date;
}

export interface UserCreationAttributes extends Optional<UserAttributes, 'id'> {}

export class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  public id!: number;
  public phone_number!: string;
  public password_hash!: string | null;
  public full_name!: string;
  public farm_location!: string | null;
  public land_area!: number | null;
  public main_crop!: string | null;
  public role!: UserRole;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    phone_number: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true,
      },
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'هش کلمه عبور (برای کاربران ثبت‌نامی با OTP می‌تواند خالی باشد)',
    },
    full_name: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    farm_location: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'موقعیت یا استان/شهر مزرعه کشاورز',
    },
    land_area: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: 'مساحت زمین کشاورزی بر حسب هکتار',
      get() {
        const val = this.getDataValue('land_area');
        return val ? Number(val) : null;
      },
    },
    main_crop: {
      type: DataTypes.STRING(150),
      allowNull: true,
      comment: 'نوع کشت اصلی (گندم، جو، پسته، زعفران، مرکبات و ...)',
    },
    role: {
      type: DataTypes.ENUM('customer', 'admin', 'expert'),
      allowNull: false,
      defaultValue: 'customer',
    },
  },
  {
    sequelize,
    tableName: 'users',
    timestamps: true,
    underscored: true,
  }
);

// ==========================================
// 4. ORDER MODEL
// ==========================================
export type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type OrderPaymentStatus = 'unpaid' | 'paid' | 'failed' | 'refunded';
export type OrderPaymentMethod = 'online' | 'cash_on_delivery' | 'card_to_card';
export type OrderShippingMethod = 'courier' | 'freight' | 'post';

export interface OrderAttributes {
  id: number;
  user_id: number;
  total_price: number;
  status: OrderStatus;
  payment_status?: OrderPaymentStatus;
  payment_method?: OrderPaymentMethod;
  shipping_method?: OrderShippingMethod;
  shipping_cost?: number;
  shipping_address?: string | null;
  tracking_code?: string | null;
  payment_ref_id?: string | null;
  coupon_id?: number | null;
  coupon_code?: string | null;
  discount_amount?: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface OrderCreationAttributes extends Optional<OrderAttributes, 'id'> {}

export class Order extends Model<OrderAttributes, OrderCreationAttributes> implements OrderAttributes {
  public id!: number;
  public user_id!: number;
  public total_price!: number;
  public status!: OrderStatus;
  public payment_status!: OrderPaymentStatus;
  public payment_method!: OrderPaymentMethod;
  public shipping_method!: OrderShippingMethod;
  public shipping_cost!: number;
  public shipping_address!: string | null;
  public tracking_code!: string | null;
  public payment_ref_id!: string | null;
  public coupon_id!: number | null;
  public coupon_code!: string | null;
  public discount_amount!: number;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;

  public readonly user?: User;
  public readonly items?: OrderItem[];
  public readonly transactions?: PaymentTransaction[];
  public readonly coupon?: Coupon;
}

Order.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    },
    total_price: {
      type: DataTypes.DECIMAL(14, 0),
      allowNull: false,
      validate: {
        min: 0,
      },
      get() {
        const val = this.getDataValue('total_price');
        return val ? Number(val) : 0;
      },
    },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'),
      allowNull: false,
      defaultValue: 'pending',
    },
    payment_status: {
      type: DataTypes.ENUM('unpaid', 'paid', 'failed', 'refunded'),
      allowNull: false,
      defaultValue: 'unpaid',
    },
    payment_method: {
      type: DataTypes.ENUM('online', 'cash_on_delivery', 'card_to_card'),
      allowNull: false,
      defaultValue: 'online',
    },
    shipping_method: {
      type: DataTypes.ENUM('courier', 'freight', 'post'),
      allowNull: false,
      defaultValue: 'freight',
      comment: 'courier=پیک موتوری/وانت, freight=باربری/تیپاکس پس‌کرایه, post=پست پیشتاز',
    },
    shipping_cost: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: false,
      defaultValue: 0,
      get() {
        const val = this.getDataValue('shipping_cost');
        return val ? Number(val) : 0;
      },
    },
    shipping_address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    tracking_code: {
      type: DataTypes.STRING(100),
      allowNull: true,
      unique: true,
    },
    payment_ref_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'شماره مرجع تراکنش بانکی زرین‌پال یا شاپرک',
    },
    coupon_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    coupon_code: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    discount_amount: {
      type: DataTypes.DECIMAL(14, 0),
      allowNull: false,
      defaultValue: 0,
      get() {
        const val = this.getDataValue('discount_amount');
        return val ? Number(val) : 0;
      },
    },
  },
  {
    sequelize,
    tableName: 'orders',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['tracking_code'],
      },
    ],
  }
);

// ==========================================
// 5. ORDER ITEM MODEL
// ==========================================
export interface OrderItemAttributes {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface OrderItemCreationAttributes extends Optional<OrderItemAttributes, 'id'> {}

export class OrderItem extends Model<OrderItemAttributes, OrderItemCreationAttributes> implements OrderItemAttributes {
  public id!: number;
  public order_id!: number;
  public product_id!: number;
  public quantity!: number;
  public unit_price!: number;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;

  public readonly product?: Product;
}

OrderItem.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    order_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'orders',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'products',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: 1,
      },
    },
    unit_price: {
      type: DataTypes.DECIMAL(14, 0),
      allowNull: false,
      validate: {
        min: 0,
      },
      get() {
        const val = this.getDataValue('unit_price');
        return val ? Number(val) : 0;
      },
    },
  },
  {
    sequelize,
    tableName: 'order_items',
    timestamps: true,
    underscored: true,
  }
);

// ==========================================
// 6. CART MODEL (DATABASE PERSISTENCE RULE)
// ==========================================
export interface CartAttributes {
  id: number;
  user_id: number;
  product_id: number;
  quantity: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface CartCreationAttributes extends Optional<CartAttributes, 'id'> {}

export class Cart extends Model<CartAttributes, CartCreationAttributes> implements CartAttributes {
  public id!: number;
  public user_id!: number;
  public product_id!: number;
  public quantity!: number;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;

  public readonly product?: Product;
  public readonly user?: User;
}

Cart.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'products',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: 1,
      },
    },
  },
  {
    sequelize,
    tableName: 'carts',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['user_id', 'product_id'],
      },
    ],
  }
);

// ==========================================
// 7. OTP VERIFICATION MODEL (SMS LOGIN & REGISTER)
// ==========================================
export interface OtpVerificationAttributes {
  id: number;
  phone_number: string;
  code: string;
  expires_at: Date;
  is_used: boolean;
  attempts: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface OtpVerificationCreationAttributes extends Optional<OtpVerificationAttributes, 'id'> {}

export class OtpVerification extends Model<OtpVerificationAttributes, OtpVerificationCreationAttributes> implements OtpVerificationAttributes {
  public id!: number;
  public phone_number!: string;
  public code!: string;
  public expires_at!: Date;
  public is_used!: boolean;
  public attempts!: number;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

OtpVerification.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    phone_number: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    code: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    is_used: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    attempts: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    sequelize,
    tableName: 'otp_verifications',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['phone_number'],
      },
    ],
  }
);

// ==========================================
// 8. PAYMENT TRANSACTION MODEL (ZARINPAL / IRANIAN GATEWAYS)
// ==========================================
export type PaymentGateway = 'zarinpal' | 'idpay';
export type PaymentStatus = 'pending' | 'success' | 'failed';

export interface PaymentTransactionAttributes {
  id: number;
  order_id: number;
  user_id: number;
  amount: number;
  gateway: PaymentGateway;
  authority: string;
  status: PaymentStatus;
  ref_id?: string | null;
  card_pan?: string | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface PaymentTransactionCreationAttributes extends Optional<PaymentTransactionAttributes, 'id'> {}

export class PaymentTransaction extends Model<PaymentTransactionAttributes, PaymentTransactionCreationAttributes> implements PaymentTransactionAttributes {
  public id!: number;
  public order_id!: number;
  public user_id!: number;
  public amount!: number;
  public gateway!: PaymentGateway;
  public authority!: string;
  public status!: PaymentStatus;
  public ref_id!: string | null;
  public card_pan!: string | null;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;

  public readonly order?: Order;
  public readonly user?: User;
}

PaymentTransaction.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    order_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'orders',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    amount: {
      type: DataTypes.DECIMAL(14, 0),
      allowNull: false,
      get() {
        const val = this.getDataValue('amount');
        return val ? Number(val) : 0;
      },
    },
    gateway: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'zarinpal',
    },
    authority: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    status: {
      type: DataTypes.ENUM('pending', 'success', 'failed'),
      allowNull: false,
      defaultValue: 'pending',
    },
    ref_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    card_pan: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'payment_transactions',
    timestamps: true,
    underscored: true,
  }
);

// ==========================================
// 9. PRODUCT TIER PRICE MODEL (WHOLESALE / VOLUME PRICING)
// ==========================================
export interface ProductTierPriceAttributes {
  id: number;
  product_id: number;
  min_quantity: number;
  unit_price: number;
  discount_label?: string | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface ProductTierPriceCreationAttributes extends Optional<ProductTierPriceAttributes, 'id'> {}

export class ProductTierPrice extends Model<ProductTierPriceAttributes, ProductTierPriceCreationAttributes> implements ProductTierPriceAttributes {
  public id!: number;
  public product_id!: number;
  public min_quantity!: number;
  public unit_price!: number;
  public discount_label!: string | null;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;

  public readonly product?: Product;
}

ProductTierPrice.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'products',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    min_quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 2,
      },
      comment: 'حداقل تعداد خرید جهت بهره‌مندی از نرخ عمده‌فروشی',
    },
    unit_price: {
      type: DataTypes.DECIMAL(14, 0),
      allowNull: false,
      validate: {
        min: 0,
      },
      get() {
        const val = this.getDataValue('unit_price');
        return val ? Number(val) : 0;
      },
      comment: 'قیمت هر واحد در خرید بالای min_quantity به تومان',
    },
    discount_label: {
      type: DataTypes.STRING(150),
      allowNull: true,
      comment: 'عنوان تخفیف (مثلاً: تخفیف خرید بالای ۱۰ کارتن)',
    },
  },
  {
    sequelize,
    tableName: 'product_tier_prices',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['product_id', 'min_quantity'],
      },
    ],
  }
);

// ==========================================
// 10. RECOMMENDATION MODEL (FOR AGRICULTURAL EXPERT & MONITORING INTEGRATION)
// ==========================================
export type RecommendationStatus = 'pending' | 'accepted' | 'ordered' | 'rejected';

export interface RecommendationAttributes {
  id: number;
  expert_id: number;
  farmer_id: number;
  product_id: number;
  quantity: number;
  note?: string | null;
  status: RecommendationStatus;
  created_at?: Date;
  updated_at?: Date;
}

export interface RecommendationCreationAttributes extends Optional<RecommendationAttributes, 'id'> {}

export class Recommendation extends Model<RecommendationAttributes, RecommendationCreationAttributes> implements RecommendationAttributes {
  public id!: number;
  public expert_id!: number;
  public farmer_id!: number;
  public product_id!: number;
  public quantity!: number;
  public note!: string | null;
  public status!: RecommendationStatus;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;

  public readonly expert?: User;
  public readonly farmer?: User;
  public readonly product?: Product;
}

Recommendation.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    expert_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    farmer_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'products',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: 1,
      },
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'دستورالعمل، دوز مصرف و توصیه‌های فنی کارشناس گیاه‌پزشک',
    },
    status: {
      type: DataTypes.ENUM('pending', 'accepted', 'ordered', 'rejected'),
      allowNull: false,
      defaultValue: 'pending',
    },
  },
  {
    sequelize,
    tableName: 'recommendations',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ['farmer_id'],
      },
      {
        fields: ['expert_id'],
      },
    ],
  }
);

// ==========================================
// 11. COUPON MODEL (DISCOUNT & PROMOTIONS)
// ==========================================
export type CouponDiscountType = 'percent' | 'fixed';

export interface CouponAttributes {
  id: number;
  code: string;
  discount_type: CouponDiscountType;
  discount_value: number;
  min_order_amount: number;
  max_uses?: number | null;
  used_count: number;
  expires_at?: Date | null;
  is_active: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface CouponCreationAttributes extends Optional<CouponAttributes, 'id'> {}

export class Coupon extends Model<CouponAttributes, CouponCreationAttributes> implements CouponAttributes {
  public id!: number;
  public code!: string;
  public discount_type!: CouponDiscountType;
  public discount_value!: number;
  public min_order_amount!: number;
  public max_uses!: number | null;
  public used_count!: number;
  public expires_at!: Date | null;
  public is_active!: boolean;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;
}

Coupon.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    discount_type: {
      type: DataTypes.ENUM('percent', 'fixed'),
      allowNull: false,
      defaultValue: 'percent',
    },
    discount_value: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: false,
      get() {
        const val = this.getDataValue('discount_value');
        return val ? Number(val) : 0;
      },
    },
    min_order_amount: {
      type: DataTypes.DECIMAL(12, 0),
      allowNull: false,
      defaultValue: 0,
      get() {
        const val = this.getDataValue('min_order_amount');
        return val ? Number(val) : 0;
      },
    },
    max_uses: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    used_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    sequelize,
    tableName: 'coupons',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['code'],
      },
    ],
  }
);

// ==========================================
// 12. WISHLIST MODEL (FAVORITES)
// ==========================================
export interface WishlistAttributes {
  id: number;
  user_id: number;
  product_id: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface WishlistCreationAttributes extends Optional<WishlistAttributes, 'id'> {}

export class Wishlist extends Model<WishlistAttributes, WishlistCreationAttributes> implements WishlistAttributes {
  public id!: number;
  public user_id!: number;
  public product_id!: number;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;

  public readonly user?: User;
  public readonly product?: Product;
}

Wishlist.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'products',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
  },
  {
    sequelize,
    tableName: 'wishlists',
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['user_id', 'product_id'],
      },
    ],
  }
);

// ==========================================
// 10. AGRIMANAGE SYNC LOG MODEL
// ==========================================
export type AgriManageSyncStatus = 'success' | 'failed' | 'simulated';

export interface AgriManageSyncLogAttributes {
  id: number;
  order_id: number | null;
  mobile: string;
  sync_type: string;
  status: AgriManageSyncStatus;
  http_status: number | null;
  request_payload: string | null;
  response_payload: string | null;
  error_message: string | null;
  created_at?: Date;
  updated_at?: Date;
}

export interface AgriManageSyncLogCreationAttributes
  extends Optional<AgriManageSyncLogAttributes, 'id'> {}

export class AgriManageSyncLog
  extends Model<AgriManageSyncLogAttributes, AgriManageSyncLogCreationAttributes>
  implements AgriManageSyncLogAttributes
{
  public id!: number;
  public order_id!: number | null;
  public mobile!: string;
  public sync_type!: string;
  public status!: AgriManageSyncStatus;
  public http_status!: number | null;
  public request_payload!: string | null;
  public response_payload!: string | null;
  public error_message!: string | null;
  public readonly created_at!: Date;
  public readonly updated_at!: Date;

  public readonly order?: Order;
}

AgriManageSyncLog.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    order_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'orders',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    },
    mobile: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    sync_type: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'order_sync',
    },
    status: {
      type: DataTypes.ENUM('success', 'failed', 'simulated'),
      allowNull: false,
      defaultValue: 'simulated',
    },
    http_status: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    request_payload: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    response_payload: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    error_message: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'agrimanage_sync_logs',
    timestamps: true,
    underscored: true,
  }
);

// Backward-compatible alias
export const CartItem = Cart;
export type CartItemAttributes = CartAttributes;
export type CartItemCreationAttributes = CartCreationAttributes;

// ==========================================
// MODEL ASSOCIATIONS
// ==========================================

// Category <-> Product (1 to Many)
Category.hasMany(Product, {
  foreignKey: 'category_id',
  as: 'products',
});
Product.belongsTo(Category, {
  foreignKey: 'category_id',
  as: 'category',
});

// Product <-> ProductTierPrice (1 to Many)
Product.hasMany(ProductTierPrice, {
  foreignKey: 'product_id',
  as: 'tier_prices',
  onDelete: 'CASCADE',
});
ProductTierPrice.belongsTo(Product, {
  foreignKey: 'product_id',
  as: 'product',
});

// User <-> Order (1 to Many)
User.hasMany(Order, {
  foreignKey: 'user_id',
  as: 'orders',
});
Order.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
});

// Order <-> Coupon (Many to 1)
Order.belongsTo(Coupon, {
  foreignKey: 'coupon_id',
  as: 'coupon',
});
Coupon.hasMany(Order, {
  foreignKey: 'coupon_id',
  as: 'orders',
});

// Order <-> OrderItem (1 to Many)
Order.hasMany(OrderItem, {
  foreignKey: 'order_id',
  as: 'items',
});
OrderItem.belongsTo(Order, {
  foreignKey: 'order_id',
  as: 'order',
});

// Product <-> OrderItem (1 to Many)
Product.hasMany(OrderItem, {
  foreignKey: 'product_id',
  as: 'order_items',
});
OrderItem.belongsTo(Product, {
  foreignKey: 'product_id',
  as: 'product',
});

// User <-> Cart (1 to Many)
User.hasMany(Cart, {
  foreignKey: 'user_id',
  as: 'cart',
});
User.hasMany(Cart, {
  foreignKey: 'user_id',
  as: 'cart_items',
});
Cart.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
});

// Product <-> Cart (1 to Many)
Product.hasMany(Cart, {
  foreignKey: 'product_id',
  as: 'cart_entries',
});
Cart.belongsTo(Product, {
  foreignKey: 'product_id',
  as: 'product',
});

// Order <-> PaymentTransaction (1 to Many)
Order.hasMany(PaymentTransaction, {
  foreignKey: 'order_id',
  as: 'transactions',
});
PaymentTransaction.belongsTo(Order, {
  foreignKey: 'order_id',
  as: 'order',
});

// User <-> PaymentTransaction (1 to Many)
User.hasMany(PaymentTransaction, {
  foreignKey: 'user_id',
  as: 'payments',
});
PaymentTransaction.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
});

// Recommendation associations
Recommendation.belongsTo(User, {
  foreignKey: 'expert_id',
  as: 'expert',
});
Recommendation.belongsTo(User, {
  foreignKey: 'farmer_id',
  as: 'farmer',
});
Recommendation.belongsTo(Product, {
  foreignKey: 'product_id',
  as: 'product',
});
User.hasMany(Recommendation, {
  foreignKey: 'expert_id',
  as: 'expert_recommendations',
});
User.hasMany(Recommendation, {
  foreignKey: 'farmer_id',
  as: 'recommendations',
});
Product.hasMany(Recommendation, {
  foreignKey: 'product_id',
  as: 'recommendations',
});

// Wishlist associations
Wishlist.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
});
Wishlist.belongsTo(Product, {
  foreignKey: 'product_id',
  as: 'product',
});
User.hasMany(Wishlist, {
  foreignKey: 'user_id',
  as: 'wishlist_items',
});
Product.hasMany(Wishlist, {
  foreignKey: 'product_id',
  as: 'wishlists',
});

// AgriManageSyncLog associations
AgriManageSyncLog.belongsTo(Order, {
  foreignKey: 'order_id',
  as: 'order',
});
Order.hasMany(AgriManageSyncLog, {
  foreignKey: 'order_id',
  as: 'agrimanage_sync_logs',
});

export { sequelize };
export default {
  sequelize,
  Category,
  Product,
  ProductTierPrice,
  User,
  Order,
  OrderItem,
  Cart,
  CartItem,
  OtpVerification,
  PaymentTransaction,
  Recommendation,
  Coupon,
  Wishlist,
  AgriManageSyncLog,
};

