# CLINOVA — Smart Clinic Management System

نظام متكامل لإدارة العيادات الطبية ومراكز التجميل: حجز إلكتروني، جدول مواعيد ذكي، استقبال آلي عبر واتساب، صندوق رسائل موحد، وتقارير أداء — بواجهة عربية RTL بهوية CLINOVA.

## النسخة الحية (Live Demo)
- **الرابط:** https://clinova-rosy.vercel.app
- **حساب ديمو للوحة التحكم:** `demo@clinova.ai` / `Clinova@1234`

## الهوية البصرية
- **الاسم:** CLINOVA — Smart Clinic Management System
- **الألوان:** بني أساسي `#7B5238`، قهوة داكنة `#4A2F1F`، شوكولاتة عميقة `#3A2418`، أخضر طبي `#3B7565`، خلفية `#FAF6F1`، أقسام `#EFE5DA`، ذهبي `#C9A24B`.
- خط **Tajawal**، اتجاه RTL كامل، وتصميم متجاوب على الجوال والحاسب.

## المميزات الأساسية
- **الموقع العام (`/`)**: هيرو، بحث عن العيادات، التخصصات، أطباء مميزون، خطوات الحجز، لماذا CLINOVA، الأسعار، ونموذج تواصل حقيقي.
- **صفحة الحجز العامة (`/book/[slug]`)**: حجز موعد بدون إنشاء حساب مع حساب الأوقات المتاحة فعلياً.
- **نظام متعدد العيادات (Multi-Tenant)** مع صلاحيات (مالك، مدير، طبيب، استقبال) — `JWT` + `bcryptjs` داخل كوكي `httpOnly`.
- **لوحة تحكم العيادة (`/dashboard`)**:
  - **نظرة عامة**: مؤشرات الأداء، الرسوم البيانية، جدول اليوم، وآخر النشاطات.
  - **جدول المواعيد (`/dashboard/appointments`)**: فلترة وبحث، الحجز اليدوي مع فحص التعارض، تحديث الحالات، والتذكيرات.
  - **المرضى (`/dashboard/patients`)**: بحث، إضافة، تعديل، وحذف مع حماية البيانات المرتبطة.
  - **صندوق الرسائل (`/dashboard/inbox`)**: متابعة محادثات الرد الآلي والتدخل البشري.
  - **تجربة الرد الآلي (`/dashboard/simulator`)**: محاكي واتساب حي متصل بجدول المواعيد الفعلي.
  - **الأطباء والخدمات (`/dashboard/services`)**: إدارة الأطباء والخدمات والأسعار والتفعيل/التعطيل.
  - **التقارير والتحليلات (`/dashboard/reports`)**: المواعيد والإيرادات الشهرية، المصادر، وأكثر الأطباء والخدمات.
  - **المستخدمون (`/dashboard/users`)**: إدارة حسابات الفريق والأدوار (لمديري العيادة).
  - **الإعدادات والربط (`/dashboard/settings`)**: بيانات العيادة، مواعيد العمل الأسبوعية، إعدادات الرد الآلي، وربط WhatsApp Cloud API.
- **تكامل واتساب الرسمي (`/api/webhooks/whatsapp`)** + **مسار التذكيرات (`/api/cron/reminders`)**.

## التشغيل محلياً
> المشروع بيستخدم **PostgreSQL** (مثلاً قاعدة بيانات مجانية من [Neon](https://neon.tech)).

```bash
npm install
cp .env.example .env   # ثم ضع DATABASE_URL الخاص بـ PostgreSQL
npx prisma db push
npm run db:seed
npm run dev
```
> ملاحظة: ملف `.env` غير مرفق لأسباب أمنية — انسخه من `.env.example` أولاً. أمر `npm install` يشغّل `prisma generate` تلقائياً.
افتح المتصفح على `http://localhost:3000`.

### حسابات الديمو الجاهزة
| الدور | البريد الإلكتروني | كلمة المرور |
| --- | --- | --- |
| مالك (Owner) | `demo@clinova.ai` | `Clinova@1234` |
| مدير عيادة (Admin) | `admin@clinova.ai` | `Clinova@1234` |
| موظف استقبال | `reception@clinova.ai` | `Clinova@1234` |

### الاختبارات
```bash
npm test
```

## النشر أونلاين (Production)
1. أنشئ قاعدة بيانات PostgreSQL (على **Neon** أو **Supabase**) واضبط `DATABASE_URL` (يفضل رابط الـ pooler مع `?pgbouncer=true`) و`DATABASE_URL_UNPOOLED`.
2. شغّل `npx prisma db push` ثم `npm run db:seed` على قاعدة البيانات.
3. ارفع المشروع على **Vercel** (مثلاً `vercel deploy --prod`) وأضف متغيرات البيئة التالية:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `GEMINI_API_KEY` (اختياري — يعطي ردود LLM كاملة مع Tool Calling؛ وبدونه يعمل المحرك المدمج تلقائياً)
   - `CRON_SECRET`
   - `WHATSAPP_APP_SECRET`
