# E.RS — منصة أكاديمية المهندسة رحمة سامح

الموقع الكامل لمنصة **E.RS** (كورسات برمجة لطلبة البكالوريا) + كود الـAPI والـWorker.

## الموقع المنشور

- الأساسي: <https://e-rs.web.app> (Firebase Hosting)
- الاحتياطي: <https://ers-academy.pages.dev> (Cloudflare Pages)

## الهيكل

```
index.html            صفحة واحدة (SPA) — كل الصفحات بتترندر من assets/
staff/index.html      لوحة تحكم المدرسين والإدارة (/staff/)
assets/style.css      كل التصميم: توكنز الطباعة (8 مقاسات) + سكيل المسافات (4→64)
assets/data.js        بيانات الكورسات والدروس
assets/content.js     نصوص الصفحات والأسئلة
assets/api.js         طبقة الاتصال بالـAPI
assets/app.js         الراوتر + الهيدر/الفوتر + الجلسة
assets/views-public.js  صفحات الزوار (الرئيسية، الكورسات، الكورس، المجتمع…)
assets/views-dash.js    صفحات الطالب (لوحتي، رسائلي، الملاحظات…)
assets/views-lesson.js  صفحة الدرس ومشغّل الفيديو
assets/staff.js         لوحة التحكم
assets/media/           فيديو الدرس والغلاف
functions/api/[[path]].js  دالة Pages للـAPI
worker/index.js         Cloudflare Worker للـAPI
worker/schema.sql       جداول D1
worker/migration2.sql   ترقية الجداول (رسائل + منتدى لكل كورس)
```

## البناء والنشر

```bash
./build.sh                  # يطلع dist/ ويضيف ?v=<timestamp> للملفات
npx wrangler@3 pages deploy dist --project-name ers-academy --branch main
```

Firebase:

```bash
cd dist && firebase deploy --only hosting --project ers-academy-2f6a0
```

الـWorker والـD1:

```bash
cd worker
npx wrangler@3 deploy
npx wrangler@3 d1 execute bug-db --remote --file=schema.sql
```

## قواعد ثابتة في التصميم

- سكيل طباعي من 8 مقاسات فقط: `12 / 14 / 16 / 18 / 21 / 25 / 30 / 38`
- سكيل مسافات واحد: `4 / 8 / 12 / 16 / 24 / 32 / 48 / 64`
- عرض سطر النص العربي ≤ `68ch`
- الأيقونات بمقاسات `16 / 20 / 24 / 32` بس
- عربي RTL، أساس فاتح + وضع ليلي، بدون أي سكرول أفقي من 360px وطالع
- الفوتر فيه «Designed by Abdalhady» في كل الصفحات

## ملاحظات

- مفيش أي بيانات وهمية: أي كورس/درس/رسالة بتظهر لازم تكون موجودة فعلًا في `data.js` أو في قاعدة البيانات.
- الأسرار (توكن Cloudflare، مفاتيح Firebase) مش موجودة في الريبو.
