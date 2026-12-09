// reset.js — حذف کامل دیتابیس «دانشگاه چمران رشت»
//
//   cd chamran-university-db
//   mongosh "mongodb://127.0.0.1:27017" --file reset.js
//
// هشدار: همهٔ داده‌های این دیتابیس پاک می‌شوند. برای ساخت دوباره init.js را اجرا کنید.

(() => {
  const DB_NAME = "chamran_university";
  const target = db.getSiblingDB(DB_NAME);
  const collections = target.getCollectionNames();
  if (!collections.length) {
    print(`■ دیتابیس «${DB_NAME}» وجود ندارد یا خالی است؛ کاری انجام نشد.`);
    return;
  }
  target.dropDatabase();
  print(`■ دیتابیس «${DB_NAME}» با ${collections.length} کالکشن حذف شد: ${collections.sort().join("، ")}`);
})();
