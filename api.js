/* NurseHub CSV reader — public, read-only Google Sheets connection. */
(function () {
  "use strict";

  const cfg = window.NURSEHUB_CONFIG || {};
  const PUBLISHED_URL = String(cfg.publishedUrl || "").trim().replace(/\/+$/, "");
  const SHEETS = Array.isArray(cfg.sheetNames) ? cfg.sheetNames : [];
  const CACHE_MS = Math.max(0, Number(cfg.cacheMinutes ?? 3)) * 60 * 1000;
  const TIMEOUT_MS = Math.max(3, Number(cfg.timeoutSeconds ?? 12)) * 1000;
  const STORE_KEY = "nursehub_sheets_v2";
  const memory = new Map();
  let lastErrors = {};

  /* ---------- الروابط (بالترتيب، أول رابط يرجّع الورقة الصح هو اللي يتستخدم) ---------- */
  const SPREADSHEET_ID = String(cfg.spreadsheetId || "").trim();
  const REQUIRED = {
    AcademicSubjects: "subject_name", Books: "title", Summaries: "title", QuizQuestions: "question",
    Videos: "title", SiteSettings: ["setting_key", "key"], CommunityQuestions: "question_text"
  };

  function stamp(url) { url.searchParams.set("_", String(Date.now())); return url.toString(); }

  function csvUrls(sheet) {
    const list = [];
    const direct = String((cfg.sheetUrls || {})[sheet] || "").trim();
    const gid = String((cfg.sheetGids || {})[sheet] || "").trim();

    if (direct) list.push({ url: stamp(new URL(direct)), trusted: true });

    if (PUBLISHED_URL && gid) {
      const u = new URL(PUBLISHED_URL);
      u.searchParams.set("output", "csv"); u.searchParams.set("gid", gid); u.searchParams.set("single", "true");
      list.push({ url: stamp(u), trusted: true });
    }
    // قراءة بالاسم عبر gviz (محتاجة الشيت يكون Anyone with the link: Viewer)
    if (SPREADSHEET_ID) {
      const g = new URL("https://docs.google.com/spreadsheets/d/" + SPREADSHEET_ID + "/gviz/tq");
      g.searchParams.set("tqx", "out:csv");
      if (gid) g.searchParams.set("gid", gid); else g.searchParams.set("sheet", sheet);
      list.push({ url: stamp(g), trusted: !!gid });
    }
    // آخر محاولة: الاسم على الرابط المنشور (أحيانًا بيرجّع أول ورقة، فبنتحقق من الأعمدة)
    if (PUBLISHED_URL && !gid) {
      const u = new URL(PUBLISHED_URL);
      u.searchParams.set("output", "csv"); u.searchParams.set("sheet", sheet);
      list.push({ url: stamp(u), trusted: false });
    }
    if (!list.length) throw new Error("لم يتم ضبط رابط Google Sheets المنشور في config.js");
    return list;
  }

  /* ---------- CSV ---------- */
  function parseCSV(input) {
    const rows = [];
    let row = [], field = "", quoted = false;
    for (let i = 0; i < input.length; i++) {
      const c = input[i], next = input[i + 1];
      if (quoted) {
        if (c === '"' && next === '"') { field += '"'; i++; }
        else if (c === '"') quoted = false;
        else field += c;
      } else {
        if (c === '"') quoted = true;
        else if (c === ",") { row.push(field); field = ""; }
        else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
        else if (c !== "\r") field += c;
      }
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  function normalize(value) {
    const s = String(value == null ? "" : value).trim();
    if (!s) return "";
    if (s.toLowerCase() === "true") return true;
    if (s.toLowerCase() === "false") return false;
    return s;
  }

  /* ---------- نسخة محفوظة على الجهاز (تعمل لو النت ضعيف) ---------- */
  function loadStore() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {}; }
    catch (e) { return {}; }
  }
  function saveStore(name, data) {
    try {
      const store = loadStore();
      store[name] = { time: Date.now(), data };
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch (e) { /* التخزين ممتلئ أو غير متاح — نتجاهل */ }
  }

  /* ---------- الجلب ---------- */
  async function fetchText(name, url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(url, { method: "GET", cache: "no-store", signal: ctrl.signal });
      if (!response.ok) throw new Error("تعذرت قراءة ورقة " + name + " (" + response.status + ")");
      const raw = await response.text();
      if (/^\s*</.test(raw)) {
        throw new Error("Google Sheets لم يُرجع CSV للورقة " + name + ". تأكد من نشر هذه الورقة ضمن Publish to web.");
      }
      return raw;
    } catch (e) {
      if (e.name === "AbortError") throw new Error("انتهت مهلة تحميل ورقة " + name);
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  function toObjects(matrix) {
    if (!matrix.length) return { headers: [], data: [] };
    const headers = matrix.shift().map(h => String(h).replace(/^\uFEFF/, "").trim());
    const data = matrix
      .filter(r => r.some(v => String(v).trim() !== ""))
      .map(r => {
        const obj = {};
        headers.forEach((header, i) => { if (header) obj[header] = normalize(r[i] ?? ""); });
        return obj;
      });
    return { headers, data };
  }

  async function readSheet(name) {
    const cached = memory.get(name);
    if (cached && Date.now() - cached.time < CACHE_MS) return cached.data;

    const need = REQUIRED[name];
    let lastErr = null, data = null;
    for (const item of csvUrls(name)) {
      try {
        const raw = await fetchText(name, item.url);
        const parsed = toObjects(parseCSV(raw));
        // لو الرابط رجّع ورقة غلط (غالبًا أول ورقة) نرفضها بدل ما نعرض بيانات خاطئة
        const okHeader = !need || [].concat(need).some(h => parsed.headers.includes(h));
        if (!item.trusted && parsed.headers.length && !okHeader) {
          throw new Error("الرابط رجّع ورقة غير ورقة " + name + ". اضبط رقم gid الخاص بها في config.js");
        }
        data = parsed.data; break;
      } catch (e) { lastErr = e; }
    }
    if (data === null) throw lastErr || new Error("تعذرت قراءة ورقة " + name);

    memory.set(name, { time: Date.now(), data });
    saveStore(name, data);
    return data;
  }

  function buildResult(data) {
    const settings = {};
    (data.SiteSettings || []).forEach(row => {
      const key = String(row.setting_key || row.key || "").trim();
      if (key) settings[key] = row.setting_value ?? row.value ?? "";
    });
    return Object.assign({}, data, { SiteSettings: settings });
  }

  /* آخر نسخة ناجحة محفوظة على الجهاز، للعرض الفوري */
  function getCached() {
    const store = loadStore();
    const names = Object.keys(store);
    if (!names.length) return null;
    const data = {};
    SHEETS.forEach(n => { data[n] = (store[n] && store[n].data) || []; });
    return buildResult(data);
  }

  /* ورقة فاشلة لا تُسقط الموقع كله: نستخدم آخر نسخة محفوظة لها */
  async function getAllData() {
    const store = loadStore();
    lastErrors = {};
    const results = await Promise.allSettled(SHEETS.map(n => readSheet(n)));
    const data = {};
    results.forEach((res, i) => {
      const name = SHEETS[i];
      if (res.status === "fulfilled") {
        data[name] = res.value;
      } else {
        lastErrors[name] = res.reason && res.reason.message ? res.reason.message : String(res.reason);
        data[name] = (store[name] && store[name].data) || [];
        console.warn("NurseHub:", lastErrors[name]);
      }
    });
    return buildResult(data);
  }

  window.NurseHubAPI = {
    getAllData,
    getCached,
    refresh: () => { memory.clear(); return getAllData(); },
    get lastErrors() { return lastErrors; },
    _parseCSV: parseCSV
  };
})();
