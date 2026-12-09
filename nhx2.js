/* NurseHub — تحديات: حالة اليوم · محاكي OSCE · تحدي ECG
   إضافة مستقلة (بادئة nhx2-)، كل شيء محفوظ على جهاز الطالب. بتتحمّل تلقائيًا من nhx.js — مفيش تعديل في index.html.
   المحتوى الافتراضي مدمج في الملف، وأي صفوف في ورقتي DailyCases / OSCEStations (لو اتضبط gid لهم في config.js) بتحل محله. */
(function () {
  "use strict";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- أدوات ---------- */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function jget(k, d) { try { var v = JSON.parse(lsGet(k)); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { lsSet(k, JSON.stringify(v)); }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function toast(msg, type) { try { showToast(msg, type || "info"); } catch (e) {} }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(arr, r) { r = r || Math.random; var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function list(s) { return String(s || "").split(/\s*\|\s*|\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function pageUrl() { return location.href.split("#")[0]; }

  /* وقت القاهرة */
  function cairo() {
    var f = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }), o = {};
    f.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
    return { date: o.year + "-" + o.month + "-" + o.day, day: Math.floor(Date.UTC(+o.year, +o.month - 1, +o.day) / 864e5), secs: (+o.hour) * 3600 + (+o.minute) * 60 + (+o.second) };
  }
  var LAUNCH = 20796;

  function mk(title, wide) {
    var ov = document.createElement("div"); ov.className = "nhx-ov nhx2" + (wide ? " nhx2-wide" : "");
    ov.innerHTML = '<div class="nhx-box" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><button type="button" class="nhx-x" aria-label="إغلاق">×</button><h3>' + esc(title) + '</h3><div class="nhx-body"></div></div>';
    document.body.appendChild(ov);
    var m = { ov: ov, body: ov.querySelector(".nhx-body"), onclose: null };
    m.open = function () { ov.classList.add("on"); };
    m.close = function () { ov.classList.remove("on"); };
    ov.querySelector(".nhx-x").addEventListener("click", m.close);
    ov.addEventListener("click", function (e) { if (e.target === ov) m.close(); });
    new MutationObserver(function () { if (!ov.classList.contains("on") && m.onclose) m.onclose(); }).observe(ov, { attributes: true, attributeFilter: ["class"] });
    return m;
  }

  /* ---------- قراءة ورقة اختيارية من الشيت ---------- */
  var sheetCache = {};
  function sheet(name) {
    if (sheetCache[name]) return sheetCache[name];
    var cfg = window.NURSEHUB_CONFIG || {}, gid = String((cfg.extraGids || {})[name] || "").trim(), base = String(cfg.publishedUrl || "").trim().replace(/\/+$/, "");
    var P = (!gid || !base || !window.NurseHubAPI || !NurseHubAPI._parseCSV) ? Promise.resolve([]) : new Promise(function (res) {
      var ctrl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
      fetch(base + "?output=csv&single=true&gid=" + encodeURIComponent(gid) + "&_=" + Date.now(), { cache: "no-store", signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { return r.ok ? r.text() : ""; })
        .then(function (txt) {
          clearTimeout(t);
          if (!txt || /^\s*</.test(txt)) return res([]);
          var m = NurseHubAPI._parseCSV(txt), h = (m.shift() || []).map(function (x) { return String(x).replace(/^\uFEFF/, "").trim(); });
          res(m.filter(function (r) { return r.some(function (v) { return String(v).trim(); }); }).map(function (r) {
            var o = {}; h.forEach(function (k, i) { if (k) o[k] = String(r[i] == null ? "" : r[i]).trim(); }); return o;
          }).filter(function (o) { var a = String(o.is_active || "").toLowerCase(); return a === "" || a === "true" || a === "1"; }));
        }).catch(function () { clearTimeout(t); res([]); });
    });
    return (sheetCache[name] = P);
  }

  /* =====================================================================
     1) حالة اليوم
     ===================================================================== */
  var CASES = [
    { patient: "طالبة 19 سنة، سكري نوع 1، جت الطوارئ بقيء وألم في البطن من يومين",
      stages: [["HR 118", "BP 100/64", "RR 28 (عميق وسريع)", "SpO₂ 98%", "Temp 37.2°C"],
        ["نَفَس برائحة فاكهة/أسيتون", "جفاف في الأغشية المخاطية", "وقفت الإنسولين من يومين"],
        ["سكر الدم 480 mg/dL", "pH الدم 7.18 و HCO₃ = 9", "كيتونات في البول ++++"]],
      options: ["الحماض الكيتوني السكري (DKA)", "جلطة رئوية", "التهاب الزايدة الدودية", "نوبة هلع", "صدمة تسممية (Sepsis)"],
      answer: "الحماض الكيتوني السكري (DKA)",
      why: "التنفس العميق السريع (Kussmaul) مع السكر العالي والكيتونات والحموضة = DKA. تمريضيًا: سوائل وريدية، إنسولين وريدي بالمضخة، ومتابعة البوتاسيوم والسكر كل ساعة." },
    { patient: "شاب 30 سنة بعد حادث سيارة، بيشتكي من ضيق نفس شديد",
      stages: [["HR 132", "BP 84/50", "RR 34", "SpO₂ 85%", "Temp 36.8°C"],
        ["القصبة الهوائية مزاحة للجهة المعاكسة", "أوردة الرقبة منتفخة", "ألم شديد في الجانب الأيمن من الصدر"],
        ["غياب أصوات التنفس في الجهة اليمنى", "رنين مفرط (Hyperresonance) بالقرع", "الحالة بتسوء مع كل نفس"]],
      options: ["استرواح صدري توتري (Tension Pneumothorax)", "انصباب تأموري (Tamponade)", "نوبة ربو حادة", "جلطة رئوية", "انصباب جنبي كبير"],
      answer: "استرواح صدري توتري (Tension Pneumothorax)",
      why: "تشخيص إكلينيكي ومش بيستنى أشعة: ثقب إبرة لتفريغ الضغط (needle decompression) فورًا ثم أنبوب صدري. غياب الأصوات مع الرنين المفرط بيفرّقه عن الـ Tamponade والانصباب الجنبي." },
    { patient: "رجل 25 سنة، أخد حقنة مضاد حيوي (بنسلين) من 10 دقايق",
      stages: [["HR 125", "BP 78/40", "RR 26", "SpO₂ 90%", "Temp 37.0°C"],
        ["طفح جلدي وحكة في كل الجسم", "تورّم الشفايف والوجه", "إحساس بضيق في الحلق"],
        ["صفير (Wheeze) وصوت عالي عند الشهيق (Stridor)", "الأعراض بدأت خلال دقايق من الحقنة", "مفيش حمى ولا عدوى"]],
      options: ["صدمة الحساسية (Anaphylaxis)", "نوبة ربو", "إغماء وعائي مبهمي (Vasovagal)", "نوبة هلع", "صدمة تسممية (Sepsis)"],
      answer: "صدمة الحساسية (Anaphylaxis)",
      why: "أول علاج: أدرينالين عضلي في الفخذ (0.3–0.5 mg للبالغ) فورًا، ثم أكسجين وسوائل ووضعية الاستلقاء مع رفع الرجلين. تأخير الأدرينالين هو الخطأ الأخطر." },
    { patient: "رجل 58 سنة، مدخّن، جه الطوارئ بألم في الصدر",
      stages: [["HR 96", "BP 150/92", "RR 20", "SpO₂ 96%", "Temp 36.9°C"],
        ["ألم ضاغط بيمتد للذراع الشمال والفك", "عرق بارد وغثيان", "مستمر أكتر من 40 دقيقة ومش بيروح بالراحة"],
        ["ECG: ارتفاع ST في II وIII وaVF", "التروبونين مرتفع", "مدخّن من 30 سنة"]],
      options: ["احتشاء عضلة القلب السفلي (Inferior STEMI)", "ذبحة صدرية مستقرة", "التهاب التامور", "ارتجاع المريء", "تسلخ الشريان الأورطي"],
      answer: "احتشاء عضلة القلب السفلي (Inferior STEMI)",
      why: "ECG خلال 10 دقايق من الوصول، أسبرين، وتفعيل فريق القسطرة فورًا. في الاحتشاء السفلي لازم تفحص إصابة البطين الأيمن قبل النيتروجليسرين لأن الضغط ممكن ينهار." },
    { patient: "رجل 62 سنة، سكري على إنسولين، لقوه متلخبط وبيعرق",
      stages: [["HR 108", "BP 130/80", "RR 18", "SpO₂ 98%", "Temp 36.4°C"],
        ["تعرّق غزير ورعشة في الإيدين", "تشوّش وكلام غير مفهوم", "خد جرعة الإنسولين وما أكلش"],
        ["سكر الدم 38 mg/dL", "رجع واعي بعد جلوكوز وريدي", "مفيش ضعف في جهة واحدة من الجسم"]],
      options: ["هبوط السكر (Hypoglycemia)", "سكتة دماغية", "الحماض الكيتوني السكري", "تسمم كحولي", "نوبة صرع"],
      answer: "هبوط السكر (Hypoglycemia)",
      why: "لو واعي: قاعدة 15-15، أي 15 جم سكر سريع وتعيد القياس بعد 15 دقيقة. لو فاقد الوعي: جلوكوز وريدي أو جلوكاجون عضلي. قيس السكر قبل أي تشخيص تاني لأي مريض سكر متلخبط." },
    { patient: "سيدة 34 سنة، اتولدت قيصري من 6 أيام، فجأة ضيق نفس",
      stages: [["HR 122", "BP 108/70", "RR 30", "SpO₂ 89%", "Temp 37.3°C"],
        ["ألم في الصدر بيزيد مع الشهيق", "الساق الشمال متورمة وفيها ألم", "مفيش كحة ولا بلغم"],
        ["ECG: تسارع جيبي فقط", "أشعة الصدر شبه طبيعية", "D-dimer مرتفع جدًا"]],
      options: ["جلطة رئوية (Pulmonary Embolism)", "التهاب رئوي", "استرواح صدري", "احتشاء عضلة القلب", "نوبة هلع"],
      answer: "جلطة رئوية (Pulmonary Embolism)",
      why: "التأكيد بالأشعة المقطعية CT-PA. تمريضيًا: أكسجين، وضع نصف جلوس، وتجهيز مضاد التخثر (هيبارين) بأمر الطبيب. والوقاية: حركة مبكرة وجوارب ضاغطة." },
    { patient: "رجل 40 سنة بياخد مسكّنات من شهور، جه بقيء دموي",
      stages: [["HR 130", "BP 82/50", "RR 26", "SpO₂ 95%", "Temp 36.2°C"],
        ["جلد بارد ومبلل وشاحب", "براز أسود قطراني (Melena)", "نبض ضعيف وسريع"],
        ["Hb = 6.8 g/dL", "ملء الشعيرات الدموية أكتر من 4 ثواني", "كمية البول قليلة"]],
      options: ["صدمة نزفية (Hypovolemic Shock)", "صدمة قلبية", "صدمة تسممية", "صدمة تحسسية", "صدمة عصبية"],
      answer: "صدمة نزفية (Hypovolemic Shock)",
      why: "السبب الأرجح قرحة معدة بسبب مسكنات NSAIDs. الأولوية: خطين وريدي كبار، سوائل/دم بأمر الطبيب، أكسجين، ومراقبة الضغط والبول باستمرار." }
  ];
  var DAILY_STAGES = ["العلامات الحيوية", "الفحص والتاريخ", "الفحوصات"];

  function caseFromRow(r) {
    var opts = list(r.options), a = r.answer, i = +a, ans = (a && !isNaN(i) && i >= 1 && i <= opts.length) ? opts[i - 1] : a;
    var s = [list(r.stage1), list(r.stage2), list(r.stage3)];
    if (!r.patient || opts.length < 2 || opts.indexOf(ans) < 0 || !s[0].length || !s[1].length || !s[2].length) return null;
    return { patient: r.patient, stages: s, options: opts, answer: ans, why: r.explanation || "", date: r.date || "" };
  }
  function pickCase() {
    var t = cairo();
    return sheet("DailyCases").then(function (rows) {
      var cs = rows.map(caseFromRow).filter(Boolean), c, idx = 0;
      if (cs.length) {
        var dated = cs.filter(function (x) { return x.date === t.date; });
        if (dated.length) c = dated[0]; else { var und = cs.filter(function (x) { return !x.date; }); if (und.length) { idx = t.day % und.length; c = und[idx]; } }
      }
      if (!c) { idx = t.day % CASES.length; c = CASES[idx]; }
      return { n: Math.max(1, t.day - LAUNCH + 1), day: t.day, c: c, order: shuffle(c.options, rng(t.day * 7919 + 13)) };
    });
  }
  function cstate(day) { var s = jget("nhx2_case", null); if (!s || s.day !== day) s = { day: day, att: [], elim: [], done: false, win: false }; return s; }
  function squares(att) { var m = { G: "🟩", R: "🟥", Y: "🟨" }, s = att.map(function (a) { return m[a]; }); while (s.length < 3) s.push("⬜"); return s.join(""); }
  function untilNext() { var left = 86400 - cairo().secs, h = Math.floor(left / 3600), mi = Math.floor((left % 3600) / 60); return (h ? h + " ساعة و " : "") + mi + " دقيقة"; }
  function finishCase(st) {
    var s = jget("nhx2_cstats", { played: 0, wins: 0, streak: 0, last: 0, dist: [0, 0, 0] });
    s.played++;
    if (st.win) { s.wins++; s.streak = (s.last === st.day - 1) ? s.streak + 1 : 1; s.last = st.day; s.dist[st.att.length - 1]++; } else s.streak = 0;
    jset("nhx2_cstats", s); badge();
  }

  var DM;
  function openDaily() {
    DM = DM || mk("🩺 حالة اليوم");
    DM.body.innerHTML = '<p class="nhx-muted">بنجهّز مريض النهارده…</p>'; DM.open();
    pickCase().then(function (cs) { drawDaily(cs); });
  }
  function drawDaily(cs) {
    var st = cstate(cs.day), c = cs.c, shown = st.done ? 3 : Math.min(3, st.att.length + 1), h = "";
    h += '<p style="color:#ffd9a0;font-weight:800;margin-bottom:.4rem">حالة #' + cs.n + ' — ' + esc(c.patient) + '</p>';
    for (var i = 0; i < shown; i++) {
      h += '<div class="nhx2-stage"><b>المرحلة ' + (i + 1) + ' • ' + DAILY_STAGES[i] + '</b>';
      if (i === 0 && c.stages[0].every(function (x) { return x.length < 26; })) h += '<div class="nhx2-chips">' + c.stages[0].map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div>";
      else h += "<ul>" + c.stages[i].map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      h += "</div>";
    }
    if (!st.done) {
      if (st.att.length) h += '<div class="nhx2-sq" aria-label="محاولاتك">' + squares(st.att) + "</div>";
      h += '<p class="nhx-muted" style="margin:.7rem 0 0">التشخيص الأرجح؟ كل غلطة أو تلميح بيفتح مرحلة جديدة.</p>';
      cs.order.forEach(function (o, k) { var el = st.elim.indexOf(o) >= 0; h += '<button type="button" class="nhx-opt' + (el ? " no" : "") + '" data-o="' + k + '"' + (el ? " disabled" : "") + ">" + esc(o) + "</button>"; });
      if (st.att.length < 2) h += '<div class="nhx-row"><button type="button" class="alt" data-h="1">🟨 اطلب تلميح (المرحلة ' + (st.att.length + 2) + ")</button></div>";
    } else {
      var stats = jget("nhx2_cstats", { played: 0, wins: 0, streak: 0, dist: [0, 0, 0] });
      h += '<div class="nhx2-sq">' + squares(st.att) + "</div>";
      h += '<div class="nhx-res">' + (st.win ? "✅ شخّصت صح: <b>" + esc(c.answer) + "</b>" : "❌ التشخيص الصح: <b>" + esc(c.answer) + "</b>") + "</div>";
      if (c.why) h += '<div class="nhx-fbk">' + esc(c.why) + "</div>";
      h += '<div class="nhx-row"><button type="button" data-s="wa">📲 ابعتها على واتساب</button><button type="button" class="alt" data-s="cp">📋 نسخ النتيجة</button></div>';
      h += '<p class="nhx-muted" style="margin-top:.8rem;text-align:center">لعبت ' + stats.played + " • فوز " + stats.wins + " • سلسلة 🔥 " + stats.streak + "<br>الحالة الجاية بعد " + untilNext() + "</p>";
    }
    DM.body.innerHTML = h;
    DM.body.querySelectorAll("[data-o]").forEach(function (b) { b.addEventListener("click", function () { guess(cs, cs.order[+b.getAttribute("data-o")]); }); });
    var hb = DM.body.querySelector("[data-h]"); if (hb) hb.addEventListener("click", function () { var s = cstate(cs.day); if (s.done || s.att.length >= 2) return; s.att.push("Y"); jset("nhx2_case", s); drawDaily(cs); });
    DM.body.querySelectorAll("[data-s]").forEach(function (b) { b.addEventListener("click", function () { shareCase(cs, b.getAttribute("data-s")); }); });
  }
  function guess(cs, opt) {
    var s = cstate(cs.day); if (s.done) return;
    if (opt === cs.c.answer) { s.att.push("G"); s.done = true; s.win = true; }
    else { s.att.push("R"); s.elim.push(opt); if (s.att.length >= 3) s.done = true; }
    jset("nhx2_case", s); if (s.done) finishCase(s); drawDaily(cs);
  }
  function shareText(cs) {
    var s = cstate(cs.day), stats = jget("nhx2_cstats", { streak: 0 });
    return "NurseHub 🩺 حالة اليوم #" + cs.n + "\n" + squares(s.att) + (s.win ? "  شخّصتها في " + s.att.length + "/3" : "  معرفتهاش المرة دي") + (stats.streak > 1 ? "\n🔥 " + stats.streak + " أيام متتالية" : "") + "\nتعالى قارن نفسك:\n" + pageUrl();
  }
  function shareCase(cs, how) {
    var t = shareText(cs);
    if (how === "wa") { window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener"); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast("اتنسخت النتيجة ✓", "success"); }, function () { window.prompt("انسخ النتيجة:", t); });
    else window.prompt("انسخ النتيجة:", t);
  }
  function badge() {
    var t = cairo(), d = cstate(t.day).done, chip = $("nhx2-chip"), bd = $("nhx2-bd");
    if (chip) chip.hidden = d; if (bd) bd.textContent = d ? "" : "1";
  }

  /* =====================================================================
     2) محاكي OSCE
     ===================================================================== */
  var OSCE = [
    { id: "bp", title: "قياس ضغط الدم", min: 8, scenario: "مريض قاعد في العيادة ومحتاج قياس ضغط الدم بالسماعة والمانوميتر. اضغط الخطوات بالترتيب اللي هتنفذه بيه.",
      steps: ["اغسل إيديك وعرّف نفسك وتأكد من هوية المريض", "اشرح الإجراء للمريض وخد موافقته", "خلّي المريض يرتاح 5 دقايق قاعد وضهره مسنود ورجليه مش متشابكة", "ادعم الذراع على مستوى القلب والكف لفوق", "اختار الكَفّ المناسب للمقاس والفّه حوالين الذراع فوق ثنية الكوع بـ 2–3 سم", "حدد النبض العضدي وحط السماعة عليه", "نفّخ الكَفّ لحد حوالي 30 mmHg فوق اختفاء النبض", "فرّغ الهوا ببطء (2–3 mmHg في الثانية) وسجل أول صوت وآخر صوت", "فرّغ الكَفّ بالكامل وشيله", "نضّف السماعة واغسل إيديك وسجل القراءة"],
      bad: ["نفّخ الكَفّ بسرعة لحد 300 mmHg في كل الحالات", "قيس الضغط فوق كُم الهدوم الضيق", "خلّي المريض يتكلم وهو بيتقاس", "فرّغ الهوا بسرعة عشان المريض ما يتوجعش", "قيس على الذراع اللي فيها كانيولا"] },
    { id: "iv", title: "تركيب كانيولا وريدية", min: 8, scenario: "مريض محتاج كانيولا وريدية لإعطاء محلول. نفّذ الخطوات بالترتيب الصح.",
      steps: ["اغسل إيديك وجهّز العدة (كانيولا مناسبة، مطهر، رباط ضاغط، تثبيت)", "اتأكد من هوية المريض واشرح الإجراء", "حط الرباط الضاغط فوق مكان الوريد بـ 10–15 سم واختار الوريد", "البس الجونتي", "طهّر المكان بحركة دائرية واستنى لحد ما يجف", "ثبّت الجلد بإيدك التانية وأدخل الكانيولا بزاوية 10–30 درجة والـ bevel لفوق", "لما الدم يظهر في الغرفة وطّي الزاوية وادفع الكانيولا وانت بتسحب الإبرة", "فك الرباط الضاغط واضغط على الوريد قدام طرف الكانيولا وشيل الإبرة", "وصّل السدادة أو المحلول وثبّت الكانيولا", "ارمي الإبرة في صندوق الأدوات الحادة واكتب التاريخ والوقت وسجل الإجراء"],
      bad: ["غطّي الإبرة تاني بإيدك بعد ما تشيلها", "طهّر المكان وابدأ الوخز على طول من غير ما تستنى يجف", "سيب الرباط الضاغط على الذراع بعد التركيب", "أدخل الكانيولا بزاوية 90 درجة", "استخدم نفس الإبرة لو أول محاولة فشلت"] },
    { id: "bls", title: "الإنعاش القلبي الرئوي (BLS)", min: 8, scenario: "لقيت شخص بالغ واقع فجأة في الممر. ابدأ الإنعاش القلبي الرئوي الأساسي بالترتيب الصح.",
      steps: ["تأكد إن المكان آمن ليك وللمريض", "افحص الاستجابة: هزّ الكتف ونادي بصوت عالي", "اطلب المساعدة وجيب جهاز الصدمات (AED)", "افحص التنفس والنبض في مدة لا تزيد عن 10 ثواني", "ابدأ ضغطات الصدر: منتصف عظمة القص، عمق 5–6 سم، معدل 100–120 في الدقيقة", "كمّل 30 ضغطة ثم نفسين (مع فتح المجرى الهوائي بإمالة الرأس ورفع الذقن)", "أول ما الـ AED يوصل شغّله وركّب الأقطاب واتبع التعليمات", "كمّل الإنعاش وبدّل مع زميل كل دقيقتين تقريبًا"],
      bad: ["ابدأ بنفسين إنقاذ قبل أي فحص", "اضغط على الصدر بمعدل 60 في الدقيقة", "وقّف الضغطات كل دقيقة وافحص النبض نص دقيقة", "اديله مياه يشرب لو بدأ يتحرك"] }
  ];
  function osceFromRow(r) {
    var s = list(r.steps), b = list(r.distractors || r.bad);
    if (!r.title || s.length < 3) return null;
    return { id: r.id || r.title, title: r.title, min: +r.minutes || 8, scenario: r.scenario || "", steps: s, bad: b };
  }
  var OM;
  function openOsce() {
    OM = OM || mk("🧑‍⚕️ محاكي OSCE");
    OM.onclose = null; OM.body.innerHTML = '<p class="nhx-muted">بنجهّز المحطات…</p>'; OM.open();
    sheet("OSCEStations").then(function (rows) {
      var l = rows.map(osceFromRow).filter(Boolean); if (!l.length) l = OSCE; osceMenu(l);
    });
  }
  function osceMenu(l) {
    var best = jget("nhx2_osce", {}), b = OM.body;
    b.innerHTML = '<p>اختار محطة. عندك وقت محدد، والخطوة الغلط أو في غير وقتها بتنقّص من الدرجة.</p>';
    l.forEach(function (s) {
      var x = best[s.id], el = document.createElement("button"); el.type = "button"; el.className = "nhx-item";
      el.innerHTML = '<span class="nhx-ic">🧑‍⚕️</span><span class="nhx-tx">' + esc(s.title) + "<small>" + s.steps.length + " خطوة • " + s.min + " دقايق" + (x ? " • أفضل نتيجة " + x + "%" : "") + "</small></span>";
      el.addEventListener("click", function () { runStation(s, l); }); b.appendChild(el);
    });
  }
  function runStation(s, l) {
    var total = s.steps.length, items = shuffle(s.steps.map(function (t, i) { return { t: t, ord: i, used: false }; }).concat(s.bad.map(function (t) { return { t: t, ord: -1, used: false }; })));
    var next = 0, pen = 0, done = [], ended = false, t0 = Date.now(), limit = Math.max(1, s.min) * 60, iv;
    var b = OM.body;
    b.innerHTML = '<div class="nhx2-top"><span class="nhx2-timer" id="nhx2-tm"></span><span id="nhx2-sc" class="nhx-muted"></span></div>' +
      '<p>' + esc(s.scenario) + '</p><div class="nhx-res" id="nhx2-msg" aria-live="polite">اضغط أول خطوة هتعملها.</div>' +
      '<b style="color:#5ff3e0;font-size:.85rem">اللي نفّذته:</b><ol class="nhx2-done" id="nhx2-dn"></ol>' +
      '<b style="color:#ffc46e;font-size:.85rem">اختار الخطوة الجاية:</b><div id="nhx2-pool"></div>' +
      '<div class="nhx-row"><button type="button" class="alt" id="nhx2-end">إنهاء المحطة</button></div>';
    var tm = $("nhx2-tm"), sc = $("nhx2-sc"), msg = $("nhx2-msg"), dn = $("nhx2-dn"), pool = $("nhx2-pool");
    function say(t, cls) { msg.className = "nhx-res " + (cls || ""); msg.textContent = t; }
    function paint() {
      sc.textContent = "الدرجة: " + Math.max(0, done.length - pen) + " / " + total + " • أخطاء: " + pen;
      dn.innerHTML = done.map(function (it) { return "<li>" + esc(it.t) + "</li>"; }).join("");
      pool.innerHTML = "";
      items.forEach(function (it) {
        if (it.used) return;
        var el = document.createElement("button"); el.type = "button"; el.className = "nhx-opt"; el.textContent = it.t;
        el.addEventListener("click", function () { tap(it); }); pool.appendChild(el);
      });
    }
    function tick() {
      var left = limit - Math.floor((Date.now() - t0) / 1000); if (left <= 0) { finish("time"); return; }
      tm.textContent = Math.floor(left / 60) + ":" + (left % 60 < 10 ? "0" : "") + left % 60; tm.classList.toggle("low", left <= 60);
    }
    function tap(it) {
      if (ended) return;
      if (it.ord === next) { it.used = true; done.push(it); next++; say("✓ تمام", "ok"); if (next === total) { paint(); finish("all"); return; } }
      else if (it.ord < 0) { it.used = true; pen++; say("✗ خطوة غير صحيحة (-1)", "bad"); }
      else { pen++; say("⚠ الخطوة دي صح، لكن مش دلوقتي (-1)", "bad"); }
      paint();
    }
    function finish(why) {
      if (ended) return; ended = true; clearInterval(iv);
      var pct = Math.max(0, Math.round(100 * (done.length - pen) / total)), best = jget("nhx2_osce", {});
      if (!best[s.id] || pct > best[s.id]) { best[s.id] = pct; jset("nhx2_osce", best); }
      var used = Math.min(limit, Math.floor((Date.now() - t0) / 1000)), g = pct >= 85 ? "ممتاز 🏆" : pct >= 70 ? "جيد 👍" : pct >= 50 ? "محتاج مراجعة" : "لازم تعيد المحطة";
      var missed = s.steps.slice(done.length);
      b.innerHTML = '<div class="nhx-big">' + pct + '%</div><p style="text-align:center;font-weight:800;color:#fff">' + g + (why === "time" ? " — الوقت خلص ⏱" : "") + "</p>" +
        '<p class="nhx-muted" style="text-align:center">خطوات صح: ' + done.length + "/" + total + " • أخطاء: " + pen + " • الوقت: " + Math.floor(used / 60) + ":" + (used % 60 < 10 ? "0" : "") + used % 60 + "</p>" +
        (missed.length ? '<div class="nhx-fbk"><b>الخطوات اللي فاتتك بالترتيب:</b><ol class="nhx2-done">' + missed.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></div>" : '<div class="nhx-fbk">عملت كل الخطوات بالترتيب الصح 👏</div>') +
        '<div class="nhx-row"><button type="button" id="nhx2-again">🔁 أعد المحطة</button><button type="button" class="alt" id="nhx2-back">المحطات</button></div>';
      $("nhx2-again").addEventListener("click", function () { runStation(s, l); }); $("nhx2-back").addEventListener("click", function () { osceMenu(l); });
    }
    $("nhx2-end").addEventListener("click", function () { finish("end"); });
    OM.onclose = function () { clearInterval(iv); ended = true; };
    iv = setInterval(tick, 500); tick(); paint();
  }

  /* =====================================================================
     3) تحدي ECG
     ===================================================================== */
  var SR = 250, SEC = 90, NS = SR * SEC, PPS = 90, CW = 640, CH = 170;
  var RH = {
    nsr: { ar: "إيقاع جيبي طبيعي", en: "Normal Sinus Rhythm", tip: "موجة P قبل كل QRS، والمسافات منتظمة بمعدل 60–100 في الدقيقة." },
    stach: { ar: "تسرّع جيبي", en: "Sinus Tachycardia", tip: "منتظم وسريع (أكتر من 100). دوّر على السبب: ألم، حمى، نزيف، قلق، جفاف." },
    af: { ar: "رجفان أذيني", en: "Atrial Fibrillation", tip: "غير منتظم تمامًا ومفيش موجة P واضحة. خطر جلطات: التحكم في المعدل ومضادات التخثر." },
    flutter: { ar: "رفرفة أذينية", en: "Atrial Flutter", tip: "خط أساس بشكل سنّ المنشار (حوالي 300 في الدقيقة) مع QRS نصه أو ربعه." },
    vt: { ar: "تسرّع بُطيني", en: "Ventricular Tachycardia", tip: "QRS عريض ومنتظم وسريع. من غير نبض: صدمة + إنعاش. ولو في نبض وغير مستقر: صدمة متزامنة." },
    vf: { ar: "رجفان بُطيني", en: "Ventricular Fibrillation", tip: "موجات فوضوية ومفيش QRS. إنعاش فوري وصدمة كهربائية غير متزامنة (Defibrillation)." },
    asys: { ar: "توقف القلب", en: "Asystole", tip: "خط شبه مستقيم. اتأكد من التوصيلات والـ gain، وبعدها إنعاش + أدرينالين، ومفيش صدمة." }
  };
  var KEYS = Object.keys(RH);
  function build(type, r) {
    var a = new Float32Array(NS), i, t, b;
    function g(c, w, amp) { var i0 = Math.max(0, Math.floor((c - 4 * w) * SR)), i1 = Math.min(NS - 1, Math.ceil((c + 4 * w) * SR)); for (var k = i0; k <= i1; k++) { var d = (k / SR - c) / w; a[k] += amp * Math.exp(-d * d); } }
    function qrs(c, amp) { g(c - .035, .012, -.1 * amp); g(c, .012, amp); g(c + .035, .014, -.22 * amp); }
    if (type === "nsr") { for (b = .5; b < SEC; b += .86 + (r() - .5) * .03) { g(b - .16, .035, .13); qrs(b, 1); g(b + .3, .06, .26); } }
    else if (type === "stach") { for (b = .4; b < SEC; b += .44 + (r() - .5) * .01) { g(b - .1, .022, .1); qrs(b, 1); g(b + .19, .04, .2); } }
    else if (type === "af") {
      for (b = .4; b < SEC; b += .3 + r() * .6) { qrs(b, .9 + r() * .2); g(b + .26, .05, .1); }
      var p1 = r() * 6, p2 = r() * 6;
      for (i = 0; i < NS; i++) { t = i / SR; a[i] += .05 * Math.sin(6.28 * 6.1 * t + p1) + .04 * Math.sin(6.28 * 8.3 * t + p2) + (r() - .5) * .03; }
    } else if (type === "flutter") {
      var every = r() < .5 ? 2 : 4;
      for (i = 0; i < NS; i++) { var ph = ((i / SR) / .2) % 1, v = ph < .85 ? ph / .85 : (1 - ph) / .15; a[i] += .22 * (v - .4); }
      for (var k = 1; k * .2 * every < SEC; k++) qrs(k * .2 * every, .85);
    } else if (type === "vt") {
      var jp = r() * 6;
      for (i = 0; i < NS; i++) { t = i / SR; var f = 6.28 * 3 * t + jp; a[i] = .85 * Math.sin(f) + .22 * Math.sin(2 * f + .9) + (r() - .5) * .02; }
    } else if (type === "vf") {
      var fr = [], ph2 = [], am = [], k2;
      for (k2 = 0; k2 < 6; k2++) { fr.push(3.2 + r() * 4); ph2.push(r() * 6.28); am.push(.15 + r() * .2); }
      var ep = r() * 6;
      for (i = 0; i < NS; i++) { t = i / SR; var s = 0; for (k2 = 0; k2 < 6; k2++) s += am[k2] * Math.sin(6.28 * fr[k2] * t + ph2[k2]); a[i] = (.55 + .45 * Math.sin(6.28 * .4 * t + ep)) * s * .8; }
    } else { for (i = 0; i < NS; i++) a[i] = .03 * Math.sin(6.28 * .25 * i / SR) + (r() - .5) * .012; }
    return a;
  }

  var EM, E = null;
  function eStats() { return jget("nhx2_ecg", { best: 0, plays: 0 }); }
  function openEcg() {
    EM = EM || mk("📈 تحدي ECG", true);
    EM.onclose = ecgStop; ecgIntro(); EM.open();
  }
  function ecgStop() { if (E) { E.run = false; if (E.raf) cancelAnimationFrame(E.raf); } }
  function ecgIntro() {
    ecgStop(); var s = eStats();
    EM.body.innerHTML = '<p>5 رسومات قلب بتتولّد قدامك. اقرا الإيقاع واختار الصح من 4 اختيارات.</p><p class="nhx-muted">أفضل نتيجة: ' + s.best + "/5 • عدد المحاولات: " + s.plays + '</p><button type="button" class="nhx-go" id="nhx2-estart">ابدأ التحدي</button>';
    $("nhx2-estart").addEventListener("click", function () { E = { qs: shuffle(KEYS).slice(0, 5), i: 0, score: 0 }; ecgQ(); });
  }
  function ecgQ() {
    ecgStop();
    var key = E.qs[E.i], r = rng((Math.random() * 4e9) >>> 0), sig = build(key, r);
    var others = shuffle(KEYS.filter(function (k) { return k !== key; })).slice(0, 3), opts = shuffle(others.concat(key));
    EM.body.innerHTML = '<p class="nhx-muted" style="margin:0 0 .4rem">سؤال ' + (E.i + 1) + " / 5 • النتيجة: " + E.score + '</p><canvas id="nhx2-cv" class="nhx2-cv" width="' + CW + '" height="' + CH + '" role="img" aria-label="رسم قلب، اختار الإيقاع"></canvas><div class="nhx-q" style="font-size:.95rem;margin:.6rem 0 0">ده إيقاع إيه؟</div><div id="nhx2-eo"></div><div id="nhx2-ef"></div>';
    var eo = $("nhx2-eo"), ef = $("nhx2-ef");
    opts.forEach(function (k) {
      var b = document.createElement("button"); b.type = "button"; b.className = "nhx-opt"; b.innerHTML = esc(RH[k].ar) + ' <small style="opacity:.6;font-family:ui-monospace,monospace">' + RH[k].en + "</small>";
      b.addEventListener("click", function () {
        var ok = k === key; if (ok) E.score++;
        eo.querySelectorAll("button").forEach(function (x, j) { x.disabled = true; if (opts[j] === key) x.classList.add("ok"); else if (x === b) x.classList.add("no"); });
        ef.innerHTML = '<div class="nhx-fbk"><b>' + (ok ? "✅ صح!" : "❌ ده كان: " + esc(RH[key].ar)) + "</b><br>" + esc(RH[key].tip) + '</div><div class="nhx-row"><button type="button" id="nhx2-nx">' + (E.i === 4 ? "شوف النتيجة" : "التالي ←") + "</button></div>";
        $("nhx2-nx").addEventListener("click", function () { E.i++; if (E.i >= 5) ecgEnd(); else ecgQ(); });
      });
      eo.appendChild(b);
    });
    var cv = $("nhx2-cv"), cx = cv.getContext("2d"), t0 = performance.now(), base = CW / PPS;
    var me = E; me.run = true;
    function draw(now) {
      if (!me.run) return;
      if (!reduce) me.raf = requestAnimationFrame(draw);
      var t = base + (reduce ? 0 : (now - t0) / 1000), x, y;
      cx.clearRect(0, 0, CW, CH);
      cx.lineWidth = 1; cx.strokeStyle = "rgba(95,243,224,.07)"; cx.beginPath();
      for (x = 0; x <= CW; x += 16) { cx.moveTo(x, 0); cx.lineTo(x, CH); } for (y = 0; y <= CH; y += 16) { cx.moveTo(0, y); cx.lineTo(CW, y); } cx.stroke();
      cx.strokeStyle = "rgba(95,243,224,.16)"; cx.beginPath();
      for (x = 0; x <= CW; x += 80) { cx.moveTo(x, 0); cx.lineTo(x, CH); } for (y = 0; y <= CH; y += 80) { cx.moveTo(0, y); cx.lineTo(CW, y); } cx.stroke();
      cx.lineWidth = 2.2; cx.lineJoin = "round"; cx.strokeStyle = "#5ff3e0"; cx.shadowColor = "#5ff3e0"; cx.shadowBlur = 6; cx.beginPath();
      for (x = 0; x < CW; x++) {
        var idx = Math.floor((t - (CW - x) / PPS) * SR); idx = ((idx % NS) + NS) % NS;
        y = CH * .6 - sig[idx] * CH * .38; if (x) cx.lineTo(x, y); else cx.moveTo(x, y);
      }
      cx.stroke(); cx.shadowBlur = 0;
    }
    if (reduce) draw(0); else me.raf = requestAnimationFrame(draw);
  }
  function ecgEnd() {
    ecgStop(); var s = eStats(); s.plays++; if (E.score > s.best) s.best = E.score; jset("nhx2_ecg", s);
    var g = E.score === 5 ? "قارئ ECG محترف 🏆" : E.score >= 3 ? "كويس جدًا 👍" : "كمّل تدريب 💪";
    EM.body.innerHTML = '<div class="nhx-big">' + E.score + '/5</div><p style="text-align:center;font-weight:800;color:#fff">' + g + '</p><p class="nhx-muted" style="text-align:center">أفضل نتيجة: ' + s.best + '/5</p><div class="nhx-row"><button type="button" id="nhx2-ra">🔁 جولة جديدة</button><button type="button" class="alt" id="nhx2-rs">📲 شارك</button></div>';
    $("nhx2-ra").addEventListener("click", ecgIntro);
    $("nhx2-rs").addEventListener("click", function () { window.open("https://wa.me/?text=" + encodeURIComponent("NurseHub 📈 تحدي ECG: جبت " + E.score + "/5\nتقدر تكسرني؟\n" + pageUrl()), "_blank", "noopener"); });
  }

  /* =====================================================================
     القائمة + اللوبي
     ===================================================================== */
  var HM;
  function openHub() {
    HM = HM || mk("🎮 تحديات NurseHub");
    var t = cairo(), cd = cstate(t.day), st = jget("nhx2_cstats", { streak: 0 }), oe = jget("nhx2_osce", {}), es = eStats();
    var nO = Object.keys(oe).length;
    HM.body.innerHTML = '<p>تدريب سريع بتلاقيه على جهازك، ومن غير تسجيل.</p>';
    function card(ic, ti, sub, fn) {
      var b = document.createElement("button"); b.type = "button"; b.className = "nhx-item nhx2-card";
      b.innerHTML = '<span class="nhx-ic" style="font-size:1.6rem">' + ic + '</span><span class="nhx-tx">' + esc(ti) + "<small>" + esc(sub) + "</small></span>";
      b.addEventListener("click", function () { HM.close(); fn(); }); HM.body.appendChild(b);
    }
    card("🩺", "حالة اليوم", cd.done ? "خلّصتها ✅ " + squares(cd.att) + " • سلسلة 🔥 " + st.streak : "مريض واحد لكل الدفعة، شخّصه بأقل تلميحات", openDaily);
    card("🧑‍⚕️", "محاكي OSCE", nO ? "جرّبت " + nO + " محطة" : "محطة بمؤقت وقائمة خطوات بالترتيب", openOsce);
    card("📈", "تحدي ECG", es.plays ? "أفضل نتيجة " + es.best + "/5" : "اقرا الإيقاع من رسم القلب", openEcg);
    HM.open();
  }
  function inject() {
    var menu = $("nhx-menu"), dock = $("nhx-dock"); if (!menu || !dock) return false;
    if ($("nhx2-b-hub")) return true;
    var b = document.createElement("button"); b.type = "button"; b.className = "nhx-fb"; b.id = "nhx2-b-hub"; b.innerHTML = '🎮 تحديات <span class="nhx-badge" id="nhx2-bd"></span>';
    menu.insertBefore(b, menu.firstChild);
    b.addEventListener("click", function () { menu.classList.remove("on"); var h = $("nhx-hub"); if (h) h.setAttribute("aria-expanded", "false"); openHub(); });
    var chip = document.createElement("button"); chip.type = "button"; chip.id = "nhx2-chip"; chip.className = "nhx-chip nhx2-chip"; chip.textContent = "🩺 حالة اليوم جاهزة";
    chip.addEventListener("click", openDaily);
    dock.insertBefore(chip, $("nhx-exam") || null);
    badge(); return true;
  }
  var tries = 0, wait = setInterval(function () { if (inject() || ++tries > 50) clearInterval(wait); }, 300);
  if (inject()) clearInterval(wait);
})();
