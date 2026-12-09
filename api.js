/* NurseHub CSV reader — public, read-only Google Sheets connection. */
(function () {
  "use strict";

  const cfg = window.NURSEHUB_CONFIG || {};
  const PUBLISHED_URL = String(cfg.publishedUrl || "").trim().replace(/\/+$/, "");
  const SHEETS = Array.isArray(cfg.sheetNames) ? cfg.sheetNames : [];
  const CACHE_MS = Math.max(0, Number(cfg.cacheMinutes ?? 3)) * 60 * 1000;
  const TIMEOUT_MS = Math.max(3, Number(cfg.timeoutSeconds ?? 12)) * 1000;
  const STORE_KEY = "nursehub_sheets_v1";
  const memory = new Map();
  let lastErrors = {};

  /* ---------- الرابط ---------- */
  function csvUrl(sheet) {
    const direct = String((cfg.sheetUrls || {})[sheet] || "").trim();
    const gid = String((cfg.sheetGids || {})[sheet] || "").trim();
    let url;

    if (direct) {
      url = new URL(direct);
    } else {
      if (!PUBLISHED_URL) throw new Error("لم يتم ضبط رابط Google Sheets المنشور في config.js");
      url = new URL(PUBLISHED_URL);
      url.searchParams.set("output", "csv");
      if (gid) {
        url.searchParams.set("gid", gid);
        url.searchParams.set("single", "true");
      } else {
        url.searchParams.set("sheet", sheet); // احتياطي: بالاسم
      }
    }
    url.searchParams.set("_", String(Date.now()));
    return url.toString();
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
  async function fetchText(name) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(csvUrl(name), { method: "GET", cache: "no-store", signal: ctrl.signal });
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

  async function readSheet(name) {
    const cached = memory.get(name);
    if (cached && Date.now() - cached.time < CACHE_MS) return cached.data;

    let raw;
    try { raw = await fetchText(name); }
    catch (first) { raw = await fetchText(name); } // محاولة ثانية

    const matrix = parseCSV(raw);
    let data = [];
    if (matrix.length) {
      const headers = matrix.shift().map(h => String(h).replace(/^\uFEFF/, "").trim());
      data = matrix
        .filter(r => r.some(v => String(v).trim() !== ""))
        .map(r => {
          const obj = {};
          headers.forEach((header, i) => { if (header) obj[header] = normalize(r[i] ?? ""); });
          return obj;
        });
    }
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
