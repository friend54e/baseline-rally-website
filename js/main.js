// Baseline Rally — shared site scripts
(function () {
  // Mobile nav toggle
  var toggle = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");
  if (toggle && links) {
    function closeMenu(returnFocus) {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      // The closed menu is visibility:hidden, so a link that still had focus
      // would strand it on an unfocusable element and dump the user back to
      // the top of the page. Hand focus back to the button that opened it.
      if (returnFocus) toggle.focus();
    }

    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    // Close menu when a link is tapped (navigating away, so don't move focus)
    links.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { closeMenu(false); });
    });

    // Escape closes the menu — the expected keyboard behaviour for a
    // disclosure, and the only way out for someone not using a pointer.
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && links.classList.contains("open")) closeMenu(true);
    });

    // Tapping anywhere outside the open menu closes it, as a second way out
    // alongside the hamburger. Listens in the capture phase and swallows that
    // one tap, because the open menu sits over the page: without this, a tap
    // meant to dismiss could land on a link or button underneath and navigate.
    document.addEventListener("click", function (e) {
      if (!links.classList.contains("open")) return;
      if (links.contains(e.target) || toggle.contains(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      closeMenu(false);
    }, true);
  }


  // Highlight the current page in the nav.
  // Compares normalised paths rather than raw href strings, so the link lights
  // up whether the visitor arrived at "/about", "/about.html" or "/" — GitHub
  // Pages serves all of those forms.
  function normalisePath(p) {
    return p.replace(/\/index\.html$/, "/")
            .replace(/\.html$/, "")
            .replace(/\/+$/, "") || "/";
  }
  var here = normalisePath(location.pathname);
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    // a.pathname resolves the href against the current URL for us
    if (normalisePath(a.pathname) === here) a.classList.add("active");
  });

  // Pause control for decorative motion (the Events "coming soon" tapes).
  // The button ships hidden and is revealed here, so it only ever appears
  // when it can actually do something.
  document.querySelectorAll("[data-motion-toggle]").forEach(function (btn) {
    var panel = btn.closest(".coming-soon");
    if (!panel) return;
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var paused = panel.classList.toggle("is-paused");
      btn.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
    });
  });

  // Copy email (Sponsorship). Ships hidden and is revealed here, so it only
  // appears when it can work. The status line is a live region, so screen
  // readers hear the result without focus moving.
  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand("copy"); } catch (err) {}
    document.body.removeChild(ta);
    return ok;
  }
  // Modern clipboard first; if it's missing or refused (some browsers and
  // privacy settings refuse it), fall back to the older method before failing.
  function copyText(text) {
    return new Promise(function (resolve, reject) {
      function fallback() { legacyCopy(text) ? resolve() : reject(); }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(resolve, fallback);
      else fallback();
    });
  }
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    var scope = btn.closest(".contact-strip") || document;
    var status = scope.querySelector(".copy-status");
    var label = btn.textContent, timer = null;
    btn.hidden = false;
    btn.addEventListener("click", function () {
      clearTimeout(timer);
      copyText(btn.getAttribute("data-copy")).then(function () {
        btn.textContent = "Copied!";
        btn.classList.add("is-copied");
        if (status) status.textContent = "Email address copied to your clipboard.";
        // Only success clears itself. A failure message stays put: it is a full
        // sentence telling the visitor what to do, and 3s is too short for that.
        timer = setTimeout(function () {
          btn.textContent = label; btn.classList.remove("is-copied");
          if (status) status.textContent = "";
        }, 3000);
      }, function () {
        // Couldn't copy: select the address so a manual copy is one step.
        var link = btn.parentNode.querySelector('a[href^="mailto:"]');
        if (link) { var r = document.createRange(); r.selectNodeContents(link);
          var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
        if (status) status.textContent = "Couldn't copy automatically. The address is selected, so you can copy it yourself.";
      });
    });
  });
})();
