# premavision-forms

The form and the click counter behind [premavision.net/richard/](https://premavision.net/richard/).

The site is static files served by GitHub Pages, which cannot run code. This Worker is the part
that stores a request, sends the two emails and counts button clicks. It is deployed separately
from the site: pushing `main` publishes the page, `wrangler deploy` publishes this.

Lives in the Cloudflare account that owns premavision.net (`c2d7…99e1`), the same one as
`runlab-web` and `routinerun-relay`.

## Endpoints

| Method | Path | What |
|---|---|---|
| POST | `/blessing` | one blessing request: stored in D1, then emailed to Victoria and back to the sender |
| POST | `/e` | one click on one button, or one page open. A counter: no names, no addresses |
| GET | `/stats?token=…&days=30` | clicks per button, views and requests per UTM source |
| GET | `/health` | `{ ok: true, mail: true }` once the Brevo key is set |

Both POST bodies are JSON sent as `text/plain`, so a phone never pays for a CORS preflight.
Only the origins in `ALLOWED_ORIGINS` get an answer.

**No payment data.** The form asks for the wish and the date, never for a card, and the Worker
has no field to put one in.

## Order of operations

The request is written to D1 first and emailed second, so a refused mailbox or a missing API key
never loses a request. `mailed_at` is set only when both emails are away; rows with
`mailed_at IS NULL` are still waiting (and `/stats` counts them as `unmailed`).

A cron runs every ten minutes. It sends again whichever of the two emails did not go out, up to 150
times (about a day), and never repeats one that did. Requests that arrive before `BREVO_API_KEY` is
set go out on the first run after it is. The same cron clears address hashes older than an hour.

## Spam

Three things, in this order:

1. A `website` field, hidden from people and screen readers. Filled means a bot.
2. The time between the page rendering the form and the submit. Under 3 seconds means a bot.
3. Five requests an hour from one address, counted in D1 against a hash of the address.

A bot caught by 1 or 2 gets a plain `{ success: true }` and nothing is stored, so it cannot tell
which field gave it away.

Turnstile is wired but off: set the `TURNSTILE_SECRET` secret and the Worker starts requiring a
token on every request. The page then needs the matching sitekey. Until then there is no
third-party script on the page and nothing for a visitor to solve.

## Secrets

```bash
npx wrangler secret put BREVO_API_KEY     # sends both emails. Without it they are only logged
npx wrangler secret put STATS_TOKEN       # optional, guards /stats. Without it /stats answers 404
npx wrangler secret put TURNSTILE_SECRET  # optional, turns Turnstile on
```

`BREVO_API_KEY` is an API key from the Brevo account under `denys@premavision.net`. premavision.net
is authenticated and verified there (14 Dec 2026), so mail from `richard@premavision.net` is DKIM
signed for the domain, which is what DMARC passes on (SPF for the domain lists only Google). Brevo's free plan rewrites links, adds an
open pixel and a List-Unsubscribe header. It also builds HTML from plain text without escaping it, so
the Worker sends its own escaped HTML part. Never press Unsubscribe on these emails in Gmail: Brevo may
then stop sending to that address.

## First deploy

```bash
cd worker && npm install
npx wrangler d1 create premavision-forms     # put the id into wrangler.jsonc (database_id)
npx wrangler d1 migrations apply premavision-forms --remote
npx wrangler secret put BREVO_API_KEY
npx wrangler deploy
```

`api.premavision.net` is declared as a custom domain in `wrangler.jsonc`, so the first deploy asks
Cloudflare to create the DNS record for it. premavision.net is already in this account.

Check it: `curl https://api.premavision.net/health`.

## Run locally

```bash
cd worker && npm install
npx wrangler d1 migrations apply premavision-forms --local
npx wrangler dev --port 8791
```

With no `BREVO_API_KEY` in `.dev.vars`, the two emails are printed to the console and the request
is still stored. That is the preview mode: the whole path works end to end without sending mail to
anyone. The page points at `http://127.0.0.1:8791` whenever it runs on localhost.

Read what was stored:

```bash
npx wrangler d1 execute premavision-forms --local \
  --command "SELECT created_at, name, recipient, occasion, mailed_at FROM blessing_requests ORDER BY created_at DESC"
```

## Analytics

Cloudflare Web Analytics already counts page views for the whole site, and it has no custom
events, so the buttons are counted here instead. The page sends one `view` on open and one
`click` per button with `navigator.sendBeacon`, which does not delay the link it is attached to.

The links to put in the two profiles, so the sources can be told apart:

| Where | Link |
|---|---|
| Instagram bio | `https://premavision.net/richard/?utm_source=instagram&utm_medium=bio&utm_campaign=richard` |
| Facebook | `https://premavision.net/richard/?utm_source=facebook&utm_medium=profile&utm_campaign=richard` |

Both the events and the requests carry those three values, so `/stats` answers "how many came from
Instagram, how many from Facebook, and how many of each asked for a blessing".
