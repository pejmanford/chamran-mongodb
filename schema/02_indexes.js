// schema/02_indexes.js — ایندکس‌ها
//  U  = یکتا (جلوی دادهٔ تکراری را می‌گیرد)
//  T  = متنی (جست‌وجوی واژه‌ای در متن فارسی با default_language: "none")
//  P  = جزئی (فقط زیرمجموعه‌ای از اسناد ایندکس می‌شود تا حجم ایندکس کم بماند)
//  2d = جغرافیایی (پرس‌وجوهای مکانی روی مختصات ساختمان‌ها)

(() => {
const made = [];
function index(collection, keys, options = {}) {
  made.push(`${collection}.${db.getCollection(collection).createIndex(keys, options)}`);
}
const UNIQUE = { unique: true };
const TEXT = { default_language: "none" }; // برای زبان فارسی ریشه‌یابی وجود ندارد؛ واژه‌ها همان‌طور که هستند ایندکس می‌شوند

// تقویم و فضاها
index("terms", { status: 1 });
index("buildings", { code: 1 }, UNIQUE);
index("buildings", { location: "2dsphere" });
index("classrooms", { code: 1 }, UNIQUE);
index("classrooms", { "building._id": 1 });
index("classrooms", { type: 1, capacity: 1 });
index("dormitories", { code: 1 }, UNIQUE);

// ساختار آموزشی
index("colleges", { code: 1 }, UNIQUE);
index("departments", { code: 1 }, UNIQUE);
index("departments", { collegeId: 1 });
index("programs", { code: 1 }, UNIQUE);
index("programs", { departmentId: 1, degree: 1 });

// درس‌ها
index("courses", { code: 1 }, UNIQUE);
index("courses", { departmentId: 1, level: 1 });
index("courses", { prerequisites: 1 }); // چندکلیدی: «کدام درس‌ها این درس را پیش‌نیاز دارند؟»
index("courses", { title: "text" }, TEXT);

// اساتید و کارکنان
index("professors", { personnelNo: 1 }, UNIQUE);
index("professors", { nationalId: 1 }, UNIQUE);
index("professors", { email: 1 }, UNIQUE);
index("professors", { departmentId: 1, rank: 1 });
index("professors", { firstName: "text", lastName: "text", specialization: "text", interests: "text" }, TEXT);
index("staff", { personnelNo: 1 }, UNIQUE);
index("staff", { nationalId: 1 }, UNIQUE);
index("staff", { email: 1 }, UNIQUE);
index("staff", { unit: 1 });

// دانشجویان
index("students", { studentNumber: 1 }, UNIQUE);
index("students", { nationalId: 1 }, UNIQUE);
index("students", { "contact.email": 1 }, UNIQUE);
index("students", { "program._id": 1, entryYear: 1 });
index("students", { "program.degree": 1, status: 1 });
index("students", { advisorId: 1 });
index("students", { "dormitory._id": 1, "dormitory.roomNo": 1 });
index("students", { lastName: 1, firstName: 1 });
index("students", { firstName: "text", lastName: "text" }, TEXT);
index("students", { gpa: -1 }, { partialFilterExpression: { status: "studying" } }); // رتبه‌بندی دانشجویان شاغل به تحصیل

// گروه‌های درسی
index("offerings", { term: 1, "course._id": 1, section: 1 }, UNIQUE);
index("offerings", { term: 1, "instructor._id": 1 });
index("offerings", { term: 1, departmentId: 1 });
index("offerings", { "schedule.room._id": 1, term: 1 });
index("offerings", { "finalExam.date": 1 });

// ثبت‌نام‌ها (کارنامه)
index("enrollments", { studentId: 1, offeringId: 1 }, UNIQUE); // هر دانشجو فقط یک‌بار در هر گروه
index("enrollments", { offeringId: 1, status: 1 });
index("enrollments", { studentId: 1, term: 1 });
index("enrollments", { term: 1, "grade.total": -1 }, { partialFilterExpression: { "grade.total": { $gte: 17 } } }); // نمره‌های ممتاز

// امور مالی
index("invoices", { invoiceNo: 1 }, UNIQUE);
index("invoices", { studentId: 1, term: 1 });
index("invoices", { term: 1, status: 1 });
index("invoices", { dueDate: 1 }, { partialFilterExpression: { status: "unpaid" } }); // فقط مطالبات معوق
index("invoices", { "payment.receiptNo": 1 }, { unique: true, partialFilterExpression: { "payment.receiptNo": { $type: "string" } } });

// کتابخانه
index("books", { code: 1 }, UNIQUE);
index("books", { isbn: 1 }, UNIQUE);
// فیلد language در اسناد کتاب با «زبان» ایندکس متنی MongoDB اشتباه گرفته می‌شود؛
// language_override به فیلدی ناموجود اشاره می‌کند تا هیچ سندی زبان را بازنویسی نکند
index("books", { title: "text", author: "text", subjects: "text" }, Object.assign({ weights: { title: 6, subjects: 3, author: 2 }, language_override: "__none__" }, TEXT));
index("books", { subjects: 1 });
index("loans", { "book._id": 1, status: 1 });
index("loans", { "member._id": 1, borrowedAt: -1 });
index("loans", { dueAt: 1 }, { partialFilterExpression: { returnedAt: { $type: "null" } } }); // امانت‌های باز (بدون تاریخ برگشت)

print(`✓ ${made.length} ایندکس ساخته شد`);
})();
