# Smart Fitness & Nutrition — React

## تشغيل محلي
```bash
npm install
npm run dev
```

## الصفحات
- `/` الصفحة الرئيسية  - `/blog/0` `/blog/1` `/blog/2` المقالات  - `/dashboard` لوحة التحكم (بعد تسجيل الدخول)

## الرفع أونلاين
```bash
npm run build      # ينتج فولدر dist
```
- **Netlify:** ادخل app.netlify.com ثم Add new site ثم Deploy manually، واسحب فولدر `dist`.
- **Vercel:** ارفع المشروع على GitHub، ثم Import من vercel.com. الإعدادات تُكتشف تلقائياً.
الملفان `public/_redirects` و`vercel.json` يمنعان خطأ 404 عند تحديث صفحة داخلية.

## ملاحظة
تسجيل الدخول تجريبي (يحفظ في المتصفح فقط) واللوحة ببيانات توضيحية.
