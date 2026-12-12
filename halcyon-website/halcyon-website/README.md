# Halcyon Website

A free, static landing page for Halcyon PC Optimizer.

## Run locally
Open `index.html` in a browser, or use a local static server.

## Configure Supabase authentication
1. Create a free project at https://supabase.com/.
2. In Supabase, open Project Settings -> API.
3. Copy the Project URL and the anon/publishable key.
4. Paste them into `config.js`.
5. In Authentication -> URL Configuration, add your deployed site URL to Site URL and Redirect URLs.
6. Enable email confirmation if you want verified accounts.

Only use the anon/publishable key in this public website. Never put a Supabase `service_role` key in browser code. Configure Row Level Security for any tables you add later.

## Configure the download
1. Publish a Windows installer as a GitHub Release.
2. Open `config.js`.
3. Set `downloadUrl` to your public release page or direct installer URL.

Until this is configured, the site intentionally says "Download coming soon"; it does not pretend an installer exists.

## Deploy free with Cloudflare Pages
1. Push this folder to a GitHub repository.
2. In Cloudflare, open Workers & Pages -> Create -> Pages -> Connect to Git.
3. Select the repository.
4. For a plain static site, leave the build command empty.
5. Set the build output directory to `/` (or the repository root, depending on the Cloudflare setup screen).
6. Deploy. The free `*.pages.dev` address can be used without buying a domain.

## Important
The website account login is separate from the desktop app's local Windows credential storage. The desktop app must implement its own secure token storage (for example, Windows Credential Manager) if it should stay signed in after restarting.
