import { sequelize, testConnection } from '../config/database.js';
import '../models/index.js';

export async function syncDatabase(options = { alter: true }): Promise<void> {
  console.log('🔄 [DB Sync] Connecting to database and syncing schemas...');
  const conn = await testConnection();
  if (!conn.success) {
    throw new Error(`Failed to connect to database: ${conn.message}`);
  }

  const dialect = sequelize.getDialect();

  // Create newly defined tables first
  await sequelize.sync();

  if (dialect === 'sqlite') {
    // 1. Column migrations for products
    try {
      const [columns] = (await sequelize.query('PRAGMA table_info(products);')) as [Array<{ name: string }>, any];
      const hasIsActive = columns.some((col) => col.name === 'is_active');
      if (!hasIsActive) {
        console.log('ℹ️ [DB Migration] Adding is_active column to products table...');
        await sequelize.query('ALTER TABLE products ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT 1;');
      }
    } catch (e: any) {
      console.log('⚠️ [DB Migration note on products]:', e.message);
    }

    // 2. Column migrations for users (role, land_area, main_crop)
    try {
      const [userCols] = (await sequelize.query('PRAGMA table_info(users);')) as [Array<{ name: string }>, any];
      const colNames = userCols.map((c) => c.name);

      if (!colNames.includes('role')) {
        await sequelize.query("ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'customer';");
      }
      if (!colNames.includes('land_area')) {
        await sequelize.query('ALTER TABLE users ADD COLUMN land_area DECIMAL(10, 2) NULL;');
      }
      if (!colNames.includes('main_crop')) {
        await sequelize.query('ALTER TABLE users ADD COLUMN main_crop VARCHAR(150) NULL;');
      }
    } catch (e: any) {
      console.log('⚠️ [DB Migration note on users]:', e.message);
    }

    // 3. Column migrations for orders (payment_status, payment_method, shipping_method, shipping_cost, payment_ref_id)
    try {
      const [orderCols] = (await sequelize.query('PRAGMA table_info(orders);')) as [Array<{ name: string }>, any];
      const colNames = orderCols.map((c) => c.name);

      if (!colNames.includes('payment_status')) {
        await sequelize.query("ALTER TABLE orders ADD COLUMN payment_status VARCHAR(20) NOT NULL DEFAULT 'unpaid';");
      }
      if (!colNames.includes('payment_method')) {
        await sequelize.query("ALTER TABLE orders ADD COLUMN payment_method VARCHAR(30) NOT NULL DEFAULT 'online';");
      }
      if (!colNames.includes('shipping_method')) {
        await sequelize.query("ALTER TABLE orders ADD COLUMN shipping_method VARCHAR(30) NOT NULL DEFAULT 'freight';");
      }
      if (!colNames.includes('shipping_cost')) {
        await sequelize.query('ALTER TABLE orders ADD COLUMN shipping_cost DECIMAL(12, 0) NOT NULL DEFAULT 0;');
      }
      if (!colNames.includes('payment_ref_id')) {
        await sequelize.query('ALTER TABLE orders ADD COLUMN payment_ref_id VARCHAR(100) NULL;');
      }
      if (!colNames.includes('coupon_id')) {
        await sequelize.query('ALTER TABLE orders ADD COLUMN coupon_id INTEGER NULL;');
      }
      if (!colNames.includes('coupon_code')) {
        await sequelize.query('ALTER TABLE orders ADD COLUMN coupon_code VARCHAR(50) NULL;');
      }
      if (!colNames.includes('discount_amount')) {
        await sequelize.query('ALTER TABLE orders ADD COLUMN discount_amount DECIMAL(14, 0) NOT NULL DEFAULT 0;');
      }
    } catch (e: any) {
      console.log('⚠️ [DB Migration note on orders]:', e.message);
    }
  } else {
    // For MySQL / MariaDB on cPanel / VPS
    const isProduction = process.env.NODE_ENV === 'production';
    if (isProduction) {
      console.log('🛡️ [DB Sync] Production mode: Running safe sequelize.sync() WITHOUT alter to prevent table corruption.');
      await sequelize.sync();
      
      // Safe column additions for MySQL if columns are missing in production
      try {
        const [userCols] = (await sequelize.query(
          "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users';"
        )) as [Array<{ COLUMN_NAME: string }>, any];
        const names = userCols.map((c) => c.COLUMN_NAME);

        if (!names.includes('land_area')) {
          await sequelize.query('ALTER TABLE users ADD COLUMN land_area DECIMAL(10, 2) NULL;');
        }
        if (!names.includes('main_crop')) {
          await sequelize.query('ALTER TABLE users ADD COLUMN main_crop VARCHAR(150) NULL;');
        }
        try {
          await sequelize.query('ALTER TABLE users MODIFY COLUMN password_hash VARCHAR(255) NULL;');
        } catch {
          // Ignore if dialect or syntax differs
        }

        const [orderCols] = (await sequelize.query(
          "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders';"
        )) as [Array<{ COLUMN_NAME: string }>, any];
        const orderNames = orderCols.map((c) => c.COLUMN_NAME);

        if (!orderNames.includes('payment_status')) {
          await sequelize.query("ALTER TABLE orders ADD COLUMN payment_status ENUM('unpaid', 'paid', 'failed', 'refunded') NOT NULL DEFAULT 'unpaid';");
        }
        if (!orderNames.includes('payment_method')) {
          await sequelize.query("ALTER TABLE orders ADD COLUMN payment_method ENUM('online', 'cash_on_delivery', 'card_to_card') NOT NULL DEFAULT 'online';");
        }
        if (!orderNames.includes('shipping_method')) {
          await sequelize.query("ALTER TABLE orders ADD COLUMN shipping_method ENUM('courier', 'freight', 'post') NOT NULL DEFAULT 'freight';");
        }
        if (!orderNames.includes('shipping_cost')) {
          await sequelize.query('ALTER TABLE orders ADD COLUMN shipping_cost DECIMAL(12, 0) NOT NULL DEFAULT 0;');
        }
        if (!orderNames.includes('payment_ref_id')) {
          await sequelize.query('ALTER TABLE orders ADD COLUMN payment_ref_id VARCHAR(100) NULL;');
        }
        if (!orderNames.includes('coupon_id')) {
          await sequelize.query('ALTER TABLE orders ADD COLUMN coupon_id INT NULL;');
        }
        if (!orderNames.includes('coupon_code')) {
          await sequelize.query('ALTER TABLE orders ADD COLUMN coupon_code VARCHAR(50) NULL;');
        }
        if (!orderNames.includes('discount_amount')) {
          await sequelize.query('ALTER TABLE orders ADD COLUMN discount_amount DECIMAL(14, 0) NOT NULL DEFAULT 0;');
        }
      } catch (err: any) {
        console.log('⚠️ [Production MySQL column check]:', err.message);
      }
    } else {
      await sequelize.sync(options);
    }
  }

  console.log('✅ [DB Sync] All database tables (Categories, Products, ProductTierPrices, Users, Orders, OrderItems, CartItems, OtpVerifications, PaymentTransactions, Recommendations, Coupons, Wishlists) synchronized successfully!');
}

// Run directly if called via CLI: tsx server/scripts/syncDb.ts
if (process.argv[1]?.endsWith('syncDb.ts') || process.argv[1]?.endsWith('syncDb.js')) {
  syncDatabase({ alter: process.env.NODE_ENV !== 'production' })
    .then(() => {
      console.log('🚀 Database sync process finished.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Database sync failed:', err);
      process.exit(1);
    });
}
