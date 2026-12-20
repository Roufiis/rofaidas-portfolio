/* The winter edition is a choice, not a date: the site always starts as the original,
   and the snowflake button (in the header and in the menu) turns winter on and off.
   The choice is remembered on this device. Winter stays available until it is removed
   from the site by hand. */
(function () {
  var KEY = "edition", root = document.documentElement;
  /* every image that has a "-winter" twin on the server */
  var TWINS = ["a/wide-soft", "a/wide-m", "a/wide", "a/closeup-soft", "a/closeup-glow", "a/closeup-m", "a/closeup",
    "a/works-bg-m", "a/works-bg", "a/works-fg-m", "a/works-fg", "a/about-bg-m", "a/about-bg", "l/day-land-m", "l/day-land"];
  var V = (function () {
    var t = document.querySelector('script[src*="js/edition.js"]');
    var m = t && t.getAttribute("src").match(/\?v=[A-Za-z0-9]+/); return m ? m[0] : "";
  })();
  function winter() { return root.getAttribute("data-season") === "winter"; }
  function swapText(v, on) {
    for (var i = 0; i < TWINS.length; i++) {
      var o = TWINS[i] + ".webp", w = TWINS[i] + "-winter.webp";
      v = v.split(on ? o : w).join(on ? w : o);
    }
    return v;
  }
  function swapImages(on) {
    var imgs = document.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i++) {
      ["src", "srcset"].forEach(function (a) {
        var v = imgs[i].getAttribute(a);
        if (!v) return;
        var nv = swapText(v, on);
        if (nv !== v) imgs[i].setAttribute(a, nv);
      });
    }
  }
  var loaded = false;
  function loadWinterScripts() {
    if (loaded) return; loaded = true;
    ["js/snow.js", "js/winter-hero.js"].forEach(function (src) {
      var sc = document.createElement("script");
      sc.src = src + V; sc.defer = true;
      document.body.appendChild(sc);
    });
  }
  function paint() {
    var on = winter();
    ["seasonBtn", "seasonBtn2"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.setAttribute("aria-pressed", String(on));
    });
  }
  function apply(on) {
    if (on) { root.setAttribute("data-season", "winter"); } else { root.removeAttribute("data-season"); }
    swapImages(on);
    if (on) loadWinterScripts();
    paint();
    /* the snow and the Home video listen for this and start or pause themselves */
    document.dispatchEvent(new Event("visibilitychange"));
  }
  /* the switch fades through a soft icy white instead of cutting */
  var fade = null, fading = false;
  var reduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function waitForImages(done) {
    var imgs = document.querySelectorAll("img"), waits = [];
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      if (!im.complete && im.decode) waits.push(im.decode().catch(function () {}));
    }
    var fired = false, fire = function () { if (!fired) { fired = true; done(); } };
    Promise.all(waits).then(fire, fire);
    setTimeout(fire, 1200); /* don't hold the fade hostage to a slow image */
  }
  function toggle() {
    if (fading) return;
    var on = !winter();
    try { on ? localStorage.setItem(KEY, "winter") : localStorage.removeItem(KEY); } catch (e) {}
    if (reduce.matches || !fade) { apply(on); return; }
    fading = true;
    fade.style.transitionDuration = ".3s";
    fade.classList.add("on");
    setTimeout(function () {
      apply(on);
      waitForImages(function () {
        fade.style.transitionDuration = ".65s";
        fade.classList.remove("on");
        setTimeout(function () { fading = false; }, 700);
      });
    }, 320);
  }
  function init() {
    fade = document.createElement("div");
    fade.className = "edition-fade";
    fade.setAttribute("aria-hidden", "true");
    document.body.appendChild(fade);
    ["seasonBtn", "seasonBtn2"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener("click", toggle);
    });
    var saved = false;
    try { saved = localStorage.getItem(KEY) === "winter"; } catch (e) {}
    if (saved) { apply(true); } else { paint(); }
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();
