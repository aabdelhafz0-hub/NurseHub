/* NurseHub — أدوات الطالب (إضافة مستقلة، كل شيء محفوظ على جهاز الطالب بـ localStorage):
   مصباح · بطاقة · بحث شامل · محفوظاتي · مراجعة أخطائي · عدّاد الامتحان · وردية مذاكرة · حاسبة · فورمات الإرسال */
(function () {
  "use strict";
  var html = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- أدوات عامة ---------- */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function jget(k, d) { try { var v = JSON.parse(lsGet(k)); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { lsSet(k, JSON.stringify(v)); }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function norm(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/[ً-ٰٟ]/g, "")
      .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim();
  }
  function dbx() { try { return DB; } catch (e) { return {}; } }
  function rows(name) { try { return activeRows(dbx()[name] || []); } catch (e) { return []; } }
  function st(key) { try { var v = dbx().SiteSettings && dbx().SiteSettings[key]; return v == null ? "" : String(v).trim(); } catch (e) { return ""; } }
  function toast(msg, type) { try { showToast(msg, type || "info"); } catch (e) {} }
  function go(id) { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }

  /* ---------- سلسلة الأيام ---------- */
  function dayNum() { var d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function updateStreak() {
    var s = jget("nhx_streak", null), t = dayNum();
    if (!s || typeof s.last !== "number") s = { last: t, count: 1 };
    else if (t - s.last === 1) s = { last: t, count: s.count + 1 };
    else if (t - s.last > 1) s = { last: t, count: 1 };
    jset("nhx_streak", s);
    return s.count;
  }
  var streak = updateStreak();
  function level(n) {
    if (n >= 14) return "قائد وردية";
    if (n >= 7) return "ممرض/ة خبير";
    if (n >= 3) return "ممرض/ة متمرس";
    return "ممرض/ة مبتدئ";
  }

  /* ---------- نافذة عامة ---------- */
  function mk(title) {
    var ov = document.createElement("div"); ov.className = "nhx-ov";
    ov.innerHTML = '<div class="nhx-box" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><button type="button" class="nhx-x" aria-label="إغلاق">×</button><h3>' + esc(title) + '</h3><div class="nhx-body"></div></div>';
    document.body.appendChild(ov);
    var m = { ov: ov, body: ov.querySelector(".nhx-body") };
    m.open = function () { ov.classList.add("on"); };
    m.close = function () { ov.classList.remove("on"); };
    ov.querySelector(".nhx-x").addEventListener("click", m.close);
    ov.addEventListener("click", function (e) { if (e.target === ov) m.close(); });
    return m;
  }
  addEventListener("keydown", function (e) {
    if (e.key === "Escape") document.querySelectorAll(".nhx-ov.on").forEach(function (o) { o.classList.remove("on"); });
  });

  function boot() {
    /* ===== المصباح ===== */
    var ov = document.createElement("div"); ov.id = "nhx-lamp"; ov.setAttribute("aria-hidden", "true");
    document.body.appendChild(ov);
    ov.style.setProperty("--r", Math.max(150, Math.min(260, innerWidth * 0.3)) + "px");
    var lx = innerWidth / 2, ly = innerHeight / 2, tx = lx, ty = ly, running = false;
    function paint() { ov.style.setProperty("--x", lx.toFixed(1) + "px"); ov.style.setProperty("--y", ly.toFixed(1) + "px"); }
    function lampOn() { return html.classList.contains("nhx-lamp-on"); }
    function loop() {
      if (!lampOn() || !html.classList.contains("dark")) { running = false; return; }
      if (reduce) { lx = tx; ly = ty; } else { lx += (tx - lx) * 0.18; ly += (ty - ly) * 0.18; }
      paint(); requestAnimationFrame(loop);
    }
    function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }
    function move(cx, cy) { tx = cx; ty = cy; if (lampOn()) kick(); }
    addEventListener("pointermove", function (e) { move(e.clientX, e.clientY); }, { passive: true });
    addEventListener("touchstart", function (e) { var t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
    addEventListener("touchmove", function (e) { var t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
    paint();

    /* ===== القائمة (Dock) ===== */
    var dock = document.createElement("div"); dock.id = "nhx-dock";
    dock.innerHTML =
      '<div id="nhx-menu">' +
      '<button class="nhx-fb" type="button" id="nhx-b-search">🔍 بحث <small>(Ctrl+K)</small></button>' +
      '<button class="nhx-fb" type="button" id="nhx-b-saved">⭐ محفوظاتي</button>' +
      '<button class="nhx-fb" type="button" id="nhx-b-review">🔁 مراجعة أخطائي <span class="nhx-badge" id="nhx-bd2"></span></button>' +
      '<button class="nhx-fb" type="button" id="nhx-b-calc">🧮 حاسبة التمريض</button>' +
      '<button class="nhx-fb" type="button" id="nhx-b-timer">⏱ وردية مذاكرة</button>' +
      '<button class="nhx-fb" type="button" id="nhx-lampbtn" aria-pressed="false" title="السيدة صاحبة المصباح">🪔 المصباح</button>' +
      '<button class="nhx-fb" type="button" id="nhx-cardbtn">🪪 بطاقتي</button>' +
      '</div>' +
      '<button class="nhx-fb" type="button" id="nhx-hub" aria-expanded="false" aria-controls="nhx-menu">🩺 أدوات <span class="nhx-badge" id="nhx-bd"></span></button>' +
      '<div class="nhx-chip" id="nhx-exam" hidden></div>';
    document.body.appendChild(dock);
    var $ = function (id) { return document.getElementById(id); };
    var menu = $("nhx-menu"), hub = $("nhx-hub");
    function menuToggle(on) {
      var v = typeof on === "boolean" ? on : !menu.classList.contains("on");
      menu.classList.toggle("on", v); hub.setAttribute("aria-expanded", v ? "true" : "false");
    }
    hub.addEventListener("click", function (e) { e.stopPropagation(); menuToggle(); });
    document.addEventListener("click", function (e) { if (!dock.contains(e.target)) menuToggle(false); });
    function tool(id, fn) { $(id).addEventListener("click", function () { menuToggle(false); fn(); }); }

    var lb = $("nhx-lampbtn");
    function setLamp(on) {
      html.classList.toggle("nhx-lamp-on", on);
      lb.setAttribute("aria-pressed", on ? "true" : "false");
      lsSet("nhx_lamp", on ? "1" : "0");
      if (on) kick();
    }
    lb.addEventListener("click", function () { setLamp(!lampOn()); });
    if (lsGet("nhx_lamp") === "1") setLamp(true);
    new MutationObserver(function () { if (lampOn()) kick(); }).observe(html, { attributes: true, attributeFilter: ["class"] });

    /* ===== البحث الشامل ===== */
    var S = mk("بحث في الموقع");
    S.body.innerHTML = '<input id="nhx-q" type="search" autocomplete="off" aria-label="بحث" placeholder="ملخص، كتاب، فيديو، مادة أو سؤال…"><div id="nhx-sres"></div>';
    var sq = S.body.querySelector("#nhx-q"), sres = S.body.querySelector("#nhx-sres");
    function addItem(host, ic, title, sub, fn) {
      var b = document.createElement("button"); b.type = "button"; b.className = "nhx-item";
      b.innerHTML = '<span class="nhx-ic">' + ic + '</span><span class="nhx-tx">' + esc(title) + "<small>" + esc(sub) + "</small></span>";
      b.addEventListener("click", fn); host.appendChild(b);
    }
    function hit(q, arr) { return arr.some(function (v) { return norm(v).indexOf(q) !== -1; }); }
    function renderSearch() {
      var q = norm(sq.value); sres.innerHTML = "";
      if (!q) { sres.innerHTML = '<p class="nhx-muted" style="margin-top:.8rem">اكتب اسم الملخص أو الكتاب أو المادة…</p>'; return; }
      var n = 0, MAX = 30;
      function room() { return n < MAX; }
      rows("Summaries").forEach(function (s) {
        if (room() && hit(q, [s.title, s.tag, s.category, s.subject_name, s.author])) { n++; addItem(sres, "📝", s.title, "ملخص" + (s.tag ? " • " + s.tag : ""), function () { S.close(); try { openSummaryModal(String(s.id || s.title)); } catch (e) {} }); }
      });
      rows("Books").forEach(function (b) {
        if (room() && hit(q, [b.title, b.year])) { n++; addItem(sres, "📚", b.title, "كتاب" + (b.year ? " • " + b.year : ""), function () { S.close(); var u = ""; try { u = cleanUrl(b.file_url); } catch (e) {} if (u) window.open(u, "_blank", "noopener"); else go("books-section"); }); }
      });
      rows("Videos").forEach(function (v) {
        if (room() && hit(q, [v.title, v.description, v.subject_name])) { n++; addItem(sres, "🎬", v.title, "فيديو" + (v.duration ? " • " + v.duration : ""), function () { S.close(); try { openVideoModal(String(v.title || ""), String(v.description || ""), String(v.video_url || "")); } catch (e) {} }); }
      });
      rows("AcademicSubjects").forEach(function (a) {
        if (room() && hit(q, [a.subject_name, a.description])) { n++; addItem(sres, "🎓", a.subject_name, "مادة • الفرقة " + a.year, function () { S.close(); try { selectYear(Number(a.year)); } catch (e) {} go("years-section"); }); }
      });
      (dbx().CommunityQuestions || []).forEach(function (c) {
        if (room() && ["approved", "published", "مقبول", "منشور"].indexOf(String(c.status || "").toLowerCase()) !== -1 && hit(q, [c.question_text, c.answer_text, c.subject])) {
          n++; addItem(sres, "💬", String(c.question_text || "").slice(0, 90), "سؤال من زميل", function () { S.close(); go("community-section"); });
        }
      });
      if (!n) sres.innerHTML = '<p class="nhx-muted" style="margin-top:.8rem">مفيش نتيجة… جرّب كلمة تانية أو اسأل زميلك 🙂</p>';
    }
    function openSearch() { S.open(); renderSearch(); setTimeout(function () { sq.focus(); sq.select(); }, 50); }
    sq.addEventListener("input", renderSearch);
    tool("nhx-b-search", openSearch);
    addEventListener("keydown", function (e) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); openSearch(); }
      else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(tag)) { e.preventDefault(); openSearch(); }
    });

    /* ===== محفوظاتي (⭐) ===== */
    var FK = "nhx_favs";
    function favKey(type, id) { return type + ":" + id; }
    function decorate() {
      [["summaries-grid", "s"], ["books-grid", "b"]].forEach(function (cfg) {
        var grid = $(cfg[0]); if (!grid) return;
        grid.querySelectorAll(".card-hover").forEach(function (card) {
          if (card.querySelector(".nhx-star")) return;
          var id, title;
          if (cfg[1] === "s") { var btn = card.querySelector("[data-summary-id]"); if (!btn) return; id = btn.getAttribute("data-summary-id"); var h = card.querySelector("h3"); title = h ? h.textContent : id; }
          else { var h3 = card.querySelector("h3"); if (!h3) return; title = h3.textContent; id = title; }
          var key = favKey(cfg[1], id), star = document.createElement("button");
          star.type = "button"; star.className = "nhx-star"; star.setAttribute("aria-label", "حفظ في محفوظاتي");
          function sync() { var on = !!jget(FK, {})[key]; star.classList.toggle("on", on); star.textContent = on ? "★" : "☆"; star.setAttribute("aria-pressed", on ? "true" : "false"); }
          star.addEventListener("click", function (e) {
            e.preventDefault(); e.stopPropagation();
            var f = jget(FK, {});
            if (f[key]) delete f[key]; else { f[key] = { t: cfg[1], id: id, title: title }; toast("اتحفظ في محفوظاتي ⭐", "success"); }
            jset(FK, f); sync();
          });
          sync(); card.appendChild(star);
        });
      });
    }
    ["summaries-grid", "books-grid"].forEach(function (id) {
      var g = $(id); if (g) new MutationObserver(decorate).observe(g, { childList: true });
    });
    decorate();
    var V = mk("محفوظاتي");
    function renderSaved() {
      var f = jget(FK, {}), keys = Object.keys(f); V.body.innerHTML = "";
      if (!keys.length) { V.body.innerHTML = '<p class="nhx-muted">لسه مفيش حاجة محفوظة. دوس على ☆ في أي ملخص أو كتاب عشان يظهر هنا.</p>'; return; }
      keys.forEach(function (k) {
        var it = f[k], row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px;align-items:center";
        var b = document.createElement("button"); b.type = "button"; b.className = "nhx-item"; b.style.marginTop = ".4rem";
        b.innerHTML = '<span class="nhx-ic">' + (it.t === "s" ? "📝" : "📚") + '</span><span class="nhx-tx">' + esc(it.title) + "<small>" + (it.t === "s" ? "ملخص" : "كتاب") + "</small></span>";
        b.addEventListener("click", function () {
          V.close();
          if (it.t === "s") { try { openSummaryModal(String(it.id)); } catch (e) {} }
          else { var bk = rows("Books").filter(function (x) { return String(x.title) === String(it.id); })[0], u = ""; try { u = bk ? cleanUrl(bk.file_url) : ""; } catch (e) {} if (u) window.open(u, "_blank", "noopener"); else go("books-section"); }
        });
        var rm = document.createElement("button"); rm.type = "button"; rm.className = "nhx-item"; rm.style.cssText = "width:auto;margin-top:.4rem;padding:.6rem .8rem"; rm.textContent = "🗑"; rm.setAttribute("aria-label", "حذف من المحفوظات");
        rm.addEventListener("click", function () { var g = jget(FK, {}); delete g[k]; jset(FK, g); renderSaved(); decorate(); document.querySelectorAll(".nhx-star").forEach(function (s) { s.remove(); }); decorate(); });
        row.appendChild(b); row.appendChild(rm); V.body.appendChild(row);
      });
    }
    tool("nhx-b-saved", function () { renderSaved(); V.open(); });

    /* ===== مراجعة أخطائي (تكرار متباعد) ===== */
    var MK = "nhx_mistakes", DAY = 864e5, STEPS = [1, 3, 7];
    function qKey(q) { return "q:" + ((q.id !== undefined && q.id !== "") ? q.id : q.question); }
    function qOpts(q) { return (q._options && q._options.length) ? q._options : [q.option_1, q.option_2, q.option_3, q.option_4].filter(function (x) { return x !== "" && x != null; }); }
    function dueCount() { var m = jget(MK, {}), n = 0, now = Date.now(); Object.keys(m).forEach(function (k) { if (m[k].due <= now) n++; }); return n; }
    function badge() { var n = dueCount(); $("nhx-bd").textContent = n ? n : ""; $("nhx-bd2").textContent = n ? n : ""; }
    if (typeof window.selectOption === "function") {
      var origSel = window.selectOption;
      window.selectOption = function (i) {
        var q, was = false;
        try { q = activeRows(DB.QuizQuestions)[currentQuestionIndex]; was = answered; } catch (e) {}
        var r = origSel.apply(this, arguments);
        try {
          if (q && !was && answered && Number(i) !== Number(q.correct_option_index)) {
            var m = jget(MK, {});
            m[qKey(q)] = { q: String(q.question), o: qOpts(q).map(String), c: Number(q.correct_option_index), r: String(q.rationale || ""), due: Date.now(), lvl: 0 };
            jset(MK, m); badge();
          }
        } catch (e) {}
        return r;
      };
    }
    var R = mk("مراجعة أخطائي");
    function reviewNext(force) {
      var m = jget(MK, {}), now = Date.now(), b = R.body; b.innerHTML = "";
      var keys = Object.keys(m).filter(function (k) { return force || m[k].due <= now; }).sort(function (a, c) { return m[a].due - m[c].due; });
      if (!keys.length) {
        var total = Object.keys(m).length;
        b.innerHTML = total ? '<p>مفيش أسئلة مستحقة دلوقتي 👌 عندك ' + total + ' سؤال هيرجعولك في مواعيدهم.</p><button type="button" class="nhx-go" id="nhx-all">راجعهم كلهم دلوقتي</button>'
          : '<p>لسه ما غلطتش في أي سؤال 👏 جاوب في قسم "اختبر نفسك" والأسئلة اللي هتغلط فيها هتظهر هنا وتتكرر بالتباعد.</p>';
        var a = b.querySelector("#nhx-all"); if (a) a.addEventListener("click", function () { reviewNext(true); });
        badge(); return;
      }
      var key = keys[0], it = m[key], done = false;
      var h = document.createElement("div"); h.innerHTML = '<p>متبقي ' + keys.length + "</p>";
      var q = document.createElement("div"); q.className = "nhx-q"; q.textContent = it.q;
      b.appendChild(h); b.appendChild(q);
      var btns = it.o.map(function (o, idx) {
        var x = document.createElement("button"); x.type = "button"; x.className = "nhx-opt"; x.textContent = o;
        x.addEventListener("click", function () {
          if (done) return; done = true;
          var ok = idx === it.c, g = jget(MK, {}), cur = g[key];
          if (cur) {
            if (ok) { cur.lvl++; if (cur.lvl > STEPS.length) delete g[key]; else cur.due = Date.now() + STEPS[cur.lvl - 1] * DAY; }
            else { cur.lvl = 0; cur.due = Date.now() + 10 * 60 * 1000; }
            jset(MK, g);
          }
          btns.forEach(function (y, k) { y.disabled = true; if (k === it.c) y.classList.add("ok"); else if (k === idx) y.classList.add("no"); });
          var fb = document.createElement("div"); fb.className = "nhx-fbk";
          fb.textContent = (ok ? "✓ تمام! " : "✗ مش دي. ") + (it.r || "");
          var nx = document.createElement("button"); nx.type = "button"; nx.className = "nhx-go"; nx.textContent = "التالي";
          nx.addEventListener("click", function () { reviewNext(force); });
          b.appendChild(fb); b.appendChild(nx); badge();
        });
        b.appendChild(x); return x;
      });
    }
    tool("nhx-b-review", function () { reviewNext(false); R.open(); });
    badge();

    /* ===== عدّاد الامتحان (من SiteSettings: exam_date بصيغة 2027-01-10 و exam_name) ===== */
    function examTick() {
      var chip = $("nhx-exam"), d = st("exam_date"), m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(d);
      if (!m) { chip.hidden = true; return; }
      var t = new Date(+m[1], +m[2] - 1, +m[3]), n = new Date(), t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate());
      var days = Math.round((t - t0) / DAY);
      if (days < 0) { chip.hidden = true; return; }
      var name = st("exam_name");
      chip.textContent = days === 0 ? "🎯 النهارده امتحان " + name + " — بالتوفيق!" : "⏳ باقي " + days + " يوم" + (name ? " على " + name : "");
      chip.hidden = false;
    }
    examTick(); setInterval(examTick, 3000);

    /* ===== وردية مذاكرة ===== */
    var T = { dur: 1500, left: 1500, end: 0, run: false }, tb = $("nhx-b-timer");
    var TM = mk("وردية مذاكرة");
    TM.body.innerHTML = '<div class="nhx-big" id="nhx-tm">25:00</div><div class="nhx-tube" aria-hidden="true"><i id="nhx-tf"></i></div>' +
      '<div class="nhx-row"><button type="button" id="nhx-t1">ابدأ</button><button type="button" id="nhx-t2" class="alt">إعادة</button></div>' +
      '<label for="nhx-td">مدة الوردية</label><select id="nhx-td"><option value="15">15 دقيقة</option><option value="25" selected>25 دقيقة</option><option value="45">45 دقيقة</option></select>' +
      '<p id="nhx-tc" style="margin-top:.8rem"></p>';
    function fmt(s) { s = Math.max(0, Math.round(s)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }
    function paintT() {
      var tmEl = $("nhx-tm"), f = $("nhx-tf");
      tmEl.textContent = fmt(T.left); f.style.width = ((1 - T.left / T.dur) * 100).toFixed(1) + "%";
      $("nhx-t1").textContent = T.run ? "إيقاف مؤقت" : (T.left < T.dur ? "كمّل" : "ابدأ");
      $("nhx-tc").textContent = "ورديات مكتملة: " + (jget("nhx_shifts", 0)) + " ✅";
      tb.textContent = T.run ? "⏱ " + fmt(T.left) : "⏱ وردية مذاكرة";
    }
    function chime() {
      try {
        var ac = new (window.AudioContext || window.webkitAudioContext)();
        [0, 0.25, 0.5].forEach(function (d) {
          var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d;
          o.frequency.value = 880; o.connect(g); g.connect(ac.destination);
          g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .2);
          o.start(t); o.stop(t + .22);
        });
      } catch (e) {}
    }
    setInterval(function () {
      if (T.run) {
        T.left = (T.end - Date.now()) / 1000;
        if (T.left <= 0) { T.run = false; T.left = 0; jset("nhx_shifts", jget("nhx_shifts", 0) + 1); chime(); toast("خلصت الوردية! خد استراحة 5 دقايق ☕", "success"); }
      }
      paintT();
    }, 500);
    $("nhx-t1").addEventListener("click", function () {
      if (T.run) { T.run = false; T.left = (T.end - Date.now()) / 1000; }
      else { if (T.left <= 0) T.left = T.dur; T.end = Date.now() + T.left * 1000; T.run = true; }
      paintT();
    });
    $("nhx-t2").addEventListener("click", function () { T.run = false; T.left = T.dur; paintT(); });
    $("nhx-td").addEventListener("change", function () { if (!T.run) { T.dur = T.left = (+this.value) * 60; paintT(); } });
    tool("nhx-b-timer", function () { paintT(); TM.open(); });
    paintT();

    /* ===== حاسبة التمريض ===== */
    var C = mk("حاسبة التمريض");
    C.body.innerHTML =
      '<div class="nhx-tabs" role="tablist">' +
      '<button type="button" class="nhx-tab" role="tab" data-t="drip" aria-selected="true">نقط المحلول</button>' +
      '<button type="button" class="nhx-tab" role="tab" data-t="bmi" aria-selected="false">BMI</button>' +
      '<button type="button" class="nhx-tab" role="tab" data-t="gcs" aria-selected="false">GCS</button>' +
      '<button type="button" class="nhx-tab" role="tab" data-t="vit" aria-selected="false">علامات طبيعية</button></div>' +
      '<div id="nhx-cp"></div>' +
      '<p class="nhx-warn">⚠ للتعلّم والتدريب فقط. في الشغل الفعلي اتبع بروتوكول المستشفى وراجع الجرعات مع المسؤول.</p>';
    var cp = C.body.querySelector("#nhx-cp");
    var panels = {
      drip: '<label for="c-v">حجم المحلول (مل)</label><input id="c-v" type="number" inputmode="decimal" min="0" value="500">' +
        '<label for="c-h">مدة التسريب (ساعات)</label><input id="c-h" type="number" inputmode="decimal" min="0" step="0.25" value="4">' +
        '<label for="c-d">معامل النقطة (نقطة/مل)</label><select id="c-d"><option value="10">10</option><option value="15">15</option><option value="20" selected>20</option><option value="60">60 (ميكرو)</option></select><div class="nhx-res" id="c-o"></div>',
      bmi: '<label for="c-w">الوزن (كجم)</label><input id="c-w" type="number" inputmode="decimal" min="0" value="70"><label for="c-ht">الطول (سم)</label><input id="c-ht" type="number" inputmode="decimal" min="0" value="170"><div class="nhx-res" id="c-o"></div>',
      gcs: '<label for="c-e">فتح العين (E)</label><select id="c-e"><option value="4">4 تلقائي</option><option value="3">3 للصوت</option><option value="2">2 للألم</option><option value="1">1 لا يفتح</option></select>' +
        '<label for="c-vv">الكلام (V)</label><select id="c-vv"><option value="5">5 موجّه</option><option value="4">4 مرتبك</option><option value="3">3 كلمات غير مناسبة</option><option value="2">2 أصوات غير مفهومة</option><option value="1">1 لا يتكلم</option></select>' +
        '<label for="c-m">الحركة (M)</label><select id="c-m"><option value="6">6 يطيع الأوامر</option><option value="5">5 يحدّد الألم</option><option value="4">4 يسحب من الألم</option><option value="3">3 انثناء غير طبيعي</option><option value="2">2 بسط غير طبيعي</option><option value="1">1 لا حركة</option></select><div class="nhx-res" id="c-o"></div>',
      vit: '<table class="nhx-table"><tr><td>النبض (بالغ)</td><td>60–100 /min</td></tr><tr><td>التنفس</td><td>12–20 /min</td></tr><tr><td>ضغط الدم</td><td>90–120 / 60–80 mmHg</td></tr><tr><td>الحرارة</td><td>36.5–37.5 °C</td></tr><tr><td>تشبّع الأكسجين SpO₂</td><td>95–100 %</td></tr><tr><td>سكر صائم</td><td>70–100 mg/dL</td></tr></table>'
    };
    function calc(t) {
      var o = cp.querySelector("#c-o"), g = function (id) { return parseFloat(cp.querySelector("#" + id).value); };
      if (t === "drip") {
        var v = g("c-v"), h = g("c-h"), d = g("c-d");
        o.innerHTML = (v > 0 && h > 0) ? "السرعة: <b>" + (v / h).toFixed(1) + "</b> مل/ساعة<br>النقط: <b>" + Math.round(v * d / (h * 60)) + "</b> نقطة/دقيقة" : "اكتب الحجم والمدة";
      } else if (t === "bmi") {
        var w = g("c-w"), ht = g("c-ht");
        if (w > 0 && ht > 0) { var b = w / Math.pow(ht / 100, 2), c = b < 18.5 ? "نحافة" : b < 25 ? "وزن طبيعي" : b < 30 ? "زيادة وزن" : "سمنة"; o.innerHTML = "BMI = <b>" + b.toFixed(1) + "</b> — " + c; } else o.textContent = "اكتب الوزن والطول";
      } else if (t === "gcs") {
        var s = g("c-e") + g("c-vv") + g("c-m");
        o.innerHTML = "المجموع: <b>" + s + "</b> / 15 — " + (s >= 13 ? "إصابة خفيفة" : s >= 9 ? "متوسطة" : "شديدة (≤ 8)");
      }
    }
    function showTab(t) {
      C.body.querySelectorAll(".nhx-tab").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.t === t ? "true" : "false"); });
      cp.innerHTML = panels[t];
      cp.querySelectorAll("input,select").forEach(function (el) { el.addEventListener("input", function () { calc(t); }); el.addEventListener("change", function () { calc(t); }); });
      calc(t);
    }
    C.body.querySelectorAll(".nhx-tab").forEach(function (b) { b.addEventListener("click", function () { showTab(b.dataset.t); }); });
    tool("nhx-b-calc", function () { showTab("drip"); C.open(); });

    /* ===== فورمات الإرسال (من SiteSettings: question_form_url و contribute_form_url) ===== */
    function formUrl(k) { var u = ""; try { u = cleanUrl(st(k)); } catch (e) {} return u; }
    function copy(t) { try { if (t && navigator.clipboard) navigator.clipboard.writeText(t); } catch (e) {} }
    if (typeof window.handleQuestionSubmit === "function") {
      var oq = window.handleQuestionSubmit;
      window.handleQuestionSubmit = function (e) {
        var u = formUrl("question_form_url");
        if (!u) return oq.apply(this, arguments);
        e.preventDefault();
        var t = document.getElementById("q-text"); copy(t ? t.value.trim() : "");
        window.open(u, "_blank", "noopener");
        toast("فتحنالك الفورم، وسؤالك اتنسخ — الصقه هناك 📋", "success");
      };
    }
    if (typeof window.handleContributeSubmit === "function") {
      var oc = window.handleContributeSubmit;
      window.handleContributeSubmit = function (e) {
        var u = formUrl("contribute_form_url");
        if (!u) return oc.apply(this, arguments);
        e.preventDefault();
        window.open(u, "_blank", "noopener");
        try { closeModal("contribute-modal"); } catch (x) {}
      };
    }
    /* لو في فورم للمساهمة، خلّي زرار "شارك بملخصك" يفتحه مباشرة */
    if (typeof window.openContributeModal === "function") {
      var oo = window.openContributeModal;
      window.openContributeModal = function () {
        var u = formUrl("contribute_form_url");
        if (u) window.open(u, "_blank", "noopener"); else oo.apply(this, arguments);
      };
    }

    /* ===== بطاقة الممرض/ة ===== */
    var YEARS = ["الفرقة الأولى", "الفرقة الثانية", "الفرقة الثالثة", "الفرقة الرابعة"];
    var CM = mk("بطاقة الممرض/ة");
    CM.body.innerHTML =
      '<p>اكتب اسمك مرة واحدة وهنطلعلك بطاقة تنزّلها وتشاركها.</p>' +
      '<form id="nhx-form"><label for="nhx-name">الاسم</label><input id="nhx-name" required maxlength="40" autocomplete="name" placeholder="مثال: مريم خالد">' +
      '<label for="nhx-year">الفرقة</label><select id="nhx-year"><option value="0">الفرقة الأولى</option><option value="1">الفرقة الثانية</option><option value="2">الفرقة الثالثة</option><option value="3">الفرقة الرابعة</option></select>' +
      '<button class="nhx-go" type="submit">اطلع البطاقة 🪪</button></form>' +
      '<div id="nhx-out"><canvas id="nhx-cv" width="1080" height="1350"></canvas>' +
      '<div class="nhx-row"><button type="button" id="nhx-dl">⬇ تنزيل صورة</button><button type="button" id="nhx-sh" class="alt">↗ مشاركة</button></div></div>';
    var nameIn = $("nhx-name"), yearIn = $("nhx-year"), out = $("nhx-out"), cv = $("nhx-cv");
    var saved = jget("nhx_profile", null);
    if (saved) { nameIn.value = saved.name || ""; yearIn.value = String(saved.year || 0); }
    tool("nhx-cardbtn", function () { CM.open(); setTimeout(function () { nameIn.focus(); }, 50); });

    function fit(c, text, max, px, w) {
      c.font = w + " " + px + "px 'Readex Pro',Cairo,sans-serif";
      while (c.measureText(text).width > max && px > 28) { px -= 4; c.font = w + " " + px + "px 'Readex Pro',Cairo,sans-serif"; }
    }
    function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
    function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

    function draw(name, yi) {
      var W = 1080, H = 1350, c = cv.getContext("2d"), T = "#5ff3e0";
      var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#0b2a33"); g.addColorStop(1, "#050f14");
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = "rgba(95,243,224,.06)"; c.lineWidth = 1;
      for (var i = 0; i < W; i += 54) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.stroke(); }
      for (i = 0; i < H; i += 54) { c.beginPath(); c.moveTo(0, i); c.lineTo(W, i); c.stroke(); }
      var rg = c.createRadialGradient(W / 2, 560, 0, W / 2, 560, 520); rg.addColorStop(0, "rgba(95,243,224,.18)"); rg.addColorStop(1, "rgba(95,243,224,0)");
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
      c.strokeStyle = "rgba(95,243,224,.55)"; c.lineWidth = 3; rr(c, 40, 40, W - 80, H - 80, 36); c.stroke();

      c.textAlign = "center"; c.textBaseline = "alphabetic";
      c.font = "800 84px 'Readex Pro',Cairo,sans-serif"; c.textAlign = "left";
      var w1 = c.measureText("Nurse").width, w2 = c.measureText("Hub").width, sx = (W - (120 + 26 + w1 + w2)) / 2;
      var lg = c.createLinearGradient(sx, 92, sx + 120, 212); lg.addColorStop(0, "#2bc4b2"); lg.addColorStop(1, "#0f7a70");
      c.fillStyle = lg; rr(c, sx, 92, 120, 120, 30); c.fill();
      var hx = sx + 60, hy = 152, s = 34;
      c.beginPath(); c.moveTo(hx, hy + s * .55);
      c.bezierCurveTo(hx - s * 1.1, hy - s * .1, hx - s * .55, hy - s * .85, hx, hy - s * .3);
      c.bezierCurveTo(hx + s * .55, hy - s * .85, hx + s * 1.1, hy - s * .1, hx, hy + s * .55);
      c.fillStyle = "#fff"; c.fill();
      c.beginPath(); c.moveTo(hx - 26, hy - 2); c.lineTo(hx - 8, hy - 2); c.lineTo(hx - 2, hy - 16); c.lineTo(hx + 6, hy + 12); c.lineTo(hx + 12, hy - 2); c.lineTo(hx + 26, hy - 2);
      c.strokeStyle = "#0f7a70"; c.lineWidth = 4; c.lineJoin = "round"; c.stroke();
      c.shadowColor = T; c.shadowBlur = 24; c.fillStyle = T; c.fillText("Nurse", sx + 146, 190);
      c.fillStyle = "#e8fffb"; c.fillText("Hub", sx + 146 + w1, 190); c.shadowBlur = 0; c.textAlign = "center";
      c.fillStyle = "#9fb8bd"; c.font = "700 34px Cairo,sans-serif"; c.fillText("بطاقة هوية تمريضية", W / 2, 252);

      c.strokeStyle = T; c.lineWidth = 5; c.lineJoin = "round"; c.shadowColor = T; c.shadowBlur = 12; c.beginPath();
      var by = 340, p = [[140, 0], [330, 0], [350, 0], [370, -40], [392, 50], [412, -70], [434, 30], [454, 0], [600, 0], [620, 0], [640, -40], [662, 50], [682, -70], [704, 30], [724, 0], [940, 0]];
      p.forEach(function (q, k) { k ? c.lineTo(q[0], by + q[1]) : c.moveTo(q[0], by + q[1]); });
      c.stroke(); c.shadowBlur = 0;

      c.beginPath(); c.arc(W / 2, 560, 118, 0, Math.PI * 2); c.fillStyle = "rgba(95,243,224,.08)"; c.fill(); c.strokeStyle = T; c.lineWidth = 4; c.stroke();
      c.fillStyle = T; c.font = "800 130px Cairo,sans-serif"; c.fillText(Array.from(name)[0] || "N", W / 2, 604);

      c.fillStyle = "#fff"; fit(c, name, W - 200, 96, 800); c.fillText(name, W / 2, 800);
      c.fillStyle = "#cfe0e3"; c.font = "700 44px Cairo,sans-serif"; c.fillText(YEARS[yi] + " — تمريض بني سويف", W / 2, 874);

      var lv = level(streak);
      c.font = "900 46px Cairo,sans-serif"; var bw = c.measureText(lv).width + 90;
      c.fillStyle = T; rr(c, W / 2 - bw / 2, 920, bw, 84, 42); c.fill();
      c.fillStyle = "#041014"; c.fillText(lv, W / 2, 980);

      c.fillStyle = "rgba(255,255,255,.06)"; rr(c, 110, 1060, W - 220, 130, 24); c.fill();
      c.fillStyle = "#9fb8bd"; c.font = "700 28px Cairo,sans-serif";
      c.fillText("رقم البطاقة", W * 0.7, 1108); c.fillText("أيام متتالية", W * 0.3, 1108);
      c.fillStyle = T; c.font = "800 44px 'Readex Pro',Cairo,sans-serif";
      c.fillText("NH-" + String(hash(name + yi) % 900000 + 100000), W * 0.7, 1162);
      c.fillText(streak + " 🔥", W * 0.3, 1162);

      c.fillStyle = "#6f8a90"; c.font = "700 30px Cairo,sans-serif"; c.fillText("مبادرة طلابية — كلية التمريض، جامعة بني سويف", W / 2, 1262);
      c.fillStyle = "#9fb8bd"; c.font = "700 28px 'Readex Pro',sans-serif"; c.fillText(location.host || "nursehub", W / 2, 1304);
    }

    $("nhx-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = nameIn.value.trim(), yi = +yearIn.value || 0; if (!name) return;
      jset("nhx_profile", { name: name, year: yi });
      var done = function () { draw(name, yi); out.style.display = "block"; };
      if (document.fonts && document.fonts.load) {
        Promise.all([document.fonts.load("800 60px Cairo"), document.fonts.load("800 60px 'Readex Pro'")]).then(done, done);
      } else done();
    });
    function blob(cb) { cv.toBlob(cb, "image/png"); }
    $("nhx-dl").addEventListener("click", function () {
      blob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "NurseHub-card.png"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); });
    });
    $("nhx-sh").addEventListener("click", function () {
      blob(function (b) {
        var f = new File([b], "NurseHub-card.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: "NurseHub", text: "بطاقتي على NurseHub — تمريض بني سويف" }).catch(function () {});
        else $("nhx-dl").click();
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();

/* تحميل إضافة التحديات (حالة اليوم · OSCE · ECG) */
(function () {
  var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "./nhx2.css"; document.head.appendChild(l);
  var s = document.createElement("script"); s.src = "./nhx2.js"; s.defer = true; document.body.appendChild(s);
})();
