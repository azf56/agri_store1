/**
 * cPanel LiteSpeed / Passenger Node.js Startup File (app.js)
 * Project: agri_store (shop.avinia.ir)
 */
const fs = require('fs');
const path = require('path');
const http = require('http');

const serverBundlePath = path.join(__dirname, 'dist', 'server.cjs');

function startFallbackServer(title, detailsHtml) {
  const port = Number(process.env.PORT) || 3000;
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} | agri_store</title>
  <style>
    body { font-family: Tahoma, Arial, sans-serif; background: #f4f1ea; color: #2d3a31; margin: 0; padding: 32px 16px; }
    .card { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #dcd7cb; border-radius: 16px; padding: 28px; box-shadow: 0 8px 24px rgba(0,0,0,.06); }
    h1 { margin-top: 0; color: #2d4f3e; font-size: 20px; }
    pre { background: #1c2c24; color: #a2d9a1; padding: 14px 16px; border-radius: 10px; overflow-x: auto; direction: ltr; text-align: left; font-size: 13px; }
    code { background: #ebe7de; padding: 2px 6px; border-radius: 6px; font-size: 13px; direction: ltr; display: inline-block; }
    li { margin-bottom: 8px; line-height: 1.7; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${title}</h1>
    ${detailsHtml}
  </div>
</body>
</html>`);
  });

  server.listen(port, '0.0.0.0', () => {
    console.warn(`⚠️ [cPanel app.js] Fallback server listening on port ${port}`);
  });
}

if (fs.existsSync(serverBundlePath)) {
  try {
    require(serverBundlePath);
  } catch (err) {
    console.error('❌ [cPanel app.js] Failed to start dist/server.cjs:', err);
    startFallbackServer(
      'خطا در اجرای فایل باندل سرور (dist/server.cjs)',
      `<p>فایل <code>dist/server.cjs</code> پیدا شد اما هنگام اجرا خطا رخ داد:</p>
       <pre>${String(err && err.stack ? err.stack : err)}</pre>
       <p>بررسی کنید فایل <code>.env</code> و متغیرهای دیتابیس و <code>JWT_SECRET</code> در تنظیمات Node.js App به‌درستی تعریف شده باشند.</p>`
    );
  }
} else {
  console.warn('⚠️ [cPanel app.js] dist/server.cjs not found. Starting temporary setup guide server.');
  startFallbackServer(
    'برنامه agri_store هنوز بیلد نشده است',
    `<p>فایل اجرایی سرور در مسیر <code>dist/server.cjs</code> یافت نشد. برای آماده‌سازی و اجرای سایت مراحل زیر را انجام دهید:</p>
     <ol>
       <li>یا از طریق <strong>GitHub Actions</strong> یک بار روی برنچ <code>main</code> پوش کنید تا پوشه <code>dist/</code> خودکار روی سرور آپلود شود.</li>
       <li>یا در ترمینال SSH سرور cPanel دستورات زیر را اجرا کنید:</li>
     </ol>
     <pre>cd /home/mjzgukzg/repositories/agri_store1
npm install --no-audit --no-fund
npm run build
mkdir -p tmp && touch tmp/restart.txt</pre>
     <p>یا اسکریپت <code>./update.sh</code> را اجرا کنید و سپس از پنل Node.js App روی دکمه <strong>Restart</strong> بزنید.</p>`
  );
}
