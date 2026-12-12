/* HALCYON — shared UI behaviour (nav, reveal, FAQ, config-driven links) */
(function () {
  "use strict";
  var cfg = window.HALCYON_CONFIG || {};

  function isPlaceholder(value) {
    return !value || /YOUR[-_]|PASTE_|example/i.test(String(value));
  }
  window.Halcyon = window.Halcyon || {};
  window.Halcyon.isPlaceholder = isPlaceholder;
  window.Halcyon.config = cfg;

  /* ---- mobile nav ---- */
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  if (header && toggle) {
    toggle.addEventListener("click", function () {
      var open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    header.querySelectorAll(".main-nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        header.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---- reveal on scroll ---- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---- FAQ accordion ---- */
  document.querySelectorAll(".faq-item").forEach(function (item) {
    var btn = item.querySelector(".faq-q");
    var panel = item.querySelector(".faq-a");
    if (!btn || !panel) return;
    btn.addEventListener("click", function () {
      var open = item.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
      panel.style.maxHeight = open ? panel.scrollHeight + "px" : "0px";
    });
  });

  /* ---- app-preview switches (illustrative mockup only) ---- */
  document.querySelectorAll(".app-window .switch").forEach(function (sw) {
    sw.addEventListener("click", function () {
      var on = sw.getAttribute("aria-checked") === "true";
      sw.setAttribute("aria-checked", String(!on));
    });
  });

  /* ---- config-driven values ---- */
  document.querySelectorAll("[data-config-version]").forEach(function (el) {
    el.textContent = cfg.VERSION || "v3.0.0";
  });
  document.querySelectorAll("[data-config-checksum]").forEach(function (el) {
    el.textContent = isPlaceholder(cfg.CHECKSUM_SHA256)
      ? "Checksum will be published with the release — set CHECKSUM_SHA256 in assets/js/config.js"
      : cfg.CHECKSUM_SHA256;
  });
  document.querySelectorAll("[data-config-size]").forEach(function (el) {
    if (cfg.INSTALLER_SIZE) { el.textContent = cfg.INSTALLER_SIZE; }
    else { el.closest("[data-config-size-wrap]")?.remove(); }
  });

  /* Download buttons: real href once configured; honest notice while placeholder. */
  document.querySelectorAll("[data-download-link]").forEach(function (a) {
    if (!isPlaceholder(cfg.DOWNLOAD_URL)) {
      a.href = cfg.DOWNLOAD_URL;
      a.setAttribute("rel", "noopener");
    } else {
      a.href = "#";
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        var notice = document.querySelector("[data-download-notice]");
        if (notice) {
          notice.hidden = false;
          notice.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          window.alert("The download link is not configured yet. Set DOWNLOAD_URL in assets/js/config.js.");
        }
      });
    }
  });

  /* GitHub / support links from config */
  document.querySelectorAll("[data-github-link]").forEach(function (a) {
    if (!isPlaceholder(cfg.GITHUB_URL)) { a.href = cfg.GITHUB_URL; a.rel = "noopener"; }
    else {
      a.href = "#";
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        window.alert("The GitHub link is not configured yet. Set GITHUB_URL in assets/js/config.js.");
      });
    }
  });
  document.querySelectorAll("[data-support-email]").forEach(function (a) {
    if (!isPlaceholder(cfg.SUPPORT_EMAIL)) {
      a.href = "mailto:" + cfg.SUPPORT_EMAIL;
      if (a.hasAttribute("data-support-email-text")) a.textContent = cfg.SUPPORT_EMAIL;
    } else {
      a.href = "#";
      if (a.hasAttribute("data-support-email-text")) a.textContent = "support email (set SUPPORT_EMAIL in config.js)";
      a.addEventListener("click", function (ev) { ev.preventDefault(); });
    }
  });

  /* ---- footer year ---- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
