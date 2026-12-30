// Baseline Rally — photo carousel (Website 2.0 brief, p.3)
// One component, used on Home, Events and Sponsorship. Each page owns its
// own list of slides in its HTML, so photos can be swapped per page.
//
// Markup: <div class="carousel" data-carousel aria-label="...">
//           <div class="carousel-track">
//             <figure class="carousel-slide"><img ...></figure> ...
//
// Only the first slide has a real src. The rest carry data-src/data-srcset and
// are loaded just before they are shown. loading="lazy" can't be used here:
// in a crossfade every slide is stacked in the viewport, so the browser would
// treat them all as visible and download every photo up front.
(function () {
  var INTERVAL = 5000;   // brief: advance every 5 seconds
  var SWIPE_PX = 40;     // minimum horizontal travel that counts as a swipe

  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function load(slide) {
    var img = slide && slide.querySelector("img");
    if (!img || !img.dataset.src) return;
    if (img.dataset.srcset) img.srcset = img.dataset.srcset;
    img.src = img.dataset.src;
    delete img.dataset.src; delete img.dataset.srcset;
  }

  function init(root) {
    var slides = Array.prototype.slice.call(root.querySelectorAll(".carousel-slide"));
    if (!slides.length) return;

    // Brief: with only one photo, show it with no arrows, autoplay or controls.
    if (slides.length === 1) {
      root.classList.add("is-single");
      load(slides[0]); slides[0].classList.add("is-active");
      return;
    }

    var current = 0, timer = null;
    // Reduced motion: start paused, browsing stays manual.
    var userPaused = reducedMotion, hoverPaused = false;

    var prev = root.querySelector(".carousel-prev");
    var next = root.querySelector(".carousel-next");
    var toggle = root.querySelector(".carousel-toggle");
    var counter = root.querySelector(".carousel-count");
    var live = root.querySelector(".carousel-live");

    slides.forEach(function (s, i) {
      s.setAttribute("role", "group");
      s.setAttribute("aria-roledescription", "slide");
      s.setAttribute("aria-label", (i + 1) + " of " + slides.length);
      s.setAttribute("aria-hidden", i === 0 ? "false" : "true");
    });
    slides[0].classList.add("is-active");
    load(slides[0]); load(slides[1]);  // first is shown, second is next up

    function show(i, announce) {
      i = (i + slides.length) % slides.length;
      if (i === current) return;
      load(slides[i]);
      slides[current].classList.remove("is-active");
      slides[current].setAttribute("aria-hidden", "true");
      slides[i].classList.add("is-active");
      slides[i].setAttribute("aria-hidden", "false");
      current = i;
      load(slides[(i + 1) % slides.length]);  // warm the next one
      if (counter) counter.textContent = (i + 1) + " / " + slides.length;
      // Announce only manual moves; autoplay announcing every 5s is noise.
      if (live) live.textContent = announce ? "Photo " + (i + 1) + " of " + slides.length : "";
    }

    function playing() { return !userPaused && !hoverPaused && !document.hidden; }
    function schedule() {
      clearInterval(timer); timer = null;
      if (playing()) timer = setInterval(function () { show(current + 1, false); }, INTERVAL);
    }
    function setPaused(p) {
      userPaused = p;
      root.classList.toggle("is-paused", p);
      if (toggle) {
        toggle.setAttribute("aria-label", p ? "Play slideshow" : "Pause slideshow");
      }
      schedule();
    }

    // Brief: pause autoplay during manual navigation. Play resumes it.
    function manual(step) { setPaused(true); show(current + step, true); }

    if (prev) prev.addEventListener("click", function () { manual(-1); });
    if (next) next.addEventListener("click", function () { manual(1); });
    if (toggle) toggle.addEventListener("click", function () { setPaused(!userPaused); });

    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft")  { e.preventDefault(); manual(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); manual(1); }
    });

    // Hold still while the pointer is over it or focus is inside it, so
    // nobody has a photo vanish while reaching for a control.
    root.addEventListener("mouseenter", function () { hoverPaused = true; schedule(); });
    root.addEventListener("mouseleave", function () { hoverPaused = false; schedule(); });
    root.addEventListener("focusin",  function () { hoverPaused = true; schedule(); });
    root.addEventListener("focusout", function (e) {
      if (!root.contains(e.relatedTarget)) { hoverPaused = false; schedule(); }
    });

    // Swipe in either direction (touch and pen only; mouse uses the arrows).
    var startX = null, startY = null;
    root.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse") return;
      startX = e.clientX; startY = e.clientY;
    });
    root.addEventListener("pointerup", function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      startX = null;
      if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) manual(dx < 0 ? 1 : -1);
    });
    root.addEventListener("pointercancel", function () { startX = null; });

    // Don't burn through photos in a background tab.
    document.addEventListener("visibilitychange", schedule);

    if (counter) counter.textContent = "1 / " + slides.length;
    root.classList.add("is-ready");  // controls only appear once they work
    setPaused(userPaused);
  }

  document.querySelectorAll("[data-carousel]").forEach(init);
})();
