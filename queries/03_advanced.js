// queries/03_advanced.js — قابلیت‌های پیشرفته MongoDB
//
//   cd chamran-university-db
//   mongosh "mongodb://127.0.0.1:27017/chamran_university" --file queries/03_advanced.js
//
// جست‌وجوی متنی، پرس‌وجوی جغرافیایی، تراکنش، برنامهٔ اجرا (explain)، اعتبارسنج و $merge.
// بخش تراکنش عمداً در پایان لغو (abort) می‌شود تا هیچ تغییری در داده‌ها نماند.

(() => {
  const bar = (title) => print("\n────────────── " + title + " ──────────────");
  const row = (l, v) => print("  " + l.padEnd(46, " ") + " " + v);

  // ──────────── ۱) جست‌وجوی متنی با $text و امتیاز relevance ────────────
  bar("۱) جست‌وجوی متنی با $text (توجه: واژه‌ها با نیم‌فاصله توکن جدا هستند)");
  for (const b of db.books.find(
    { $text: { $search: "برنامه‌نویسی" } },
    { score: { $meta: "textScore" }, code: 1, title: 1, author: 1, subjects: 1, _id: 0 }
  ).sort({ score: { $meta: "textScore" } }).limit(5)) {
    row(b.title.slice(0, 40), `امتیاز ${b.score.toFixed(2)}`);
  }
  print("  جست‌وجو در اساتید: «قدرت» (سیستم‌های قدرت و الکترونیک قدرت):");
  for (const p of db.professors.find(
    { $text: { $search: "قدرت" } },
    { score: { $meta: "textScore" }, firstName: 1, lastName: 1, specialization: 1, _id: 0 }
  ).sort({ score: { $meta: "textScore" } }).limit(4)) {
    row(`${p.firstName} ${p.lastName}`, p.specialization);
  }

  // ──────────── ۲) پرس‌وجوی جغرافیایی: ساختمان‌های اطراف سالن ورزشی ────────────
  bar("۲) پرس‌وجوی جغرافیایی ($geoNear) — ساختمان‌ها به ترتیب فاصله از کتابخانهٔ مرکزی");
  const library = db.buildings.findOne({ type: "library" });
  for (const b of db.buildings.aggregate([
    { $geoNear: {
      near: { type: "Point", coordinates: library.location.coordinates },
      distanceField: "meters",
      spherical: true,
    } },
    { $project: { name: 1, type: 1, meters: { $round: ["$meters"] }, _id: 0 } },
    { $limit: 5 },
  ])) {
    row(b.name, b.meters + " متر");
  }

  // ──────────── ۳) explain: سنجش برنامهٔ اجرا و مصرف ایندکس ────────────
  bar("۳) explain: پرس‌وجوی ثبت‌نام‌های یک دانشجو از ایندکس می‌خواند یا جمع‌آوری کامل؟");
  const anyStudent = db.students.findOne({ studentNumber: /031010000/ });
  const stats = db.enrollments.find({ studentId: anyStudent._id }).explain("executionStats").executionStats;
  print(`  اسناد برگشتی: ${stats.nReturned} | بررسی‌شده: ${stats.totalDocsExamined} | کلید ایندکس: ${stats.totalKeysExamined}`);
  const findIndex = (node) => node.indexName ? node : [node.inputStage, node.inputStages, node.childStages].flat().filter(Boolean).map(findIndex).find(Boolean);
  const scan = findIndex(stats.executionStages);
  print(`  ایندکس مصرف‌شده: ${scan ? scan.indexName + " (" + scan.stage + ")" : "هیچ — پرس‌وجوی پیش‌رونده"}`);

  // ──────────── ۴) اعتبارسنج در عمل: تلاش برای درج سند ناسازگار ────────────
  bar("۴) اعتبارسنجی در عمل — سندِ با موبایل نادرست باید رد شود");
  const base = db.students.findOne({ studentNumber: /031010000/ });
  delete base._id; // سند کامل بدون شناسه؛ موبایل عمداً نادرست تا اعتبارسنج آن را رد کند
  const bad = Object.assign(base, {
    studentNumber: "9991111111",
    nationalId: "9990009999",
    contact: { mobile: "1234", email: "bad@x.ir", address: { province: "گیلان", city: "رشت", detail: "تست", postalCode: "0000000000" } },
  });
  try {
    db.students.insertOne(bad);
    print("  ✗ سند ناسازگار پذیرفته شد (نباید اتفاق می‌افتاد!)");
    db.students.deleteOne({ studentNumber: "9991111111" });
  } catch (e) {
    print("  ✓ رد شد، همان‌طور که باید: " + e.message.split("::").pop().trim().slice(0, 70));
  }

  // ──────────── ۵) تراکنش چندسندی: ثبت‌نام + شمارش ظرفیت ────────────
  bar("۵) تراکنش (multi-document transaction) — ثبت‌نام نمونه که در پایان لغو می‌شود");
  const hello = db.hello();
  if (hello.msg === "StandAlone") {
    print("  سرورِ مستقل است: تراکنش چندسندی فقط روی replica set در دسترس است؛ این بخش رد شد.");
    print("  برای اجرای این بخش، سرور را با گزینهٔ --replSet راه‌اندازی کنید.");
  } else {
    const session = db.getMongo().startSession();
    const sdb = session.getDatabase(db.getName());
    try {
      const current = db.terms.findOne({ status: "current" });
      const student = db.students.findOne({ status: "studying", "program.degree": "bsc" });
      // گروهی که دانشجو در آن ثبت‌نام نکرده و جای خالی دارد
      const enrolledIds = db.enrollments.distinct("offeringId", { studentId: student._id, term: current._id });
      const offering = db.offerings.findOne({
        term: current._id,
        _id: { $nin: enrolledIds },
        $expr: { $lt: ["$enrolled", "$capacity"] },
      });
      if (!offering) throw new Error("گروه درسی مناسب پیدا نشد");
      const beforeEnrolled = offering.enrolled;

      session.startTransaction();
      sdb.enrollments.insertOne({
        _id: ObjectId(),
        studentId: student._id,
        offeringId: offering._id,
        term: current._id,
        status: "in_progress",
        registeredAt: new Date(),
      });
      sdb.offerings.updateOne({ _id: offering._id }, { $inc: { enrolled: 1 } });
      const seen = sdb.offerings.findOne({ _id: offering._id }, { enrolled: 1 });
      print(`  داخل تراکنش: enrolled = ${seen.enrolled} (پیش از آن ${beforeEnrolled}) — هر دو نوشتار یک‌جا دیده می‌شوند`);
      session.abortTransaction();
      print("  تراکنش لغو شد (abort) → هیچ تغییری ذخیره نشد:");
      const after = db.offerings.findOne({ _id: offering._id }, { enrolled: 1 });
      print(`  خارج از تراکنش: enrolled = ${after.enrolled}، ثبت‌نام درج‌شده: ${db.enrollments.countDocuments({ studentId: student._id, offeringId: offering._id, term: current._id })}`);
    } catch (e) {
      session.abortTransaction();
      print("  خطا در تراکنش: " + e.message);
    } finally {
      session.endSession();
    }
  }

  // ──────────── ۶) $merge: نمونه‌سازی گزارش در کالکشن جدا ────────────
  bar("۶) $merge: نوشتن گزارش «وضعیت درس‌های پرتقاضا» در کالکشن گزارش");
  db.term_course_report.drop();
  db.offerings.aggregate([
    { $match: { term: db.terms.findOne({ status: "current" })._id } },
    { $group: {
      _id: { course: "$course.title", dept: "$departmentId" },
      sections: { $sum: 1 },
      seats: { $sum: "$capacity" },
      demand: { $sum: "$enrolled" },
    } },
    { $addFields: {
      fill: { $round: [{ $multiply: [{ $divide: ["$demand", "$seats"] }, 100] }, 1] },
      shortage: { $gt: ["$fill", 95] },
    } },
    { $merge: { into: "term_course_report" } },
  ]).toArray();
  const full = db.term_course_report.countDocuments({ shortage: true });
  print(`  کالکشن «term_course_report» با ${db.term_course_report.countDocuments({})} سند ساخته شد؛ درس‌های بالای ۹۵٪: ${full}`);
  print("  پرماترین درس‌های نیمسال جاری:");
  for (const x of db.term_course_report.find().sort({ fill: -1 }).limit(6)) {
    row(x._id.course.slice(0, 40), `${x.demand}/${x.seats} (${x.fill}٪ در ${x.sections} گروه)`);
  }

  // ──────────── ۷) bulkWrite: عملیات ترکیبی در یک فراخوان ────────────
  bar("۷) bulkWrite — به‌روزرسانی گروهی چند کتاب هم‌زمان");
  const res = db.books.bulkWrite([
    { updateMany: { filter: { language: "en" }, update: { $inc: { copies: 1 } } } },
    { updateOne: { filter: { code: "1101" }, update: { $set: { shelf: "A-1-1" } } } },
  ]);
  print(`  مجموع matched: ${res.matchedCount} | مجموع modified: ${res.modifiedCount}`);
  const en = db.books.findOne({ language: "en" }, { title: 1, copies: 1 });
  row(`کتاب انگلیسی «${en.title.slice(0, 30)}»`, `تعداد نسخه: ${en.copies} (+۱)`);
  print(`  شمارهٔ کتاب ۱۱۰۱ حالا روی قفسهٔ «${db.books.findOne({ code: "1101" }, { shelf: 1 }).shelf}» است`);

  print("\n■ پایان قابلیت‌های پیشرفته");
})();
