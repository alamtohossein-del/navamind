# NavaMind

NavaMind یک میزکار فارسی و قابل‌توسعه برای تبدیل درخواست‌های روزمره به وظایف قابل‌پیگیری است. نسخه فعلی یک داشبورد RTL، صف وظایف، نقشه اتصال ابزارها و پوسته نصب‌پذیر وب را ارائه می‌کند.

## معماری پیشنهادی

NavaMind لایه تجربه کاربر است. Hermes Agent هسته ارکستراسیون و مدیریت وظایف است. Telegram و پنل وب ورودی‌های کاربر هستند. Browser Use برای گردش‌کارهای وب و GitHub برای کد، نسخه‌بندی و مشارکت در نظر گرفته شده‌اند. لایه مدل provider-agnostic است تا پروژه به OpenClaw یا یک API پولی خاص وابسته نباشد.

اتصال‌های بیرونی در این نسخه آداپتورهای اختیاری هستند. پروژه بدون توکن خصوصی یا خرید سرویس هوش مصنوعی اجرا می‌شود.

## اجرای محلی

برای تست نسخه فعلی به خرید API هوش مصنوعی، توکن Telegram یا حساب GitHub نیاز ندارید. این نسخه داشبورد و جریان نمایشی وظایف را اجرا می‌کند و اتصال‌های بیرونی در مراحل بعد به‌صورت اختیاری اضافه می‌شوند.

### پیش‌نیازها

Node.js نسخه ۲۰ یا جدیدتر و Git را نصب کنید. پروژه با pnpm نسخه `10.18.0` تنظیم شده است. اگر pnpm روی سیستم شما نصب نیست، Corepack را فعال کنید.

### Linux و macOS

```bash
git clone https://github.com/alamtohossein-del/navamind.git
cd navamind
corepack enable
corepack prepare pnpm@10.18.0 --activate
pnpm install
pnpm dev
```

### Windows PowerShell

```powershell
git clone https://github.com/alamtohossein-del/navamind.git
Set-Location navamind
corepack enable
corepack prepare pnpm@10.18.0 --activate
pnpm install
pnpm dev
```

پس از اجرای فرمان توسعه، آدرس `http://localhost:3000` را در مرورگر باز کنید. برای توقف سرور، در همان ترمینال `Ctrl+C` بزنید. برای تغییر پورت در Linux یا macOS از `PORT=3001 pnpm dev` و در PowerShell از `$env:PORT=3001; pnpm dev` استفاده کنید.

### بررسی کد و ساخت production

```bash
pnpm check
pnpm build
pnpm start
```

فرمان `pnpm check` خطاهای TypeScript را بررسی می‌کند. فرمان `pnpm build` خروجی production را در `dist/` می‌سازد. پس از build، `pnpm start` سرور production را روی پورت ۳۰۰۰ اجرا می‌کند.

### ذخیره‌سازی اختیاری در MySQL

نسخهٔ فعلی بدون `DATABASE_URL` همچنان در Local mode اجرا می‌شود. برای فعال‌کردن ذخیره‌سازی وظایف برای کاربران واردشده، مقدار `DATABASE_URL` را تنظیم کنید و migrationها را اجرا کنید:

```bash
export DATABASE_URL='mysql://USER:PASSWORD@HOST:3306/DATABASE'
pnpm db:migrate
```

APIهای `tasks.list`، `tasks.upsert` و `tasks.remove` فقط برای کاربر احراز‌شده در دسترس هستند و هر وظیفه با `userId` مالک آن محدود می‌شود. اگر اتصال دیتابیس وجود نداشته باشد، داشبورد عمومی همچنان از `localStorage` استفاده می‌کند.

### آداپتور Telegram

Webhook تلگرام در مسیر `/api/integrations/telegram/webhook` قرار دارد. برای فعال‌سازی نسخهٔ تک‌مالک، این متغیرها را در محیط سرور تنظیم کنید:

```bash
export TELEGRAM_WEBHOOK_SECRET='یک-رشته-تصادفی-طولانی'
export TELEGRAM_USER_ID='شناسه عددی کاربر NavaMind'
```

سپس آدرس webhook را با secret ثبت کنید. درخواست‌های بدون header معتبر `x-telegram-bot-api-secret-token` رد می‌شوند و پیام‌های متنی به وظیفهٔ در صف با کانال `Telegram` تبدیل می‌شوند. این آداپتور بدون تنظیم secret یا MySQL فعال نمی‌شود.

### آداپتور Browser Use

اجرای Browser Use از procedure احراز‌شدهٔ `browserUse.run` انجام می‌شود و به یک provider بیرونی sandboxed متصل می‌شود. برای فعال‌سازی، endpoint و token را همراه با فهرست دامنه‌های مجاز تنظیم کنید:

```bash
export BROWSER_USE_ENDPOINT='https://browser-use.example/api/jobs'
export BROWSER_USE_TOKEN='توکن-سروری'
export BROWSER_USE_ALLOWED_DOMAINS='example.com,docs.example.org'
```

درخواست‌ها فقط به URLهای HTTP(S) در دامنه‌های مجاز می‌روند؛ localhost، شبکه‌های خصوصی، credential داخل URL و اجرای shell پذیرفته نمی‌شوند. بدون endpoint و token، adapter به‌صورت کنترل‌شده غیرفعال باقی می‌ماند.

### تست endpoint سلامت

در حالی که سرور در حال اجراست، این آدرس باید پاسخ JSON بدهد:

```bash
curl http://localhost:3000/api/health
```

پاسخ درست این است:

```json
{ "status": "ok" }
```

### نکات نسخه فعلی

وظایف این نسخه در `localStorage` مرورگر ذخیره می‌شوند و بعد از refresh باقی می‌مانند، اما هنوز در database مشترک ذخیره نمی‌شوند. از دکمه دانلود در صف وظایف برای ساخت backup JSON و از دکمه upload برای بازیابی همان فایل استفاده کنید. Hermes، Telegram، Browser Use و Model Gateway در رابط کاربری به‌عنوان نقاط اتصال معماری نمایش داده شده‌اند؛ آداپتورهای واقعی آن‌ها در مراحل بعد اضافه می‌شوند. بنابراین نبودن secret یا فایل `.env` مانع اجرای نسخه فعلی نیست.

هر push و pull request روی GitHub به‌وسیله GitHub Actions بررسی می‌شود. این workflow نصب وابستگی‌ها، `pnpm check` و `pnpm build` را اجرا می‌کند؛ برای اجرای آن به سرور یا secret اضافی نیاز نیست.

## نصب به‌صورت اپ

NavaMind یک `manifest.webmanifest` و service worker سبک دارد. در مرورگر سازگار، از منوی مرورگر گزینه نصب برنامه را انتخاب کنید.

## وضعیت پروژه

مرحلهٔ ذخیره‌سازی MySQL، قرارداد API وظایف و اتصال داشبورد واردشده به API آماده شده‌اند. مرحله‌های بعدی شامل آداپتور امن Telegram، اجرای sandboxed برای Browser Use و اتصال محدود GitHub هستند.

## مشارکت

Issue و pull request برای بهبود رابط فارسی، طراحی آداپتورها و تست‌های backend پذیرفته می‌شود. برای تغییرات بزرگ ابتدا یک issue باز کنید.

## مجوز

کد فعلی از مجوز MIT استفاده می‌کند. عمومی‌بودن GitHub به‌طور فنی اجازه کپی‌کردن کد را می‌دهد؛ تغییرات اصلی باید از طریق issue و pull request قابل‌ردیابی باشند.
