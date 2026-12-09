// init.js — ساخت کامل دیتابیس «دانشگاه چمران رشت» از صفر
//
//   cd chamran-university-db
//   mongosh "mongodb://127.0.0.1:27017" --file init.js
//
// هشدار: دیتابیس هم‌نام در صورت وجود، پاک و از نو ساخته می‌شود.

(() => {
  const DB_NAME = "chamran_university";
  const FILES = [
    "schema/01_collections.js", // ۱) کالکشن‌ها و قواعد اعتبارسنجی
    "schema/02_indexes.js",     // ۲) ایندکس‌ها
    "data/01_terms.js",         // ۳) داده‌ها (به ترتیب وابستگی)
    "data/02_buildings.js",
    "data/03_classrooms.js",
    "data/04_dormitories.js",
    "data/05_colleges.js",
    "data/06_departments.js",
    "data/07_programs.js",
    "data/08_professors.js",
    "data/09_staff.js",
    "data/10_students.js",
    "data/11_courses.js",
    "data/12_offerings.js",
    "data/13_enrollments.js",
    "data/14_invoices.js",
    "data/15_books.js",
    "data/16_loans.js",
  ];

  // فایل‌ها نسبت به پوشهٔ پروژه خوانده می‌شوند؛ اگر از جای دیگری اجرا شده باشد راهنما چاپ می‌شود
  const fs = require("fs");
  const missing = FILES.filter((f) => !fs.existsSync(f));
  if (missing.length) {
    print(`✗ فایل‌های پروژه پیدا نشدند (مثلاً «${missing[0]}»).`);
    print("  ابتدا با cd به پوشهٔ پروژه بروید و دوباره اجرا کنید:");
    print("  cd chamran-university-db && mongosh \"mongodb://127.0.0.1:27017\" --file init.js");
    quit();
  }

  db = db.getSiblingDB(DB_NAME);
  print(`■ دیتابیس «${DB_NAME}» از نو ساخته می‌شود (داده‌های قبلیِ همین دیتابیس پاک می‌شوند) ...`);
  db.dropDatabase();

  const clock = Date.now();
  for (const file of FILES) {
    const started = Date.now();
    load(file);
    print(`  ✓ ${file}  (${Date.now() - started} میلی‌ثانیه)`);
  }

  // ──────────── گزارش پایانی ────────────
  const collections = db.getCollectionNames().sort();
  let total = 0;
  print("\n■ خلاصه:");
  for (const name of collections) {
    const n = db.getCollection(name).estimatedDocumentCount();
    const indexes = db.getCollection(name).getIndexes().length;
    total += n;
    print(`  ${name.padEnd(14)} ${String(n).padStart(6)} سند   ${String(indexes).padStart(2)} ایندکس`);
  }
  print(`\n■ مجموعاً ${total} سند در ${collections.length} کالکشن، در ${((Date.now() - clock) / 1000).toFixed(1)} ثانیه.`);
  print("  برای نمونه‌های پرس‌وجو:  load(\"queries/01_basics.js\")");
})();
