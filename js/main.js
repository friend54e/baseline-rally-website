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
  function wireCopy(btn) {
    var scope = btn.closest(".contact-strip, .mail-picker") || document;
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
        var link = btn.parentNode.querySelector('a[href^="mailto:"], .mp-address');
        if (link) { var r = document.createRange(); r.selectNodeContents(link);
          var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
        if (status) status.textContent = "Couldn't copy automatically. The address is selected, so you can copy it yourself.";
      });
    });
  }
  document.querySelectorAll("[data-copy]").forEach(wireCopy);

  // Mail picker (desktop only). On a computer, mailto: links open whatever
  // mail app is set as the default, which is often none, or one the visitor
  // never uses. So on desktop, links marked data-mail-picker open a small
  // dialog offering Gmail, Outlook.com, Yahoo Mail or the mail app, each with
  // the recipient and subject filled in. Phones and tablets keep the plain
  // mailto: link, which opens their mail app directly. Without JavaScript, or
  // in a browser without <dialog>, the link also stays a plain mailto:.
  // "Desktop" means a mouse or trackpad (hover + fine pointer) rather than a
  // screen width, so a phone held sideways never gets the dialog.
  var desktop = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)");
  var PICK_KEY = "blr-mail-choice";
  // E30 M3 in profile, facing right, drawn to the real car's proportions
  // (wheelbase, overhangs, 1.37m roof): upright greenhouse, box flares over
  // round arches, raised boot with the wing, forward-leaning nose, chin
  // spoiler. Black with a white outline like the logo. The CSS drives it in
  // from the left each time the dialog opens and brakes it above the title.
  var wheel = function (x) {
    var c = function (dx, dy) { return (x + dx) + " " + (61 + dy); };
    return '<g class="mp-wheel"><circle cx="' + x + '" cy="61" r="15"/><circle class="mp-rim" cx="' + x + '" cy="61" r="10"/>' +
      '<path class="mp-spokes" d="M' + c(0, -10) + "V71M" + c(-10, 0) + "H" + (x + 10) +
        "M" + c(-7.1, -7.1) + "L" + c(7.1, 7.1) + "M" + c(7.1, -7.1) + "L" + c(-7.1, 7.1) + '"/>' +
      '<circle class="mp-hub" cx="' + x + '" cy="61" r="2.5"/></g>';
  };
  var CAR =
    '<div class="mp-road" aria-hidden="true"><svg class="mp-car" viewBox="-70 0 310 80" focusable="false">' +
      '<path class="mp-speed" d="M-62 28h48M-48 42h40M-66 56h52"/>' +
      '<path class="mp-wing" d="M11 19H41L40 23H12ZM19 23V26M34 23V26"/>' +
      '<path class="mp-shell" d="M12 28L14 26H66L93 9H140L163 29L224 35Q229 36 230 39L232 48L233 60L231 66H208V63A19 19 0 0 0 170 63V66H78V63A19 19 0 0 0 40 63V66H14L12 60Z"/>' +
      '<path class="mp-glass" d="M70 27L93 11H114V27ZM118 11H139L160 28H118Z"/>' +
      '<path class="mp-line" d="M13 36L230 40M163 30V62M114 29V61M12 50H31M216 52H233' +
        'M164 64V51Q164 41 174 41H204Q214 41 214 51V64M34 64V51Q34 41 44 41H74Q84 41 84 51V64"/>' +
      '<path class="mp-mirror" d="M156 27L160 22L166 23L165 27Z"/>' +
      '<rect class="mp-tail" x="12" y="28" width="9" height="7"/><rect class="mp-head" x="228" y="40" width="4" height="6"/>' +
      wheel(59) + wheel(189) +
    '</svg></div>';
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  // One dialog per distinct mailto: (address + subject), shared by every link
  // that uses it, so a page with the same address in the body and the footer
  // builds it once. Each gets its own ids in case a page has two different ones.
  var pickers = {}, pickerCount = 0;
  function buildPicker(href) {
    var m = /^mailto:([^?]*)(?:\?(.*))?$/i.exec(href);
    if (!m) return null;
    var to = decodeURIComponent(m[1]);
    var subject = new URLSearchParams(m[2] || "").get("subject") || "";
    var t = encodeURIComponent(to), s = encodeURIComponent(subject);
    // Links without a subject (footer, contact lines) leave it blank rather
    // than sending an empty subject parameter.
    var sub = function (key) { return subject ? "&" + key + "=" + s : ""; };
    var options = [
      { id: "gmail",   name: "Gmail",            note: "Opens in a new tab",
        url: "https://mail.google.com/mail/?view=cm&fs=1&to=" + t + sub("su") },
      { id: "outlook", name: "Outlook / Hotmail", note: "Opens in a new tab",
        url: "https://outlook.live.com/mail/0/deeplink/compose?to=" + t + sub("subject") },
      { id: "yahoo",   name: "Yahoo Mail",       note: "Opens in a new tab",
        url: "https://compose.mail.yahoo.com/?to=" + t + sub("subject") },
      { id: "app",     name: "Mail app",         note: "Your computer's email app",
        url: href }
    ];
    var n = ++pickerCount;
    var d = document.createElement("dialog");
    d.className = "mail-picker";
    d.setAttribute("aria-labelledby", "mp-title-" + n);
    d.setAttribute("aria-describedby", "mp-desc-" + n);
    d.innerHTML =
      '<div class="mp-body">' + CAR +
        '<h2 id="mp-title-' + n + '">Send us an email</h2>' +
        '<p class="mp-desc" id="mp-desc-' + n + '">Choose where to write it. ' +
          (subject ? "The address and subject are filled in for you." : "The address is filled in for you.") + '</p>' +
        '<ul class="mp-options">' + options.map(function (o) {
          var web = o.id !== "app";
          return '<li><a class="mp-option mp-' + o.id + '" data-mp="' + o.id + '" href="' + esc(o.url) + '"' +
            (web ? ' target="_blank" rel="noopener"' : "") + '>' +
            '<span class="mp-name">' + esc(o.name) + '</span>' +
            '<span class="mp-note">' + esc(o.note) + '</span>' +
            '<span class="mp-last">Last used</span></a></li>';
        }).join("") + '</ul>' +
        '<p class="mp-copy">Or copy the address: <span class="mp-address">' + esc(to) + '</span> ' +
          '<button class="copy-email" type="button" data-copy="' + esc(to) + '">Copy email</button></p>' +
        '<p class="copy-status" role="status"></p>' +
        '<button class="mp-close" type="button" aria-label="Close">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '</div>';
    document.body.appendChild(d);
    wireCopy(d.querySelector("[data-copy]"));
    d.querySelector(".mp-close").addEventListener("click", function () { d.close(); });
    // A click on the dialog element itself (not .mp-body) is the grey backdrop.
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    d.querySelectorAll(".mp-option").forEach(function (a) {
      a.addEventListener("click", function () {
        try { localStorage.setItem(PICK_KEY, a.getAttribute("data-mp")); } catch (err) {}
        d.close();
      });
    });
    // Hand focus back to whichever link opened it (backed up by focusing the
    // link before showModal, below). Safari doesn't focus links on click, so
    // without that the browser's own restore would drop it at the page top.
    d.addEventListener("close", function () {
      document.documentElement.classList.remove("mp-open");
      if (d.opener) d.opener.focus({ preventScroll: true });
    });
    return d;
  }
  document.querySelectorAll("a[data-mail-picker]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      if (!desktop || !desktop.matches || typeof HTMLDialogElement !== "function") return;
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var href = link.getAttribute("href");
      var dialog = pickers[href] || (pickers[href] = buildPicker(href));
      if (!dialog) return;
      dialog.opener = link;
      e.preventDefault();
      // Start on the service they picked last time, so a repeat visit is one
      // click (or Enter); otherwise start on the first option.
      var last = null; try { last = localStorage.getItem(PICK_KEY); } catch (err) {}
      var opts = dialog.querySelectorAll(".mp-option"), start = opts[0];
      opts.forEach(function (a) {
        var hit = a.getAttribute("data-mp") === last;
        a.classList.toggle("is-last", hit);
        a.removeAttribute("autofocus");
        if (hit) start = a;
      });
      start.setAttribute("autofocus", "");
      var status = dialog.querySelector(".copy-status"); if (status) status.textContent = "";
      document.documentElement.classList.add("mp-open");
      // Focus the link first so the dialog records it as the element to
      // return to; the browser's own restore on close then agrees with ours.
      link.focus({ preventScroll: true });
      dialog.showModal();
      start.focus();
    });
  });
})();
