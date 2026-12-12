var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server/scripts/createAdmin.ts
var createAdmin_exports = {};
__export(createAdmin_exports, {
  createAdminUser: () => createAdminUser
});
module.exports = __toCommonJS(createAdmin_exports);
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
var import_dotenv2 = __toESM(require("dotenv"), 1);

// server/config/database.ts
var import_sequelize = require("sequelize");
var import_dotenv = __toESM(require("dotenv"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
import_dotenv.default.config();
var isProduction = process.env.NODE_ENV === "production";
var dbHost = process.env.DB_HOST || "localhost";
var dbPort = parseInt(process.env.DB_PORT || "3306", 10);
var dbName = process.env.DB_NAME || "agri_store_db";
var dbUser = process.env.DB_USER || "root";
var dbPassword = process.env.DB_PASSWORD || "";
var isMysqlConfigured = process.env.DB_DIALECT === "mysql" && (process.env.FORCE_MYSQL === "true" || process.env.DB_HOST && process.env.DB_HOST !== "localhost" && process.env.DB_HOST !== "127.0.0.1" || isProduction && process.env.DB_PASSWORD !== void 0);
var dbDialect = isMysqlConfigured ? "mysql" : process.env.DB_DIALECT || "sqlite";
var dataDir = import_path.default.join(process.cwd(), "data");
if (!import_fs.default.existsSync(dataDir)) {
  import_fs.default.mkdirSync(dataDir, { recursive: true });
}
var sequelize;
if (dbDialect === "mysql") {
  sequelize = new import_sequelize.Sequelize(dbName, dbUser, dbPassword, {
    host: dbHost,
    port: dbPort,
    dialect: "mysql",
    logging: isProduction ? false : (msg) => console.log(`[SQL]: ${msg}`),
    pool: {
      max: 10,
      min: 0,
      acquire: 3e4,
      idle: 1e4
    },
    timezone: "+03:30",
    // Iran Standard Time
    dialectOptions: {
      charset: "utf8mb4",
      dateStrings: true,
      typeCast: true
    },
    define: {
      timestamps: true,
      underscored: true,
      charset: "utf8mb4",
      collate: "utf8mb4_unicode_ci"
    }
  });
} else {
  sequelize = new import_sequelize.Sequelize({
    dialect: "sqlite",
    storage: import_path.default.join(dataDir, "agri_store.sqlite"),
    logging: isProduction ? false : (msg) => console.log(`[SQLite]: ${msg}`),
    define: {
      timestamps: true,
      underscored: true
    }
  });
}
async function testConnection() {
  try {
    await sequelize.authenticate();
    const dialectName = sequelize.getDialect();
    console.log(`\u2705 [Database] Successfully connected to ${dialectName.toUpperCase()} database.`);
    return { success: true, dialect: dialectName, message: `Connected to ${dialectName.toUpperCase()}` };
  } catch (error) {
    console.error(`\u26A0\uFE0F [Database] Connection error on ${dbDialect}:`, error.message);
    return { success: false, dialect: dbDialect, message: error.message };
  }
}

// server/models/index.ts
var import_sequelize2 = require("sequelize");
var Category = class extends import_sequelize2.Model {
};
Category.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    name: {
      type: import_sequelize2.DataTypes.STRING(150),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true
      }
    },
    description: {
      type: import_sequelize2.DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: "categories",
    timestamps: true,
    underscored: true
  }
);
var Product = class extends import_sequelize2.Model {
};
Product.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    name: {
      type: import_sequelize2.DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: true
      }
    },
    description: {
      type: import_sequelize2.DataTypes.TEXT,
      allowNull: true
    },
    price: {
      type: import_sequelize2.DataTypes.DECIMAL(14, 0),
      // Prices in Iranian Tomans
      allowNull: false,
      validate: {
        min: 0
      },
      get() {
        const rawValue = this.getDataValue("price");
        return rawValue ? Number(rawValue) : 0;
      }
    },
    stock: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0
      }
    },
    category_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "categories",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT"
    },
    image_url: {
      type: import_sequelize2.DataTypes.STRING(500),
      allowNull: true
    },
    product_type: {
      type: import_sequelize2.DataTypes.ENUM("\u06A9\u0648\u062F", "\u0633\u0645", "\u0628\u0630\u0631"),
      allowNull: false,
      validate: {
        isIn: [["\u06A9\u0648\u062F", "\u0633\u0645", "\u0628\u0630\u0631"]]
      }
    },
    required_permit_number: {
      type: import_sequelize2.DataTypes.STRING(100),
      allowNull: true,
      comment: "\u0634\u0645\u0627\u0631\u0647 \u0645\u062C\u0648\u0632 \u0633\u0627\u0632\u0645\u0627\u0646 \u062D\u0641\u0638 \u0646\u0628\u0627\u062A\u0627\u062A \u06CC\u0627 \u0645\u0648\u0633\u0633\u0647 \u062A\u062D\u0642\u06CC\u0642\u0627\u062A \u062E\u0627\u06A9 \u0648 \u0622\u0628"
    },
    msds_file_url: {
      type: import_sequelize2.DataTypes.STRING(500),
      allowNull: true,
      comment: "\u0622\u062F\u0631\u0633 \u0641\u0627\u06CC\u0644 \u0628\u0631\u06AF\u0647 \u0627\u0637\u0644\u0627\u0639\u0627\u062A \u0627\u06CC\u0645\u0646\u06CC \u0645\u0648\u0627\u062F \u0634\u06CC\u0645\u06CC\u0627\u06CC\u06CC MSDS"
    },
    brand: {
      type: import_sequelize2.DataTypes.STRING(120),
      allowNull: true
    },
    package_size: {
      type: import_sequelize2.DataTypes.STRING(100),
      allowNull: true
    },
    is_active: {
      type: import_sequelize2.DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: "\u0648\u0636\u0639\u06CC\u062A \u0641\u0639\u0627\u0644/\u063A\u06CC\u0631\u0641\u0639\u0627\u0644 \u0628\u0648\u062F\u0646 \u0645\u062D\u0635\u0648\u0644 \u062F\u0631 \u06A9\u0627\u062A\u0627\u0644\u0648\u06AF"
    }
  },
  {
    sequelize,
    tableName: "products",
    timestamps: true,
    underscored: true
  }
);
var User = class extends import_sequelize2.Model {
};
User.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    phone_number: {
      type: import_sequelize2.DataTypes.STRING(20),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true
      }
    },
    password_hash: {
      type: import_sequelize2.DataTypes.STRING(255),
      allowNull: true,
      comment: "\u0647\u0634 \u06A9\u0644\u0645\u0647 \u0639\u0628\u0648\u0631 (\u0628\u0631\u0627\u06CC \u06A9\u0627\u0631\u0628\u0631\u0627\u0646 \u062B\u0628\u062A\u200C\u0646\u0627\u0645\u06CC \u0628\u0627 OTP \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u062F \u062E\u0627\u0644\u06CC \u0628\u0627\u0634\u062F)"
    },
    full_name: {
      type: import_sequelize2.DataTypes.STRING(150),
      allowNull: false
    },
    farm_location: {
      type: import_sequelize2.DataTypes.STRING(255),
      allowNull: true,
      comment: "\u0645\u0648\u0642\u0639\u06CC\u062A \u06CC\u0627 \u0627\u0633\u062A\u0627\u0646/\u0634\u0647\u0631 \u0645\u0632\u0631\u0639\u0647 \u06A9\u0634\u0627\u0648\u0631\u0632"
    },
    land_area: {
      type: import_sequelize2.DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: "\u0645\u0633\u0627\u062D\u062A \u0632\u0645\u06CC\u0646 \u06A9\u0634\u0627\u0648\u0631\u0632\u06CC \u0628\u0631 \u062D\u0633\u0628 \u0647\u06A9\u062A\u0627\u0631",
      get() {
        const val = this.getDataValue("land_area");
        return val ? Number(val) : null;
      }
    },
    main_crop: {
      type: import_sequelize2.DataTypes.STRING(150),
      allowNull: true,
      comment: "\u0646\u0648\u0639 \u06A9\u0634\u062A \u0627\u0635\u0644\u06CC (\u06AF\u0646\u062F\u0645\u060C \u062C\u0648\u060C \u067E\u0633\u062A\u0647\u060C \u0632\u0639\u0641\u0631\u0627\u0646\u060C \u0645\u0631\u06A9\u0628\u0627\u062A \u0648 ...)"
    },
    role: {
      type: import_sequelize2.DataTypes.ENUM("customer", "admin", "expert"),
      allowNull: false,
      defaultValue: "customer"
    }
  },
  {
    sequelize,
    tableName: "users",
    timestamps: true,
    underscored: true
  }
);
var Order = class extends import_sequelize2.Model {
};
Order.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    user_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT"
    },
    total_price: {
      type: import_sequelize2.DataTypes.DECIMAL(14, 0),
      allowNull: false,
      validate: {
        min: 0
      },
      get() {
        const val = this.getDataValue("total_price");
        return val ? Number(val) : 0;
      }
    },
    status: {
      type: import_sequelize2.DataTypes.ENUM("pending", "confirmed", "processing", "shipped", "delivered", "cancelled"),
      allowNull: false,
      defaultValue: "pending"
    },
    payment_status: {
      type: import_sequelize2.DataTypes.ENUM("unpaid", "paid", "failed", "refunded"),
      allowNull: false,
      defaultValue: "unpaid"
    },
    payment_method: {
      type: import_sequelize2.DataTypes.ENUM("online", "cash_on_delivery", "card_to_card"),
      allowNull: false,
      defaultValue: "online"
    },
    shipping_method: {
      type: import_sequelize2.DataTypes.ENUM("courier", "freight", "post"),
      allowNull: false,
      defaultValue: "freight",
      comment: "courier=\u067E\u06CC\u06A9 \u0645\u0648\u062A\u0648\u0631\u06CC/\u0648\u0627\u0646\u062A, freight=\u0628\u0627\u0631\u0628\u0631\u06CC/\u062A\u06CC\u067E\u0627\u06A9\u0633 \u067E\u0633\u200C\u06A9\u0631\u0627\u06CC\u0647, post=\u067E\u0633\u062A \u067E\u06CC\u0634\u062A\u0627\u0632"
    },
    shipping_cost: {
      type: import_sequelize2.DataTypes.DECIMAL(12, 0),
      allowNull: false,
      defaultValue: 0,
      get() {
        const val = this.getDataValue("shipping_cost");
        return val ? Number(val) : 0;
      }
    },
    shipping_address: {
      type: import_sequelize2.DataTypes.TEXT,
      allowNull: true
    },
    tracking_code: {
      type: import_sequelize2.DataTypes.STRING(100),
      allowNull: true,
      unique: true
    },
    payment_ref_id: {
      type: import_sequelize2.DataTypes.STRING(100),
      allowNull: true,
      comment: "\u0634\u0645\u0627\u0631\u0647 \u0645\u0631\u062C\u0639 \u062A\u0631\u0627\u06A9\u0646\u0634 \u0628\u0627\u0646\u06A9\u06CC \u0632\u0631\u06CC\u0646\u200C\u067E\u0627\u0644 \u06CC\u0627 \u0634\u0627\u067E\u0631\u06A9"
    },
    coupon_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: true
    },
    coupon_code: {
      type: import_sequelize2.DataTypes.STRING(50),
      allowNull: true
    },
    discount_amount: {
      type: import_sequelize2.DataTypes.DECIMAL(14, 0),
      allowNull: false,
      defaultValue: 0,
      get() {
        const val = this.getDataValue("discount_amount");
        return val ? Number(val) : 0;
      }
    }
  },
  {
    sequelize,
    tableName: "orders",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["tracking_code"]
      }
    ]
  }
);
var OrderItem = class extends import_sequelize2.Model {
};
OrderItem.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    order_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "orders",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    },
    product_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "products",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT"
    },
    quantity: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: 1
      }
    },
    unit_price: {
      type: import_sequelize2.DataTypes.DECIMAL(14, 0),
      allowNull: false,
      validate: {
        min: 0
      },
      get() {
        const val = this.getDataValue("unit_price");
        return val ? Number(val) : 0;
      }
    }
  },
  {
    sequelize,
    tableName: "order_items",
    timestamps: true,
    underscored: true
  }
);
var Cart = class extends import_sequelize2.Model {
};
Cart.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    user_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    },
    product_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "products",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    },
    quantity: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: 1
      }
    }
  },
  {
    sequelize,
    tableName: "carts",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["user_id", "product_id"]
      }
    ]
  }
);
var OtpVerification = class extends import_sequelize2.Model {
};
OtpVerification.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    phone_number: {
      type: import_sequelize2.DataTypes.STRING(20),
      allowNull: false,
      validate: {
        notEmpty: true
      }
    },
    code: {
      type: import_sequelize2.DataTypes.STRING(10),
      allowNull: false
    },
    expires_at: {
      type: import_sequelize2.DataTypes.DATE,
      allowNull: false
    },
    is_used: {
      type: import_sequelize2.DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    attempts: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  },
  {
    sequelize,
    tableName: "otp_verifications",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ["phone_number"]
      }
    ]
  }
);
var PaymentTransaction = class extends import_sequelize2.Model {
};
PaymentTransaction.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    order_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "orders",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    },
    user_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    },
    amount: {
      type: import_sequelize2.DataTypes.DECIMAL(14, 0),
      allowNull: false,
      get() {
        const val = this.getDataValue("amount");
        return val ? Number(val) : 0;
      }
    },
    gateway: {
      type: import_sequelize2.DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "zarinpal"
    },
    authority: {
      type: import_sequelize2.DataTypes.STRING(100),
      allowNull: false,
      unique: true
    },
    status: {
      type: import_sequelize2.DataTypes.ENUM("pending", "success", "failed"),
      allowNull: false,
      defaultValue: "pending"
    },
    ref_id: {
      type: import_sequelize2.DataTypes.STRING(100),
      allowNull: true
    },
    card_pan: {
      type: import_sequelize2.DataTypes.STRING(50),
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: "payment_transactions",
    timestamps: true,
    underscored: true
  }
);
var ProductTierPrice = class extends import_sequelize2.Model {
};
ProductTierPrice.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    product_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "products",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    },
    min_quantity: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 2
      },
      comment: "\u062D\u062F\u0627\u0642\u0644 \u062A\u0639\u062F\u0627\u062F \u062E\u0631\u06CC\u062F \u062C\u0647\u062A \u0628\u0647\u0631\u0647\u200C\u0645\u0646\u062F\u06CC \u0627\u0632 \u0646\u0631\u062E \u0639\u0645\u062F\u0647\u200C\u0641\u0631\u0648\u0634\u06CC"
    },
    unit_price: {
      type: import_sequelize2.DataTypes.DECIMAL(14, 0),
      allowNull: false,
      validate: {
        min: 0
      },
      get() {
        const val = this.getDataValue("unit_price");
        return val ? Number(val) : 0;
      },
      comment: "\u0642\u06CC\u0645\u062A \u0647\u0631 \u0648\u0627\u062D\u062F \u062F\u0631 \u062E\u0631\u06CC\u062F \u0628\u0627\u0644\u0627\u06CC min_quantity \u0628\u0647 \u062A\u0648\u0645\u0627\u0646"
    },
    discount_label: {
      type: import_sequelize2.DataTypes.STRING(150),
      allowNull: true,
      comment: "\u0639\u0646\u0648\u0627\u0646 \u062A\u062E\u0641\u06CC\u0641 (\u0645\u062B\u0644\u0627\u064B: \u062A\u062E\u0641\u06CC\u0641 \u062E\u0631\u06CC\u062F \u0628\u0627\u0644\u0627\u06CC \u06F1\u06F0 \u06A9\u0627\u0631\u062A\u0646)"
    }
  },
  {
    sequelize,
    tableName: "product_tier_prices",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ["product_id", "min_quantity"]
      }
    ]
  }
);
var Recommendation = class extends import_sequelize2.Model {
};
Recommendation.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    expert_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    },
    farmer_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    },
    product_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "products",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    },
    quantity: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      validate: {
        min: 1
      }
    },
    note: {
      type: import_sequelize2.DataTypes.TEXT,
      allowNull: true,
      comment: "\u062F\u0633\u062A\u0648\u0631\u0627\u0644\u0639\u0645\u0644\u060C \u062F\u0648\u0632 \u0645\u0635\u0631\u0641 \u0648 \u062A\u0648\u0635\u06CC\u0647\u200C\u0647\u0627\u06CC \u0641\u0646\u06CC \u06A9\u0627\u0631\u0634\u0646\u0627\u0633 \u06AF\u06CC\u0627\u0647\u200C\u067E\u0632\u0634\u06A9"
    },
    status: {
      type: import_sequelize2.DataTypes.ENUM("pending", "accepted", "ordered", "rejected"),
      allowNull: false,
      defaultValue: "pending"
    }
  },
  {
    sequelize,
    tableName: "recommendations",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ["farmer_id"]
      },
      {
        fields: ["expert_id"]
      }
    ]
  }
);
var Coupon = class extends import_sequelize2.Model {
};
Coupon.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    code: {
      type: import_sequelize2.DataTypes.STRING(50),
      allowNull: false,
      unique: true
    },
    discount_type: {
      type: import_sequelize2.DataTypes.ENUM("percent", "fixed"),
      allowNull: false,
      defaultValue: "percent"
    },
    discount_value: {
      type: import_sequelize2.DataTypes.DECIMAL(12, 0),
      allowNull: false,
      get() {
        const val = this.getDataValue("discount_value");
        return val ? Number(val) : 0;
      }
    },
    min_order_amount: {
      type: import_sequelize2.DataTypes.DECIMAL(12, 0),
      allowNull: false,
      defaultValue: 0,
      get() {
        const val = this.getDataValue("min_order_amount");
        return val ? Number(val) : 0;
      }
    },
    max_uses: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: true
    },
    used_count: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    expires_at: {
      type: import_sequelize2.DataTypes.DATE,
      allowNull: true
    },
    is_active: {
      type: import_sequelize2.DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    }
  },
  {
    sequelize,
    tableName: "coupons",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["code"]
      }
    ]
  }
);
var Wishlist = class extends import_sequelize2.Model {
};
Wishlist.init(
  {
    id: {
      type: import_sequelize2.DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    user_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "users",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    },
    product_id: {
      type: import_sequelize2.DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "products",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE"
    }
  },
  {
    sequelize,
    tableName: "wishlists",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ["user_id", "product_id"]
      }
    ]
  }
);
Category.hasMany(Product, {
  foreignKey: "category_id",
  as: "products"
});
Product.belongsTo(Category, {
  foreignKey: "category_id",
  as: "category"
});
Product.hasMany(ProductTierPrice, {
  foreignKey: "product_id",
  as: "tier_prices",
  onDelete: "CASCADE"
});
ProductTierPrice.belongsTo(Product, {
  foreignKey: "product_id",
  as: "product"
});
User.hasMany(Order, {
  foreignKey: "user_id",
  as: "orders"
});
Order.belongsTo(User, {
  foreignKey: "user_id",
  as: "user"
});
Order.belongsTo(Coupon, {
  foreignKey: "coupon_id",
  as: "coupon"
});
Coupon.hasMany(Order, {
  foreignKey: "coupon_id",
  as: "orders"
});
Order.hasMany(OrderItem, {
  foreignKey: "order_id",
  as: "items"
});
OrderItem.belongsTo(Order, {
  foreignKey: "order_id",
  as: "order"
});
Product.hasMany(OrderItem, {
  foreignKey: "product_id",
  as: "order_items"
});
OrderItem.belongsTo(Product, {
  foreignKey: "product_id",
  as: "product"
});
User.hasMany(Cart, {
  foreignKey: "user_id",
  as: "cart"
});
User.hasMany(Cart, {
  foreignKey: "user_id",
  as: "cart_items"
});
Cart.belongsTo(User, {
  foreignKey: "user_id",
  as: "user"
});
Product.hasMany(Cart, {
  foreignKey: "product_id",
  as: "cart_entries"
});
Cart.belongsTo(Product, {
  foreignKey: "product_id",
  as: "product"
});
Order.hasMany(PaymentTransaction, {
  foreignKey: "order_id",
  as: "transactions"
});
PaymentTransaction.belongsTo(Order, {
  foreignKey: "order_id",
  as: "order"
});
User.hasMany(PaymentTransaction, {
  foreignKey: "user_id",
  as: "payments"
});
PaymentTransaction.belongsTo(User, {
  foreignKey: "user_id",
  as: "user"
});
Recommendation.belongsTo(User, {
  foreignKey: "expert_id",
  as: "expert"
});
Recommendation.belongsTo(User, {
  foreignKey: "farmer_id",
  as: "farmer"
});
Recommendation.belongsTo(Product, {
  foreignKey: "product_id",
  as: "product"
});
User.hasMany(Recommendation, {
  foreignKey: "expert_id",
  as: "expert_recommendations"
});
User.hasMany(Recommendation, {
  foreignKey: "farmer_id",
  as: "recommendations"
});
Product.hasMany(Recommendation, {
  foreignKey: "product_id",
  as: "recommendations"
});
Wishlist.belongsTo(User, {
  foreignKey: "user_id",
  as: "user"
});
Wishlist.belongsTo(Product, {
  foreignKey: "product_id",
  as: "product"
});
User.hasMany(Wishlist, {
  foreignKey: "user_id",
  as: "wishlist_items"
});
Product.hasMany(Wishlist, {
  foreignKey: "product_id",
  as: "wishlists"
});

