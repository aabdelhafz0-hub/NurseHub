/* NurseHub — السكرول التمريضي: محلول IV + شاشة مراقبة المريض + ECG يتفاعل مع السكرول */
(function () {
  "use strict";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = [ // الأقسام بترتيب ظهورها في الصفحة
    { s: "#vitals", n: "🏥 الاستقبال", hr: 74, sp: 98, sy: 118, di: 76, t: 36.8, c: "#5ff3e0" },
    { s: "#codeblue", n: "🚨 كود بلو", hr: 128, sp: 91, sy: 92, di: 58, t: 37.4, c: "#ff6b6b" },
    { s: "#organ-journey", n: "🫀 غرفة التشريح", hr: 70, sp: 99, sy: 120, di: 78, t: 36.7, c: "#b794f6" },
    { s: "#years-section", n: "📋 ملف المريض", hr: 72, sp: 98, sy: 120, di: 80, t: 36.8, c: "#5ff3e0" },
    { s: "#books-section", n: "💊 صيدلية الموارد", hr: 68, sp: 99, sy: 116, di: 74, t: 36.6, c: "#7dd87f" },
    { s: "#summaries-section", n: "📝 التقرير التمريضي", hr: 64, sp: 99, sy: 112, di: 72, t: 36.6, c: "#6ec1ff" },
    { s: "#videos-section", n: "🔦 غرفة العمليات", hr: 82, sp: 97, sy: 124, di: 82, t: 36.9, c: "#ffb347" },
    { s: "#quiz-section", n: "⚡ الطوارئ ER", hr: 118, sp: 94, sy: 138, di: 90, t: 37.8, c: "#ff5c5c" },
    { s: "#community-section", n: "🔔 محطة التمريض", hr: 76, sp: 98, sy: 120, di: 78, t: 36.8, c: "#5ff3e0" }
  ];

  function boot() {
    W.forEach(function (w) { w.el = document.querySelector(w.s); });
    var secs = W.filter(function (w) { return w.el; });
    if (!secs.length) return;

    var root = document.createElement("div");
    root.innerHTML =
      '<div id="nhs-iv" aria-hidden="true"><svg viewBox="0 0 30 44"><defs><clipPath id="nhs-clip"><path d="M7 4h16a3 3 0 0 1 3 3v22a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8V7a3 3 0 0 1 3-3z"/></clipPath></defs>' +
      '<rect id="nhs-bag-liq" x="0" y="4" width="30" height="33" clip-path="url(#nhs-clip)"/>' +
      '<path class="nhs-bag-line" d="M7 4h16a3 3 0 0 1 3 3v22a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8V7a3 3 0 0 1 3-3z"/>' +
      '<circle cx="15" cy="9" r="1.6" fill="rgba(0,0,0,.35)"/><path d="M15 37v4" stroke="rgba(127,127,127,.6)" stroke-width="2"/><circle id="nhs-drop" cx="15" cy="38" r="1.7"/></svg>' +
      '<div id="nhs-tube"><div id="nhs-fill"></div></div></div>' +
      '<aside id="nhs-mon" aria-hidden="true"><div class="nhs-mh"><b id="nhs-ward"></b><i></i></div><canvas id="nhs-ecg" width="352" height="112"></canvas>' +
      '<div class="nhs-g"><div><small>HR</small><b id="nhs-hr">--</b><em>bpm</em></div><div><small>SpO₂</small><b id="nhs-sp">--</b><em>%</em></div>' +
      '<div><small>BP</small><b id="nhs-bp">--</b></div><div><small>TEMP</small><b id="nhs-t">--</b><em>°C</em></div></div></aside>' +
      '<div id="nhs-toast" role="status">✓ تم إعطاء الجرعة كاملة</div>';
    while (root.firstChild) document.body.appendChild(root.firstChild);

    var $ = function (id) { return document.getElementById(id); };
    var iv = $("nhs-iv"), mon = $("nhs-mon"), toast = $("nhs-toast"), fill = $("nhs-fill"), liq = $("nhs-bag-liq");
    var cv = $("nhs-ecg"), cx = cv.getContext("2d"), N = cv.width;
    var elHr = $("nhs-hr"), elSp = $("nhs-sp"), elBp = $("nhs-bp"), elT = $("nhs-t"), elW = $("nhs-ward");
    $("nhs-mon").querySelector(".nhs-mh").addEventListener("click", function () { mon.classList.toggle("nhs-min"); });

    var cur = null, hr = 72, sp = 98, sy = 118, di = 76, tm = 36.8, vel = 0, lastY = scrollY, lastT = performance.now();
    var progress = 0, toastShown = false, toastTimer, tick = 0;

    function setWard(w) {
      if (w === cur) return;
      cur = w;
      elW.textContent = w.n;
      [iv, mon, toast].forEach(function (e) { e.style.setProperty("--nhs-c", w.c); });
      mon.classList.remove("nhs-flash"); void mon.offsetWidth; mon.classList.add("nhs-flash");
      if (reduce) { hr = w.hr; sp = w.sp; sy = w.sy; di = w.di; tm = w.t; paintNums(); }
    }
    function detect() {
      var mid = innerHeight * 0.5, pick = { n: "🏥 الاستقبال", hr: 74, sp: 98, sy: 118, di: 76, t: 36.8, c: "#5ff3e0", hero: 1 };
      for (var i = 0; i < secs.length; i++) { if (secs[i].el.getBoundingClientRect().top <= mid) pick = secs[i]; }
      if (pick.hero && cur && cur.hero) return;
      setWard(pick);
    }
    function onScroll() {
      var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      progress = Math.min(1, Math.max(0, scrollY / max));
      fill.style.height = progress * 100 + "%";
      var h = 33 * (1 - progress); liq.setAttribute("y", 37 - h); liq.setAttribute("height", h);
      detect();
      if (progress > 0.985 && !toastShown) {
        toastShown = true; toast.classList.add("on");
        clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove("on"); }, 2800);
      } else if (progress < 0.9) toastShown = false;
    }
    var pend = false;
    addEventListener("scroll", function () { if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; onScroll(); }); } }, { passive: true });
    addEventListener("resize", onScroll);

    /* موجة القلب P-QRS-T */
    function g(p, c, w, a) { var d = (p - c) / w; return a * Math.exp(-d * d); }
    function wave(p) { return g(p, .12, .035, .13) + g(p, .26, .012, -.14) + g(p, .30, .014, 1) + g(p, .34, .014, -.28) + g(p, .56, .06, .26); }
    var buf = new Float32Array(N).fill(NaN), head = 0, phase = 0;
    function step(px, bpm, spd) {
      for (var i = 0; i < px; i++) {
        phase += (bpm / 60) / spd;
        buf[head] = wave(phase % 1);
        buf[(head + 1) % N] = buf[(head + 2) % N] = buf[(head + 3) % N] = buf[(head + 14) % N] = NaN;
        head = (head + 1) % N;
      }
    }
    function drawEcg() {
      var h = cv.height; cx.clearRect(0, 0, N, h);
      cx.lineWidth = 2.4; cx.lineJoin = "round"; cx.shadowBlur = 8;
      var c = cur ? cur.c : "#5ff3e0"; cx.strokeStyle = c; cx.shadowColor = c;
      cx.beginPath(); var pen = false;
      for (var x = 0; x < N; x++) {
        var v = buf[x];
        if (v !== v) { pen = false; continue; }
        var y = h * 0.64 - v * h * 0.5;
        if (pen) cx.lineTo(x, y); else { cx.moveTo(x, y); pen = true; }
      }
      cx.stroke();
    }
    function paintNums() {
      elHr.textContent = Math.round(hr); elSp.textContent = Math.round(sp);
      elBp.textContent = Math.round(sy) + "/" + Math.round(di); elT.textContent = tm.toFixed(1);
    }

    if (reduce) { step(N, cur ? cur.hr : 74, 90); drawEcg(); }

    function loop(now) {
      requestAnimationFrame(loop);
      if (document.hidden || mon.offsetParent === null && getComputedStyle(mon).display === "none") { lastT = now; return; }
      var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      var dy = Math.abs(scrollY - lastY); lastY = scrollY;
      vel += ((dy / Math.max(dt, .001)) - vel) * 0.12; // سرعة السكرول px/s
      var w = cur || secs[0], boost = Math.min(45, vel / 55);
      var k = Math.min(1, dt * 2.2);
      hr += ((w.hr + boost) - hr) * k; sp += ((w.sp - boost * 0.06) - sp) * k;
      sy += ((w.sy + boost * 0.4) - sy) * k; di += ((w.di + boost * 0.2) - di) * k; tm += (w.t - tm) * k;
      var spd = 70 + hr * 0.55;
      step(Math.max(1, Math.round(spd * dt)), hr, spd);
      drawEcg();
      if ((tick += dt) > 0.4) { tick = 0; paintNums(); }
    }
    onScroll(); paintNums();
    if (!reduce) requestAnimationFrame(loop);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
