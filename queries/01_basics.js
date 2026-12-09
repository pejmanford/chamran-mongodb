// queries/01_basics.js — پرس‌وجوهای پایه و CRUD
//
//   cd chamran-university-db
//   mongosh "mongodb://127.0.0.1:27017/chamran_university" --file queries/01_basics.js
//
// مجموعه‌ای کوچک از عملیات خواندن/نوشتن روی داده‌های واقعی دیتابیس.
// بخش آخر یک دانشجوی نمونه را می‌سازد، به‌روز می‌کند و در پایان حذف می‌کند (دیتابیس تمیز می‌ماند).

(() => {
  const printSection = (title) => print("\n────────────── " + title + " ──────────────");
  const show = (label, docs, fields = 3) => {
    print(`${label}  →  ${docs.length} سند`);
    for (const d of docs.slice(0, fields)) print("  · " + JSON.stringify(d).slice(0, 170));
  };

  const terms = db.terms.find().sort({ year: -1, season: -1 }).toArray();
  const current = terms.find((t) => t.status === "current");
  printSection("۱) خواندن پایه");
  print("نیمسال جاری: " + current.title + " (" + current.status + ")");
  show("همهٔ نیمسال‌ها (نزولی)", terms.map((t) => t._id), 8);

  // ──────────── ۲) find با فیلتر، پروجکشن، مرتب‌سازی و حد ────────────
  printSection("۲) find: فیلتر + پروجکشن + sort + limit");
  // ده دانشجوی برترِ شاغل به تحصیل بر پایهٔ معدل (ایندکس جزئی gpa_-1)
  const top = db.students.find(
    { status: "studying", gpa: { $gte: 18 } },
    { firstName: 1, lastName: 1, gpa: 1, "program.title": 1, "program.degree": 1, _id: 0 }
  ).sort({ gpa: -1 }).limit(10).toArray();
  show("ده دانشجوی ممتاز", top, 10);

  // ──────────── ۳) عملگرهای پرس‌وجو ────────────
  printSection("۳) عملگرها: $in ، $and ، regex ، بازهٔ تاریخ ، distinct");
  print("  دانشجویان رشتهٔ کامپیوتر یا برق: " + db.students.countDocuments({
    "program.title": { $in: ["مهندسی کامپیوتر", "مهندسی برق"] },
  }));
  print("  خانوادهٔ «کریمی/کریمی‌نژاد»: " + db.students.countDocuments({
    lastName: /کریمی|کریمی‌نژاد/,
  }));
  print("  دختران کارشناسی خوابگاهی ($and): " + db.students.countDocuments({
    $and: [{ gender: "female" }, { "program.degree": "bsc" }, { dormitory: { $exists: true } }],
  }));
  print("  نمره‌های میان‌ترم زیر ۱۰: " + db.enrollments.countDocuments({
    "grade.midterm": { $lt: 10 },
  }));
  print("  اساتیدی که بعد از ۱۳۸۵ استخدام شده‌اند: " + db.professors.countDocuments({
    hireDate: { $gte: ISODate("2006-03-21") },
  }));
  print("  شهرهای محل سکونت دانشجویان (distinct): " + db.students.distinct("origin.city").join("، "));

  // ──────────── ۴) findOne و جست‌وجوی دقیق ────────────
  printSection("۴) findOne و کارنامهٔ یک دانشجو");
  const st = db.students.findOne({ gpa: { $gte: 18.5 }, status: "studying" }, { studentNumber: 1, firstName: 1, lastName: 1, gpa: 1, "program.title": 1, entryYear: 1 });
  printjson(st);
  const termsOfSt = db.enrollments.aggregate([
    { $match: { studentId: st._id } },
    { $group: { _id: "$term", courses: { $sum: 1 }, status: { $push: "$status" } } },
    { $sort: { _id: 1 } },
  ]).toArray();
  print(`کارنامهٔ ${st.firstName} ${st.lastName} در ${termsOfSt.length} نیمسال:`);
  for (const t of termsOfSt) print(`  · ${t._id}: ${t.courses} درس، وضعیت‌ها: ${t.status.join(",")}`);

  // ──────────── ۵) جست‌وجوی متنی ساده (بدون $text — همین‌جا فقط regex) ────────────
  printSection("۵) جست‌وجو در عنوان درس‌ها");
  show("درس‌های شامل «آزمایشگاه»", db.courses.find({ title: /آزمایشگاه/ }, { code: 1, title: 1, credits: 1, _id: 0 }).limit(5).toArray(), 5);
  print("تعداد کل درس‌های آزمایشگاهی: " + db.courses.countDocuments({ title: /آزمایشگاه/ }));

  // ──────────── ۶) CRUD: درج، به‌روزرسانی، حذف ────────────
  printSection("۶) CRUD کامل (در پایان پاک‌سازی می‌شود)");
  const demoNo = "9919999999";
  // CREATE
  const created = db.students.insertOne({
    _id: ObjectId(),
    studentNumber: demoNo,
    nationalId: "9990009991",
    firstName: "آزمایشی",
    lastName: "پرس‌وجو",
    gender: "male",
    birthDate: ISODate("2004-06-15"),
    maritalStatus: "single",
    program: { _id: db.programs.findOne()._id, title: "مهندسی کامپیوتر", orientation: "نرم‌افزار", degree: "bsc" },
    entryYear: 1405, entryTerm: "1405-1", studyType: "day",
    status: "studying",
    advisorId: db.professors.findOne()._id,
    origin: { province: "گیلان", city: "رشت" },
    contact: {
      mobile: "09919999999", email: "demo.query@stu.chamran-rasht.ac.ir",
      address: { province: "گیلان", city: "رشت", detail: "رشت، لاکان، خیابان آزمایشی، پلاک ۱", postalCode: "9999999999" },
    },
    guardian: { name: "پدر آزمایشی", relation: "پدر", mobile: "09919999998" },
    createdAt: new Date(),
    totalUnitsTaken: 0, totalUnitsPassed: 0, currentTerm: 1,
  });
  print("insertOne → acknowledged: " + created.acknowledged + "، _id: " + created.insertedId);
  // READ
  const read = db.students.findOne({ studentNumber: demoNo }, { studentNumber: 1, firstName: 1, lastName: 1, _id: 0 });
  print("findOne → " + JSON.stringify(read));
  // UPDATE
  const upd = db.students.updateOne(
    { studentNumber: demoNo },
    { $set: { status: "probation", "contact.mobile": "09918888888" }, $inc: { totalUnitsTaken: 14, totalUnitsPassed: 12 } }
  );
  print(`updateOne → matched: ${upd.matchedCount}، modified: ${upd.modifiedCount}`);
  const after = db.students.findOne({ studentNumber: demoNo }, { status: 1, "contact.mobile": 1, totalUnitsTaken: 1, _id: 0 });
  print("بعد از به‌روزرسانی → " + JSON.stringify(after));
  // UPSERT
  const up = db.students.updateOne(
    { studentNumber: demoNo },
    { $set: { "origin.city": "بندر انزلی" } },
    { upsert: true }
  );
  print(`upsert (سند موجود بود، فقط به‌روز شد) → matched: ${up.matchedCount}، upserted: ${up.upsertedCount}`);
  // DELETE
  const del = db.students.deleteOne({ studentNumber: demoNo });
  print("deleteOne → deleted: " + del.deletedCount);
  print("تأیید پاک‌سازی: " + (db.students.countDocuments({ studentNumber: demoNo }) === 0 ? "✓" : "✗"));

  // ──────────── ۷) count و گروه‌بندی سبک ────────────
  printSection("۷) شمارش‌ها");
  print("کل دانشجویان: " + db.students.estimatedDocumentCount());
  print("به تفکیک وضعیت: " + JSON.stringify(db.students.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }, { $sort: { n: -1 } }]).toArray().map((x) => `${x._id}: ${x.n}`)));
  print("به تفکیک مقطع: " + JSON.stringify(db.students.aggregate([{ $group: { _id: "$program.degree", n: { $sum: 1 } } }]).toArray().map((x) => `${x._id}: ${x.n}`)));

  print("\n■ پایان پرس‌وجوهای پایه");
})();
