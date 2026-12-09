// schema/01_collections.js — ساخت کالکشن‌ها همراه با قواعد اعتبارسنجی ($jsonSchema)
// هر سند پیش از درج یا به‌روزرسانی با این قواعد سنجیده می‌شود؛ سند ناسازگار رد می‌شود.
// الگوهای پرتکرار: شناسه، رشته، تاریخ، عدد صحیح، مبلغ (Decimal128)، کد ملی، موبایل و ...
// کل فایل در یک تابع بسته شده تا بتوان آن را چند بار اجرا کرد.
(() => {
const ID = { bsonType: "objectId" };
const STR = { bsonType: "string", minLength: 1 };
const DATE = { bsonType: "date" };
const MONEY = { bsonType: "decimal", description: "مبلغ به تومان (Decimal128)" };
const INT = { bsonType: "int", minimum: 0 };
const NUM = { bsonType: "number", description: "عدد صحیح یا اعشاری" };
const STRS = { bsonType: "array", items: { bsonType: "string", minLength: 1 } };
const IDS = { bsonType: "array", items: ID };
const NID = { bsonType: "string", pattern: "^\\d{10}$", description: "کد ملی ۱۰ رقمی" };
const MOBILE = { bsonType: "string", pattern: "^09\\d{9}$" };
const PHONE = { bsonType: "string", pattern: "^0\\d{2,3}-\\d{8}$" };
const EXT = { bsonType: "string", pattern: "^\\d{3}$" };
const EMAIL = { bsonType: "string", pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$" };
const POSTAL = { bsonType: "string", pattern: "^\\d{10}$" };
const GENDER = { enum: ["male", "female"] };
const DEGREE = { enum: ["bsc", "msc", "phd"] };
const TERM_ID = { bsonType: "string", pattern: "^\\d{4}-[123]$", description: "کد نیمسال مانند 1405-1" };
const CLOCK = { bsonType: "string", pattern: "^([01]\\d|2[0-3]):[0-5]\\d$" };
const ADDRESS = {
  bsonType: "object",
  required: ["province", "city", "detail", "postalCode"],
  properties: { province: STR, city: STR, detail: STR, postalCode: POSTAL },
};
// ارجاع توسعه‌یافته: شناسه + چند فیلد پرکاربرد (الگوی Extended Reference)
const REF = (extra, required = []) => ({
  bsonType: "object",
  required: ["_id", ...required],
  properties: Object.assign({ _id: ID }, extra),
});
const ROOM = REF({ code: STR, building: REF({ name: STR }, ["name"]) }, ["code", "building"]);
const EXAM = {
  bsonType: "object",
  required: ["date", "start", "room"],
  properties: { date: DATE, start: CLOCK, room: ROOM },
};

// ساخت کالکشن با اعتبارسنج؛ قواعد $expr برای روابط میان فیلدها
function createCollection(name, schema, rules) {
  const validator = rules && rules.length ? { $and: [{ $jsonSchema: schema }].concat(rules) } : { $jsonSchema: schema };
  db.createCollection(name, { validator, validationLevel: "strict", validationAction: "error" });
}

// ──────────── تقویم آموزشی ────────────
createCollection("terms", {
  bsonType: "object",
  required: ["_id", "title", "academicYear", "year", "season", "startDate", "endDate", "enrollmentStart", "enrollmentEnd",
    "addDropDeadline", "midtermStart", "midtermEnd", "finalStart", "finalEnd", "gradeDeadline", "maxUnits",
    "tuitionPerUnit", "fees", "status"],
  properties: {
    _id: TERM_ID,
    title: STR,
    academicYear: { bsonType: "string", pattern: "^\\d{4}-\\d{4}$" },
    year: INT,
    season: { enum: [1, 2, 3] },
    startDate: DATE, endDate: DATE,
    enrollmentStart: DATE, enrollmentEnd: DATE, addDropDeadline: DATE,
    midtermStart: DATE, midtermEnd: DATE, finalStart: DATE, finalEnd: DATE, gradeDeadline: DATE,
    maxUnits: INT,
    tuitionPerUnit: {
      bsonType: "object", required: ["bscDay", "bscNight", "msc", "phd"],
      properties: { bscDay: MONEY, bscNight: MONEY, msc: MONEY, phd: MONEY },
    },
    fees: {
      bsonType: "object", required: ["dormitoryPerTerm", "insurancePerYear"],
      properties: { dormitoryPerTerm: MONEY, insurancePerYear: MONEY },
    },
    status: { enum: ["finished", "current", "upcoming"] },
  },
});

// ──────────── فضاها ────────────
createCollection("buildings", {
  bsonType: "object",
  required: ["_id", "code", "name", "type", "floors", "yearBuilt", "areaSqm", "location", "address"],
  properties: {
    _id: ID, code: STR, name: STR,
    type: { enum: ["administrative", "educational", "library", "sports"] },
    floors: INT, yearBuilt: INT, areaSqm: INT,
    location: {
      bsonType: "object", required: ["type", "coordinates"],
      properties: { type: { enum: ["Point"] }, coordinates: { bsonType: "array", minItems: 2, maxItems: 2, items: NUM } },
    },
    address: STR,
  },
});

createCollection("classrooms", {
  bsonType: "object",
  required: ["_id", "code", "building", "floor", "capacity", "type", "facilities"],
  properties: {
    _id: ID, code: STR,
    building: REF({ name: STR }, ["name"]),
    floor: INT, capacity: INT,
    type: { enum: ["class", "amphitheater", "lab", "workshop", "studio", "gym"] },
    facilities: STRS,
  },
});

createCollection("dormitories", {
  bsonType: "object",
  required: ["_id", "code", "name", "gender", "address", "phone", "postalCode", "yearBuilt", "capacity", "managerId", "rooms"],
  properties: {
    _id: ID, code: STR, name: STR, gender: GENDER, address: STR, phone: PHONE, postalCode: POSTAL,
    yearBuilt: INT, capacity: INT, managerId: ID,
    rooms: {
      bsonType: "array", minItems: 1,
      items: { bsonType: "object", required: ["roomNo", "floor", "capacity"], properties: { roomNo: STR, floor: INT, capacity: INT } },
    },
  },
});

// ──────────── ساختار آموزشی ────────────
createCollection("colleges", {
  bsonType: "object",
  required: ["_id", "code", "name", "buildingId", "deanId", "foundedYear", "phone", "email", "address"],
  properties: {
    _id: ID, code: STR, name: STR, buildingId: ID, deanId: ID, foundedYear: INT, phone: PHONE, email: EMAIL, address: STR,
  },
});

createCollection("departments", {
  bsonType: "object",
  required: ["_id", "code", "name", "collegeId", "headId", "foundedYear", "office", "phone", "email"],
  properties: {
    _id: ID, code: STR, name: STR, collegeId: ID, headId: ID, foundedYear: INT, office: STR, phone: PHONE, email: EMAIL,
  },
});

createCollection("programs", {
  bsonType: "object",
  required: ["_id", "code", "title", "degree", "degreeTitle", "departmentId", "totalUnits", "durationTerms", "annualCapacity", "foundedYear"],
  properties: {
    _id: ID, code: STR, title: STR, orientation: STR, degree: DEGREE, degreeTitle: STR, departmentId: ID,
    totalUnits: INT, durationTerms: INT, annualCapacity: INT, foundedYear: INT,
  },
});

createCollection("courses", {
  bsonType: "object",
  required: ["_id", "code", "title", "credits", "type", "level", "departmentId", "hours", "prerequisites"],
  properties: {
    _id: ID,
    code: { bsonType: "string", pattern: "^\\d{7}$", description: "کد ۷ رقمی: گروه + مقطع + شماره" },
    title: STR,
    credits: { bsonType: "int", minimum: 0, maximum: 6 },
    type: { enum: ["general", "basic", "required", "elective", "internship", "project"] },
    level: DEGREE,
    departmentId: ID,
    hours: { bsonType: "object", required: ["theory", "practical"], properties: { theory: INT, practical: INT } },
    prerequisites: IDS,
  },
});

// ──────────── افراد ────────────
createCollection("professors", {
  bsonType: "object",
  required: ["_id", "personnelNo", "firstName", "lastName", "nationalId", "gender", "birthDate", "degree", "rank",
    "employment", "departmentId", "specialization", "interests", "graduateSchool", "hireDate", "office", "phone",
    "extension", "mobile", "email", "salary", "status", "address"],
  properties: {
    _id: ID, personnelNo: { bsonType: "string", pattern: "^1\\d{5}$" },
    firstName: STR, lastName: STR, nationalId: NID, gender: GENDER, birthDate: DATE,
    degree: { enum: ["phd", "msc"] },
    rank: { enum: ["full", "assoc", "assist", "instructor"] },
    employment: { enum: ["tenure", "contract", "adjunct"] },
    departmentId: ID, specialization: STR, interests: STRS, graduateSchool: STR, hireDate: DATE,
    office: STR, phone: PHONE, extension: EXT, mobile: MOBILE, email: EMAIL, salary: MONEY,
    status: { enum: ["active", "sabbatical", "retired", "inactive"] },
    address: ADDRESS,
  },
});

createCollection("staff", {
  bsonType: "object",
  required: ["_id", "personnelNo", "firstName", "lastName", "nationalId", "gender", "birthDate", "education", "unit",
    "position", "employmentType", "hireDate", "salary", "phone", "extension", "mobile", "email", "status", "address"],
  properties: {
    _id: ID, personnelNo: { bsonType: "string", pattern: "^2\\d{5}$" },
    firstName: STR, lastName: STR, nationalId: NID, gender: GENDER, birthDate: DATE,
    education: { enum: ["diploma", "associate", "bachelor", "master", "phd"] },
    unit: STR, position: STR,
    employmentType: { enum: ["official", "contractual", "hourly"] },
    hireDate: DATE, salary: MONEY, phone: PHONE, extension: EXT, mobile: MOBILE, email: EMAIL,
    status: { enum: ["active", "retired"] },
    address: ADDRESS,
  },
});

createCollection("students", {
  bsonType: "object",
  required: ["_id", "studentNumber", "nationalId", "firstName", "lastName", "gender", "birthDate", "maritalStatus",
    "program", "entryYear", "entryTerm", "studyType", "status", "advisorId", "origin", "contact", "guardian",
    "createdAt", "totalUnitsTaken", "totalUnitsPassed", "currentTerm"],
  properties: {
    _id: ID,
    studentNumber: { bsonType: "string", pattern: "^\\d{10}$", description: "سال ورود + مقطع + شمارهٔ مسلسل" },
    nationalId: NID, firstName: STR, lastName: STR, gender: GENDER, birthDate: DATE,
    maritalStatus: { enum: ["single", "married"] },
    program: REF({ title: STR, orientation: STR, degree: DEGREE }, ["title", "degree"]),
    entryYear: INT, entryTerm: TERM_ID,
    studyType: { enum: ["day", "night"] },
    status: { enum: ["studying", "probation", "graduated", "withdrawn"] },
    advisorId: ID,
    dormitory: REF({ name: STR, roomNo: STR }, ["name", "roomNo"]),
    origin: { bsonType: "object", required: ["province", "city"], properties: { province: STR, city: STR } },
    contact: {
      bsonType: "object", required: ["mobile", "email", "address"],
      properties: { mobile: MOBILE, email: EMAIL, address: ADDRESS },
    },
    guardian: {
      bsonType: "object", required: ["name", "relation", "mobile"],
      properties: { name: STR, relation: { enum: ["پدر", "مادر", "برادر", "خواهر", "عمو", "همسر"] }, mobile: MOBILE },
    },
    priorDegree: {
      bsonType: "object", required: ["degree", "field", "university", "gpa"],
      properties: { degree: { enum: ["bsc", "msc"] }, field: STR, university: STR, gpa: { bsonType: "number", minimum: 0, maximum: 20 } },
    },
    createdAt: DATE,
    gpa: { bsonType: "number", minimum: 0, maximum: 20 },
    totalUnitsTaken: INT, totalUnitsPassed: INT, currentTerm: INT,
    thesis: {
      bsonType: "object", required: ["title", "supervisorId", "startDate", "status"],
      properties: {
        title: STR, supervisorId: ID, startDate: DATE,
        status: { enum: ["in_progress", "defended"] }, defenseDate: DATE,
        grade: { bsonType: "number", minimum: 0, maximum: 20 },
      },
    },
    withdrawnAt: DATE, graduatedAt: DATE,
  },
});

// ──────────── ارائهٔ درس، ثبت‌نام و نمره ────────────
createCollection("offerings", {
  bsonType: "object",
  required: ["_id", "term", "course", "section", "departmentId", "instructor", "capacity", "enrolled", "schedule"],
  properties: {
    _id: ID, term: TERM_ID,
    course: REF({ code: STR, title: STR, credits: INT }, ["code", "title", "credits"]),
    section: { bsonType: "int", minimum: 1 },
    departmentId: ID,
    instructor: REF({ firstName: STR, lastName: STR, rank: STR }, ["firstName", "lastName", "rank"]),
    capacity: { bsonType: "int", minimum: 1 },
    enrolled: INT,
    schedule: {
      bsonType: "array",
      items: {
        bsonType: "object", required: ["day", "start", "end", "room"],
        properties: { day: { bsonType: "int", minimum: 0, maximum: 6 }, start: CLOCK, end: CLOCK, room: ROOM },
      },
    },
    midtermExam: EXAM,
    finalExam: EXAM,
  },
}, [{ $expr: { $lte: ["$enrolled", "$capacity"] } }]); // ظرفیت هرگز سرریز نمی‌شود

createCollection("enrollments", {
  bsonType: "object",
  required: ["_id", "studentId", "offeringId", "term", "status", "registeredAt"],
  properties: {
    _id: ID, studentId: ID, offeringId: ID, term: TERM_ID,
    status: { enum: ["in_progress", "completed", "dropped", "withdrawn"] },
    registeredAt: DATE, droppedAt: DATE,
    grade: {
      bsonType: "object", required: ["midterm"],
      properties: {
        midterm: { bsonType: "number", minimum: 0, maximum: 20 },
        classwork: { bsonType: "number", minimum: 0, maximum: 20 },
        final: { bsonType: "number", minimum: 0, maximum: 20 },
        total: { bsonType: "number", minimum: 0, maximum: 20 },
        passed: { bsonType: "bool" },
      },
    },
  },
}, [
  // حذفِ درس باید تاریخ داشته باشد و نمرهٔ نهایی فقط برای درس گذرانده‌شده ثبت می‌شود
  { $expr: { $or: [{ $ne: ["$status", "dropped"] }, { $ne: [{ $type: "$droppedAt" }, "missing"] }] } },
  { $expr: { $or: [{ $eq: ["$status", "completed"] }, { $eq: [{ $type: "$grade.total" }, "missing"] }] } },
]);

// ──────────── امور مالی ────────────
createCollection("invoices", {
  bsonType: "object",
  required: ["_id", "invoiceNo", "studentId", "term", "items", "totalAmount", "issueDate", "dueDate", "status"],
  properties: {
    _id: ID,
    invoiceNo: { bsonType: "string", pattern: "^INV-\\d{5}-\\d{5}$" },
    studentId: ID, term: TERM_ID,
    items: {
      bsonType: "array", minItems: 1,
      items: {
        bsonType: "object", required: ["type", "title", "amount"],
        properties: { type: { enum: ["tuition", "dormitory", "insurance"] }, title: STR, amount: MONEY },
      },
    },
    totalAmount: MONEY, issueDate: DATE, dueDate: DATE,
    status: { enum: ["paid", "unpaid"] },
    payment: {
      bsonType: "object", required: ["method", "paidAt", "receiptNo"],
      properties: {
        method: { enum: ["gateway", "card", "cash"] },
        paidAt: DATE, bank: STR,
        receiptNo: { bsonType: "string", pattern: "^\\d{13}$" },
        trackingCode: { bsonType: "string", pattern: "^\\d{10}$" },
      },
    },
  },
}, [{ $expr: { $or: [{ $ne: ["$status", "paid"] }, { $ne: [{ $type: "$payment" }, "missing"] }] } }]); // پرداخت‌شده ⇒ اطلاعات پرداخت

// ──────────── کتابخانه ────────────
createCollection("books", {
  bsonType: "object",
  required: ["_id", "code", "isbn", "title", "author", "publisher", "publishYear", "pages", "copies", "language",
    "subjects", "dewey", "shelf", "addedAt"],
  properties: {
    _id: ID,
    code: { bsonType: "string", pattern: "^\\d{4}$" },
    isbn: { bsonType: "string", pattern: "^\\d{13}$" },
    title: STR, author: STR, translator: STR, publisher: STR,
    publishYear: INT, pages: INT, copies: { bsonType: "int", minimum: 1 },
    language: { enum: ["fa", "en"] },
    subjects: STRS, dewey: STR, shelf: STR, addedAt: DATE,
  },
});

createCollection("loans", {
  bsonType: "object",
  required: ["_id", "book", "memberType", "member", "borrowedAt", "dueAt", "renewals", "status", "fine", "finePaid"],
  properties: {
    _id: ID,
    book: REF({ code: STR, title: STR }, ["code", "title"]),
    memberType: { enum: ["student", "professor", "staff"] },
    member: REF({ name: STR }, ["name"]),
    borrowedAt: DATE, dueAt: DATE, returnedAt: DATE,
    renewals: INT,
    status: { enum: ["returned", "on_loan", "overdue"] },
    fine: MONEY, finePaid: { bsonType: "bool" },
  },
}, [{ $expr: { $or: [{ $ne: ["$status", "returned"] }, { $gte: ["$returnedAt", "$borrowedAt"] }] } }]); // برگشت‌شده ⇒ تاریخ برگشت

print(`✓ ${db.getCollectionNames().length} کالکشن با اعتبارسنج ساخته شد`);
})();
