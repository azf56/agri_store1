import { Op } from 'sequelize';
import {
  Product,
  Category,
  ProductTierPrice,
  Order,
  OrderItem,
  User,
  AgriManageSyncLog,
  AgriManageSyncStatus,
} from '../models/index.js';
import { normalizeIranianMobile } from '../utils/phone.js';
import {
  AGRIMANAGE_API_URL,
  AGRIMANAGE_API_KEY,
  AGRIMANAGE_SIMULATION_MODE,
} from '../config/env.js';

export interface AgriManagePrescription {
  id: string;
  plot_name: string;
  land_area: number;
  title: string;
  scientific_category: 'nutrition' | 'pest_control';
  target_issue: string;
  dose_per_hectare: number;
  total_required_amount: number;
  unit: string;
  date: string;
  expert_notes: string;
  matched_products?: MatchedStoreProduct[];
}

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

export interface StoreLiveProductExport {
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

export interface OrderSyncPayload {
  mobile: string;
  orderId: number;
  storeInvoiceNumber: string;
  date: string;
  totalAmount: number;
  items: Array<{
    product_id: number;
    product_name: string;
    quantity: number;
    unit: string;
    unit_price: number;
    total_price: number;
  }>;
}

export class AgriManageService {
  private static apiUrl = AGRIMANAGE_API_URL;
  private static apiKey = AGRIMANAGE_API_KEY;
  private static isSimulation = AGRIMANAGE_SIMULATION_MODE;

  public static getConfig() {
    return {
      apiUrl: this.apiUrl,
      hasApiKey: !!this.apiKey,
      apiKeyMasked: this.apiKey ? `${this.apiKey.slice(0, 4)}...${this.apiKey.slice(-4)}` : null,
      isSimulation: this.isSimulation,
    };
  }

  public static updateConfig(newConfig: { apiUrl?: string; apiKey?: string; isSimulation?: boolean }) {
    if (newConfig.apiUrl !== undefined) this.apiUrl = newConfig.apiUrl.trim();
    if (newConfig.apiKey !== undefined) this.apiKey = newConfig.apiKey.trim();
    if (newConfig.isSimulation !== undefined) this.isSimulation = !!newConfig.isSimulation;
  }

  /**
   * 1. Get Live Products from this store database for AgriManage
   * Endpoint: GET /api/v1/store/products
   */
  public static async getStoreLiveProducts(): Promise<StoreLiveProductExport[]> {
    const products = await Product.findAll({
      where: {
        is_active: true,
      },
      include: [
        {
          model: Category,
          as: 'category',
        },
        {
          model: ProductTierPrice,
          as: 'tier_prices',
        },
      ],
      order: [['id', 'ASC']],
    });

    return products.map((p) => {
      // Build activeIngredient from required_permit_number and description
      const permit = p.required_permit_number ? `مجوز ثبت: ${p.required_permit_number}` : '';
      const desc = p.description ? p.description.trim() : '';
      const activeIngredient = permit && desc ? `${permit} • ${desc}` : permit || desc || `${p.name} (${p.brand || 'نهاده استاندارد'})`;

      const tiers = p.tier_prices?.map((t) => ({
        minQuantity: t.min_quantity,
        unitPrice: Number(t.unit_price),
        discountLabel: t.discount_label || null,
      }));

      return {
        id: p.id,
        title: p.name,
        category: p.category?.name || (p.product_type === 'کود' ? 'کودهای کشاورزی' : p.product_type === 'سم' ? 'سموم و آفت‌کش‌ها' : 'بذور'),
        price: Number(p.price),
        stockQuantity: p.stock,
        unit: p.package_size || (p.product_type === 'سم' ? 'لیتر' : 'کیلوگرم'),
        activeIngredient,
        brand: p.brand || null,
        productType: p.product_type,
        imageUrl: p.image_url || null,
        ...(tiers && tiers.length > 0 ? { tierPrices: tiers } : {}),
      };
    });
  }

