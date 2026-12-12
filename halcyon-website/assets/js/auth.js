/* ============================================================
   HALCYON — Supabase authentication
   Register / login / email verification / password recovery /
   remember-me / session persistence / logout / route guard /
   profile loading (profiles table with graceful fallback).

   Requires, in this order, before this file:
     1. @supabase/supabase-js v2 (CDN)
     2. assets/js/config.js   (window.HALCYON_CONFIG)
     3. assets/js/main.js     (window.Halcyon helpers)

   If the config still contains placeholders, auth UI shows an
   honest "not configured yet" state. Nothing fakes success.
   ============================================================ */
(function () {
  "use strict";

  var cfg = window.HALCYON_CONFIG || {};
  var isPlaceholder = (window.Halcyon && window.Halcyon.isPlaceholder) ||
    function (v) { return !v || /YOUR[-_]|PASTE_/i.test(String(v)); };

  var CONFIGURED = !isPlaceholder(cfg.SUPABASE_URL) && !isPlaceholder(cfg.SUPABASE_ANON_KEY);
  var LIBRARY_OK = typeof window.supabase !== "undefined" &&
    typeof window.supabase.createClient === "function";
  var READY = CONFIGURED && LIBRARY_OK;

  var REMEMBER_KEY = "halcyon-remember-me";
  var ALLOWED_NEXT = ["dashboard.html", "account.html", "download.html", "features.html", "index.html"];

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function siteUrl(page) {
    try { return new URL(page, window.location.href).href; }
    catch (e) { return page; }
  }
  function safeNext() {
    var next = new URLSearchParams(window.location.search).get("next") || "";
    return ALLOWED_NEXT.indexOf(next) !== -1 ? next : "dashboard.html";
  }
  function rememberPref() {
    try { return window.localStorage.getItem(REMEMBER_KEY) !== "0"; } catch (e) { return true; }
  }
  function setRememberPref(on) {
    try { window.localStorage.setItem(REMEMBER_KEY, on ? "1" : "0"); } catch (e) { /* private mode */ }
  }

  var client = null;
  function getClient(remember) {
    if (!READY) return null;
    if (client && client.__remember === remember) return client;
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        /* Remember me: localStorage survives browser restarts.
           Without it the session lives in sessionStorage (this tab only). */
        storage: remember ? window.localStorage : window.sessionStorage
      }
    });
    client.__remember = remember;
    return client;
  }

  function showAlert(scope, type, html) {
    var box = scope ? $("[data-form-alert]", scope) : $("[data-form-alert]");
    if (!box) return;
    box.className = "form-alert show" + (type === "success" ? " success" : "");
    box.setAttribute("role", type === "success" ? "status" : "alert");
    var icon = type === "success"
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m8.5 12.5 2.5 2.5 5-5.5"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v5M12 16.5v.01"/></svg>';
    box.innerHTML = icon + "<div>" + html + "</div>";
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function hideAlert(scope) {
    var box = scope ? $("[data-form-alert]", scope) : $("[data-form-alert]");
    if (box) { box.className = "form-alert"; box.innerHTML = ""; }
  }
  function setLoading(btn, loading, label) {
    if (!btn) return;
    if (loading) {
      btn.dataset.label = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner" aria-hidden="true"></span>' + (label || "Please wait…");
    } else {
      btn.disabled = false;
      if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
    }
  }
  function friendlyError(err) {
    var msg = (err && err.message) || "Something went wrong. Please try again.";
    if (/invalid login credentials/i.test(msg)) return "Incorrect email or password. Check both and try again.";
    if (/email not confirmed/i.test(msg)) return "Your email address is not verified yet. Open the verification link we sent you, or resend it below.";
    if (/already registered|already exists/i.test(msg)) return "An account with this email already exists. Try logging in instead.";
    if (/password should be at least/i.test(msg)) return "That password is too short. Use at least 8 characters.";
    if (/rate limit|too many/i.test(msg)) return "Too many attempts. Wait a minute and try again.";
    if (/failed to fetch|network/i.test(msg)) return "Could not reach the auth server. Check your connection and try again.";
    return msg;
  }
  function notConfiguredAlert(scope) {
    showAlert(scope, "error",
      "<b>Accounts are not configured yet.</b> The site owner still needs to paste the " +
      "Supabase URL and anon key into <code>assets/js/config.js</code>. " +
      "Halcyon itself is free and does not need an account — you can " +
      '<a href="download.html" style="text-decoration:underline">download it now</a>.');
  }

  /* ---------- "not configured" banner ---------- */
  if (!READY) {
    $$("[data-config-banner]").forEach(function (banner) {
      banner.classList.add("show");
      if (CONFIGURED && !LIBRARY_OK) {
        var detail = $("[data-config-banner-detail]", banner);
        if (detail) detail.textContent =
          "The Supabase library could not be loaded from the CDN, so sign-in is unavailable right now. Check your connection and reload.";
      }
    });
  }

  /* ---------- password visibility toggles ---------- */
  $$(".pw-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var input = document.getElementById(btn.getAttribute("aria-controls"));
      if (!input) return;
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      btn.setAttribute("aria-pressed", String(show));
      input.focus();
    });
  });

  /* ---------- nav auth state + logout ---------- */
  function renderNav(session) {
    $$("[data-auth-guest]").forEach(function (el) { el.hidden = !!session; });
    $$("[data-auth-user]").forEach(function (el) { el.hidden = !session; });
  }
  $$("[data-logout]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sb = getClient(rememberPref());
      if (!sb) { window.location.href = "index.html"; return; }
      setLoading(btn, true, "Signing out…");
      sb.auth.signOut().then(function () { window.location.href = "index.html"; })
        .catch(function () { window.location.href = "index.html"; });
    });
  });

  /* ---------- profile ---------- */
  function fillProfile(user, profile) {
    var meta = (user && user.user_metadata) || {};
    var name = (profile && (profile.display_name || profile.username)) ||
      meta.display_name || meta.username ||
      (user && user.email ? user.email.split("@")[0] : "—");
    var values = {
      name: name,
      username: (profile && profile.username) || meta.username || "—",
      email: (user && user.email) || "—",
      plan: (profile && profile.plan) || "Free",
      since: user && user.created_at
        ? new Date(user.created_at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
        : "—",
      lastSignIn: user && user.last_sign_in_at
        ? new Date(user.last_sign_in_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
        : "—",
      verified: user && user.email_confirmed_at ? "Verified" : "Not verified",
      initial: name && name !== "—" ? name.charAt(0).toUpperCase() : "H"
    };
    $$("[data-profile]").forEach(function (el) {
      var key = el.getAttribute("data-profile");
      if (key in values) el.textContent = values[key];
    });
    var nameInput = $("#profile-display-name");
    var userInput = $("#profile-username");
    if (nameInput && !nameInput.value) nameInput.value = values.name === "—" ? "" : values.name;
    if (userInput && !userInput.value) userInput.value = values.username === "—" ? "" : values.username;
    var emailInput = $("#account-email-current");
    if (emailInput) emailInput.value = values.email;
    return values;
  }
  function loadProfile(sb, user) {
    /* profiles table is optional: any error falls back to auth metadata. */
    return sb.from("profiles").select("*").eq("id", user.id).maybeSingle()
      .then(function (res) { return fillProfile(user, res && !res.error ? res.data : null); })
      .catch(function () { return fillProfile(user, null); });
  }

  /* ---------- session bootstrap / route guard ---------- */
  var requiresAuth = document.body.hasAttribute("data-requires-auth");
  var currentUser = null;

  function onSession(session) {
    renderNav(session);
    currentUser = session ? session.user : null;
    if (requiresAuth) {
      if (!session) {
        var page = window.location.pathname.split("/").pop() || "dashboard.html";
        window.location.replace("login.html?next=" + encodeURIComponent(page));
        return;
      }
      loadProfile(getClient(rememberPref()), session.user);
    }
  }

  if (READY) {
    var sb0 = getClient(rememberPref());
    sb0.auth.getSession().then(function (res) {
      onSession(res && res.data ? res.data.session : null);
    }).catch(function () { onSession(null); });
    sb0.auth.onAuthStateChange(function (_event, session) { renderNav(session); });
  } else {
    renderNav(null);
    if (requiresAuth) fillProfile(null, null); /* placeholders, banner explains why */
  }

  /* Password-recovery links land on account.html with type=recovery. */
  if (/type=recovery/.test(window.location.hash)) {
    var pwSection = $("#change-password");
    if (pwSection) {
      showAlert(pwSection, "success",
        "<b>Recovery link accepted.</b> Set a new password below to finish resetting your account.");
      pwSection.scrollIntoView({ behavior: "smooth" });
    }
  }
  /* Email-verification links land on login.html. */
  if (/type=signup|type=email/.test(window.location.hash) && $("#login-form")) {
    showAlert($("#login-form"), "success",
      "<b>Email verified.</b> Your account is ready — log in below.");
  }

  /* ---------- login ---------- */
  var loginForm = $("#login-form");
  if (loginForm) {
    var rememberBox = $("#login-remember");
    if (rememberBox) rememberBox.checked = rememberPref();
    loginForm.addEventListener("submit", function (ev) {
      ev.preventDefault(); hideAlert(loginForm);
      if (!READY) { notConfiguredAlert(loginForm); return; }
      var email = $("#login-email").value.trim();
      var password = $("#login-password").value;
      var remember = rememberBox ? rememberBox.checked : true;
      setRememberPref(remember);
      var btn = $("[type=submit]", loginForm);
      setLoading(btn, true, "Logging in…");
      getClient(remember).auth.signInWithPassword({ email: email, password: password })
        .then(function (res) {
          if (res.error) throw res.error;
          window.location.href = safeNext();
        })
        .catch(function (err) {
          setLoading(btn, false);
          showAlert(loginForm, "error", "<b>Login failed.</b> " + friendlyError(err));
        });
    });
  }

  /* Resend verification email */
  var resendBtn = $("#resend-verification");
  if (resendBtn) {
    resendBtn.addEventListener("click", function () {
      if (!READY) { notConfiguredAlert(loginForm); return; }
      var email = ($("#login-email") || {}).value || "";
      email = email.trim();
      if (!email) {
        showAlert(loginForm, "error", "Enter your email address above first, then resend the verification email.");
        $("#login-email").focus(); return;
      }
      resendBtn.disabled = true;
      getClient(rememberPref()).auth.resend({
        type: "signup", email: email,
        options: { emailRedirectTo: siteUrl("login.html") }
      }).then(function (res) {
        resendBtn.disabled = false;
        if (res.error) throw res.error;
        showAlert(loginForm, "success",
          "<b>Verification email sent</b> to " + email + ". Check your inbox (and spam folder).");
      }).catch(function (err) {
        resendBtn.disabled = false;
        showAlert(loginForm, "error", friendlyError(err));
      });
    });
  }

  /* Forgot password: toggle + request */
  var forgotToggle = $("#forgot-toggle");
  var resetForm = $("#reset-form");
  if (forgotToggle && resetForm && loginForm) {
    forgotToggle.addEventListener("click", function () {
      var showing = !resetForm.hidden;
      resetForm.hidden = showing;
      loginForm.hidden = !showing;
      if (!showing) $("#reset-email").focus();
    });
    var backBtn = $("#reset-back");
    if (backBtn) backBtn.addEventListener("click", function () {
      resetForm.hidden = true; loginForm.hidden = false;
    });
    resetForm.addEventListener("submit", function (ev) {
      ev.preventDefault(); hideAlert(resetForm);
      if (!READY) { notConfiguredAlert(resetForm); return; }
      var email = $("#reset-email").value.trim();
      var btn = $("[type=submit]", resetForm);
      setLoading(btn, true, "Sending…");
      getClient(rememberPref()).auth.resetPasswordForEmail(email, {
        redirectTo: siteUrl("account.html")
      }).then(function (res) {
        setLoading(btn, false);
        if (res.error) throw res.error;
        showAlert(resetForm, "success",
          "<b>Check your inbox.</b> If an account exists for " + email +
          ", a password-reset link is on its way. The link opens your account page, where you can set a new password.");
      }).catch(function (err) {
        setLoading(btn, false);
        showAlert(resetForm, "error", friendlyError(err));
      });
    });
  }

  /* ---------- register ---------- */
  var registerForm = $("#register-form");
  if (registerForm) {
    registerForm.addEventListener("submit", function (ev) {
      ev.preventDefault(); hideAlert(registerForm);
      if (!READY) { notConfiguredAlert(registerForm); return; }
      var username = $("#register-username").value.trim();
      var email = $("#register-email").value.trim();
      var password = $("#register-password").value;
      var confirm = $("#register-confirm").value;
      if (password.length < 8) {
        showAlert(registerForm, "error", "Use a password of at least 8 characters.");
        $("#register-password").focus(); return;
      }
      if (password !== confirm) {
        showAlert(registerForm, "error", "The two passwords do not match.");
        $("#register-confirm").focus(); return;
      }
      var btn = $("[type=submit]", registerForm);
      setLoading(btn, true, "Creating account…");
      getClient(rememberPref()).auth.signUp({
        email: email,
        password: password,
        options: {
          data: { username: username, display_name: username },
          emailRedirectTo: siteUrl("login.html")
        }
      }).then(function (res) {
        if (res.error) throw res.error;
        if (res.data && res.data.session) {
          /* Email confirmation disabled in Supabase: straight in. */
          window.location.href = "dashboard.html";
          return;
        }
        setLoading(btn, false);
        registerForm.reset();
        showAlert(registerForm, "success",
          "<b>Almost there — verify your email.</b> We sent a verification link to " + email +
          ". Open it to activate your account, then log in. Check spam if it does not arrive within a few minutes.");
      }).catch(function (err) {
        setLoading(btn, false);
        showAlert(registerForm, "error", "<b>Could not create your account.</b> " + friendlyError(err));
      });
    });
  }

  /* ---------- account: profile ---------- */
  var profileForm = $("#profile-form");
  if (profileForm) {
    profileForm.addEventListener("submit", function (ev) {
      ev.preventDefault(); hideAlert(profileForm);
      if (!READY) { notConfiguredAlert(profileForm); return; }
      if (!currentUser) { window.location.href = "login.html?next=account.html"; return; }
      var displayName = $("#profile-display-name").value.trim();
      var username = $("#profile-username").value.trim();
      var sb = getClient(rememberPref());
      var btn = $("[type=submit]", profileForm);
      setLoading(btn, true, "Saving…");
      sb.from("profiles").upsert({
        id: currentUser.id, username: username, display_name: displayName,
        updated_at: new Date().toISOString()
      }).then(function (res) {
        if (res.error) throw res.error;
        return sb.auth.updateUser({ data: { username: username, display_name: displayName } });
      }).then(function () {
        setLoading(btn, false);
        showAlert(profileForm, "success", "<b>Profile saved.</b>");
        loadProfile(sb, currentUser);
      }).catch(function () {
        /* No profiles table (or RLS not set up): metadata still persists. */
        sb.auth.updateUser({ data: { username: username, display_name: displayName } })
          .then(function (res) {
            setLoading(btn, false);
            if (res.error) throw res.error;
            currentUser = res.data.user;
            showAlert(profileForm, "success",
              "<b>Profile saved</b> to your account. (The optional <code>profiles</code> table was not reachable, so the fallback was used.)");
            fillProfile(currentUser, null);
          })
          .catch(function (err) {
            setLoading(btn, false);
            showAlert(profileForm, "error", friendlyError(err));
          });
      });
    });
  }

  /* ---------- account: change email ---------- */
  var emailForm = $("#email-form");
  if (emailForm) {
    emailForm.addEventListener("submit", function (ev) {
      ev.preventDefault(); hideAlert(emailForm);
      if (!READY) { notConfiguredAlert(emailForm); return; }
      if (!currentUser) { window.location.href = "login.html?next=account.html"; return; }
      var newEmail = $("#account-email-new").value.trim();
      var btn = $("[type=submit]", emailForm);
      setLoading(btn, true, "Sending confirmation…");
      getClient(rememberPref()).auth.updateUser({ email: newEmail })
        .then(function (res) {
          setLoading(btn, false);
          if (res.error) throw res.error;
          showAlert(emailForm, "success",
            "<b>Confirmation sent.</b> Open the link sent to " + newEmail +
            " to finish changing your email address. Until then, your current email stays active.");
          emailForm.reset();
        })
        .catch(function (err) {
          setLoading(btn, false);
          showAlert(emailForm, "error", friendlyError(err));
        });
    });
  }

  /* ---------- account: change password ---------- */
  var passwordForm = $("#password-form");
  if (passwordForm) {
    passwordForm.addEventListener("submit", function (ev) {
      ev.preventDefault(); hideAlert(passwordForm);
      if (!READY) { notConfiguredAlert(passwordForm); return; }
      if (!currentUser) { window.location.href = "login.html?next=account.html"; return; }
      var password = $("#account-password").value;
      var confirm = $("#account-password-confirm").value;
      if (password.length < 8) {
        showAlert(passwordForm, "error", "Use a password of at least 8 characters."); return;
      }
      if (password !== confirm) {
        showAlert(passwordForm, "error", "The two passwords do not match."); return;
      }
      var btn = $("[type=submit]", passwordForm);
      setLoading(btn, true, "Updating…");
      getClient(rememberPref()).auth.updateUser({ password: password })
        .then(function (res) {
          setLoading(btn, false);
          if (res.error) throw res.error;
          passwordForm.reset();
          showAlert(passwordForm, "success", "<b>Password updated.</b> Use it next time you log in.");
        })
        .catch(function (err) {
          setLoading(btn, false);
          showAlert(passwordForm, "error", friendlyError(err));
        });
    });
  }
})();
