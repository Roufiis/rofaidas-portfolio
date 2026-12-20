/* Winter edition, Home: the Flow video plays in the hill (her head sways), and the
   cat moves on its own: a gentle head sway, and now and then the head turn from the same video.
   Loaded only in winter (tools/season.py). Reduced motion: nothing moves, the still scene stays. */
(function () {
  var site = document.getElementById("site"), her = document.getElementById("herHead");
  if (!site || !her) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var plate = her.parentNode;
  var v = document.createElement("video");
  v.className = "hero-vid"; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
  v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true"); v.preload = "auto";
  v.innerHTML = '<source src="a/hero-winter.webm" type="video/webm"><source src="a/hero-winter.mp4" type="video/mp4">';
  var cat = document.createElement("div"); cat.className = "cat-turn"; cat.setAttribute("aria-hidden", "true");
  plate.insertBefore(v, her); plate.insertBefore(cat, her);
  v.addEventListener("playing", function () { site.classList.add("hero-live"); });

  /* only play while Home is on screen */
  function home() { return document.documentElement.getAttribute("data-season") === "winter" && site.getAttribute("data-mode") === "world" && site.getAttribute("data-face") === "0" && !document.hidden; }
  function sync() { if (home()) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }
  new MutationObserver(sync).observe(site, { attributes: true, attributeFilter: ["data-mode", "data-face"] });
  document.addEventListener("visibilitychange", sync); sync();

  /* the cat, on its own: a gentle right-left sway of the head, and now and then the head turn
     from the Flow video (it turns to look right, holds, and turns back). Never follows the cursor. */
  var head = document.getElementById("catHead"), COLS = 5, TURN = 23, CLEAN = 24, FPS = 12;
  function frame(i) { cat.style.backgroundPosition = (i % COLS) * 25 + "% " + Math.floor(i / COLS) * 25 + "%"; }
  frame(CLEAN);
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var mode = "sway", t0 = performance.now(), len = rnd(5, 8), raf = 0;
  function next(now) {
    if (mode === "sway" && site.classList.contains("hero-live")) { mode = "turn"; len = (TURN * 2) / FPS + 0.7; site.classList.add("cat-vid"); head.style.transform = ""; }
    else { mode = "sway"; len = rnd(6, 10); site.classList.remove("cat-vid"); frame(CLEAN); }
    t0 = now;
  }
  function tick(now) {
    raf = 0;
    var t = (now - t0) / 1000;
    if (t >= len) { next(now); t = 0; }
    if (mode === "sway") {
      var env = Math.min(1, t / 0.9, (len - t) / 0.9);               /* starts and ends at rest */
      env = env * env * (3 - 2 * env);
      head.style.transform = "rotate(" + (Math.sin(t * 2 * Math.PI / 3.2) * 8 * env).toFixed(2) + "deg)";
    } else {
      var f = t * FPS, i = f < TURN ? f : f < TURN + 0.7 * FPS ? TURN : TURN * 2 + 0.7 * FPS - f;   /* turn, hold, turn back */
      frame(Math.max(0, Math.min(TURN, Math.round(i))));
    }
    if (home()) raf = requestAnimationFrame(tick);
  }
  function go() { if (!raf && home()) { t0 = performance.now(); raf = requestAnimationFrame(tick); } }
  new MutationObserver(go).observe(site, { attributes: true, attributeFilter: ["data-mode", "data-face"] });
  document.addEventListener("visibilitychange", go);
  v.addEventListener("playing", go);

  /* the winter toggle: when winter goes off mid-animation, leave the scene exactly as the
     original expects it (no stuck cat-vid class, no leftover head rotation) */
  new MutationObserver(function () {
    if (document.documentElement.getAttribute("data-season") !== "winter") {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      v.pause();
      site.classList.remove("cat-vid");
      mode = "sway"; len = rnd(6, 10);
      head.style.transform = ""; frame(CLEAN);
    } else { sync(); go(); }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-season"] });
})();
