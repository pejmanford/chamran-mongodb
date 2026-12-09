"use strict";
// ابزارهای کمکی مولّد داده: تصادف قطعی (seed)، تقویم شمسی، کد ملی، شمارهٔ تماس و قالب‌بندی خروجی mongosh

// ──────────── مولّد اعداد شبه‌تصادفی قطعی ────────────
// با یک seed ثابت، هر بار دقیقاً همان داده‌ها تولید می‌شوند.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class R {
  constructor(seed) { this.next = mulberry32(seed); }
  f() { return this.next(); }
  int(min, max) { return Math.floor(this.f() * (max - min + 1)) + min; }
  pick(arr) { return arr[Math.floor(this.f() * arr.length)]; }
  // انتخاب وزن‌دار: آخرین عنصرِ هر ورودی وزن است و خودِ ورودی برگردانده می‌شود
  pickW(pairs) {
    let sum = 0;
    for (const p of pairs) sum += p[p.length - 1];
    let x = this.f() * sum;
    for (const p of pairs) { x -= p[p.length - 1]; if (x <= 0) return p; }
    return pairs[pairs.length - 1];
  }
  chance(p) { return this.f() < p; }
  // توزیع نرمال استاندارد (Box–Muller)
  gauss() {
    let u = 0, v = 0;
    while (u === 0) u = this.f();
    while (v === 0) v = this.f();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.f() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

// ──────────── تقویم شمسی (الگوریتم jalaali-js) ────────────
const div = (a, b) => ~~(a / b);
const mod = (a, b) => a - ~~(a / b) * b;
const EPOCH_JDN = 2440588; // عدد روز جولینیِ ۱۹۷۰-۰۱-۰۱ میلادی

function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
    + div(153 * mod(gm + 9, 12) + 2, 5)
    + gd - 34840408;
  return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
}

function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461) / 4) * 5 + 308;
  return {
    gd: div(mod(i, 153) / 5) + 1,
    gm: mod(div(i, 153), 12) + 1,
    gy: div(j, 1461) - 100100 + div(8 - mod(div(i, 153), 12) + 1, 6),
  };
}

function jalCal(jy) {
  // سال‌های آغاز قاعدهٔ ۳۳ساله در گاه‌شماری ایرانی
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const gy = jy + 621;
  let leapJ = -14;
  let jp = breaks[0];
  let jump = 0;
  for (let i = 1; i < breaks.length; i++) {
    const jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  const n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  let k = n;
  if (jump - n < 6) k = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(k + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function j2d(jy, jm, jd) {
  const c = jalCal(jy);
  return g2d(c.gy, 3, c.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const c = jalCal(jy);
  const jdn1f = g2d(gy, 3, c.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (c.leap === 1) k += 1;
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
}

function isLeapJal(jy) { return jalCal(jy).leap === 0; }
function jalMonthLen(jy, jm) { return jm <= 6 ? 31 : jm <= 11 ? 30 : isLeapJal(jy) ? 30 : 29; }

// ──────────── تاریخ شمسی ↔ Date ────────────
function jalToDate(jy, jm, jd, hour = 0, minute = 0) {
  return new Date((j2d(jy, jm, jd) - EPOCH_JDN) * 86400000 + hour * 3600000 + minute * 60000);
}
function dateToJal(date) { return d2j(Math.floor(date.getTime() / 86400000) + EPOCH_JDN); }
function addDays(date, n) { return new Date(date.getTime() + n * 86400000); }
function iranDay(date) { return (date.getUTCDay() + 1) % 7; } // شنبه = ۰ … جمعه = ۶
function jalStr(date) {
  const j = dateToJal(date);
  return `${j.jy}/${String(j.jm).padStart(2, "0")}/${String(j.jd).padStart(2, "0")}`;
}

// ──────────── کد ملی ساختگی ────────────
// ۱۰ رقم: ۳ رقم کد شهرستان + ۶ رقم شناسه + ۱ رقم کنترل (طبق الگوریتم استاندارد محاسبه می‌شود)
const NID_REGIONS = ["001", "006", "007", "010", "013", "016", "019", "026", "031", "034", "037", "041", "044", "046", "049", "052", "055", "058", "061", "064", "067", "071", "073", "076", "079", "081", "083", "086", "089", "091", "094", "096", "098", "101", "107", "111", "115", "119", "123", "127", "131", "135", "139", "143", "147", "151", "155", "159", "163", "167", "171", "175", "179", "183", "187", "191", "195", "199"];
function makeNid(r) {
  const body = r.pick(NID_REGIONS) + String(r.int(0, 999999)).padStart(6, "0"); // ۹ رقم
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(body[i]) * (10 - i);
  const rem = sum % 11;
  return body + String(rem < 2 ? rem : 11 - rem);
}

function phoneGen(r) { return "013-3346" + String(r.int(1000, 9999)); }
function mobileGen(r) {
  const pre = r.pick(["0911", "0912", "0913", "0914", "0917", "0918", "0990", "0991", "0992", "0993", "0994", "0995"]);
  return pre + String(r.int(0, 9999999)).padStart(7, "0");
}
function postalCodeGen(r) { return String(r.int(1000000000, 9999999999)); }

// ──────────── قالب‌بندی خروجی برای mongosh ────────────
class Id { constructor(hex) { this.hex = hex; } }
class Dec { constructor(v) { this.v = String(v); } }

// یک مقدار را در یک خط (برای فایل‌های حجیم: یک سند در هر خط)
function js(v) {
  if (v === null || v === undefined) return "null";
  if (typeof v === "string") return JSON.stringify(v);
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new Error("عدد نامعتبر در خروجی");
    return String(v);
  }
  if (typeof v === "boolean") return v ? "true" : "false";
  if (v instanceof Date) return `ISODate("${v.toISOString()}")`;
  if (v instanceof Id) return `ObjectId("${v.hex}")`;
  if (v instanceof Dec) return `NumberDecimal("${v.v}")`;
  if (Array.isArray(v)) return "[" + v.map(js).join(", ") + "]";
  return "{ " + Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => `${k}: ${js(x)}`).join(", ") + " }";
}

// قالب‌بندی خوانا برای کالکشن‌های کوچک: هر فیلد در یک خط، زیرساختارهای ساده در همان خط
const isScalar = (x) => x === null || typeof x !== "object" || x instanceof Date || x instanceof Id || x instanceof Dec;
const isDeep = (x) => (Array.isArray(x) ? x.some((i) => !isScalar(i)) : !isScalar(x) && Object.values(x).some((i) => !isScalar(i)));

function fmt(v, ind = 0) {
  if (isScalar(v)) return js(v);
  const pad = "  ".repeat(ind);
  const pad1 = "  ".repeat(ind + 1);
  if (Array.isArray(v)) {
    if (v.length === 0) return "[]";
    if (v.every(isScalar) && v.length <= 8) return js(v);
    return "[\n" + v.map((x) => pad1 + fmt(x, ind + 1)).join(",\n") + "\n" + pad + "]";
  }
  const entries = Object.entries(v).filter(([, x]) => x !== undefined);
  if (!entries.some(([, x]) => isDeep(x))) return "{ " + entries.map(([k, x]) => `${k}: ${js(x)}`).join(", ") + " }";
  return "{\n" + entries.map(([k, x]) => `${pad1}${k}: ${fmt(x, ind + 1)}`).join(",\n") + "\n" + pad + "}";
}

module.exports = { R, j2d, d2j, isLeapJal, jalMonthLen, jalToDate, dateToJal, addDays, iranDay, jalStr, makeNid, phoneGen, mobileGen, postalCodeGen, Id, Dec, js, fmt };
