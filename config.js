// NurseHub — الاتصال بملف Google Sheets المنشور بصيغة CSV
(function () {
  var BASE = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQI8uT1pJxXCrodWGLdEIayKCZLW6O_X6ot5D9pEuUCPI4NZTA40HO_gYXTEKzM78Jc7JQY4g9I-2t-/pub";
  var GIDS = {
    AcademicSubjects: "517028391",
    Books: "1134502325",
    Summaries: "939048699",
    QuizQuestions: "723491376",
    Videos: "2085881065",
    SiteSettings: "1012671871",
    CommunityQuestions: "519602177"
  };
  var URLS = {};
  Object.keys(GIDS).forEach(function (k) {
    URLS[k] = BASE + "?gid=" + GIDS[k] + "&single=true&output=csv";
  });

  window.NURSEHUB_CONFIG = {
    publishedUrl: BASE,
    spreadsheetId: "1cJJz0AaMrtU7fDkueh3p1xLWwzK9GxOFd6iLZZb-bSI",
    sheetGids: GIDS,
    sheetUrls: URLS,
    sheetNames: Object.keys(GIDS),
    cacheMinutes: 3,
    timeoutSeconds: 12
  };
})();