// server/scripts/createAdmin.ts
import_dotenv2.default.config();
async function createAdminUser(options) {
  console.log("\u{1F6E1}\uFE0F [Create-Admin Script] Running Admin Account Creation...");
  const args = process.argv.slice(2);
  let phone = options?.phone || process.env.ADMIN_PHONE || "";
  let password = options?.password || process.env.ADMIN_PASSWORD || "";
  let name = options?.name || process.env.ADMIN_NAME || "\u0645\u062F\u06CC\u0631 \u0627\u0631\u0634\u062F \u0633\u0627\u0645\u0627\u0646\u0647 \u0646\u0647\u0627\u062F\u0647\u200C\u0647\u0627\u06CC \u06A9\u0634\u0627\u0648\u0631\u0632\u06CC";
  let location = options?.location || process.env.ADMIN_LOCATION || "\u062F\u0641\u062A\u0631 \u0645\u0631\u06A9\u0632\u06CC \u062A\u0647\u0631\u0627\u0646 / \u0627\u0633\u062A\u0627\u0646 \u0627\u0644\u0628\u0631\u0632";
  for (let i = 0; i < args.length; i++) {
    if ((args[i] === "--phone" || args[i] === "-p") && args[i + 1]) {
      phone = args[i + 1];
      i++;
    } else if ((args[i] === "--password" || args[i] === "-pwd") && args[i + 1]) {
      password = args[i + 1];
      i++;
    } else if ((args[i] === "--name" || args[i] === "-n") && args[i + 1]) {
      name = args[i + 1];
      i++;
    } else if ((args[i] === "--location" || args[i] === "-l") && args[i + 1]) {
      location = args[i + 1];
      i++;
    }
  }
  if (!phone || !password) {
    console.error("\n\u274C [Security Error] Phone number and password are required to create an administrator.");
    console.error("\u274C Usage with CLI arguments:");
    console.error('   node create-admin.js --phone 0912XXXXXXX --password YOUR_SECURE_PASSWORD --name "\u0646\u0627\u0645 \u0645\u062F\u06CC\u0631"');
    console.error("\u274C Or via environment variables:");
    console.error("   ADMIN_PHONE=0912XXXXXXX ADMIN_PASSWORD=YOUR_PASSWORD node create-admin.js\n");
    throw new Error("Missing required admin parameters: --phone and --password must be explicitly provided.");
  }
  await testConnection();
  const existingUser = await User.findOne({ where: { phone_number: phone } });
  const saltRounds = 10;
  const passwordHash = await import_bcryptjs.default.hash(password, saltRounds);
  if (existingUser) {
    console.log(`\u2139\uFE0F [Create-Admin] User with phone ${phone} already exists. Promoting role to 'admin' and updating password...`);
    existingUser.role = "admin";
    existingUser.password_hash = passwordHash;
    existingUser.full_name = name;
    if (location) existingUser.farm_location = location;
    await existingUser.save();
    console.log("====================================================");
    console.log("\u2705 [SUCCESS] Admin user successfully updated in MySQL database:");
    console.log(`   - ID: ${existingUser.id}`);
    console.log(`   - Phone Number: ${existingUser.phone_number}`);
    console.log(`   - Full Name: ${existingUser.full_name}`);
    console.log(`   - Role: ${existingUser.role} (ADMIN)`);
    console.log("====================================================");
    return existingUser;
  } else {
    console.log(`\u2139\uFE0F [Create-Admin] Creating new administrator with phone ${phone}...`);
    const newAdmin = await User.create({
      phone_number: phone,
      password_hash: passwordHash,
      full_name: name,
      farm_location: location,
      role: "admin"
    });
    console.log("====================================================");
    console.log("\u2705 [SUCCESS] New Admin user successfully created in MySQL database:");
    console.log(`   - ID: ${newAdmin.id}`);
    console.log(`   - Phone Number: ${newAdmin.phone_number}`);
    console.log(`   - Full Name: ${newAdmin.full_name}`);
    console.log(`   - Role: ${newAdmin.role} (ADMIN)`);
    console.log("====================================================");
    return newAdmin;
  }
}
if (process.argv[1]?.includes("createAdmin") || process.argv[1]?.includes("create-admin")) {
  createAdminUser().then(() => {
    console.log("\u{1F512} Security Notice: Do not expose admin creation endpoints via public HTTP routes.");
    process.exit(0);
  }).catch((err) => {
    console.error("\u274C Failed to create admin user:", err);
    process.exit(1);
  });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  createAdminUser
});
