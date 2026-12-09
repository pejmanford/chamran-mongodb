// queries/02_aggregations.js — گزارش‌های تجمیعی (Aggregation Pipeline)
//
//   cd chamran-university-db
//   mongosh "mongodb://127.0.0.1:27017/chamran_university" --file queries/02_aggregations.js
//
// هر بخش یک گزارش واقعی از دانشگاه است؛ نتیجهٔ هر گزارش در چند سطر چاپ می‌شود.

(() => {
  const current = db.terms.findOne({ status: "current" });
  const bar = (title) => print("\n────────────── " + title + " ──────────────");
  const row = (l, v) => print("  " + l.padEnd(46, " ") + " " + v);
  const table = (rows, label = (x) => x._id, value = (x) => x.n) => {
    for (const x of rows.slice(0, 12)) row(String(label(x)).slice(0, 44), String(value(x)));
    if (rows.length > 12) print("  ... و " + (rows.length - 12) + " سطر دیگر");
  };
  const toman = (dec) => {
    const n = Number(dec);
    return n >= 1e9 ? (n / 1e9).toFixed(1) + " میلیارد تومان" : (n / 1e6).toFixed(1) + " میلیون تومان";
  };

  // ──────────── ۱) جمعیت دانشجویی به تفکیک رشته ────────────
  bar("۱) تعداد دانشجویان هر رشته (خوانش مستقیم از فیلد embedded)");
  table(db.students.aggregate([
    { $group: { _id: "$program.title", n: { $sum: 1 } } },
    { $sort: { n: -1 } },
  ]).toArray());

  // ──────────── ۲) معدل میانگین به تفکیک مقطع و سال ورود ────────────
  bar("۲) معدل میانگین به تفکیک مقطع و سال ورود");
  table(db.students.aggregate([
    { $match: { gpa: { $exists: true }, status: { $ne: "withdrawn" } } },
    { $group: { _id: { degree: "$program.degree", entry: "$entryYear" }, avg: { $avg: "$gpa" }, n: { $sum: 1 } } },
    { $sort: { "_id.degree": 1, "_id.entry": 1 } },
  ]).toArray(), (x) => `${x._id.degree} ورودی ${x._id.entry}`, (x) => `${x.avg.toFixed(2)} (${x.n} نفر)`);

  // ──────────── ۳) پرطرفدارترین درس‌های نیمسال جاری (جمع همهٔ گروه‌ها) ────────────
  bar("۳) پرطرفدارترین درس‌های «" + current.title + "»");
  table(db.offerings.aggregate([
    { $match: { term: current._id } },
    { $group: { _id: "$course.title", demand: { $sum: "$enrolled" }, seats: { $sum: "$capacity" }, sections: { $sum: 1 } } },
    { $sort: { demand: -1 } },
    { $limit: 10 },
    { $project: { demand: 1, seats: 1, sections: 1, fill: { $round: [{ $multiply: [{ $divide: ["$demand", "$seats"] }, 100] }, 0] } } },
  ]).toArray(), (x) => x._id.slice(0, 40), (x) => `${x.demand}/${x.seats} نفر در ${x.sections} گروه (${x.fill}٪)`);

  // ──────────── ۴) کارنامهٔ جمعی: نمرهٔ میانگین و درصد قبولی هر درس ────────────
  bar("۴) میانگین نمره و درصد قبولی هر درس (با $lookup و $unwind)");
  table(db.enrollments.aggregate([
    { $match: { status: "completed", "grade.total": { $exists: true } } },
    { $lookup: { from: "offerings", localField: "offeringId", foreignField: "_id", as: "off" } },
    { $unwind: "$off" },
    { $group: {
      _id: "$off.course.title",
      avg: { $avg: "$grade.total" },
      n: { $sum: 1 },
      passed: { $sum: { $cond: ["$grade.passed", 1, 0] } },
      min: { $min: "$grade.total" },
      max: { $max: "$grade.total" },
    } },
    { $addFields: { passRate: { $round: [{ $multiply: [{ $divide: ["$passed", "$n"] }, 100] }, 0] } } },
    { $match: { n: { $gte: 30 } } }, // فقط درس‌های پرحجم
    { $sort: { avg: 1 } },
  ]).toArray(), (x) => x._id.slice(0, 40), (x) => `میانگین ${x.avg.toFixed(2)}، قبولی ${x.passRate}٪ (${x.n} نمره)`);

  // ──────────── ۵) رتبه‌بندی اساتید بر پایهٔ میانگین نمرهٔ دانشجویان ────────────
  bar("۵) میانگین نمرهٔ دانشجویان هر استاد (نیمسال‌های تمام‌شده)");
  table(db.enrollments.aggregate([
    { $match: { status: "completed", "grade.total": { $exists: true } } },
    { $lookup: { from: "offerings", localField: "offeringId", foreignField: "_id", as: "off" } },
    { $unwind: "$off" },
    { $group: { _id: "$off.instructor._id", name: { $first: { $concat: ["$off.instructor.firstName", " ", "$off.instructor.lastName"] } }, avg: { $avg: "$grade.total" }, n: { $sum: 1 } } },
    { $match: { n: { $gte: 60 } } },
    { $sort: { avg: -1 } },
    { $limit: 10 },
  ]).toArray(), (x) => x.name, (x) => `${x.avg.toFixed(2)} (${x.n} نمره)`);

  // ──────────── ۶) گزارش مالی: وصولی به تفکیک نیمسال و روش پرداخت ────────────
  bar("۶) گزارش مالی — مبلغ صورتحساب‌ها و وصولی هر نیمسال (Decimal128)");
  table(db.invoices.aggregate([
    { $group: { _id: "$term", billed: { $sum: "$totalAmount" }, n: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]).toArray(), (x) => "نیمسال " + x._id, (x) => toman(x.billed) + ` (${x.n} صورتحساب)`);
  table(db.invoices.aggregate([
    { $match: { status: "paid" } },
    { $group: { _id: "$payment.method", collected: { $sum: "$totalAmount" }, n: { $sum: 1 } } },
    { $sort: { collected: -1 } },
  ]).toArray(), (x) => "پرداخت با " + x._id, (x) => toman(x.collected));

  // ──────────── ۷) مطالبات معوق: فقط اسناد پرداخت‌نشده (ایندکس جزئی) ────────────
  bar("۷) مطالبات معوق به تفکیک نیمسال");
  table(db.invoices.aggregate([
    { $match: { status: "unpaid" } },
    { $group: { _id: "$term", amount: { $sum: "$totalAmount" }, n: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]).toArray(), (x) => "نیمسال " + x._id, (x) => toman(x.amount) + ` (${x.n} سند)`);

  // ──────────── ۸) پراکنش جغرافیایی دانشجویان ────────────
  bar("۸) زادگاه و محل سکونت دانشجویان");
  table(db.students.aggregate([
    { $group: { _id: { province: "$origin.province", city: "$origin.city" }, n: { $sum: 1 } } },
    { $sort: { n: -1 } },
    { $limit: 10 },
  ]).toArray(), (x) => `${x._id.province} / ${x._id.city}`, (x) => x.n + " نفر");
  print("  خوابگاهی‌ها: " + db.students.countDocuments({ dormitory: { $exists: true } }) + " نفر؛ به تفکیک خوابگاه:");
  table(db.students.aggregate([
    { $match: { dormitory: { $exists: true } } },
    { $group: { _id: { name: "$dormitory.name", roomNo: "$dormitory.roomNo" }, n: { $sum: 1 } } },
    { $group: { _id: "$_id.name", rooms: { $sum: 1 }, students: { $sum: "$n" } } },
  ]).toArray(), (x) => x._id, (x) => `${x.students} دانشجو در ${x.rooms} اتاق`);

  // ──────────── ۹) تخصیص واقعی تخت‌ها: $lookup با pipeline و $expr ────────────
  bar("۹) اشغال اتاق‌های خوابگاه (join روی نام خوابگاه + شمارهٔ اتاق)");
  table(db.dormitories.aggregate([
    { $unwind: "$rooms" },
    { $lookup: {
      from: "students",
      let: { dorm: "$name", room: "$rooms.roomNo" },
      pipeline: [
        { $match: { $expr: { $and: [{ $eq: ["$dormitory.name", "$$dorm"] }, { $eq: ["$dormitory.roomNo", "$$room"] }] } } },
        { $count: "n" },
      ],
      as: "occ",
    } },
    { $addFields: {
      occupied: { $ifNull: [{ $first: "$occ.n" }, 0] },
      full: { $gte: [{ $ifNull: [{ $first: "$occ.n" }, 0] }, "$rooms.capacity"] },
    } },
    { $group: { _id: "$name", rooms: { $sum: 1 }, fullRooms: { $sum: { $cond: ["$full", 1, 0] } }, occupied: { $sum: "$occupied" }, capacity: { $sum: "$rooms.capacity" } } },
    { $sort: { _id: 1 } },
  ]).toArray(), (x) => x._id, (x) => `${x.occupied}/${x.capacity} تخت پر (${x.fullRooms} اتاق کامل از ${x.rooms})`);

  // ──────────── ۱۰) داشبورد $facet: همهٔ آمارها در یک پرس‌وجو ────────────
  bar("۱۰) داشبورد با $facet (یک پرس‌وجو، چند گزارش هم‌زمان)");
  const dash = db.students.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: "$status", n: { $sum: 1 } } }, { $sort: { n: -1 } }],
        byGender: [{ $group: { _id: "$gender", n: { $sum: 1 } } }],
        byDegree: [{ $group: { _id: "$program.degree", n: { $sum: 1 } } }, { $sort: { n: -1 } }],
        gpaStats: [
          { $match: { gpa: { $exists: true } } },
          { $group: { _id: null, avg: { $avg: "$gpa" }, min: { $min: "$gpa" }, max: { $max: "$gpa" }, n: { $sum: 1 } } },
        ],
        dormShare: [
          { $group: { _id: { hasDorm: { $ne: [{ $type: "$dormitory" }, "missing"] } }, n: { $sum: 1 } } },
        ],
      },
    },
  ]).toArray()[0];
  printjson(dash);

  // ──────────── ۱۱) محبوب‌ترین کتاب‌ها ────────────
  bar("۱۱) پرامانت‌ترین کتاب‌های کتابخانه");
  table(db.loans.aggregate([
    { $group: { _id: "$book.title", n: { $sum: 1 }, fines: { $sum: "$fine" } } },
    { $sort: { n: -1 } },
    { $limit: 8 },
  ]).toArray(), (x) => x._id.slice(0, 40), (x) => `${x.n} بار امانت، جریمه: ${toman(x.fines)}`);

  // ──────────── ۱۲) گزارش آزمون‌ها: پراکندگی امتحان‌های پایان‌ترم در هر روز ────────────
  bar("۱۲) برنامهٔ امتحان‌های «" + current.title + "» به تفکیک روز");
  table(db.offerings.aggregate([
    { $match: { term: current._id, finalExam: { $exists: true } } },
    { $group: { _id: { date: "$finalExam.date", start: "$finalExam.start" }, n: { $sum: 1 }, seats: { $sum: "$enrolled" } } },
    { $sort: { "_id.date": 1, "_id.start": 1 } },
  ]).toArray(), (x) => `${x._id.date.toISOString().slice(0, 10)} ساعت ${x._id.start}`, (x) => `${x.n} امتحان، ${x.seats} دانشجو`);

  print("\n■ پایان گزارش‌های تجمیعی");
})();
