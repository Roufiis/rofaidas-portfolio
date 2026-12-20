/* Winter edition, Home: the Flow video plays in the hill (her head sways), and the
   cat sways its head, and looks toward the cursor or finger when one moves (frames from Flow).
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
  function home() { return site.getAttribute("data-mode") === "world" && site.getAttribute("data-face") === "0" && !document.hidden; }
  function sync() { if (home()) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }
  new MutationObserver(sync).observe(site, { attributes: true, attributeFilter: ["data-mode", "data-face"] });
  document.addEventListener("visibilitychange", sync); sync();

  /* the cat, straight from the Flow video, whole (body, scarf and tail together, never split).
     On its own it plays the video's calm sway. When the cursor (or a finger on phones) moves,
     the cat turns its head after it, with the video's own head turn. */
  var COLS = 8, LAST = 47, REST = 13, PEAK = 23, FPS = 11;
  var cat2 = document.createElement("div"); cat2.className = "cat-scrub b"; cat2.setAttribute("aria-hidden", "true");
  cat.className = "cat-scrub"; plate.insertBefore(cat2, her); site.classList.add("cat-vid");
  function pos(i) { return (i % COLS) * (100 / (COLS - 1)) + "% " + Math.floor(i / COLS) * (100 / 5) + "%"; }
  function show(f) {
    var a = Math.floor(f), b = Math.min(LAST, a + 1);
    cat.style.backgroundPosition = pos(a); cat2.style.backgroundPosition = pos(b);
    cat2.style.setProperty("--k", (f - a).toFixed(3));
  }
  var target = 0, cur = 0, sway = 0, last = -1e9, prev = performance.now(), raf = 0;
  function aim(x) {
    var r = cat.getBoundingClientRect();
    target = Math.max(0, Math.min(1, ((r.left + r.width * 0.42) - x) / (innerWidth * 0.34)));
    last = performance.now(); go();
  }
  addEventListener("mousemove", function (e) { aim(e.clientX); });
  addEventListener("touchstart", function (e) { if (e.touches[0]) aim(e.touches[0].clientX); }, { passive: true });
  addEventListener("touchmove", function (e) { if (e.touches[0]) aim(e.touches[0].clientX); }, { passive: true });
  function tick(now) {
    raf = 0;
    var dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    var follow = now - last < 1600;
    if (follow || cur > 0.015) {
      cur += ((follow ? target : 0) - cur) * (1 - Math.exp(-dt * (follow ? 5 : 2.2)));
      sway = REST;
      show(REST + cur * (PEAK - REST));
    } else {                                     /* nobody is moving: the video's own calm sway */
      cur = 0; sway += dt * FPS;
      var p = sway % (2 * REST), f = p <= REST ? p : 2 * REST - p;
      show(f);
    }
    if (home()) raf = requestAnimationFrame(tick);
  }
  function go() { if (!raf && home()) { prev = performance.now(); raf = requestAnimationFrame(tick); } }
  new MutationObserver(go).observe(site, { attributes: true, attributeFilter: ["data-mode", "data-face"] });
  document.addEventListener("visibilitychange", go);
  v.addEventListener("playing", go); go();
})();
