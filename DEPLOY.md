# راهنمای دیپلوی خودکار و دستی پروژه `agri_store` روی هاست cPanel (LiteSpeed / Passenger)

- **نام پروژه:** `agri_store`
- **دامنه اصلی:** `shop.avinia.ir`
- **مسیر برنامه روی سرور cPanel:** `/home/mjzgukzg/shop.avinia.ir`
- **برنچ دیپلوی:** `main`
- **نقطه ورود Node.js (Startup File):** `app.js` (باندل سرور در `dist/server.cjs`)

---

## ۱. تنظیم اکانت FTP در cPanel (بسیار مهم)

برای اینکه GitHub Actions پوشه `dist/` را دقیقاً در مسیر اصلی برنامه آپلود کند و مسیر تو در تو مثل `dist/dist/` ساخته نشود:

1. در cPanel وارد بخش **FTP Accounts** شوید و یک اکانت FTP جدید بسازید.
2. فیلد **Directory** (مسیر ریشه اکانت FTP) را دقیقاً برابر با مسیر ریشه برنامه یا ریپو روی سرور قرار دهید:
   - اگر برنامه مستقیم در مسیر دامنه است:
     ```text
     /home/mjzgukzg/shop.avinia.ir
     ```
   - اگر از cPanel Git Version Control با مسیر ریپو استفاده می‌کنید:
     ```text
     /home/mjzgukzg/repositories/agri_store
     ```
   > ⚠️ **نکته کلیدی:** اکانت FTP باید دقیقاً به ریشه پوشه پروژه اشاره کند (نه داخل پوشه `dist` و نه داخل `public_html`)، تا اکشن دیپلوی با تنظیم `server-dir: /dist/` فایل‌ها را مستقیماً داخل `.../dist/` قرار دهد.

---

## ۲. تعریف Secretهای GitHub Actions

در مخزن گیت‌هاب خود به مسیر زیر بروید:
`Settings` → `Secrets and variables` → `Actions` → `New repository secret`

سه متغیر زیر را اضافه کنید:

| نام Secret | مقدار نمونه / توضیح |
|---|---|
| `CPANEL_FTP_SERVER` | آدرس سرور FTP (مثلاً `ftp.avinia.ir` یا IP سرور هاست) |
| `CPANEL_FTP_USERNAME` | نام کاربری کامل اکانت FTP ساخته شده در مرحله ۱ (مثلاً `deploy@avinia.ir`) |
| `CPANEL_FTP_PASSWORD` | رمز عبور اکانت FTP |

پس از ثبت این ۳ Secret، با هر `push` روی برنچ `main`، ورک‌فلو `.github/workflows/deploy.yml` به‌صورت خودکار:
1. فرانت‌اند را در `dist/` و سرور را به‌صورت باندل مستقل در `dist/server.cjs` می‌سازد.
2. فایل `.htaccess` را به `dist/.htaccess` کپی می‌کند.
3. محتویات `./dist/` را به `/dist/` روی سرور آپلود می‌کند.

---

## ۳. راه‌اندازی Setup Node.js App در cPanel

در cPanel وارد **Setup Node.js App** شوید و تنظیمات را به شکل زیر وارد کنید:

- **Node.js version:** `22` (یا `20`)
- **Application mode:** `Production`
- **Application root:** `/home/mjzgukzg/shop.avinia.ir`
- **Application URL:** `shop.avinia.ir`
- **Application startup file:** `app.js`

### متغیرهای محیطی (Environment Variables) پیشنهادی در پنل Node.js App یا فایل `.env`:
- `NODE_ENV=production`
- `JWT_SECRET=<یک کلید تصادفی امن و طولانی>`
- `DB_DIALECT=mysql`
- `FORCE_MYSQL=true`
- `DB_HOST=localhost`
- `DB_PORT=3306`
- `DB_NAME=<نام دیتابیس MySQL>`
- `DB_USER=<نام کاربری دیتابیس>`
- `DB_PASSWORD=<رمز دیتابیس>`
- `ALLOWED_ORIGINS=https://shop.avinia.ir`

> 💡 اگر در اولین اجرا هنوز فایل `dist/server.cjs` روی سرور نباشد، فایل `app.js` به‌جای کرش کردن برنامه، یک صفحه راهنمای موقت نمایش می‌دهد.

---

## ۴. ری‌استارت کردن Node.js پس از دیپلوی

### روش الف) از طریق پنل گرافیکی cPanel
1. وارد **Setup Node.js App** شوید.
2. در ردیف برنامه `shop.avinia.ir` روی دکمه **Restart** کلیک کنید.

### روش ب) از طریق SSH یا Terminal در cPanel
برای ری‌استارت سریع LiteSpeed / Passenger بدون نیاز به پنل:
```bash
cd /home/mjzgukzg/shop.avinia.ir
mkdir -p tmp && touch tmp/restart.txt
```

### روش ج) دیپلوی دستی کامل روی سرور با `update.sh`
اگر بخواهید کدها را مستقیم از گیت روی سرور بگیرید، بیلد کنید و ری‌استارت بزنید:
```bash
cd /home/mjzgukzg/shop.avinia.ir
chmod +x update.sh
./update.sh
```
