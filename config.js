// NurseHub — الاتصال بملف Google Sheets المنشور بصيغة CSV
window.NURSEHUB_CONFIG = {
publishedUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI8uT1pJxXCrodWGLdEIayKCZLW6O_X6ot5D9pEuUCPI4NZTA40HO_gYXTEKzM78Jc7JQY4g9I-2t-/pub",
  // رقم ملف الشيت (من رابطه بين /d/ و /edit). بيخلّي الموقع يقرأ كل ورقة بالاسم حتى لو الـ gid فاضي،
  // بشرط مشاركة الملف: Anyone with the link — Viewer.
  spreadsheetId: "1cJJz0AaMrtU7fDkueh3p1xLWwzK9GxOFd6iLZZb-bSI",

  // الطريقة الأضمن: رقم gid لكل ورقة (موجود في رابط الشيت بعد gid=).
  // اتركه فاضي "" لأي ورقة ما عرفتش الـ gid بتاعها، وهيجرّب القارئ اسم الورقة تلقائيًا.
  sheetGids: {
    AcademicSubjects: "517028391",
    Books: "1134502325",
    Summaries: "939048699",
    QuizQuestions: "723491376",
    Videos: "2085881065",
    SiteSettings: "1012671871",
    CommunityQuestions: "519602177"
  },

  // (اختياري) رابط CSV كامل لورقة معينة، وله الأولوية على sheetGids
  sheetUrls: {
sheetUrls: {
  AcademicSubjects: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI8uT1pJxXCrodWGLdEIayKCZLW6O_X6ot5D9pEuUCPI4NZTA40HO_gYXTEKzM78Jc7JQY4g9I-2t-/pub?gid=517028391&single=true&output=csv",
  Books: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI8uT1pJxXCrodWGLdEIayKCZLW6O_X6ot5D9pEuUCPI4NZTA40HO_gYXTEKzM78Jc7JQY4g9I-2t-/pub?gid=1134502325&single=true&output=csv",
  Summaries: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI8uT1pJxXCrodWGLdEIayKCZLW6O_X6ot5D9pEuUCPI4NZTA40HO_gYXTEKzM78Jc7JQY4g9I-2t-/pub?gid=939048699&single=true&output=csv",
  QuizQuestions: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI8uT1pJxXCrodWGLdEIayKCZLW6O_X6ot5D9pEuUCPI4NZTA40HO_gYXTEKzM78Jc7JQY4g9I-2t-/pub?gid=723491376&single=true&output=csv",
  Videos: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI8uT1pJxXCrodWGLdEIayKCZLW6O_X6ot5D9pEuUCPI4NZTA40HO_gYXTEKzM78Jc7JQY4g9I-2t-/pub?gid=2085881065&single=true&output=csv",
  SiteSettings: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI8uT1pJxXCrodWGLdEIayKCZLW6O_X6ot5D9pEuUCPI4NZTA40HO_gYXTEKzM78Jc7JQY4g9I-2t-/pub?gid=1544167997&single=true&output=csv",
  CommunityQuestions: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI8uT1pJxXCrodWGLdEIayKCZLW6O_X6ot5D9pEuUCPI4NZTA40HO_gYXTEKzM78Jc7JQY4g9I-2t-/pub?gid=519602177&single=true&output=csv"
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
