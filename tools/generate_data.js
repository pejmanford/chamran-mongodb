#!/usr/bin/env node
/**
 * مولّد دادهٔ نمونهٔ دیتابیس «دانشگاه چمران رشت»
 *
 *   node tools/generate_data.js [--seed 1405] [--scale 1]
 *
 * خروجی: فایل‌های data/*.js (فراخوانی insertMany برای mongosh)
 *
 * شبیه‌سازی از نیمسال ۱۴۰۳-۱ تا نیمسال جاری ۱۴۰۵-۱ انجام می‌شود: برنامه‌ریزی درس با کنترل
 * پیش‌نیاز و بار درسی، تشکیل گروه‌های درسی با کنترل تداخل استاد و کلاس، ثبت‌نام با کنترل
 * ظرفیت و تداخل ساعت، ثبت نمره، صدور صورتحساب، تخصیص خوابگاه و امانت کتابخانه.
 * همهٔ افراد، کدها و رویدادها ساختگی‌اند.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const D = require("./definitions");
const U = require("./util");

// ──────────── خط فرمان و ثابت‌ها ────────────
const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf("--" + name);
  return i >= 0 && argv[i + 1] ? Number(argv[i + 1]) : def;
};
const SEED = opt("seed", 1405);
const SCALE = opt("scale", 1);
const r = new U.R(SEED);

const OUT_DIR = path.join(__dirname, "..", "data");
const DOMAIN = "chamran-rasht.ac.ir";
const TODAY = U.jalToDate(1405, 9, 18); // «امروزِ» داده‌ها: ۱۸ آذر ۱۴۰۵
const COHORTS = [1403, 1404, 1405]; // سال‌های ورودِ دانشجویان
const DEGREE = {
  bsc: { n: 1, fa: "کارشناسی", pass: 10 },
  msc: { n: 2, fa: "کارشناسی ارشد", pass: 12 },
  phd: { n: 3, fa: "دکتری تخصصی", pass: 14 },
};
const TYPE = { g: "general", b: "basic", r: "required", e: "elective", i: "internship", p: "project" };
const STARTS = ["08:00", "09:30", "11:00", "13:00", "14:30", "16:00"];
const BANKS = ["بانک ملت", "بانک تجارت", "بانک کشاورزی", "بانک سپه", "بانک پارسیان", "بانک پاسارگاد", "بانک رفاه", "بانک مسکن", "پست بانک ایران", "بانک توسعه تعاون", "بانک سینا"];
const GILAN_CITIES = ["رشت", "رشت", "رشت", "رشت", "لاهیجان", "بندر انزلی", "آستانه اشرفیه", "فومن", "شفت", "لنگرود", "رودسر", "صومعه‌سرا", "رودبار"];
// شهرهایی که رفت‌وآمد روزانه از آن‌ها به رشت ممکن است؛ بقیهٔ دانشجویان غیررشتی در خوابگاه یا مسکن استیجاری زندگی می‌کنند
const NEARBY = new Set(["لاهیجان", "بندر انزلی", "لنگرود", "آستانه اشرفیه", "رودسر", "صومعه‌سرا", "فومن", "شفت", "رضوانشهر", "سیاهکل", "املش", "چابکسر", "خشکبیجار", "کلاچای", "تنکابن", "رامسر", "چالوس", "نوشهر", "خلخال"]);
// نام‌های نسل قدیم‌تر برای والدین و بستگان
const OLDER_MEN = ["محمد", "علی", "حسین", "رضا", "مهدی", "اکبر", "منصور", "بهمن", "ایرج", "خسرو", "ناصر", "محمدعلی", "بهروز", "جعفر", "غلامرضا", "عبدالله", "پرویز", "کامران", "رحیم", "حیدر", "محمود", "فریدون", "اسماعیل", "یعقوب"];
const OLDER_WOMEN = ["زهرا", "مریم", "فاطمه", "پروین", "شهلا", "فرحناز", "هما", "مهین", "راحله", "معصومه", "خاطره", "فاطمه‌زهرا", "زینب", "مهری", "بتول", "خدیجه", "طاهره", "فریده", "حوریه", "نرگس", "سمیه", "اسرا", "فریبا", "سمیرا", "الهام"];
const ROOM_TYPES = { class: ["class", "amphitheater"], lab: ["lab"], workshop: ["workshop"], gym: ["gym"], studio: ["studio"] };
// رده‌بندی ده‌دهی کتابخانه برای موضوع نخست هر کتاب
const DDC = {
  "برنامه‌نویسی": "005.1", "ساختمان داده": "005.73", "پایگاه داده": "005.75", "نرم‌افزار": "005.3", "شبکه": "004.6",
  "هوش مصنوعی": "006.3", "معماری کامپیوتر": "004.2", "الگوریتم": "005.1", "امنیت": "005.8", "ریاضیات": "510",
  "جبر": "512", "فیزیک": "530", "شیمی": "540", "زیست‌شناسی": "570", "کشاورزی": "630", "برنج": "633.18", "خاک": "631.4",
  "جنگل": "634.9", "شیلات": "639.2", "آبزی‌پروری": "639.3", "روان‌شناسی": "150", "مدیریت": "650", "بازاریابی": "658.8",
  "حسابداری": "657", "حسابرسی": "657.45", "کارآفرینی": "658.11", "ادبیات فارسی": "891.55", "عرفان": "297.4",
  "زبان‌شناسی": "410", "قرآن": "297.122", "تاریخ": "909", "معماری": "720", "شهرسازی": "711", "پرستاری": "610.73",
  "ورزش": "613.7", "تغذیه": "613.2", "زبان انگلیسی": "428", "آموزش زبان": "418.007",
};
const TEMPLATES = [
  "کاربرد {M} در {T}",
  "ارزیابی عملکرد {M} در {T}",
  "بهبود {T} با استفاده از {M}",
  "تحلیل {T} بر پایهٔ {M}",
  "مدل‌سازی {T} به کمک {M}",
  "ارائهٔ رویکرد مبتنی بر {M} برای {T}",
];

// ──────────── ابزارهای عمومی ────────────
const key = (x) => x.hex;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const round2 = (x) => Math.round(x * 100) / 100;
const round4 = (x) => Math.round(x * 4) / 4;
const minutes = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const clash = (a, b) => a.day === b.day && a.start < b.end && b.start < a.end;
const between = (a, b) => new Date(a.getTime() + r.f() * (b.getTime() - a.getTime()));
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
const FA = "۰۱۲۳۴۵۶۷۸۹";
const faDigits = (s) => String(s).replace(/\d/g, (d) => FA[Number(d)]);
const DAY = 86400000;

// روزهای کاری (به‌جز جمعه) در یک بازه
function workDays(a, b) {
  const out = [];
  for (let d = a; d <= b; d = U.addDays(d, 1)) if (U.iranDay(d) !== 6) out.push(d);
  return out;
}

// شناسهٔ یکتا: ObjectId با مهر زمانی ثابت و شمارندهٔ افزایشی
let oidSeq = 0x4d2a11;
const OID_RAND = Buffer.from([0x71, 0x0c, 0x5e, 0x3b, 0xa2]);
const OID_TS = Math.floor(U.jalToDate(1403, 6, 25).getTime() / 1000);
function oid() {
  const b = Buffer.alloc(12);
  b.writeUInt32BE(OID_TS, 0);
  OID_RAND.copy(b, 4);
  oidSeq = (oidSeq + 1) & 0xffffff;
  b.writeUIntBE(oidSeq, 9, 3);
  return new U.Id(b.toString("hex"));
}

// مقادیر یکتا: کد ملی، ایمیل، نام کامل
const usedNid = new Set();
const usedEmail = new Set();
const usedName = new Set();
function newNid() {
  let n;
  do n = U.makeNid(r); while (usedNid.has(n));
  usedNid.add(n);
  return n;
}
function newEmail(local, domain = DOMAIN) {
  let email = `${local}@${domain}`;
  let i = 2;
  while (usedEmail.has(email)) email = `${local}${i++}@${domain}`;
  usedEmail.add(email);
  return email;
}
const MALE = D.MALE_NAMES.map((s) => s.split("|"));
const FEMALE = D.FEMALE_NAMES.map((s) => s.split("|"));
const SURNAMES = D.SURNAMES.map((s) => s.split("|"));
function fullName(gender) {
  const f = r.pick(gender === "female" ? FEMALE : MALE);
  const s = r.pick(SURNAMES);
  return { first: f[0], last: s[0], latin: `${f[1]}.${s[1]}` };
}
function personName(gender) {
  for (let i = 0; i < 40; i++) {
    const n = fullName(gender);
    if (!usedName.has(n.first + " " + n.last)) {
      usedName.add(n.first + " " + n.last);
      return n;
    }
  }
  return fullName(gender);
}
let personnelSeq = 1200;
function newPersonnelNo(prefix) {
  personnelSeq += r.int(1, 9);
  return prefix + String(personnelSeq).padStart(5, "0");
}
function addressOf(gender, origin) {
  const [province, city] = origin;
  const place = city === "رشت" ? `رشت، ${r.pick(D.RASHT_PLACES)}` : city;
  return { province, city, detail: `${place}، ${r.pick(D.STREETS)}، ${r.pick(D.ALLEYS)}، پلاک ${faDigits(r.int(1, 140))}`, postalCode: U.postalCodeGen(r) };
}
// حذف فیلدهای موقتِ شبیه‌سازی (کلیدهایی که با _ شروع می‌شوند به‌جز _id)
function clean(v) {
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === "object" && !(v instanceof U.Id) && !(v instanceof U.Dec) && !(v instanceof Date)) {
    const o = {};
    for (const [k, x] of Object.entries(v)) if (x !== undefined && (k === "_id" || !k.startsWith("_"))) o[k] = clean(x);
    return o;
  }
  return v;
}

// ──────────── ۱) نیمسال‌های تحصیلی ────────────
const terms = D.TERMS.map((t, index) => {
  const y = t.year;
  const s = t.season;
  let d;
  if (s === 1) {
    d = {
      title: `نیمسال اول ${y}-${y + 1}`,
      startDate: U.jalToDate(y, 7, 1), endDate: U.jalToDate(y, 9, 30),
      enrollmentStart: U.jalToDate(y, 6, 10), enrollmentEnd: U.jalToDate(y, 6, 20), addDropDeadline: U.jalToDate(y, 7, 10),
      midtermStart: U.jalToDate(y, 8, 2), midtermEnd: U.jalToDate(y, 8, 10),
      finalStart: U.jalToDate(y, 10, 3), finalEnd: U.jalToDate(y, 10, 17), gradeDeadline: U.jalToDate(y + 1, 11, 5),
      maxUnits: 24,
    };
  } else if (s === 2) {
    d = {
      title: `نیمسال دوم ${y}-${y + 1}`,
      startDate: U.jalToDate(y, 11, 1), endDate: U.jalToDate(y + 1, 3, 31),
      enrollmentStart: U.jalToDate(y, 10, 20), enrollmentEnd: U.jalToDate(y, 10, 30), addDropDeadline: U.jalToDate(y, 11, 10),
      midtermStart: U.jalToDate(y + 1, 1, 2), midtermEnd: U.jalToDate(y + 1, 1, 8),
      finalStart: U.jalToDate(y + 1, 4, 1), finalEnd: U.jalToDate(y + 1, 4, 15), gradeDeadline: U.jalToDate(y + 1, 4, 30),
      maxUnits: 24,
    };
  } else {
    d = {
      title: `نیمسال تابستانی ${y + 1}`,
      startDate: U.jalToDate(y + 1, 4, 1), endDate: U.jalToDate(y + 1, 6, 5),
      enrollmentStart: U.jalToDate(y + 1, 3, 20), enrollmentEnd: U.jalToDate(y + 1, 3, 30), addDropDeadline: U.jalToDate(y + 1, 4, 5),
      midtermStart: U.jalToDate(y + 1, 5, 5), midtermEnd: U.jalToDate(y + 1, 5, 10),
      finalStart: U.jalToDate(y + 1, 6, 1), finalEnd: U.jalToDate(y + 1, 6, 5), gradeDeadline: U.jalToDate(y + 1, 6, 20),
      maxUnits: 6,
    };
  }
  const fee = D.TUITION[y];
  return {
    _id: `${y}-${s}`,
    title: d.title,
    academicYear: `${y}-${y + 1}`,
    year: y,
    season: s,
    startDate: d.startDate,
    endDate: d.endDate,
    enrollmentStart: d.enrollmentStart,
    enrollmentEnd: d.enrollmentEnd,
    addDropDeadline: d.addDropDeadline,
    midtermStart: d.midtermStart,
    midtermEnd: d.midtermEnd,
    finalStart: d.finalStart,
    finalEnd: d.finalEnd,
    gradeDeadline: d.gradeDeadline,
    maxUnits: d.maxUnits,
    tuitionPerUnit: { bscDay: new U.Dec(fee.day), bscNight: new U.Dec(fee.night), msc: new U.Dec(fee.msc), phd: new U.Dec(fee.phd) },
    fees: { dormitoryPerTerm: new U.Dec(fee.dorm), insurancePerYear: new U.Dec(fee.insurance) },
    status: t.status,
    _index: index,
  };
});

// ──────────── ۲) ساختمان‌ها و کلاس‌ها ────────────
const buildings = D.BUILDINGS.map((b) => ({
  _id: oid(),
  code: b.code,
  name: b.name,
  type: b.type,
  floors: b.floors,
  yearBuilt: b.yearBuilt,
  areaSqm: b.areaSqm,
  location: { type: "Point", coordinates: [Math.round((D.CAMPUS.lon + b.dLon) * 1e6) / 1e6, Math.round((D.CAMPUS.lat + b.dLat) * 1e6) / 1e6] },
  address: b.type === "administrative" ? D.CAMPUS.address : `${D.CAMPUS.address}، ${b.name}`,
}));
const buildingByCode = Object.fromEntries(buildings.map((b) => [b.code, b]));

const rooms = [];
const roomCounter = {};
for (const [bCode, type, floors, capMin, capMax] of D.CLASSROOMS) {
  const b = buildingByCode[bCode];
  for (const [floor, count] of floors) {
    for (let n = 1; n <= count; n++) {
      const fk = bCode + floor;
      roomCounter[fk] = (roomCounter[fk] || 0) + 1;
      rooms.push({
        _id: oid(),
        code: `${bCode}-${floor}${String(roomCounter[fk]).padStart(2, "0")}`,
        building: { _id: b._id, name: b.name },
        floor,
        capacity: r.int(capMin, capMax),
        type,
        facilities: r.shuffle(D.FACILITIES).slice(0, r.int(2, 4)),
        _b: bCode,
        _busy: [],
      });
    }
  }
}
// ترتیب انتخاب کلاس: اول ساختمانِ دانشکدهٔ صاحب درس، بعد بقیه؛ همیشه از کوچک به بزرگ
const roomsByPref = new Map();
function roomsFor(pref) {
  if (!roomsByPref.has(pref)) {
    roomsByPref.set(pref, rooms.slice().sort((a, b) => (a._b === pref ? 0 : 1) - (b._b === pref ? 0 : 1) || a.capacity - b.capacity));
  }
  return roomsByPref.get(pref);
}

// ──────────── ۳) خوابگاه‌ها ────────────
const dorms = D.DORMITORIES.map((d) => {
  const list = [];
  for (let f = 1; f <= d.floors; f++) {
    for (let n = 1; n <= d.roomsPerFloor; n++) list.push({ roomNo: `${f}${String(n).padStart(2, "0")}`, floor: f, capacity: d.roomCap });
  }
  return {
    doc: {
      _id: oid(), code: d.code, name: d.name, gender: d.gender, address: d.address, phone: d.phone,
      postalCode: "41635" + String(r.int(10000, 99999)), yearBuilt: d.yearBuilt,
      capacity: list.length * d.roomCap, managerId: null, rooms: list,
    },
    next: 0,
  };
});
// تخصیص تخت: خوابگاه‌های هر جنسیت به‌ترتیب پر می‌شوند
const bedQueue = {};
for (const gender of ["male", "female"]) {
  const list = dorms.filter((x) => x.doc.gender === gender);
  bedQueue[gender] = r.chance(0.5) ? list : list.slice().reverse();
}
function takeBed(gender) {
  for (const d of bedQueue[gender]) {
    if (d.next >= d.doc.rooms.length * d.doc.rooms[0].capacity) continue;
    const room = d.doc.rooms[Math.floor(d.next / d.doc.rooms[0].capacity)];
    d.next++;
    return { dorm: d.doc, roomNo: room.roomNo };
  }
  return null;
}

// ──────────── ۴) دانشکده‌ها، گروه‌ها، رشته‌ها و درس‌ها ────────────
const colleges = [];
const departments = [];
const programs = []; // { doc, ctx, curriculum }
const courses = [];
const deptCtx = new Map(); // کد گروه → { def, doc, college, building, teachers }
const courseByKey = new Map();

for (const f of D.FACULTIES) {
  const b = buildingByCode[f.building];
  const college = {
    _id: oid(), code: f.code, name: f.name, buildingId: b._id, deanId: null, foundedYear: f.founded,
    phone: U.phoneGen(r), email: newEmail(f.en), address: `${D.CAMPUS.address}، ${b.name}`,
  };
  colleges.push(college);
  for (const d of f.depts) {
    const dept = {
      _id: oid(), code: d.code, name: d.name, collegeId: college._id, headId: null,
      foundedYear: f.founded + r.int(0, 5),
      office: `${b.name}، اتاق ${faDigits(r.int(1, Math.min(b.floors, 3)) * 100 + r.int(1, 12))}`,
      phone: U.phoneGen(r), email: newEmail(d.en),
    };
    departments.push(dept);
    const ctx = { def: d, doc: dept, college, building: b, teachers: [] };
    deptCtx.set(d.code, ctx);
    d.programs.forEach((p, pi) => {
      const [title, orientation, degree, totalUnits, durationTerms, capacity] = p;
      programs.push({
        doc: {
          _id: oid(), code: `${d.code}${DEGREE[degree].n}${pi + 1}`, title, orientation: orientation || undefined,
          degree, degreeTitle: DEGREE[degree].fa, departmentId: dept._id, totalUnits, durationTerms,
          annualCapacity: capacity, foundedYear: Math.min(f.founded + r.int(1, 9), 1400),
        },
        ctx,
        curriculum: null,
      });
    });
  }
}

const LEVEL_N = { bsc: "1", msc: "2", phd: "3" };
for (const ctx of deptCtx.values()) {
  for (const lv of ["bsc", "msc", "phd"]) {
    ctx.def[lv].forEach((line, i) => {
      const [title, credits, type, minTerm, pre = ""] = line.split("|");
      const prac = title.startsWith("آزمایشگاه") || title.startsWith("کارگاه") || title.includes("(عملی)");
      const room = title.startsWith("آزمایشگاه") ? "lab"
        : title.startsWith("کارگاه") ? "workshop"
        : title.includes("(عملی)") ? "gym"
        : title.startsWith("طراحی معماری") ? "studio" : "class";
      const c = {
        _id: oid(),
        code: `${ctx.doc.code}${LEVEL_N[lv]}${String(101 + i).padStart(4, "0")}`,
        title,
        credits: Number(credits),
        type: TYPE[type],
        level: lv,
        departmentId: ctx.doc._id,
        hours: prac ? { theory: 0, practical: Number(credits) * 2 } : { theory: Number(credits), practical: 0 },
        prerequisites: [],
        _pre: pre ? pre.split(",") : [],
        _minTerm: Number(minTerm),
        _dept: ctx.doc.code,
        _room: room,
      };
      courses.push(c);
      courseByKey.set(key(c._id), c);
    });
  }
}
// پیش‌نیازها: اول درس هم‌گروه، بعد درس بیرونیِ ذکرشده در برنامهٔ رشته
for (const c of courses) {
  const ctx = deptCtx.get(c._dept);
  c.prerequisites = c._pre.map((title) => {
    let found = courses.filter((x) => x._dept === c._dept && x.level === c.level && x.title === title);
    if (!found.length && c.level === "bsc" && ctx.def.outside.includes(title)) {
      found = courses.filter((x) => x._dept !== c._dept && x.title === title);
    }
    if (found.length !== 1) throw new Error(`پیش‌نیاز «${title}» برای درس «${c.title}» در گروه ${c._dept} یافت نشد`);
    return found[0]._id;
  });
}
// برنامهٔ درسی هر رشته: درس‌های عمومی + درس‌های بیرونی + درس‌های هم‌گروه در همان مقطع
const generalCourses = courses.filter((c) => c.type === "general");
for (const p of programs) {
  const code = p.ctx.doc.code;
  if (p.doc.degree === "bsc") {
    const set = new Set(generalCourses);
    for (const c of courses) if (c._dept === code && c.level === "bsc") set.add(c);
    for (const title of p.ctx.def.outside) {
      const found = courses.filter((c) => c._dept !== code && c.title === title);
      if (found.length !== 1) throw new Error(`درس بیرونی «${title}» برای گروه ${code} یافت نشد`);
      set.add(found[0]);
    }
    // درس‌های اختیاری از سایر گروه‌ها: فقط برای پر کردن ظرفیت واحد برداشته می‌شوند
    p.free = new Set();
    for (const title of p.ctx.def.electives || []) {
      const found = courses.filter((c) => c._dept !== code && c.title === title);
      if (found.length !== 1) throw new Error(`درس اختیاری «${title}» برای گروه ${code} یافت نشد`);
      set.add(found[0]);
      p.free.add(key(found[0]._id));
    }
    p.curriculum = [...set];
  } else {
    p.curriculum = courses.filter((c) => c._dept === code && c.level === p.doc.degree);
  }
  const ids = new Set(p.curriculum.map((c) => key(c._id)));
  for (const c of p.curriculum) {
    for (const pre of c.prerequisites) {
      if (!ids.has(key(pre))) throw new Error(`درس «${c.title}» در برنامهٔ رشتهٔ ${p.doc.title} پیش‌نیازی بیرون از برنامه دارد`);
    }
  }
}
// عنوان‌های پایان‌نامه/رساله (بدون تکرار در هر گروه)
function thesisTitles(methods, topics, phd) {
  const out = [];
  for (const m of methods) {
    for (const t of topics) out.push(phd ? `${t} با رویکرد ${m}` : r.pick(TEMPLATES).replace("{M}", m).replace("{T}", t));
  }
  return r.shuffle(out);
}
for (const ctx of deptCtx.values()) {
  const tp = D.THESIS_TOPICS[ctx.doc.code];
  if (!tp) continue;
  ctx.thesis = { msc: thesisTitles(tp.msc[0], tp.msc[1], false), phd: thesisTitles(tp.phd[0], tp.phd[1], true) };
}

// ──────────── ۵) اساتید ────────────
const professors = []; // { doc, teach, maxLoad, load, busy, jitter }
function addProfessor(ctx, opts = {}) {
  const adjunct = opts.adjunct !== undefined ? opts.adjunct : r.chance(0.22);
  const gender = r.chance(ctx.def.female) ? "female" : "male";
  const name = personName(gender);
  const rank = adjunct ? r.pickW([["assist", 4], ["instructor", 4], ["assoc", 2]])[0]
    : r.pickW([["full", 2], ["assoc", 3], ["assist", 4], ["instructor", 1]])[0];
  const [ageMin, ageMax] = { full: [53, 66], assoc: [47, 58], assist: [40, 52], instructor: [35, 50] }[rank];
  const birthYear = 1405 - r.int(ageMin, ageMax);
  const degree = rank === "instructor" && r.chance(0.7) ? "msc" : "phd";
  const employment = adjunct ? "adjunct" : r.pickW([["tenure", 6], ["contract", 4]])[0];
  const status = adjunct ? (opts.forced || r.chance(0.95) ? "active" : "inactive") : r.pickW([["active", 94], ["sabbatical", 4], ["retired", 2]])[0];
  const hireYear = adjunct ? r.int(1396, 1403) : clamp(birthYear + r.int(27, 36), 1385, 1403);
  const spec = r.pick(ctx.def.specialties);
  const interests = [spec, ...r.shuffle(ctx.def.specialties.filter((s) => s !== spec)).slice(0, r.int(1, 2))];
  const pay = { full: [52, 68], assoc: [44, 56], assist: [35, 46], instructor: [27, 34] }[rank];
  let salary = r.int(pay[0], pay[1]) * 1000000;
  if (employment === "contract") salary = Math.round(salary * 0.85 / 100000) * 100000;
  if (adjunct) salary = r.int(20, 30) * 1000000;
  const doc = {
    _id: oid(), personnelNo: newPersonnelNo("1"), firstName: name.first, lastName: name.last, nationalId: newNid(), gender,
    birthDate: U.jalToDate(birthYear, r.int(1, 12), r.int(1, 28)),
    degree, rank, employment, departmentId: ctx.doc._id,
    specialization: spec, interests,
    graduateSchool: degree === "phd" && r.chance(0.15) ? r.pick(D.FOREIGN_UNIVERSITIES) : r.pick(D.UNIVERSITIES),
    hireDate: U.jalToDate(hireYear, r.int(1, 12), r.int(1, 28)),
    office: `${ctx.building.name}، اتاق ${faDigits(r.int(1, Math.min(ctx.building.floors, 3)) * 100 + r.int(1, 12))}`,
    phone: U.phoneGen(r), extension: String(r.int(100, 499)), mobile: U.mobileGen(r),
    email: newEmail(name.latin),
    salary: new U.Dec(salary), status,
    address: addressOf(gender, ["گیلان", r.pick(GILAN_CITIES)]),
  };
  const p = { doc, teach: status === "active", maxLoad: adjunct ? 3 : 4, load: 0, busy: [], jitter: 0 };
  professors.push(p);
  ctx.teachers.push(p);
  return p;
}
for (const ctx of deptCtx.values()) {
  for (let i = 0; i < ctx.def.profs; i++) addProfessor(ctx, { adjunct: i < 2 ? false : undefined });
}

// ──────────── ۶) کارکنان اداری ────────────
const staff = [];
function addStaff(unit, position) {
  const gender = r.chance(0.5) ? "female" : "male";
  const name = personName(gender);
  const education = /مدیر|رئیس/.test(position) ? r.pickW([["master", 6], ["phd", 4]])[0]
    : /تکنسین/.test(position) ? r.pickW([["diploma", 4], ["associate", 6]])[0]
    : /مسئول/.test(position) ? r.pickW([["associate", 4], ["bachelor", 6]])[0]
    : r.pickW([["bachelor", 7], ["master", 3]])[0];
  const age = r.int(27, 56);
  const employmentType = /تکنسین/.test(position) ? r.pickW([["hourly", 5], ["contractual", 4], ["official", 1]])[0]
    : r.pickW([["official", 4], ["contractual", 5], ["hourly", 1]])[0];
  const pay = { diploma: [14, 20], associate: [17, 24], bachelor: [21, 32], master: [26, 38], phd: [33, 46] }[education];
  let salary = r.int(pay[0], pay[1]) * 1000000;
  if (employmentType === "hourly") salary = Math.round(salary * 0.75 / 100000) * 100000;
  staff.push({
    _id: oid(), personnelNo: newPersonnelNo("2"), firstName: name.first, lastName: name.last, nationalId: newNid(), gender,
    birthDate: U.jalToDate(1405 - age, r.int(1, 12), r.int(1, 28)),
    education, unit, position, employmentType,
    hireDate: U.jalToDate(clamp(1405 - age + r.int(22, 30), 1382, 1404), r.int(1, 12), r.int(1, 28)),
    salary: new U.Dec(salary), phone: U.phoneGen(r), extension: String(r.int(100, 499)), mobile: U.mobileGen(r),
    email: newEmail(name.latin), status: r.chance(0.95) ? "active" : "retired",
    address: addressOf(gender, ["گیلان", r.pick(GILAN_CITIES)]),
  });
  return staff[staff.length - 1];
}
for (const [unit, position, count] of D.STAFF_UNITS) {
  for (let i = 0; i < count; i++) addStaff(unit, position);
}
for (const d of dorms) d.doc.managerId = addStaff("اداره امور دانشجویی و فرهنگی", "مسئول خوابگاه")._id;

// ──────────── ۷) کتاب‌های کتابخانه ────────────
const usedIsbn = new Set();
function isbn13() {
  let body;
  do {
    body = "978600" + String(r.int(100000, 999999)); // ۱۲ رقم + رقم کنترل = ISBN-13
  } while (usedIsbn.has(body));
  usedIsbn.add(body);
  let s = 0;
  for (let i = 0; i < 12; i++) s += Number(body[i]) * (i % 2 ? 3 : 1);
  return body + String((10 - (s % 10)) % 10);
}
const books = D.BOOKS.map(([title, author, language, subjects], i) => {
  const writer = fullName(r.chance(0.35) ? "female" : "male");
  const translator = language === "en" ? fullName(r.chance(0.5) ? "female" : "male") : null;
  return {
    _id: oid(), code: String(1101 + i), isbn: isbn13(), title,
    author: author || `دکتر ${writer.first} ${writer.last}`,
    translator: translator ? `${translator.first} ${translator.last}` : undefined,
    publisher: r.pick(D.PUBLISHERS), publishYear: r.int(1392, 1404), pages: r.int(120, 640), copies: r.int(2, 6),
    language, subjects, dewey: DDC[subjects[0]] || "000",
    shelf: `${r.pick(["A", "B", "C", "D", "E", "F"])}-${r.int(1, 20)}-${r.int(1, 6)}`,
    addedAt: U.jalToDate(r.int(1398, 1404), r.int(1, 12), r.int(1, 28)),
  };
});

// ──────────── ۸) دانشجویان ────────────
const students = []; // وضعیت شبیه‌سازی هر دانشجو
const studentSeq = {};
function addStudent(p, entryYear) {
  const degree = p.doc.degree;
  const ctx = p.ctx;
  const gender = r.chance(ctx.def.studentsFemale) ? "female" : "male";
  const name = personName(gender);
  const age = degree === "bsc" ? r.pickW([[18, 6], [19, 5], [20, 3], [21, 1], [22, 1]])[0]
    : degree === "msc" ? r.pickW([[22, 2], [23, 4], [24, 5], [25, 4], [26, 2], [28, 1]])[0]
    : r.pickW([[26, 2], [27, 4], [28, 4], [29, 3], [30, 2], [32, 1]])[0];
  const entryIndex = terms.findIndex((t) => t.year === entryYear && t.season === 1);
  const entryTerm = terms[entryIndex];
  const sk = entryYear + degree;
  studentSeq[sk] = (studentSeq[sk] || 100000) + r.int(1, 9);
  const studentNumber = `${String(entryYear).slice(2)}${DEGREE[degree].n}${String(studentSeq[sk]).padStart(7, "0")}`;
  const married = r.chance(degree === "bsc" ? 0.04 : degree === "msc" ? 0.28 : 0.62);
  const origin = r.pickW(D.CITIES);
  const bed = origin[1] !== "رشت" && r.chance(gender === "female" ? 0.7 : 0.66) ? takeBed(gender) : null;
  let address;
  if (bed) {
    address = { province: "گیلان", city: "رشت", detail: `${bed.dorm.address}، اتاق ${faDigits(bed.roomNo)}`, postalCode: bed.dorm.postalCode };
  } else if (origin[1] === "رشت") {
    address = addressOf(gender, origin);
  } else if (NEARBY.has(origin[1]) && r.chance(0.5)) {
    address = addressOf(gender, origin); // شهر نزدیک: رفت‌وآمد روزانه از خانهٔ خانواده
  } else {
    address = { province: "گیلان", city: "رشت", detail: `رشت، ${r.pick(D.RASHT_PLACES)}، ${r.pick(D.STREETS)}، ${r.pick(D.ALLEYS)}، پلاک ${faDigits(r.int(1, 140))} (مسکن استیجاری)`, postalCode: U.postalCodeGen(r) };
  }
  const relation = married && r.chance(0.5) ? "همسر" : r.pickW([["پدر", 75], ["مادر", 12], ["برادر", 6], ["خواهر", 4], ["عمو", 3]])[0];
  let guardianName;
  if (relation === "همسر") guardianName = `${r.pick(gender === "female" ? MALE : FEMALE)[0]} ${r.pick(SURNAMES)[0]}`;
  else if (relation === "خواهر") guardianName = `${r.pick(FEMALE)[0]} ${name.last}`;
  else guardianName = `${r.pick(relation === "مادر" ? OLDER_WOMEN : OLDER_MEN)} ${name.last}`;
  const guardian = { name: guardianName, relation, mobile: U.mobileGen(r) };
  const advisors = ctx.teachers.filter((x) => x.doc.employment !== "adjunct");
  const bscTitles = ctx.def.programs.filter((x) => x[2] === "bsc").map((x) => x[0]);
  const uni = r.pickW(D.UNIVERSITIES.map((u) => [u, u === "دانشگاه گیلان" ? 5 : 1]))[0];
  const priorDegree = degree === "bsc" ? undefined : {
    degree: degree === "msc" ? "bsc" : "msc",
    field: degree === "msc" ? (bscTitles.length ? r.pick(bscTitles) : "رشتهٔ مرتبط") : (p.doc.title + (p.doc.orientation ? ` - ${p.doc.orientation}` : "")),
    university: uni,
    gpa: round2(16.5 + r.f() * 3.25),
  };
  const doc = {
    _id: oid(), studentNumber, nationalId: newNid(), firstName: name.first, lastName: name.last, gender,
    birthDate: U.jalToDate(entryYear - age, r.int(1, 12), r.int(1, 28)),
    maritalStatus: married ? "married" : "single",
    program: { _id: p.doc._id, title: p.doc.title, orientation: p.doc.orientation, degree },
    entryYear, entryTerm: entryTerm._id,
    studyType: degree === "bsc" && r.chance(0.18) ? "night" : "day",
    status: "studying",
    advisorId: r.pick(advisors.length ? advisors : ctx.teachers).doc._id,
    dormitory: bed ? { _id: bed.dorm._id, name: bed.dorm.name, roomNo: bed.roomNo } : undefined,
    origin: { province: origin[0], city: origin[1] },
    contact: { mobile: U.mobileGen(r), email: `${studentNumber}@stu.${DOMAIN}`, address },
    guardian,
    priorDegree,
    createdAt: between(entryTerm.enrollmentStart, entryTerm.enrollmentEnd),
  };
  const st = {
    doc, ctx, degree, curriculum: p.curriculum, free: p.free || new Set(),
    t: 0, entryIndex, termDoc: entryTerm,
    passed: new Set(), taken: new Set(), failed: new Set(), skipped: new Set(),
    sumProd: 0, sumCredits: 0, passedUnits: 0,
    ability: r.gauss() + (degree === "msc" ? 1.0 : degree === "phd" ? 1.5 : 0),
    withdrawnAt: r.chance(degree === "bsc" ? 0.015 : 0.01) ? r.int(2, degree === "bsc" ? 5 : 4) : 0,
    defendAt: degree === "msc" ? (r.chance(0.6) ? r.pickW([[4, 1], [5, 1]])[0] : 0) : degree === "phd" ? (r.chance(0.15) ? 5 : 0) : 0,
    thesis: null, defended: false, exited: false,
    termUnits: 0, registered: false, sectionsNow: [],
  };
  students.push(st);
}
for (const p of programs) {
  for (const year of COHORTS) {
    const n = Math.max(1, Math.round((p.doc.annualCapacity * r.int(78, 100)) / 100 * SCALE));
    for (let i = 0; i < n; i++) addStudent(p, year);
  }
}

// ──────────── ۹) شبیه‌سازی نیمسال‌ها ────────────
const offerings = []; // { doc, sessions }
const enrollments = []; // سند ثبت‌نام + فیلدهای موقت
const invoices = [];
const invoiceSeq = {};
const HARD = {
  "حسابان ۱": 0.9, "حسابان ۲": 1.4, "معادلات دیفرانسیل": 1.2, "فیزیک ۱": 1.0, "فیزیک ۲": 1.1, "ریاضیات گسسته": 0.6,
  "تحلیل ریاضی ۱": 1.3, "تحلیل ریاضی ۲": 1.2, "محاسبات عددی": 0.7, "آمار و احتمال مهندسی": 0.5, "مکانیک کوانتومی ۱": 1.0,
  "الکترومغناطیس": 0.8, "مقاومت مصالح ۲": 0.6, "مدارهای الکتریکی ۱": 0.6, "مدارهای الکتریکی ۲": 0.7,
};
function difficulty(c) {
  if (HARD[c.title] !== undefined) return HARD[c.title];
  if (c.type === "internship" || c.type === "project") return -1.2;
  if (c.hours.practical > 0) return -0.4;
  if (c.type === "general") return -0.3;
  if (c.type === "basic") return 0.4;
  return 0;
}
function intendedTotal(st, c) {
  const noise = st.degree === "bsc" ? 1.6 : 1.3;
  return clamp(round4(15.2 + 2.3 * st.ability - 1.25 * difficulty(c) + r.gauss() * noise), 4, 20);
}
function makeGrade(st, c) {
  const want = intendedTotal(st, c);
  const midterm = clamp(round4(want + r.gauss() * 1.2), 0, 20);
  const classwork = clamp(round4(want + 0.4 + r.gauss() * 0.9), 0, 20);
  const final = clamp(round4(want - 0.2 + r.gauss() * 1.6), 0, 20);
  const total = round2(0.3 * midterm + 0.2 * classwork + 0.5 * final);
  return { midterm, classwork, final, total, passed: total >= DEGREE[st.degree].pass };
}
const prereqOk = (st, c) => c.prerequisites.every((p) => st.passed.has(key(p)));

// برنامهٔ درسی دانشجو برای یک نیمسال
function planCourses(st, term) {
  const out = [];
  if (term.season === 3) {
    // تابستان: فقط جبران درس مردودی یا درس عمومی/پایه
    if (!r.chance(st.failed.size ? 0.7 : 0.35)) return out;
    let units = 0;
    for (const c of st.curriculum) if (st.failed.has(key(c._id)) && units + c.credits <= 6) { out.push(c); units += c.credits; }
    if (units < 3) {
      for (const c of r.shuffle(st.curriculum)) {
        if ((c.type === "general" || c.type === "basic") && !st.taken.has(key(c._id)) && !st.failed.has(key(c._id))
          && prereqOk(st, c) && units + c.credits <= 6 && !out.includes(c)) {
          out.push(c);
          units += c.credits;
          if (units >= 4) break;
        }
      }
    }
    return out;
  }
  const gpa = st.sumCredits ? st.sumProd / st.sumCredits : 16.5;
  let cap;
  let target;
  if (st.degree === "bsc") {
    cap = gpa >= 17 ? 24 : gpa >= 15 ? 20 : gpa >= 12 ? 15 : 12;
    target = Math.min(cap, r.pickW([[17, 1], [18, 4], [19, 3], [20, 3]])[0]);
  } else if (st.degree === "msc") {
    cap = 14;
    target = st.t <= 2 ? r.pickW([[9, 4], [10, 1], [12, 4]])[0] : 0;
  } else {
    cap = 9;
    target = st.t === 1 ? r.pickW([[6, 5], [9, 3]])[0] : st.t === 2 ? r.pickW([[3, 3], [6, 2], [0, 2]])[0] : 0;
  }
  const retakes = [];
  const fresh = [];
  // برداشتن درس زودتر از ترم پیشنهادی: ترم اول و دوم به‌ندرت، از ترم سوم یک ترم و از ترم پنجم دو ترم زودتر
  const slack = st.t <= 2 ? (r.chance(0.1) ? 1 : 0) : st.t <= 4 ? 1 : 2;
  for (const c of st.curriculum) {
    const k = key(c._id);
    if (st.failed.has(k)) { retakes.push({ c, pr: 0 }); continue; }
    if (st.taken.has(k) || st.skipped.has(k) || c._minTerm > st.t + slack || !prereqOk(st, c)) continue;
    if (c.type === "elective" && r.chance(0.15)) { // همهٔ درس‌های اختیاری برداشته نمی‌شود
      st.skipped.add(k);
      continue;
    }
    // درس اختیاریِ گروه‌های دیگر اولویت پایین‌تری دارد و بعد از درس‌های خودِ گروه برداشته می‌شود
    fresh.push({ c, pr: c._minTerm + (st.free.has(k) ? 12 : 0) + r.f() * 2 });
  }
  // در مرحلهٔ پایان‌نامه فقط جبران درس مردودی مجاز است
  const list = (target === 0 ? retakes : [...retakes, ...fresh].sort((a, b) => a.pr - b.pr));
  let units = 0;
  for (const { c } of list) {
    if (units + c.credits > cap) continue;
    out.push(c);
    units += c.credits;
    if (units >= target) break;
  }
  return out;
}

function sectionCap(c) {
  if (c._room === "lab" || c._room === "workshop") return 20;
  if (c.type === "general") return c.credits === 1 ? 30 : 45;
  if (c.type === "basic") return 32;
  if (c.level === "phd") return 8;
  if (c.level === "msc") return 16;
  if (c.type === "elective") return 22;
  if (c.type === "internship") return 15;
  if (c.type === "project") return 12;
  return 26;
}
function minDemand(c) {
  if (c.level === "phd") return 1;
  if (c.level === "msc") return 2;
  if (c.type === "general") return 8;
  if (c.type === "basic") return 6;
  if (c.type === "internship" || c.type === "project") return 2;
  return 3;
}
// الگوی جلسه‌های هفتگی بر پایهٔ ساعت نظری/عملی (کارآموزی و پروژه ساعت ثابت ندارند)
function sessionPattern(c) {
  const out = [];
  if (c.type === "internship" || c.type === "project") return out;
  const theory = { 1: [1], 2: [2], 3: [1.5, 1.5], 4: [2, 2], 5: [2, 1.5, 1.5] }[c.hours.theory] || [c.hours.theory];
  for (const h of theory) out.push({ kind: "theory", hours: h });
  if (c.hours.practical > 0) {
    const n = c.hours.practical > 2 ? 2 : 1;
    for (let i = 0; i < n; i++) out.push({ kind: "practical", hours: c.hours.practical / n });
  }
  return out;
}
const pickDay = () => r.pickW([[0, 10], [1, 10], [2, 10], [3, 9], [4, 2]])[0];

function availableInstructor(ctx, sessions) {
  const cands = ctx.teachers.filter((p) => p.teach && p.load < p.maxLoad).sort((a, b) =>  a.load - b.load || a.jitter - b.jitter);
  for (const p of cands) if (!sessions.some((s) => p.busy.some((b) => clash(b, s)))) return p;
  return null;
}
function findRoom(s, c, capacity, pref) {
  const types = ROOM_TYPES[c._room];
  for (const room of roomsFor(pref)) {
    if (!types.includes(room.type) || room.capacity < capacity || room._busy.some((b) => clash(b, s))) continue;
    return room;
  }
  return null;
}
// یک گروه درسی: ساعتِ جلسه‌ها طوری انتخاب می‌شود که با درس‌های هم‌نیمسالِ دانشجویان کمترین تداخل را داشته باشد
function randomSessions(pattern) {
  const sessions = pattern.map((p) => {
    const start = minutes(r.pick(STARTS));
    return { kind: p.kind, hours: p.hours, day: pickDay(), start, end: start + Math.round(p.hours * 60) };
  });
  return sessions.some((x, i) => sessions.some((y, j) => i < j && clash(x, y))) ? null : sessions;
}
function newSection(term, c, ctx, sectionNo, capacity, placed, pairCost) {
  const pattern = sessionPattern(c);
  const related = placed.filter((s) => pairCost(key(c._id), key(s.course._id)) > 0);
  let cap = capacity;
  for (let round = 0; round < 3; round++) {
    let best = null;
    for (let attempt = 0; attempt < 80; attempt++) {
      const sessions = randomSessions(pattern);
      if (!sessions) continue;
      let cost = r.f() * 0.5;
      for (const s of related) {
        if (sessions.some((x) => s.sessions.some((y) => clash(x, y)))) cost += pairCost(key(c._id), key(s.course._id));
      }
      if (best && cost >= best.cost) continue; // فقط ترکیب‌های بهتر از نظر تداخل بررسی می‌شوند
      const prof = availableInstructor(ctx, sessions);
      if (!prof) continue; // استادِ آزاد نیست
      const picked = sessions.map((s) => findRoom(s, c, cap, ctx.building.code));
      if (picked.some((x) => !x)) continue; // کلاس مناسب آزاد نیست
      best = { sessions, prof, picked, cost };
    }
    if (best) {
      best.picked.forEach((room, i) => room._busy.push(best.sessions[i]));
      best.prof.busy.push(...best.sessions);
      best.prof.load++;
      return {
        doc: {
          _id: oid(),
          term: term._id,
          course: { _id: c._id, code: c.code, title: c.title, credits: c.credits },
          section: sectionNo,
          departmentId: ctx.doc._id,
          instructor: {
            _id: best.prof.doc._id,
            firstName: best.prof.doc.firstName,
            lastName: best.prof.doc.lastName,
            rank: best.prof.doc.rank,
          },
          capacity: cap,
          enrolled: 0,
          schedule: best.sessions.map((s, i) => ({
            day: s.day,
            start: hhmm(s.start),
            end: hhmm(s.end),
            room: { _id: best.picked[i]._id, code: best.picked[i].code, building: best.picked[i].building },
          })),
        },
        sessions: best.sessions,
        course: c,
      };
    }
    if (round === 0) addProfessor(ctx, { adjunct: true, forced: true }); // گروه استاد کم می‌آورد
    else cap = Math.max(8, Math.ceil(cap * 0.75)); // کلاس بزرگ‌تر از این پیدا نمی‌شود
  }
  return null;
}
// تقاضای هر درس → چند گروه درسی؛ درس‌های پرتقاضا زودتر زمان‌بندی می‌شوند
function buildSections(term, plans) {
  const demand = new Map();
  const pair = new Map(); // «درس|درس» → تعداد دانشجویانی که هر دو را می‌خواهند
  const pairKey = (x, y) => (x < y ? x + "|" + y : y + "|" + x);
  for (const { plan } of plans) {
    for (const c of plan) demand.set(key(c._id), (demand.get(key(c._id)) || 0) + 1);
    for (let i = 0; i < plan.length; i++) {
      for (let j = i + 1; j < plan.length; j++) {
        const k = pairKey(key(plan[i]._id), key(plan[j]._id));
        pair.set(k, (pair.get(k) || 0) + 1);
      }
    }
  }
  const pairCost = (x, y) => (x === y ? 0 : pair.get(pairKey(x, y)) || 0);
  const byCourse = new Map();
  const placed = [];
  const order = [...demand.entries()].filter(([k, n]) => n >= minDemand(courseByKey.get(k))).sort((x, y) => y[1] - x[1]);
  for (const [k, n] of order) {
    const c = courseByKey.get(k);
    const cap = sectionCap(c);
    const count = Math.ceil(n / cap);
    const base = Math.ceil(n / count);
    const list = [];
    for (let i = 0; i < count; i++) {
      const capacity = c.hours.practical > 0 ? base : Math.min(base + r.int(2, 6), 55);
      const sec = newSection(term, c, deptCtx.get(c._dept), i + 1, Math.max(capacity, 5), placed, pairCost);
      if (sec) {
        list.push(sec);
        placed.push(sec);
      }
    }
    if (list.length) byCourse.set(k, list); // درس با تقاضای کم ارائه نمی‌شود
  }
  return byCourse;
}
// ثبت‌نام دانشجو: ظرفیتِ باقی‌مانده و عدم تداخل ساعت
function assignSections(st, plan, byCourse, term) {
  const busy = [];
  let units = 0;
  for (const c of plan) {
    const list = byCourse.get(key(c._id));
    if (!list) continue;
    const sec = list.slice().sort((a, b) => a.doc.enrolled - b.doc.enrolled)
      .find((s) => s.doc.enrolled < s.doc.capacity && !s.sessions.some((x) => busy.some((b) => clash(b, x))));
    if (!sec) continue;
    sec.doc.enrolled++;
    busy.push(...sec.sessions);
    st.sectionsNow.push(sec);
    units += c.credits;
    enrollments.push({
      _id: oid(), studentId: st.doc._id, offeringId: sec.doc._id, term: term._id, status: "in_progress",
      registeredAt: between(term.enrollmentStart, term.enrollmentEnd),
      _st: st, _course: c,
    });
  }
  st.termUnits = units;
  st.assigned = (st.assigned || 0) + units;
  st.registered = st.sectionsNow.length > 0;
}
// زمان امتحان‌ها؛ امتحان پایان‌ترم طوری چیده می‌شود که تداخل برای دانشجویان کمینه شود
function scheduleExams(term, kept, plans) {
  const withExam = kept.filter((s) => s.sessions.length > 0);
  if (!withExam.length) return;
  const midDays = workDays(term.midtermStart, term.midtermEnd);
  for (const s of withExam) {
    s.doc.midtermExam = { date: r.pick(midDays), start: r.pick(["08:00", "10:00", "13:00"]), room: s.doc.schedule[0].room };
  }
  const slots = [];
  for (const date of workDays(term.finalStart, term.finalEnd)) for (const start of ["08:00", "13:00"]) slots.push({ date, start });
  const index = new Map(withExam.map((s, i) => [s, i]));
  const shared = new Map();
  for (const { st } of plans) {
    const list = st.sectionsNow.map((s) => index.get(s)).filter((x) => x !== undefined).sort((a, b) => a - b);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const k = list[i] * 100000 + list[j];
        shared.set(k, (shared.get(k) || 0) + 1);
      }
    }
  }
  const placed = new Map();
  for (const s of withExam.slice().sort((a, b) => b.doc.enrolled - a.doc.enrolled)) {
    const i = index.get(s);
    let best = 0;
    let bestCost = Infinity;
    for (let k = 0; k < slots.length; k++) {
      let cost = r.f() * 0.3;
      for (const o of placed.get(k) || []) {
        const j = index.get(o);
        cost += shared.get(Math.min(i, j) * 100000 + Math.max(i, j)) || 0;
      }
      if (cost < bestCost) { bestCost = cost; best = k; }
    }
    placed.set(best, [...(placed.get(best) || []), s]);
    s.doc.finalExam = { date: slots[best].date, start: slots[best].start, room: s.doc.schedule[0].room };
  }
}
// صورتحساب شهریه، خوابگاه و بیمه
function makeInvoice(st, term, current) {
  const fee = D.TUITION[term.year];
  const items = [];
  if (st.termUnits > 0) {
    const rate = st.degree === "bsc" ? (st.doc.studyType === "night" ? fee.night : fee.day) : fee[st.degree];
    items.push({ type: "tuition", title: `شهریهٔ ${faDigits(st.termUnits)} واحد درسی`, amount: new U.Dec(st.termUnits * rate) });
  } else {
    items.push({ type: "tuition", title: st.degree === "phd" ? "شهریهٔ ثبت‌نام رساله" : "شهریهٔ ثبت‌نام پایان‌نامه", amount: new U.Dec(2 * fee[st.degree]) });
  }
  if (st.doc.dormitory && !(term.season === 3 && r.chance(0.3))) {
    items.push({ type: "dormitory", title: "هزینهٔ خوابگاه", amount: new U.Dec(fee.dorm) });
  }
  if (term.season === 1) items.push({ type: "insurance", title: "بیمهٔ درمانی دانشجویی", amount: new U.Dec(fee.insurance) });
  const paid = st.t === st.withdrawnAt ? r.chance(0.5) : r.chance(current ? 0.88 : 0.985);
  invoiceSeq[term._id] = (invoiceSeq[term._id] || 0) + 1;
  const dueDate = U.addDays(term.enrollmentEnd, 2);
  const inv = {
    _id: oid(),
    invoiceNo: `INV-${term.year}${term.season}-${String(invoiceSeq[term._id]).padStart(5, "0")}`,
    studentId: st.doc._id, term: term._id, items,
    totalAmount: new U.Dec(sum(items, (i) => Number(i.amount.v))),
    issueDate: term.enrollmentStart, dueDate,
    status:  paid ? "paid" : "unpaid",
  };
  if (paid) {
    const method = r.pickW([["gateway", 78], ["card", 10], ["cash", 12]])[0];
    const late = r.chance(0.08);
    inv.payment = {
      method,
      paidAt: late ? between(dueDate, U.addDays(dueDate, 12)) : between(term.enrollmentStart, dueDate),
      bank: method === "cash" ? undefined : r.pick(BANKS),
      receiptNo: `${term.year}${term.season}${String(r.int(10000, 99999))}${r.int(100, 999)}`,
      trackingCode: method === "cash" ? undefined : String(r.int(1000000000, 9999999999)),
    };
  }
  invoices.push(inv);
}

let plannedAll = 0; // واحد درسِ برنامه‌ریزی‌شده در کل نیمسال‌ها (برای گزارش)
const plannedByTerm = {};
for (const term of terms) {
  if (term.status === "upcoming") break;
  const summer = term.season === 3;
  const current = term.status === "current";
  for (const room of rooms) room._busy = [];
  for (const p of professors) { p.load = 0; p.busy = []; p.jitter = r.f(); }
  const active = students.filter((st) => st.entryIndex <= term._index && !st.exited);
  const plans = [];
  for (const st of active) {
    if (!summer) { st.t++; st.termDoc = term; }
    st.termUnits = 0;
    st.registered = false;
    st.sectionsNow = [];
    if (st.degree !== "bsc" && st.t >= 3 && !st.thesis) {
      const pool = st.ctx.thesis[st.degree];
      st.thesis = { title: pool.length ? pool.pop() : `${r.pick(D.THESIS_TOPICS[st.ctx.doc.code][st.degree === "msc" ? "msc" : "phd"][1][0])} (مطالعهٔ موردی در استان گیلان)`, supervisorId: st.doc.advisorId, startDate: term.startDate, status: "in_progress" };
    }
    if (st.thesis && st.defendAt === st.t && !st.defended) {
      st.defended = true;
      st.thesis.status = "defended";
      st.thesis.defenseDate = current ? between(U.addDays(term.startDate, 10), TODAY) : between(U.addDays(term.startDate, 45), term.endDate);
      st.thesis.grade = round2(clamp(17.5 + r.gauss() * 1.2, 16.5, 20));
    }
    plans.push({ st, plan: planCourses(st, term) });
    plannedAll += sum(plans[plans.length - 1].plan, (c) => c.credits);
  }
  const byCourse = buildSections(term, plans);
  const start = enrollments.length;
  for (const p of r.shuffle(plans)) assignSections(p.st, p.plan, byCourse, term);
  const plannedNow = sum(plans, (p) => sum(p.plan, (c) => c.credits));
  const assignedNow = sum(plans, (p) => p.st.termUnits);
  const bscPlans = plans.filter((p) => p.st.degree === "bsc");
  plannedByTerm[term._id] = `برنامه ${(plannedNow / Math.max(1, bscPlans.length)).toFixed(1)} / ثبت ${(assignedNow / Math.max(1, bscPlans.length)).toFixed(1)} واحد (کارشناسی ${bscPlans.length} نفر)`;
  const kept = [];
  byCourse.forEach((list) => list.forEach((s) => { if (s.doc.enrolled > 0) kept.push(s); }));
  offerings.push(...kept);
  scheduleExams(term, kept, plans);
  // نتیجهٔ ثبت‌نام‌ها: حذف، انصراف یا ثبت نمره
  for (let i = start; i < enrollments.length; i++) {
    const e = enrollments[i];
    const st = e._st;
    if (st.t === st.withdrawnAt) {
      e.status = "withdrawn";
      continue;
    }
    if (r.chance(current ? 0.02 : 0.025)) {
      e.status = "dropped";
      e.droppedAt = between(term.startDate, term.addDropDeadline);
      continue;
    }
    if (current) {
      if (r.chance(0.7)) e.grade = { midterm: clamp(round4(intendedTotal(st, e._course) + r.gauss() * 1.2), 0, 20) };
      continue;
    }
    const g = makeGrade(st, e._course);
    e.status = "completed";
    e.grade = g;
    const k = key(e._course._id);
    st.taken.add(k);
    if (g.passed) { st.passed.add(k); st.failed.delete(k); st.passedUnits += e._course.credits; } else st.failed.add(k);
    st.sumProd += g.total * e._course.credits;
    st.sumCredits += e._course.credits;
  }
  for (const { st } of plans) {
    const thesisOnly = st.degree !== "bsc" && st.thesis && st.thesis.status === "in_progress";
    if (st.registered || (thesisOnly && !summer)) makeInvoice(st, term, current);
    if (st.t === st.withdrawnAt || st.defended) st.exited = true;
  }
}

// ──────────── ۱۰) نهایی‌سازی وضعیت دانشجویان ────────────
for (const st of students) {
  const d = st.doc;
  if (st.sumCredits > 0) d.gpa = round2(st.sumProd / st.sumCredits);
  d.totalUnitsTaken = st.sumCredits;
  d.totalUnitsPassed = st.passedUnits;
  d.currentTerm = st.t;
  d.thesis = st.thesis || undefined;
  if (st.t === st.withdrawnAt) {
    d.status = "withdrawn";
    d.withdrawnAt = between(st.termDoc.startDate, st.termDoc.endDate);
    delete d.dormitory;
  } else if (st.thesis && st.thesis.status === "defended") {
    d.status = "graduated";
    d.graduatedAt = st.thesis.defenseDate;
    delete d.dormitory;
  } else if (st.degree === "bsc" && d.gpa !== undefined && d.gpa < 12) {
    d.status = "probation";
  }
}
// رئیس گروه و رئیس دانشکده
const deptById = new Map(departments.map((d) => [key(d._id), d]));
const collegeOf = (p) => key(deptById.get(key(p.doc.departmentId)).collegeId);
for (const ctx of deptCtx.values()) {
  const senior = ctx.teachers.filter((p) => p.doc.status === "active" && p.doc.employment !== "adjunct" && (p.doc.rank === "full" || p.doc.rank === "assoc"));
  ctx.doc.headId = r.pick(senior.length ? senior : ctx.teachers).doc._id;
}
for (const c of colleges) {
  const inCollege = (rank) => professors.filter((p) => p.doc.status === "active" && p.doc.rank === rank && collegeOf(p) === key(c._id));
  const pool = inCollege("full").length ? inCollege("full") : inCollege("assoc").length ? inCollege("assoc") : professors.filter((p) => p.doc.status === "active" && collegeOf(p) === key(c._id));
  c.deanId = r.pick(pool).doc._id;
}

// ──────────── ۱۱) امانت‌های کتابخانه ────────────
const loans = [];
const activeStudents = students.filter((st) => st.doc.status === "studying" || st.doc.status === "probation");
function randomMember() {
  const type = r.pickW([["student", 72], ["professor", 22], ["staff", 6]])[0];
  if (type === "student") {
    const st = r.pick(activeStudents);
    return { type, id: st.doc._id, name: `${st.doc.firstName} ${st.doc.lastName}` };
  }
  if (type === "professor") {
    const p = r.pick(professors).doc;
    return { type, id: p._id, name: `${p.firstName} ${p.lastName}` };
  }
  const s = r.pick(staff);
  return { type, id: s._id, name: `${s.firstName} ${s.lastName}` };
}
for (let i = 0; i < Math.round(320 * SCALE); i++) {
  const m = randomMember();
  const book = r.pick(books);
  const renewals = r.chance(0.2) ? 1 : 0;
  const borrowedAt = new Date(TODAY.getTime() - r.int(1, 60) * DAY - r.int(0, 8) * 3600000);
  const dueAt = U.addDays(borrowedAt, (m.type === "student" ? 14 : 21) + renewals * 7);
  let returnedAt;
  let status;
  let fine = 0;
  if (dueAt < TODAY) {
    const limit = TODAY.getTime() - dueAt.getTime() > 15 * DAY ? U.addDays(dueAt, 15) : TODAY;
    if (r.chance(0.8)) {
      returnedAt = between(dueAt, limit);
      fine = Math.min(Math.ceil((returnedAt - dueAt) / DAY), 30) * 2000;
      status = "returned";
    } else {
      fine = Math.min(Math.ceil((TODAY - dueAt) / DAY), 30) * 2000;
      status = "overdue";
    }
  } else if (r.chance(0.7)) {
    returnedAt = between(U.addDays(borrowedAt, 3), dueAt);
    status = "returned";
  } else {
    status = "on_loan";
  }
  loans.push({
    _id: oid(),
    book: { _id: book._id, code: book.code, title: book.title },
    memberType: m.type,
    member: { _id: m.id, name: m.name },
    borrowedAt, dueAt, returnedAt, renewals, status,
    fine: new U.Dec(fine),
    finePaid: fine === 0 || r.chance(status === "returned" ? 0.85 : 0.3),
  });
}

// ──────────── ۱۲) نوشتن فایل‌های data/*.js ────────────
const studentNo = new Map(students.map((st) => [key(st.doc._id), st.doc.studentNumber]));
students.sort((a, b) => cmp(a.doc.studentNumber, b.doc.studentNumber));
enrollments.sort((a, b) => cmp(a.term, b.term) || cmp(studentNo.get(key(a.studentId)), studentNo.get(key(b.studentId))));
offerings.sort((a, b) => cmp(a.doc.term, b.doc.term) || cmp(a.doc.course.code, b.doc.course.code) || a.doc.section - b.doc.section);
invoices.sort((a, b) => cmp(a.invoiceNo, b.invoiceNo));

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const f of fs.readdirSync(OUT_DIR)) if (f.endsWith(".js")) fs.unlinkSync(path.join(OUT_DIR, f));
function writeCollection(fileName, collection, docs, title) {
  const pretty = docs.length <= 40;
  const lines = docs.map((d) => (pretty ? U.fmt(clean(d)) : U.js(clean(d))));
  const text = `// ${fileName} — ${title} (${docs.length} سند)\n// دادهٔ نمونهٔ ساختگی؛ تولیدشده با tools/generate_data.js (seed = ${SEED})\n\ndb.${collection}.insertMany([\n${lines.join(",\n")}\n]);\n`;
  fs.writeFileSync(path.join(OUT_DIR, fileName), text, "utf8");
  return text.length;
}
const sizes = [];
const out = (file, coll, docs, title) => sizes.push([file, docs.length, writeCollection(file, coll, docs, title)]);
out("01_terms.js", "terms", terms, "نیمسال‌های تحصیلی");
out("02_buildings.js", "buildings", buildings, "ساختمان‌های پردیس");
out("03_classrooms.js", "classrooms", rooms, "کلاس‌ها و آزمایشگاه‌ها");
out("04_dormitories.js", "dormitories", dorms.map((d) => d.doc), "خوابگاه‌های دانشجویی");
out("05_colleges.js", "colleges", colleges, "دانشکده‌ها");
out("06_departments.js", "departments", departments, "گروه‌های آموزشی");
out("07_programs.js", "programs", programs.map((p) => p.doc), "رشته‌ها و مقاطع");
out("08_professors.js", "professors", professors.map((p) => p.doc), "اساتید و اعضای هیئت علمی");
out("09_staff.js", "staff", staff, "کارکنان اداری");
out("10_students.js", "students", students.map((st) => st.doc), "دانشجویان");
out("11_courses.js", "courses", courses, "طرح دروس");
out("12_offerings.js", "offerings", offerings.map((s) => s.doc), "گروه‌های درسی باز شده در هر نیمسال");
out("13_enrollments.js", "enrollments", enrollments, "ثبت‌نام‌ها و کارنامه");
out("14_invoices.js", "invoices", invoices, "صورتحساب شهریه و خدمات");
out("15_books.js", "books", books, "کتاب‌های کتابخانه");
out("16_loans.js", "loans", loans, "امانت‌های کتابخانه");

// ──────────── خلاصهٔ گزارش ────────────
const byStatus = {};
for (const st of students) byStatus[st.doc.status] = (byStatus[st.doc.status] || 0) + 1;
const completed = enrollments.filter((e) => e.status === "completed");
const perTerm = {};
for (const s of offerings) perTerm[s.doc.term] = (perTerm[s.doc.term] || 0) + 1;
const stat = (label, value) => console.log(`  ${label.padEnd(34, " ")} ${value}`);
console.log(`\nseed = ${SEED}  scale = ${SCALE}`);
console.log("\nفایل‌ها:");
for (const [f, n, bytes] of sizes) console.log(`  ${f.padEnd(24, " ")} ${String(n).padStart(6, " ")} سند   ${(bytes / 1024).toFixed(0).padStart(6, " ")} KB`);
console.log("\nآمار:");
stat("وضعیت دانشجویان", JSON.stringify(byStatus));
stat("گروه درسی در هر نیمسال", JSON.stringify(perTerm));
stat("واحد برنامه‌ریزی‌شده / ثبت‌شده", `${plannedAll} / ${sum(students, (st) => st.assigned || 0)}`);
for (const t of Object.keys(plannedByTerm)) stat("  " + t, plannedByTerm[t]);
stat("ثبت‌نام تکمیل‌شده / کل", `${completed.length} / ${enrollments.length}`);
stat("نسبت قبولی (درس‌های نمره‌دار)", `%${(100 * completed.filter((e) => e.grade.passed).length / Math.max(1, completed.length)).toFixed(1)}`);
stat("میانگین بار درسی نیمسال جاری", round2(sum(students.filter((st) => st.doc.status === "studying" || st.doc.status === "probation"), (st) => st.termUnits) / Math.max(1, activeStudents.length)));
stat("اساتید (کل / حق‌التدریس)", `${professors.length} / ${professors.filter((p) => p.doc.employment === "adjunct").length}`);
stat("صورتحساب‌های پرداخت‌نشده", invoices.filter((i) => i.status === "unpaid").length);
stat("امانت (status)", JSON.stringify(loans.reduce((o, l) => { o[l.status] = (o[l.status] || 0) + 1; return o; }, {})));
console.log("");
