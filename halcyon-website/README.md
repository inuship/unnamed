# Halcyon — official website

Static website for **Halcyon**, the free premium monochrome Windows PC optimizer
(96+ real tweaks). Plain HTML/CSS/JS — **no build step, no framework, no
dependencies to install**. Ready to deploy on Cloudflare Pages as-is.

Auth (register / login / email verification / password recovery / dashboard /
account settings) runs on [Supabase](https://supabase.com) via its JS CDN.
Until you paste your keys into `assets/js/config.js`, the site shows an honest
"accounts are not configured yet" banner instead of faking success — the
marketing pages and download page work regardless.

---

## 1. Configure (one file)

Everything site-specific lives in **`assets/js/config.js`**:

```js
window.HALCYON_CONFIG = {
  SUPABASE_URL:      "https://YOUR-PROJECT-REF.supabase.co",   // ← replace
  SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY",                 // ← replace
  VERSION:           "v3.0.0",
  DOWNLOAD_URL:      "https://github.com/YOUR-USERNAME/YOUR-REPO/releases/latest", // ← replace
  CHECKSUM_SHA256:   "PASTE_SHA256_CHECKSUM_OF_THE_INSTALLER_HERE",                // ← replace
  INSTALLER_SIZE:    "",            // optional, e.g. "18.4 MB"
  GITHUB_URL:        "https://github.com/YOUR-USERNAME/YOUR-REPO",                 // ← replace
  SUPPORT_EMAIL:     "support@YOUR-DOMAIN.example"                                 // ← replace
};
```

- **Supabase URL + anon key:** Supabase dashboard → *Project Settings → API*.
  The anon (public) key is designed to ship in a static site; data is
  protected by Row Level Security. **Never** put the `service_role` key here.
- **DOWNLOAD_URL:** direct link to the installer asset on GitHub Releases,
  e.g. `https://github.com/you/halcyon/releases/download/v3.0.0/Halcyon-Setup.exe`
  (or `.../releases/latest` for the releases page). While it is still a
  placeholder, the download button explains that it is not configured yet
  instead of linking somewhere broken.
- **CHECKSUM_SHA256:** hash of the released installer, shown on the download
  page. Generate it in PowerShell:
  `Get-FileHash .\Halcyon-Setup.exe -Algorithm SHA256`

## 2. Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. *Authentication → URL Configuration:*
   - **Site URL:** your deployed URL, e.g. `https://halcyon.pages.dev`
   - **Redirect URLs:** add `https://halcyon.pages.dev/**`
     (and `http://localhost:8000/**` for local testing).
     Email-verification links return to `login.html`; password-reset links
     return to `account.html`, where the new-password form finishes the reset.
3. *Authentication → Providers → Email:* keep **Confirm email** ON if you want
   the verification flow (recommended). The site handles both modes.
4. *(Optional but recommended)* create the `profiles` table so display name /
   username persist in the database. Without it, the site gracefully falls
   back to Supabase auth user metadata. Run in the SQL editor:

```sql
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  display_name text,
  plan text not null default 'Free',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can insert their own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update their own profile"
  on public.profiles for update using (auth.uid() = id);

-- Auto-create a profile row on sign-up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, display_name)
  values (new.id,
          new.raw_user_meta_data ->> 'username',
          coalesce(new.raw_user_meta_data ->> 'display_name',
                   new.raw_user_meta_data ->> 'username'))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

## 3. Deploy on Cloudflare Pages

### Option A — drag & drop (fastest)
1. Go to the [Cloudflare dashboard](https://dash.cloudflare.com) →
   *Workers & Pages → Create → Pages → Upload assets*.
2. Name the project (e.g. `halcyon`) and drag in **the contents of this
   folder** (the folder that contains `index.html`).
3. Deploy. You get a `*.pages.dev` URL immediately; add a custom domain under
   *Custom domains* when ready.
4. To update later: upload the folder again, or switch to Git (below).

### Option B — Git (recommended for ongoing updates)
1. Push this folder to a GitHub/GitLab repo.
2. Cloudflare dashboard → *Workers & Pages → Create → Pages →
   Connect to Git* → pick the repo.
3. Build settings: **Framework preset: None**, **Build command: (empty)**,
   **Build output directory: `/`** — or, if the site lives in a subfolder of
   the repo, set the output directory / root directory to that subfolder
   (e.g. `halcyon-website`).
4. Every push to the production branch redeploys automatically.

After the first deploy, set the Supabase **Site URL / Redirect URLs** (step 2
above) to the real domain, and confirm `assets/js/config.js` has real values.

> `_headers` in this folder is picked up by Cloudflare Pages automatically and
> sets security headers + a Content-Security-Policy that allows only the
> Supabase CDN, Google Fonts and your `*.supabase.co` project.

## 4. Local preview

```bash
cd halcyon-website
python3 -m http.server 8000
# open http://localhost:8000
```

(Use a local server rather than `file://` so auth redirects behave.)

## 5. File map

```
halcyon-website/
├── index.html          Home — hero, app-preview mockup, highlights, stats, FAQ
├── features.html       96+ tweaks across 8 categories, safety, honesty policy
├── download.html       v3.0.0 download, SmartScreen note, requirements, checksum, FAQ
├── changelog.html      Release notes (v3.0.0 → v1.0.0)
├── login.html          Log in, remember-me, forgot password, resend verification
├── register.html       Create account (email verification flow)
├── dashboard.html      User dashboard (login-guarded)
├── account.html        Account settings (login-guarded): profile/email/password/session
├── site.webmanifest    PWA manifest (icons, theme)
├── robots.txt
├── _headers            Cloudflare Pages security headers / CSP
├── README.md           This file
└── assets/
    ├── css/styles.css  Entire design system (monochrome, #0A0A0B, layered greys)
    ├── js/config.js    ★ EDIT ME — Supabase keys, download URL, checksum, links
    ├── js/main.js      Nav, scroll-reveal, FAQ accordion, config-driven links
    ├── js/auth.js      Supabase auth: register/login/verify/recover/guard/profile
    └── img/
        ├── logo.png            Transparent silver H-slash emblem (processed from source art)
        ├── logo-original.png   Cropped emblem on black
        ├── favicon.ico / favicon-16.png / favicon-32.png
        ├── apple-touch-icon.png / icon-192.png / icon-512.png
        └── og-image.png        1200×630 social-share image
```

The app-preview mockup on the home page is pure HTML/CSS (labelled as a
preview) — no screenshots needed. The only raster images on the site are the
logo and its derivatives.

## 6. How auth behaves

- **Register** → Supabase `signUp` with username metadata; if email
  confirmation is on, the user gets a "verify your email" notice (no fake
  success). Verification links land back on `login.html`.
- **Login** → `signInWithPassword`; "Remember me" stores the session in
  `localStorage` (survives restarts), otherwise `sessionStorage` (tab only).
  Sessions auto-refresh.
- **Forgot password** → reset email; the link opens `account.html` with a
  recovery session and the change-password form finishes the reset.
- **Dashboard / account** → guarded: with Supabase configured and no session,
  visitors are redirected to `login.html?next=…` and returned afterwards.
  While placeholders are unchanged, these pages show the not-configured
  banner and empty placeholders instead of a redirect loop.
- **Profile** → read from the `profiles` table when available, with graceful
  fallback to auth metadata; saving upserts the profile and updates metadata.
- **Account deletion** is intentionally not a button here: it requires a
  privileged server-side call, so the account page directs users to support
  rather than pretending a static page can delete an auth user.

## 7. Before going live — checklist

- [ ] Replace every placeholder in `assets/js/config.js`
- [ ] Supabase Site URL + Redirect URLs set to the production domain
- [ ] `profiles` table + RLS created (or accept metadata fallback)
- [ ] GitHub Release published; `DOWNLOAD_URL` points at the installer
- [ ] `CHECKSUM_SHA256` matches the released installer
- [ ] Changelog copy reviewed (entries are written for v3.0.0 — edit to match
      the actual release)
- [ ] Test register → verify email → login → dashboard → logout on the
      deployed URL