  /**
   * Helper to parse numerical weight or volume from package_size string
   * e.g. "کیسه ۱۰ کیلوگرمی" -> 10, "قوطی ۱ لیتری" -> 1, "پاکت ۵ کیلو" -> 5
   */
  private static parsePackageSize(packageSize: string | null | undefined): number {
    if (!packageSize) return 1;
    const match = packageSize.match(/(\d+(?:\.\d+)?)/);
    if (match && match[1]) {
      const val = parseFloat(match[1]);
      return val > 0 ? val : 1;
    }
    return 1;
  }

  /**
   * 2. Dynamic matching of real store products for a scientific prescription
   * Reads exclusively from store database (Product, Category, ProductTierPrice)
   */
  public static async matchStoreProducts(
    prescription: AgriManagePrescription
  ): Promise<MatchedStoreProduct[]> {
    // 1. Fetch available in-stock products
    const whereClause: any = {
      is_active: true,
      stock: { [Op.gt]: 0 },
    };

    // Filter by product_type
    if (prescription.scientific_category === 'nutrition') {
      whereClause.product_type = 'کود';
    } else if (prescription.scientific_category === 'pest_control') {
      whereClause.product_type = 'سم';
    }

    const availableProducts = await Product.findAll({
      where: whereClause,
      include: [
        { model: Category, as: 'category' },
        { model: ProductTierPrice, as: 'tier_prices' },
      ],
    });

    if (availableProducts.length === 0) {
      return [];
    }

    // Technical keywords for scoring
    const searchTokens = [
      ...prescription.title.split(/[\s,،-]+/),
      ...prescription.target_issue.split(/[\s,،-]+/),
      ...prescription.expert_notes.split(/[\s,،-]+/),
    ]
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length >= 3 && !['برای', 'جهت', 'باغ', 'پسته', 'قطعه', 'هکتار', 'توصیه', 'محلول'].includes(t));

    const scoredProducts: MatchedStoreProduct[] = [];

    for (const product of availableProducts) {
      const name = product.name.toLowerCase();
      const desc = (product.description || '').toLowerCase();
      const brand = (product.brand || '').toLowerCase();
      const category = (product.category?.name || '').toLowerCase();

      let matchScore = 10; // Baseline for matching scientific category (کود or سم)
      const matchingReasons: string[] = [
        prescription.scientific_category === 'nutrition'
          ? 'دسته علمی کود و تغذیه باغ'
          : 'دسته علمی کنترل آفات و بیماری',
      ];

      for (const token of searchTokens) {
        if (name.includes(token)) {
          matchScore += 25;
          matchingReasons.push(`عنوان حاوی «${token}»`);
        } else if (desc.includes(token)) {
          matchScore += 15;
          matchingReasons.push(`توضیحات فنی منطبق بر «${token}»`);
        } else if (category.includes(token)) {
          matchScore += 10;
        } else if (brand.includes(token)) {
          matchScore += 10;
        }
      }

      // Compute suggested packages based on real package size
      const packageUnitAmount = this.parsePackageSize(product.package_size);
      const suggestedPackages = Math.max(
        1,
        Math.ceil(prescription.total_required_amount / packageUnitAmount)
      );

      // Check tier wholesale pricing for this quantity
      let effectiveUnitPrice = Number(product.price);
      let hasTierDiscount = false;
      let tierSavings = 0;
      let tierDiscountLabel: string | null = null;

      if (product.tier_prices && product.tier_prices.length > 0) {
        // Find highest matching tier
        const applicableTiers = product.tier_prices
          .filter((t) => suggestedPackages >= t.min_quantity)
          .sort((a, b) => Number(a.unit_price) - Number(b.unit_price));

        if (applicableTiers.length > 0) {
          const bestTier = applicableTiers[0];
          effectiveUnitPrice = Number(bestTier.unit_price);
          hasTierDiscount = true;
          tierSavings = (Number(product.price) - effectiveUnitPrice) * suggestedPackages;
          tierDiscountLabel = bestTier.discount_label || `تخفیف خرید بالای ${bestTier.min_quantity} عدد`;
        }
      }

      const estimatedTotalPrice = effectiveUnitPrice * suggestedPackages;

      scoredProducts.push({
        product_id: product.id,
        name: product.name,
        product_type: product.product_type,
        brand: product.brand || null,
        package_size: product.package_size || null,
        price: Number(product.price),
        stock: product.stock,
        image_url: product.image_url || null,
        package_unit_amount: packageUnitAmount,
        suggested_packages: suggestedPackages,
        effective_unit_price: effectiveUnitPrice,
        estimated_total_price: estimatedTotalPrice,
        has_tier_discount: hasTierDiscount,
        tier_savings: tierSavings,
        tier_discount_label: tierDiscountLabel,
        match_score: matchScore,
        match_reason: matchingReasons.slice(0, 2).join(' • '),
      });
    }

