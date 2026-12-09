/* NurseHub — السيدة صاحبة المصباح + بطاقة الممرض/ة + ملف الدارس (localStorage فقط) */
(function () {
  "use strict";
  var html = document.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- سلسلة الأيام ---------- */
  function dayNum() { var d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function updateStreak() {
    var s; try { s = JSON.parse(lsGet("nhx_streak") || "null"); } catch (e) { s = null; }
    var t = dayNum();
    if (!s || typeof s.last !== "number") s = { last: t, count: 1 };
    else if (t - s.last === 1) s = { last: t, count: s.count + 1 };
    else if (t - s.last > 1) s = { last: t, count: 1 };
    lsSet("nhx_streak", JSON.stringify(s));
    return s.count;
  }
  var streak = updateStreak();
  function level(n) {
    if (n >= 14) return "قائد وردية";
    if (n >= 7) return "ممرض/ة خبير";
    if (n >= 3) return "ممرض/ة متمرس";
    return "ممرض/ة مبتدئ";
  }

  function boot() {
    /* ===== المصباح ===== */
    var ov = document.createElement("div"); ov.id = "nhx-lamp"; ov.setAttribute("aria-hidden", "true");
    document.body.appendChild(ov);
    var R = Math.max(150, Math.min(260, innerWidth * 0.3));
    ov.style.setProperty("--r", R + "px");
    var x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, running = false;
    function paint() { ov.style.setProperty("--x", x.toFixed(1) + "px"); ov.style.setProperty("--y", y.toFixed(1) + "px"); }
    function isOn() { return html.classList.contains("nhx-lamp-on"); }
    function loop() {
      if (!isOn() || !html.classList.contains("dark")) { running = false; return; }
      if (reduce) { x = tx; y = ty; } else { x += (tx - x) * 0.18; y += (ty - y) * 0.18; }
      paint(); requestAnimationFrame(loop);
    }
    function kick() { if (!running) { running = true; requestAnimationFrame(loop); } }
    function move(cx, cy) { tx = cx; ty = cy; if (isOn()) kick(); }
    addEventListener("pointermove", function (e) { move(e.clientX, e.clientY); }, { passive: true });
    addEventListener("touchstart", function (e) { var t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
    addEventListener("touchmove", function (e) { var t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
    paint();

    var dock = document.createElement("div"); dock.id = "nhx-dock";
    dock.innerHTML =
      '<button id="nhx-lampbtn" class="nhx-fb" type="button" aria-pressed="false" title="السيدة صاحبة المصباح">🪔 المصباح</button>' +
      '<button id="nhx-cardbtn" class="nhx-fb" type="button">🪪 بطاقتي</button>';
    document.body.appendChild(dock);
    var lb = document.getElementById("nhx-lampbtn");
    function setLamp(on) {
      html.classList.toggle("nhx-lamp-on", on);
      lb.setAttribute("aria-pressed", on ? "true" : "false");
      lsSet("nhx_lamp", on ? "1" : "0");
      if (on) kick();
    }
    lb.addEventListener("click", function () { setLamp(!isOn()); });
    if (lsGet("nhx_lamp") === "1") setLamp(true);
    new MutationObserver(function () { if (isOn()) kick(); }).observe(html, { attributes: true, attributeFilter: ["class"] });

    /* ===== بطاقة الممرض/ة ===== */
    var YEARS = ["الفرقة الأولى", "الفرقة الثانية", "الفرقة الثالثة", "الفرقة الرابعة"];
    var modal = document.createElement("div"); modal.id = "nhx-modal"; modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true");
    modal.innerHTML =
      '<div class="nhx-box"><button type="button" class="nhx-x" id="nhx-close" aria-label="إغلاق">×</button>' +
      '<h3>بطاقة الممرض/ة</h3><p>اكتب اسمك مرة واحدة وهنطلعلك بطاقة تنزّلها وتشاركها.</p>' +
      '<form id="nhx-form"><label for="nhx-name">الاسم</label><input id="nhx-name" required maxlength="40" autocomplete="name" placeholder="مثال: مريم خالد">' +
      '<label for="nhx-year">الفرقة</label><select id="nhx-year"><option value="0">الفرقة الأولى</option><option value="1">الفرقة الثانية</option><option value="2">الفرقة الثالثة</option><option value="3">الفرقة الرابعة</option></select>' +
      '<button class="nhx-go" type="submit">اطلع البطاقة 🪪</button></form>' +
      '<div id="nhx-out"><canvas id="nhx-cv" width="1080" height="1350"></canvas>' +
      '<div class="nhx-row"><button type="button" id="nhx-dl">⬇ تنزيل صورة</button><button type="button" id="nhx-sh" class="alt">↗ مشاركة</button></div></div></div>';
    document.body.appendChild(modal);
    var nameIn = document.getElementById("nhx-name"), yearIn = document.getElementById("nhx-year");
    var out = document.getElementById("nhx-out"), cv = document.getElementById("nhx-cv");
    var saved; try { saved = JSON.parse(lsGet("nhx_profile") || "null"); } catch (e) { saved = null; }
    if (saved) { nameIn.value = saved.name || ""; yearIn.value = String(saved.year || 0); }

    function open() { modal.classList.add("on"); setTimeout(function () { nameIn.focus(); }, 50); }
    function close() { modal.classList.remove("on"); }
    document.getElementById("nhx-cardbtn").addEventListener("click", open);
    document.getElementById("nhx-close").addEventListener("click", close);
    modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
    addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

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
      /* لوجو NurseHub: مربع أخضر + قلب بنبض + الكلمة */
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

    document.getElementById("nhx-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = nameIn.value.trim(), yi = +yearIn.value || 0; if (!name) return;
      lsSet("nhx_profile", JSON.stringify({ name: name, year: yi }));
      var go = function () { draw(name, yi); out.style.display = "block"; };
      if (document.fonts && document.fonts.load) {
        Promise.all([document.fonts.load("800 60px Cairo"), document.fonts.load("800 60px 'Readex Pro'")]).then(go, go);
      } else go();
    });
    function blob(cb) { cv.toBlob(cb, "image/png"); }
    document.getElementById("nhx-dl").addEventListener("click", function () {
      blob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "NurseHub-card.png"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); });
    });
    document.getElementById("nhx-sh").addEventListener("click", function () {
      blob(function (b) {
        var f = new File([b], "NurseHub-card.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: "NurseHub", text: "بطاقتي على NurseHub — تمريض بني سويف" }).catch(function () {});
        else document.getElementById("nhx-dl").click();
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
