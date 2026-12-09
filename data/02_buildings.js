// 02_buildings.js — ساختمان‌های پردیس (9 سند)
// دادهٔ نمونهٔ ساختگی؛ تولیدشده با tools/generate_data.js (seed = 1405)

db.buildings.insertMany([
{
  _id: ObjectId("66e62380710c5e3ba24d2a12"),
  code: "B1",
  name: "ساختمان مرکزی (اداری)",
  type: "administrative",
  floors: 3,
  yearBuilt: 1372,
  areaSqm: 4200,
  location: { type: "Point", coordinates: [49.5746, 37.2908] },
  address: "گیلان، رشت، بلوار ولیعصر، پردیس دانشگاه چمران رشت"
},
{
  _id: ObjectId("66e62380710c5e3ba24d2a13"),
  code: "B2",
  name: "ساختمان فنی و مهندسی",
  type: "educational",
  floors: 3,
  yearBuilt: 1378,
  areaSqm: 6800,
  location: { type: "Point", coordinates: [49.5761, 37.292] },
  address: "گیلان، رشت، بلوار ولیعصر، پردیس دانشگاه چمران رشت، ساختمان فنی و مهندسی"
},
{
  _id: ObjectId("66e62380710c5e3ba24d2a14"),
  code: "B3",
  name: "ساختمان علوم پایه",
  type: "educational",
  floors: 3,
  yearBuilt: 1376,
  areaSqm: 5900,
  location: { type: "Point", coordinates: [49.5759, 37.2897] },
  address: "گیلان، رشت، بلوار ولیعصر، پردیس دانشگاه چمران رشت، ساختمان علوم پایه"
},
{
  _id: ObjectId("66e62380710c5e3ba24d2a15"),
  code: "B4",
  name: "ساختمان کشاورزی و منابع طبیعی",
  type: "educational",
  floors: 2,
  yearBuilt: 1384,
  areaSqm: 3600,
  location: { type: "Point", coordinates: [49.5734, 37.2892] },
  address: "گیلان، رشت، بلوار ولیعصر، پردیس دانشگاه چمران رشت، ساختمان کشاورزی و منابع طبیعی"
},
{
  _id: ObjectId("66e62380710c5e3ba24d2a16"),
  code: "B5",
  name: "ساختمان علوم انسانی و ادبیات",
  type: "educational",
  floors: 3,
  yearBuilt: 1381,
  areaSqm: 6100,
  location: { type: "Point", coordinates: [49.5732, 37.2922] },
  address: "گیلان، رشت، بلوار ولیعصر، پردیس دانشگاه چمران رشت، ساختمان علوم انسانی و ادبیات"
},
{
  _id: ObjectId("66e62380710c5e3ba24d2a17"),
  code: "B6",
  name: "ساختمان هنر و معماری",
  type: "educational",
  floors: 2,
  yearBuilt: 1388,
  areaSqm: 3100,
  location: { type: "Point", coordinates: [49.5768, 37.2904] },
  address: "گیلان، رشت، بلوار ولیعصر، پردیس دانشگاه چمران رشت، ساختمان هنر و معماری"
},
{
  _id: ObjectId("66e62380710c5e3ba24d2a18"),
  code: "B7",
  name: "ساختمان پرستاری و علوم پزشکی",
  type: "educational",
  floors: 2,
  yearBuilt: 1391,
  areaSqm: 3400,
  location: { type: "Point", coordinates: [49.5738, 37.2929] },
  address: "گیلان، رشت، بلوار ولیعصر، پردیس دانشگاه چمران رشت، ساختمان پرستاری و علوم پزشکی"
},
{
  _id: ObjectId("66e62380710c5e3ba24d2a19"),
  code: "B8",
  name: "کتابخانه مرکزی",
  type: "library",
  floors: 2,
  yearBuilt: 1379,
  areaSqm: 2900,
  location: { type: "Point", coordinates: [49.5727, 37.2899] },
  address: "گیلان، رشت، بلوار ولیعصر، پردیس دانشگاه چمران رشت، کتابخانه مرکزی"
},
{
  _id: ObjectId("66e62380710c5e3ba24d2a1a"),
  code: "B9",
  name: "سالن ورزشی و استخر",
  type: "sports",
  floors: 1,
  yearBuilt: 1386,
  areaSqm: 2500,
  location: { type: "Point", coordinates: [49.5722, 37.2914] },
  address: "گیلان، رشت، بلوار ولیعصر، پردیس دانشگاه چمران رشت، سالن ورزشی و استخر"
}
]);
