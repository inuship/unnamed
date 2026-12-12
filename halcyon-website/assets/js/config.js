/* ============================================================
   HALCYON — site configuration
   ------------------------------------------------------------
   EDIT THE VALUES BELOW, then redeploy. Nothing else in the
   codebase needs to change.

   1. SUPABASE_URL / SUPABASE_ANON_KEY
      Supabase dashboard → Project Settings → API.
      The anon (public) key is safe to ship in a static site —
      access is controlled by Row Level Security policies.
      NEVER paste the service_role key here.

   2. DOWNLOAD_URL
      Direct link to the installer on GitHub Releases, e.g.
      https://github.com/your-name/halcyon/releases/download/v3.0.0/Halcyon-Setup.exe
      (or .../releases/latest if you prefer the releases page).

   3. CHECKSUM_SHA256
      SHA-256 of the released installer, shown on the download
      page so users can verify the file. Leave the placeholder
      until the release is published.

   Until the placeholders are replaced, the site shows an honest
   "not configured yet" notice instead of pretending to work.
   ============================================================ */
window.HALCYON_CONFIG = {
  /* --- Supabase auth --- */
  SUPABASE_URL: "https://YOUR-PROJECT-REF.supabase.co",
  SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY",

  /* --- Download --- */
  VERSION: "v3.0.0",
  DOWNLOAD_URL: "https://github.com/YOUR-USERNAME/YOUR-REPO/releases/latest",
  CHECKSUM_SHA256: "PASTE_SHA256_CHECKSUM_OF_THE_INSTALLER_HERE",
  INSTALLER_SIZE: "", /* optional, e.g. "18.4 MB" — shown when set */

  /* --- Links --- */
  GITHUB_URL: "https://github.com/YOUR-USERNAME/YOUR-REPO",
  SUPPORT_EMAIL: "support@YOUR-DOMAIN.example"
};