    // Sort by match_score descending, then price
    scoredProducts.sort((a, b) => b.match_score - a.match_score || a.price - b.price);

    return scoredProducts.slice(0, 6);
  }

  /**
   * 3. Fetch Prescriptions from AgriManage for a farmer mobile
   * GET ${AGRIMANAGE_API_URL}/api/v1/integration/prescriptions?mobile=${mobile}
   */
  public static async fetchFarmerPrescriptions(
    mobile: string,
    userCrop?: string | null,
    userArea?: number | null
  ): Promise<{
    success: boolean;
    simulated: boolean;
    prescriptions: AgriManagePrescription[];
    mobile: string;
    message?: string;
  }> {
    const cleanMobile = normalizeIranianMobile(mobile);
    if (!cleanMobile) {
      return {
        success: false,
        simulated: true,
        prescriptions: [],
        mobile: '',
        message: 'شماره موبایل نامعتبر است',
      };
    }

    // If live API is configured and simulation is OFF
    if (!this.isSimulation && this.apiUrl && this.apiKey) {
      try {
        const url = `${this.apiUrl.replace(/\/+$/, '')}/api/v1/integration/prescriptions?mobile=${encodeURIComponent(cleanMobile)}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);

        const response = await fetch(url, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            Accept: 'application/json',
          },
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          const resData: any = await response.json();
          const rawPrescriptions: any[] = resData.data || resData.prescriptions || [];

          const prescriptions: AgriManagePrescription[] = [];
          for (const item of rawPrescriptions) {
            const parsed: AgriManagePrescription = {
              id: String(item.id || item.prescription_id || Math.random().toString(36).substring(7)),
              plot_name: item.plot_name || item.orchard_name || 'قطعه باغ پسته',
              land_area: Number(item.land_area || item.area || userArea || 10),
              title: item.title || item.recommendation || 'توصیه فنی باغبانی',
              scientific_category: item.scientific_category === 'pest_control' ? 'pest_control' : 'nutrition',
              target_issue: item.target_issue || item.target || item.title || '',
              dose_per_hectare: Number(item.dose_per_hectare || item.dosage || 5),
              total_required_amount: Number(item.total_required_amount || item.required_amount || (Number(item.dose_per_hectare || 5) * Number(item.land_area || 10))),
              unit: item.unit || 'کیلوگرم',
              date: item.date || item.created_at || new Date().toISOString(),
              expert_notes: item.expert_notes || item.notes || item.description || 'توصیه کارشناس باغداری AgriManage',
            };

            parsed.matched_products = await this.matchStoreProducts(parsed);
            prescriptions.push(parsed);
          }

          return {
            success: true,
            simulated: false,
            prescriptions,
            mobile: cleanMobile,
          };
        }
      } catch (liveErr: any) {
        console.warn('⚠️ [AgriManage Live Call Failed, falling back to dynamic orchard simulation]:', liveErr.message);
      }
    }

    // Dynamic Simulation tailored to the farmer's registered orchard & land area
    const effectiveArea = userArea && Number(userArea) > 0 ? Number(userArea) : 12;
    const cropName = userCrop ? userCrop.trim() : 'پسته اکبری و احمدآقایی';

    const simulatedPrescriptions: AgriManagePrescription[] = [
      {
        id: 'AGRI-REC-701',
        plot_name: `باغ ${cropName} - قطعه آب شیرین`,
        land_area: effectiveArea,
        title: 'محلول‌پاشی کلسیم-بور و پتاسیم جهت پر کردن مغز پسته و جلوگیری از لکه پوست استخوانی',
        scientific_category: 'nutrition',
        target_issue: 'تأمین کلسیم، بور و پتاسیم ویژه فاز پر کردن دانه پسته و جلوگیری از پوکی',
        dose_per_hectare: 10,
        total_required_amount: Math.round(10 * effectiveArea),
        unit: 'کیلوگرم',
        date: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
        expert_notes: `بر اساس آنالیز برگ ارسالی به آزمایشگاه باغبانی AgriManage: به ازای هر هکتار ۱۰ کیلوگرم کود کلسیم-پتاسیم با غلظت ۳ در هزار در ساعات خنک صبحگاهی محلول‌پاشی گردد.`,
      },
      {
        id: 'AGRI-REC-702',
        plot_name: `باغ ${cropName} - قطعه اصلی`,
        land_area: effectiveArea,
        title: 'کنترل نسل دوم پسیل پسته (شیره خشک) با حشره‌کش و شوینده اختصاصی گیاهی',
        scientific_category: 'pest_control',
        target_issue: 'طغیان پوره نسل دوم پسیل پسته (Agonoscena pistaciae) و عسلک‌زدگی برگ‌ها',
        dose_per_hectare: 2.5,
        total_required_amount: Math.round(2.5 * effectiveArea * 10) / 10,
        unit: 'لیتر',
        date: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
        expert_notes: `پایش تله‌های چسبنده زرد AgriManage بیش از ۱۵ پوره فعال در هر برگچه را نشان می‌دهد. سریعاً نسبت به شست‌وشو و سم‌پاشی استاندارد اقدام شود.`,
      },
      {
        id: 'AGRI-REC-703',
        plot_name: `باغ ${cropName} - قطعه نهالستان و پیوندی`,
        land_area: Math.max(2, Math.round(effectiveArea * 0.4)),
        title: 'تقویت سیستم ریشه و اصلاح شوری خاک با اسید هیومیک و گوگرد آلی مایع',
        scientific_category: 'nutrition',
        target_issue: 'کاهش استرس شوری و آهک خاک، افزایش جذب آهن و روی در خاک‌های قلیایی پسته',
        dose_per_hectare: 15,
        total_required_amount: Math.round(15 * Math.max(2, Math.round(effectiveArea * 0.4))),
        unit: 'لیتر',
        date: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
        expert_notes: `همراه با آب آبیاری در مدار دور ۱۰ روزه استفاده شود. از اختلاط همزمان با ترکیبات بسیار اسیدی خودداری گردد.`,
      },
    ];

    for (const rec of simulatedPrescriptions) {
      rec.matched_products = await this.matchStoreProducts(rec);
    }

    return {
      success: true,
      simulated: true,
      prescriptions: simulatedPrescriptions,
      mobile: cleanMobile,
      message: 'نسخه‌های فنی سامانه مدیریت باغات پسته (AgriManage) با کاتالوگ زنده انبار همگام شد.',
    };
  }

  /**
   * 4. Order Settlement Webhook to AgriManage
   * POST ${AGRIMANAGE_API_URL}/api/v1/integration/order-sync
   * Triggered upon order payment / settlement
   */
  public static async syncOrderToAgriManage(orderId: number): Promise<{
    success: boolean;
    simulated: boolean;
    status: AgriManageSyncStatus;
    httpStatus?: number | null;
    syncLogId?: number;
    message: string;
    payload?: OrderSyncPayload;
  }> {
    const order = await Order.findByPk(orderId, {
      include: [
        { model: User, as: 'user' },
        {
          model: OrderItem,
          as: 'items',
          include: [{ model: Product, as: 'product' }],
        },
      ],
    });

    if (!order) {
      throw new Error(`سفارش #${orderId} در دیتابیس یافت نشد.`);
    }

    const rawPhone = order.user?.phone_number || '';
    const cleanMobile = normalizeIranianMobile(rawPhone);

    const invoiceNumber = order.tracking_code || `INV-${order.id}`;

    const items = (order.items || []).map((item) => {
      const p = item.product;
      const unit = p?.package_size || (p?.product_type === 'سم' ? 'لیتر' : 'کیلوگرم');
      const unitPrice = Number(item.unit_price);
      return {
        product_id: item.product_id,
        product_name: p?.name || `نهاده #${item.product_id}`,
        quantity: item.quantity,
        unit,
        unit_price: unitPrice,
        total_price: unitPrice * item.quantity,
      };
    });

    const payload: OrderSyncPayload = {
      mobile: cleanMobile,
      orderId: order.id,
      storeInvoiceNumber: invoiceNumber,
      date: order.created_at ? new Date(order.created_at).toISOString() : new Date().toISOString(),
      totalAmount: Number(order.total_price),
      items,
    };

    const requestPayloadJson = JSON.stringify(payload, null, 2);

    // If in Live mode
    if (!this.isSimulation && this.apiUrl && this.apiKey) {
      try {
        const syncUrl = `${this.apiUrl.replace(/\/+$/, '')}/api/v1/integration/order-sync`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const response = await fetch(syncUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        const resText = await response.text();
        const isSuccess = response.ok;

        const log = await AgriManageSyncLog.create({
          order_id: order.id,
          mobile: cleanMobile,
          sync_type: 'order_settlement_webhook',
          status: isSuccess ? 'success' : 'failed',
          http_status: response.status,
          request_payload: requestPayloadJson,
          response_payload: resText,
          error_message: isSuccess ? null : `HTTP Error ${response.status}`,
        });

        return {
          success: isSuccess,
          simulated: false,
          status: isSuccess ? 'success' : 'failed',
          httpStatus: response.status,
          syncLogId: log.id,
          message: isSuccess
            ? 'فاکتور سفارش با موفقیت به سامانه باغبانی AgriManage ارسال و ثبت شد.'
            : `خطا در ارسال وبهوک به AgriManage (کد ${response.status})`,
          payload,
        };
      } catch (netErr: any) {
        console.error('❌ [AgriManage Webhook Net Error]:', netErr.message);

        const log = await AgriManageSyncLog.create({
          order_id: order.id,
          mobile: cleanMobile,
          sync_type: 'order_settlement_webhook',
          status: 'failed',
          http_status: 0,
          request_payload: requestPayloadJson,
          response_payload: null,
          error_message: netErr.message,
        });

        return {
          success: false,
          simulated: false,
          status: 'failed',
          httpStatus: 0,
          syncLogId: log.id,
          message: `خطای شبکه در ارسال وبهوک به AgriManage: ${netErr.message}`,
          payload,
        };
      }
    }

    // Simulation Mode: record successful simulation in database
    const simulatedResponse = JSON.stringify({
      status: 'success',
      synced: true,
      agrimanage_cost_entry_id: `COST-${Date.now()}`,
      message: 'فاکتور در سامانه مدیریت باغات ثبت و در کارنامه هزینه قطعه باغ لحاظ گردید (حالت شبیه‌سازی / آزمایشی).',
    });

    const log = await AgriManageSyncLog.create({
      order_id: order.id,
      mobile: cleanMobile,
      sync_type: 'order_settlement_webhook',
      status: 'simulated',
      http_status: 200,
      request_payload: requestPayloadJson,
      response_payload: simulatedResponse,
      error_message: null,
    });

    return {
      success: true,
      simulated: true,
      status: 'simulated',
      httpStatus: 200,
      syncLogId: log.id,
      message: 'فاکتور سفارش به سامانه AgriManage با موفقیت همگام شد (شبیه‌ساز فعال).',
      payload,
    };
  }

  /**
   * 5. Get Sync Logs for Monitoring
   */
  public static async getSyncLogs(limit: number = 50, mobileFilter?: string) {
    const where = mobileFilter ? { mobile: normalizeIranianMobile(mobileFilter) } : undefined;
    return await AgriManageSyncLog.findAll({
      where,
      limit,
      order: [['id', 'DESC']],
      include: [
        {
          model: Order,
          as: 'order',
          attributes: ['id', 'tracking_code', 'total_price', 'status', 'payment_status'],
        },
      ],
    });
  }
}
