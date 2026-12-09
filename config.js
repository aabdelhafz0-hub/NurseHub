// NurseHub — الاتصال بملف Google Sheets المنشور بصيغة CSV
window.NURSEHUB_CONFIG = {
  publishedUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI8uT1pJxXCrodWGLdEIayKCZLW6O_X6ot5D9pEuUCPI4NZTA40HO_gYXTEKzM78Jc7JQY4g9I-2t-/pub",

  // الطريقة الأضمن: رقم gid لكل ورقة (موجود في رابط الشيت بعد gid=).
  // اتركه فاضي "" لأي ورقة ما عرفتش الـ gid بتاعها، وهيجرّب القارئ اسم الورقة تلقائيًا.
  sheetGids: {
    AcademicSubjects: "",
    Books: "",
    Summaries: "",
    QuizQuestions: "",
    Videos: "",
    SiteSettings: "1012671871",
    CommunityQuestions: ""
  },

  // (اختياري) رابط CSV كامل لورقة معينة، وله الأولوية على sheetGids
  sheetUrls: {
    SiteSettings: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI8uT1pJxXCrodWGLdEIayKCZLW6O_X6ot5D9pEuUCPI4NZTA40HO_gYXTEKzM78Jc7JQY4g9I-2t-/pub?gid=1012671871&single=true&output=csv"
  },

  // (اختياري) أوراق التحديات: حالة اليوم وOSCE. اتركها "" وهيستخدم الموقع المحتوى المدمج.
  extraGids: {
    DailyCases: "",
    OSCEStations: ""
  },

  sheetNames: [
    "AcademicSubjects",
    "Books",
    "Summaries",
    "QuizQuestions",
    "Videos",
    "SiteSettings",
    "CommunityQuestions"
  ],
  cacheMinutes: 3,
  timeoutSeconds: 12
};
