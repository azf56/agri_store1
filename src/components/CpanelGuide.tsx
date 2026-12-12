import React, { useState } from 'react';
import { Server, Settings, ShieldAlert, Globe, Copy, Check, Layers } from 'lucide-react';

export const CpanelGuide: React.FC = () => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const envContent = `# تنظیمات دامنه و سرور یکپارچه در cPanel
NODE_ENV=production
PORT=3000
BASE_URL=https://shop.avinia.ir
ALLOWED_ORIGINS=https://shop.avinia.ir,https://www.shop.avinia.ir

# دیتابیس MySQL در cPanel
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mjzgukzg_agristore
DB_USER=mjzgukzg_dbuser
DB_PASSWORD=your_strong_mysql_password
DB_DIALECT=mysql
FORCE_MYSQL=true
DB_ENABLE_SQLITE_FALLBACK=false

# احراز هویت و توکن JWT
JWT_SECRET=production_super_secret_jwt_key_avinia_2026
JWT_EXPIRES_IN=7d

# آپلود فایل
UPLOAD_MAX_IMAGE_SIZE_MB=5
UPLOAD_MAX_MSDS_SIZE_MB=10`;

  const htaccessUnified = `# .htaccess برای پوشه dist/ (در حالت همگام‌سازی خودکار با GitHub Actions)
<IfModule mod_mime.c>
  AddType text/css .css
  AddType application/javascript .js .mjs .cjs
  AddType font/woff2 .woff2
  AddType font/woff .woff
</IfModule>

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # ریدایرکت HTTPS برای shop.avinia.ir
  RewriteCond %{HTTP_HOST} ^(www\\.)?shop\\.avinia\\.ir$ [NC]
  RewriteCond %{HTTPS} !=on
  RewriteCond %{HTTP:X-Forwarded-Proto} !https [NC]
  RewriteRule ^ https://shop.avinia.ir%{REQUEST_URI} [L,R=301]

  # عبور مستقیم مسیرهای API، آپلود و فایل‌های استاتیک
  RewriteRule ^api(/|$) - [L]
  RewriteRule ^uploads(/|$) - [L]
  RewriteRule ^assets(/|$) - [L]

  RewriteCond %{REQUEST_FILENAME} -f [OR]
  RewriteCond %{REQUEST_FILENAME} -d
  RewriteRule ^ - [L]

  RewriteRule . /index.html [L]
</IfModule>`;

  const updateCommands = `cd /home/mjzgukzg/repositories/agri_store1
chmod +x update.sh
./update.sh`;

  return (
    <div className="space-y-6">
      {/* Header Banner with Unified Domain Info */}
      <div className="bg-white rounded-2xl border border-[#E5E1D8] shadow-sm p-4 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-[#E8F0EC] text-[#2D4F3E] border border-[#D2E3D8]">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#2D4F3E]">
                راهنمای استقرار یکپارچه روی دامنه <span className="font-mono text-emerald-800">shop.avinia.ir</span>
              </h2>
              <p className="text-xs text-[#8C887D] mt-0.5">
                فرانت‌اند (React/Vite) و بک‌اند (Express/Node.js) هر دو به‌صورت یکپارچه از طریق <code className="font-mono text-[#2D4F3E] font-bold">app.js</code> و <code className="font-mono text-[#2D4F3E] font-bold">dist/server.cjs</code> روی دامنه اصلی اجرا می‌شوند.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-mono font-bold border border-emerald-200">
              APP: https://shop.avinia.ir
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-800 text-xs font-mono font-bold border border-blue-200">
              API: /api/v1/*
            </span>
          </div>
        </div>
      </div>

      {/* Unified Architecture Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-[#F8FAF9] to-white p-5 rounded-2xl border border-[#D5E5DC] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="w-5 h-5 text-emerald-700" />
              <h3 className="text-sm font-bold text-[#1E3A2B]">۱. اجرای یکپارچه Node.js روی cPanel</h3>
            </div>
            <span className="text-[11px] font-mono px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-semibold">LiteSpeed / Passenger</span>
          </div>
          <div className="text-xs text-[#4A6657] space-y-1.5">
            <p><strong>مسیر ریشه برنامه:</strong> <code className="font-mono bg-emerald-50 px-1.5 py-0.5 rounded text-emerald-900 font-bold">/home/mjzgukzg/repositories/agri_store1</code></p>
            <p><strong>فایل شروع (Startup File):</strong> <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded font-bold">app.js</code> (اجراکننده <code className="font-mono">dist/server.cjs</code>)</p>
            <p><strong>مسیر API و فایل‌ها:</strong> تمام درخواست‌های <code className="font-mono">/api/*</code> و فایل‌های <code className="font-mono">dist/</code> روی همان مبدا <code className="font-mono">shop.avinia.ir</code> سرو می‌شوند.</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#F8FAFC] to-white p-5 rounded-2xl border border-[#D5E1F0] shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-700" />
              <h3 className="text-sm font-bold text-[#1E2E4A]">۲. بیلد خودکار با GitHub Actions</h3>
            </div>
            <span className="text-[11px] font-mono px-2 py-0.5 bg-blue-100 text-blue-800 rounded font-semibold">Push to main</span>
          </div>
          <div className="text-xs text-[#4A5D7A] space-y-1.5">
            <p><strong>خروجی بیلد:</strong> <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">npm run build</code> همزمان فرانت‌اند و باندل مستقل <code className="font-mono text-blue-800 font-bold">dist/server.cjs</code> را می‌سازد.</p>
            <p><strong>مسیر اکانت FTP در cPanel:</strong> باید دقیقاً روی <code className="font-mono bg-blue-50 px-1.5 py-0.5 rounded text-blue-900 font-bold">/home/mjzgukzg/repositories/agri_store1</code> تنظیم شود تا <code className="font-mono">/dist/</code> تو در تو نشود.</p>
          </div>
        </div>
      </div>

      {/* Step by Step Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Step 1: Domains & MySQL */}
        <div className="bg-white rounded-2xl border border-[#E5E1D8] p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2.5 text-[#2D4F3E] font-bold text-sm">
            <span className="w-6 h-6 rounded-full bg-[#E8F0EC] text-[#2D4F3E] text-xs flex items-center justify-center font-mono border border-[#D2E3D8]">1</span>
            <h3>تنظیم دامنه و دیتابیس MySQL</h3>
          </div>
          <p className="text-xs text-[#6B685E] leading-relaxed">
            مطمئن شوید Document Root دامنه <code className="font-mono text-emerald-800 font-bold">shop.avinia.ir</code> به پوشه <code className="font-mono">dist</code> اشاره نکند (در حالت استاندارد روی <code className="font-mono">/home/mjzgukzg/shop.avinia.ir</code> بماند تا Passenger درخواست‌ها را به Node.js بفرستد).
          </p>
          <ul className="text-xs text-[#3C3A33] space-y-1.5 list-disc list-inside bg-[#F9F8F6] p-3 rounded-xl border border-[#E5E1D8]">
            <li>نام دیتابیس در MySQL Wizard (مثال: <code className="font-mono text-[#2D4F3E] font-semibold">mjzgukzg_agristore</code>)</li>
            <li>کاربر دیتابیس با دسترسی <strong className="text-[#C27E47]">ALL PRIVILEGES</strong></li>
          </ul>
        </div>

        {/* Step 2: Setup Node.js App */}
        <div className="bg-white rounded-2xl border border-[#E5E1D8] p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2.5 text-[#2D4F3E] font-bold text-sm">
            <span className="w-6 h-6 rounded-full bg-[#E8F0EC] text-[#2D4F3E] text-xs flex items-center justify-center font-mono border border-[#D2E3D8]">2</span>
            <h3>تنظیمات "Setup Node.js App"</h3>
          </div>
          <ul className="text-xs text-[#3C3A33] space-y-1.5 list-disc list-inside bg-[#F9F8F6] p-3 rounded-xl border border-[#E5E1D8]">
            <li><strong>Node.js version:</strong> نسخه <code className="font-mono">22</code> (یا 20)</li>
            <li><strong>Application mode:</strong> <code className="font-mono">Production</code></li>
            <li><strong>Application root:</strong> <code className="font-mono text-[#2D4F3E] font-semibold">/home/mjzgukzg/repositories/agri_store1</code></li>
            <li><strong>Application URL:</strong> <code className="font-mono text-emerald-800 font-bold">shop.avinia.ir</code></li>
            <li><strong>Application startup file:</strong> <code className="font-mono text-[#2D4F3E] font-semibold">app.js</code></li>
          </ul>
        </div>

        {/* Step 3: Environment Variables */}
        <div className="bg-white rounded-2xl border border-[#E5E1D8] p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-[#2D4F3E] font-bold text-sm">
              <span className="w-6 h-6 rounded-full bg-[#E8F0EC] text-[#2D4F3E] text-xs flex items-center justify-center font-mono border border-[#D2E3D8]">3</span>
              <h3>متغیرهای محیطی (<code className="font-mono">.env</code>)</h3>
            </div>
            <button
              onClick={() => handleCopy(envContent, 'env')}
              className="flex items-center gap-1 text-[11px] font-sans text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded-lg border border-emerald-200 transition-all"
            >
              {copiedKey === 'env' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'env' ? 'کپی شد' : 'کپی تنظیمات'}</span>
            </button>
          </div>
          <p className="text-xs text-[#6B685E]">
            فایل <code className="font-mono text-[#2D4F3E]">.env</code> را در <code className="font-mono">/home/mjzgukzg/repositories/agri_store1</code> یا بخش Environment Variables در پنل Node.js قرار دهید:
          </p>
          <div className="bg-[#1E2E25] text-[#A2D9A1] p-3 rounded-xl font-mono text-[11px] overflow-x-auto direction-ltr text-left border border-[#234032] leading-relaxed max-h-48">
            <pre>{envContent}</pre>
          </div>
        </div>

        {/* Step 4: Manual Update & Restart */}
        <div className="bg-white rounded-2xl border border-[#E5E1D8] p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-[#2D4F3E] font-bold text-sm">
              <span className="w-6 h-6 rounded-full bg-[#E8F0EC] text-[#2D4F3E] text-xs flex items-center justify-center font-mono border border-[#D2E3D8]">4</span>
              <h3>آپدیت دستی و ری‌استارت از ترمینال</h3>
            </div>
            <button
              onClick={() => handleCopy(updateCommands, 'cmd')}
              className="flex items-center gap-1 text-[11px] font-sans text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded-lg border border-emerald-200 transition-all"
            >
              {copiedKey === 'cmd' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'cmd' ? 'کپی شد' : 'کپی دستورات'}</span>
            </button>
          </div>
          <p className="text-xs text-[#6B685E]">
            در ترمینال cPanel یا SSH برای دریافت آخرین کد، بیلد و ری‌استارت خودکار LiteSpeed:
          </p>
          <div className="bg-[#1E2E25] text-[#A2D9A1] p-3 rounded-xl font-mono text-[11px] overflow-x-auto direction-ltr text-left border border-[#234032] leading-relaxed">
            <pre>{updateCommands}</pre>
          </div>
        </div>
      </div>

      {/* Unified .htaccess preview */}
      <div className="bg-white rounded-2xl border border-[#E5E1D8] p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-emerald-700" />
            <h4 className="text-xs font-bold text-slate-900">فایل <code className="font-mono text-emerald-800">.htaccess</code> داخل پروژه</h4>
          </div>
          <button
            onClick={() => handleCopy(htaccessUnified, 'ht-unified')}
            className="flex items-center gap-1 text-[11px] text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded-lg border border-emerald-200 transition-all"
          >
            {copiedKey === 'ht-unified' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey === 'ht-unified' ? 'کپی شد' : 'کپی'}</span>
          </button>
        </div>
        <div className="bg-slate-950 text-slate-200 p-3 rounded-xl font-mono text-[10px] overflow-x-auto direction-ltr text-left border border-slate-800 leading-relaxed max-h-44">
          <pre>{htaccessUnified}</pre>
        </div>
      </div>

      {/* Security and Architecture Highlights */}
      <div className="bg-[#2D4F3E] text-white rounded-2xl p-5 sm:p-6 border border-[#234032] shadow-sm">
        <h3 className="text-sm font-bold flex items-center gap-2 mb-3 text-[#A2D9A1]">
          <ShieldAlert className="w-5 h-5 text-[#A2D9A1]" />
          ویژگی‌های امنیتی و معماری اعمال‌شده در پروژه
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-[#D7E9D6]">
          <div className="bg-[#244133] p-3.5 rounded-xl border border-[#38614D]">
            <div className="font-bold text-white mb-1">ارتباط هم‌مبدا (Same-Origin)</div>
            <p className="text-[#D7E9D6] leading-relaxed">
              فرانت‌اند و API هر دو روی <code className="font-mono text-emerald-300">shop.avinia.ir</code> اجرا می‌شوند و بدون نیاز به پیش‌فرض‌های پیچیده CORS با مسیر <code className="font-mono text-emerald-300">/api/*</code> ارتباط دارند.
            </p>
          </div>

          <div className="bg-[#244133] p-3.5 rounded-xl border border-[#38614D]">
            <div className="font-bold text-white mb-1">باندل مستقل سرور</div>
            <p className="text-[#D7E9D6] leading-relaxed">
              پکیج‌های سرور توسط esbuild در <code className="font-mono text-emerald-300">dist/server.cjs</code> باندل می‌شوند تا روی هاست cPanel کمترین وابستگی را داشته باشد.
            </p>
          </div>

          <div className="bg-[#244133] p-3.5 rounded-xl border border-[#38614D]">
            <div className="font-bold text-white mb-1">مسیرهای آپلود امن</div>
            <p className="text-[#D7E9D6] leading-relaxed">
              تصاویر محصولات و فایل‌های MSDS مستقیماً از مسیر <code className="font-mono text-emerald-300">/uploads/...</code> روی همان دامنه ذخیره و سرو می‌شوند.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
