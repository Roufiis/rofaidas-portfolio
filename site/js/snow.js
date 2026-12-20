/* Winter edition: soft snow falling over the painted scenes.
   Loaded only while the winter season is on (tools/season.py adds this script).
   - Only over the meadow scenes (Home, About, the works meadow), never over case studies,
     the works list, Let's talk, the notebook pages or the menu.
   - Off for people who ask for reduced motion, and a "Falling snow" switch in the menu
     lets anyone pause it (remembered on this device).
   - Pauses when the tab is hidden; sized to the screen so phones draw fewer flakes. */
(function () {
  var site = document.getElementById("site");
  if (!site || !window.requestAnimationFrame) return;
  var KEY = "snow-off";
  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var userOff = false;
  try { userOff = localStorage.getItem(KEY) === "1"; } catch (e) {}

  var cv = document.createElement("canvas");
  cv.className = "snowfall";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  var ctx = cv.getContext("2d");

  /* one soft round sprite per depth, drawn once */
  function sprite(r, blur) {
    var s = Math.ceil((r + blur) * 2 + 2), c = document.createElement("canvas");
    c.width = c.height = s;
    var g = c.getContext("2d"), m = s / 2, gr = g.createRadialGradient(m, m, 0, m, m, r + blur);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(Math.max(0.05, r / (r + blur) * 0.7), "rgba(255,255,255,.95)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(m, m, r + blur, 0, Math.PI * 2); g.fill();
    return c;
  }
  /* far, middle, near: smaller, fainter and slower the further away */
  var LAYERS = [
    { r: 1.3, blur: 0.8, a: 0.55, vy: [16, 26], sway: 10, share: 0.45 },
    { r: 2.2, blur: 1.0, a: 0.8, vy: [26, 40], sway: 16, share: 0.38 },
    { r: 3.4, blur: 2.2, a: 0.9, vy: [40, 58], sway: 24, share: 0.17 }
  ];
  LAYERS.forEach(function (L) { L.img = sprite(L.r, L.blur); });

  var W = 0, H = 0, dpr = 1, flakes = [];
  function rand(a, b) { return a + Math.random() * (b - a); }
  function make(L, top) {
    return { L: L, x: rand(0, W), y: top ? rand(-40, -8) : rand(0, H), vy: rand(L.vy[0], L.vy[1]),
             ph: rand(0, Math.PI * 2), f: rand(0.25, 0.6), s: rand(0.75, 1.25) };
  }
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(150, Math.max(28, W * H / 11000)));
    flakes = [];
    LAYERS.forEach(function (L) { for (var i = 0; i < Math.round(n * L.share); i++) flakes.push(make(L, false)); });
  }

  /* where snow may show: the painted scenes only, nothing open on top */
  function sceneVisible() {
    var m = site.getAttribute("data-mode");
    if (m !== "world" && m !== "works") return false;
    if (site.hasAttribute("data-sheet")) return false;
    var cp = document.getElementById("compass");
    if (cp && !cp.hidden) return false;
    return true;
  }
  function wanted() { return document.documentElement.getAttribute("data-season") === "winter" && !userOff && !reduce.matches && !document.hidden; }

  var raf = 0, last = 0, t = 0, shown = false;
  function frame(now) {
    raf = 0;
    if (!wanted()) { cv.classList.remove("on"); clear(); return; }
    var vis = sceneVisible();
    if (vis !== shown) { shown = vis; cv.classList.toggle("on", vis); }
    if (!vis) { last = 0; return; }            /* fades out; the observers below start it again */
    var dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; t += dt;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var p = flakes[i], L = p.L;
      p.y += p.vy * dt;
      var x = p.x + Math.sin(t * p.f + p.ph) * L.sway + t * 6;   /* a light breeze to the right */
      x = ((x % (W + 40)) + W + 40) % (W + 40) - 20;
      if (p.y > H + 12) { flakes[i] = make(L, true); continue; }
      var d = L.img.width * p.s;
      ctx.globalAlpha = L.a;
      ctx.drawImage(L.img, x - d / 2, p.y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }
  function clear() { ctx.clearRect(0, 0, W, H); last = 0; }
  function start() { if (!raf && wanted()) { last = 0; raf = requestAnimationFrame(frame); } }

  /* "Falling snow" switch in the menu, styled like the sound row */
  function addSwitch() {
    var row = document.querySelector(".cp-sound");
    if (!row || document.getElementById("snowBtn")) return;
    var r = document.createElement("div");
    r.className = "cp-sound cp-snow";
    r.innerHTML = '<span>Falling snow</span><button class="sound" id="snowBtn" type="button" aria-pressed="true" aria-label="Falling snow">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#2491CC" stroke-width="1.5" stroke-linecap="round">' +
      '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6.5l2.5-2M9.5 19.5 12 17.5l2.5 2"/></svg></button>';
    row.parentNode.insertBefore(r, row.nextSibling);
    var b = r.querySelector("button");
    function paint() {
      var on = !userOff && !reduce.matches;
      b.setAttribute("aria-pressed", String(on));
      b.disabled = !!reduce.matches;
      b.title = reduce.matches ? "Off because your device asks for reduced motion" : "";
    }
    b.addEventListener("click", function () {
      userOff = !userOff;
      try { userOff ? localStorage.setItem(KEY, "1") : localStorage.removeItem(KEY); } catch (e) {}
      paint(); userOff ? (cv.classList.remove("on"), clear()) : start();
    });
    if (reduce.addEventListener) reduce.addEventListener("change", function () { paint(); start(); });
    paint();
  }

  size(); addSwitch();
  window.addEventListener("resize", function () { size(); });
  document.addEventListener("visibilitychange", start);
  new MutationObserver(start).observe(site, { attributes: true, attributeFilter: ["data-mode", "data-sheet"] });
  var cp = document.getElementById("compass");
  if (cp) new MutationObserver(start).observe(cp, { attributes: true, attributeFilter: ["hidden"] });
  start();
})();
