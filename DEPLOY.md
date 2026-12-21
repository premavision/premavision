# Deploy premavision.net

GitHub Pages serves `docs/` from `main` (CNAME `premavision.net`). **Any push to `main` publishes.**

## Build

```bash
npm run build
```

What it does:

1. `tsc --noEmit`: type check.
2. `NODE_ENV=production vite build`: client bundle into `docs/`. `NODE_ENV` is forced because the terminal has `NODE_ENV=local`, which would ship development React (twice the JavaScript).
3. `vite build --ssr src/entry-server.tsx`: a server build into `.ssr-build/` (git-ignored).
4. `node scripts/prerender.mjs`: renders every route into `docs/<path>/index.html` with its own title, description, canonical URL, Open Graph tags and JSON-LD; writes `404.html`, redirect pages for old URLs (`/services/`, `/cases/`, `/check/`, `/websites/`, `/automation/`), `sitemap.xml`, `robots.txt`, `llms.txt` and `llms-full.txt`.

Check locally with `npx vite preview --port 4180` (it serves `docs/`).

## Articles

Articles live in `src/notes.ts`. `status: 'draft'` articles show in `npm run dev` and in `npm run build:drafts`, and are left out of the production build. Never deploy a `build:drafts` output. To publish one: set `status: 'published'`, set `date` to the publication day, build, deploy.

## Images

- Backgrounds: `public/img/<name>.webp` (1920 px) and `<name>-960.webp`. Generated in ChatGPT and Gemini with the recipe in `korolkov-pro-for-prema-vision/images/prompts.md`; prompts for this site are in `og/prompts.md`.
- Portraits: `public/img/denys-korolkov.webp`, `victoria-von.webp` (768×960).
- Share preview: `public/og/premavision.jpg`, rendered from `og/og-source.html`:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=5000 --screenshot=/tmp/og.png "file://$PWD/og/og-source.html"
```

then save `/tmp/og.png` as JPEG quality 86 into `public/og/premavision.jpg`.

- `/richard/` has its own share preview, `public/og/richard.jpg`, from `og/richard-source.html`, rendered the same way. Any route can now carry its own: set `image` and `imageAlt` on it in `src/site.ts`.

## Analytics

On: Cloudflare Web Analytics (no cookies, no consent banner), site "premavision.net" in the denyskorolkov@premavision.net Cloudflare account, Analytics → Web analytics. The site token is in `scripts/prerender.mjs`; every page gets the beacon. To build without it (for example, a local test you don't want counted):

```bash
CF_ANALYTICS_TOKEN= npm run build
```

## Contact forms

The forms on the main site and `/local/` post to the Apps Script in `src/google_script.js` with `formGuard` and an empty `website` honeypot. The script drops anything without the guard silently, so a form that stops sending it loses every message with no error. The script itself is deployed by hand in Google Apps Script; the file here is its source.

`/richard/` does not use the Apps Script. Its blessing form and its button counts go to the Cloudflare Worker in `worker/`, which stores each request in D1 and sends two emails through Brevo. It is deployed separately (`cd worker && npx wrangler deploy`) and has its own README. **Pushing `main` publishes the page but not the Worker, and the page cannot take a request until the Worker is live:** deploy the Worker first.

## After deploy

- Open `/`, `/mobile/`, `/ai-interviews/`, `/work/`, `/about/`, `/notes/`, `/contact/`, `/local/`, `/richard/` on a phone.
- `/richard/`: send one real blessing request and check both emails arrived. `curl https://api.premavision.net/health` should say `"mail": true` first.
- Paste the home URL into LinkedIn's Post Inspector to refresh the preview.
- Google Search Console: property `https://premavision.net/` (account denys@premavision.net), verified by `public/googlee4c7d61c501032fe.html` (keep that file), sitemap submitted 17 Oct 2026.
- Bing, Yandex and other IndexNow engines: after a deploy is live, run `npm run indexnow` (key file in `public/`, script in `scripts/indexnow.mjs`). Bing Webmaster Tools itself needs a Microsoft sign-in; it can import the Google property.

## The link page in Richard's Instagram bio

`/richard/` is a standalone page: its own theme (`data-theme="richard"`), its own share image, and no site header, footer or navigation. It is prerendered like every other route, so it arrives as one HTML file with the stylesheet inlined.

The links to put in the two profiles, so the sources can be told apart in the Worker's `/stats`:

| Where | Link |
|---|---|
| Instagram bio | `https://premavision.net/richard/?utm_source=instagram&utm_medium=bio&utm_campaign=richard` |
| Facebook | `https://premavision.net/richard/?utm_source=facebook&utm_medium=profile&utm_campaign=richard` |

Three placeholders sit at the top of `src/pages/Richard.tsx`, each a single value:

- `PHOTO`: set to `'/img/richard'` once `public/img/richard.webp` and `richard-960.webp` are in place (the frame with the red bow tie). Until then the hero draws a paw and the words "photo coming".
- `FACEBOOK`: Victoria Von's profile. Until it is set, the "Richard's cozy corner" button renders disabled and says the link is coming.
- `AUDIENCE`: followers, reach and engagement. Dashes until there are real numbers, with a line offering them on request.

`og/richard-source.html` carries the same photo placeholder; swap it there too and re-render the share image.
