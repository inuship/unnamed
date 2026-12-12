(() => {
  const $ = (id) => document.getElementById(id);
  $("year").textContent = new Date().getFullYear();

  const nav = $("nav"), menuToggle = $("menuToggle");
  menuToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("open"); menuToggle.setAttribute("aria-expanded", "false");
  }));

  const modal = $("authModal"), form = $("authForm"), message = $("authMessage");
  let mode = "login", supabase = null;
  const cfg = window.HALCYON_CONFIG || {};
  const configured = cfg.supabaseUrl && cfg.supabaseAnonKey &&
    !cfg.supabaseUrl.includes("YOUR_") && !cfg.supabaseAnonKey.includes("YOUR_");

  if (configured && window.supabase?.createClient) {
    supabase = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  }

  function showModal(nextMode) {
    setMode(nextMode || "login");
    modal.classList.add("open"); modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    message.textContent = "";
  }
  function closeModal() {
    modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  function setMode(next) {
    mode = next;
    document.querySelectorAll(".auth-tab").forEach(t => t.classList.toggle("active", t.dataset.mode === mode));
    $("authTitle").textContent = mode === "login" ? "Welcome back." : "Create your account.";
    $("authSubtitle").textContent = mode === "login" ? "Log in to your Halcyon account." : "Join Halcyon. It's free, always.";
    $("authSubmit").innerHTML = (mode === "login" ? "Log in" : "Create account") + " <span>↗</span>";
    $("forgotButton").style.display = mode === "login" ? "block" : "none";
    $("password").autocomplete = mode === "login" ? "current-password" : "new-password";
    message.textContent = "";
  }
  $("loginOpen").addEventListener("click", () => showModal("login"));
  $("signupOpen").addEventListener("click", () => showModal("signup"));
  $("modalClose").addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
  document.querySelectorAll(".auth-tab").forEach(t => t.addEventListener("click", () => setMode(t.dataset.mode)));

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!supabase) {
      message.textContent = "Account setup is not connected yet. Add your Supabase project details in config.js.";
      return;
    }
    const email = $("email").value.trim(), password = $("password").value;
    $("authSubmit").disabled = true;
    message.textContent = mode === "login" ? "Signing in…" : "Creating account…";
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        message.textContent = data.session ? "Account created. You're signed in." : "Account created. Check your email to confirm your address.";
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        message.textContent = "You're signed in.";
        setTimeout(closeModal, 700);
      }
    } catch (err) {
      message.textContent = err.message || "Something went wrong. Please try again.";
    } finally { $("authSubmit").disabled = false; }
  });

  $("forgotButton").addEventListener("click", async () => {
    if (!supabase) { message.textContent = "Connect Supabase first in config.js."; return; }
    const email = $("email").value.trim();
    if (!email) { message.textContent = "Enter your email address first."; return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin });
    message.textContent = error ? error.message : "If an account exists, a password reset email has been sent.";
  });

  const download = $("downloadButton");
  if (cfg.downloadUrl) {
    download.href = cfg.downloadUrl;
    download.removeAttribute("aria-disabled");
    download.innerHTML = 'Download for free <span>↗</span>';
  } else {
    download.addEventListener("click", e => {
      e.preventDefault();
      document.querySelector("#changelog").scrollIntoView({ behavior: "smooth" });
    });
  }

  if (supabase) {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        $("loginOpen").textContent = "Account";
        $("loginOpen").onclick = () => {
          message.textContent = "Signed in as " + data.session.user.email;
          showModal("login");
          $("authTitle").textContent = "You're signed in.";
          $("authSubtitle").textContent = data.session.user.email;
          $("authForm").style.display = "none";
          $("forgotButton").style.display = "none";
        };
        $("signupOpen").textContent = "Sign out";
        $("signupOpen").onclick = async () => {
          await supabase.auth.signOut();
          location.reload();
        };
      }
    });
  }
})();
