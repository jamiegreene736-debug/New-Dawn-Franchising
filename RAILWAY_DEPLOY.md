# Deploying to Railway

## Prerequisites
- A [Railway](https://railway.app) account
- A PostgreSQL database (Railway provides one as a plugin)

---

## Step 1 — Create a new Railway project

1. Go to [railway.app](https://railway.app) → **New Project**
2. Choose **Deploy from local directory** (upload the ZIP) or push to a GitHub repo and connect it

---

## Step 2 — Add a PostgreSQL database

In your Railway project:
1. Click **+ New** → **Database** → **PostgreSQL**
2. Railway will automatically inject `DATABASE_URL` into your service

---

## Step 3 — Set environment variables

Go to your service → **Variables** tab and add every variable from `.env.example`.

**Required at minimum:**
| Variable | Notes |
|---|---|
| `DATABASE_URL` | Auto-set by Railway PostgreSQL plugin |
| `ADMIN_EMAIL` | Your admin login email |
| `ADMIN_PASSWORD` | Your admin login password |
| `SESSION_SECRET` | Any long random string (e.g. 64 chars) |
| `ANTHROPIC_API_KEY` | Claude — used by AI agents |
| `APP_BASE_URL` | Set to your Railway public URL after first deploy |

All other variables are optional but enable specific features (SMS, WhatsApp, enrichment, etc.).

---

## Step 4 — Run database migrations

After first deploy, open a Railway shell or run migrations via the CLI:

```bash
npx drizzle-kit push
```

Or set `DATABASE_URL` locally and run it from your machine.

---

## Step 5 — Deploy

Railway will automatically:
1. Run `npm install` to install dependencies
2. Run `npm run build` to build the client + server
3. Start with `npm start` (runs `node dist/index.cjs`)

The app listens on `process.env.PORT` which Railway sets automatically.

---

## Build commands (reference)

| Command | Purpose |
|---|---|
| `npm run build` | Compiles client (Vite) + server (esbuild) into `dist/` |
| `npm start` | Starts the production server |
| `npx drizzle-kit push` | Applies DB schema (run once, after first deploy) |

---

## Notes

- All SMS goes through **Quo (OpenPhone)** — not Twilio
- All WhatsApp goes through **Meta Cloud API** — not Twilio
- The AI agents require `ANTHROPIC_API_KEY`
- Prospect enrichment requires: `SEAMLESS_API_KEY`, `HUNTER_API_KEY`, `PROXYCURL_API_KEY`, `ZEROBOUNCE_API_KEY`, `SERPAPI_KEY`
- Layered contact search (Lead Research) uses, in order: `SEAMLESS_API_KEY` (primary), then `APOLLO_API_KEY` and `ORIGAMI_API_KEY` as supplemental layers. Each is optional and independently selectable in the UI; results are merged and de-duplicated. Optional Origami overrides: `ORIGAMI_API_BASE`, `ORIGAMI_SEARCH_PATH`, `ORIGAMI_CREDITS_PATH`.
- Campaign email throttle (deliverability): drip emails are sent Mon–Fri 8 AM–5 PM CT, with organic jitter, per-domain pacing, and hourly + daily caps. Tune with the optional `EMAIL_DAILY_CAP` (default 100 × configured sender mailboxes — 400 when all four app passwords are set), `EMAIL_HOURLY_CAP` (default 50) and `EMAIL_DOMAIN_GAP_SECONDS` (default 45) variables. Caps are DB-backed, so they hold across redeploys. Sender rotation is on by default and spreads volume across every mailbox with a `GMAIL_APP_PASSWORD_*` secret, keeping each address near ~100/day.
  - `SEAMLESS_API_KEY` is the primary contact-search + enrichment provider (it replaced Apollo). Create it in the Seamless app under **Settings → Public API → Create New Connection**.

## Team workspace rollout

Set these variables on all web replicas and mail workers and redeploy them together. Each defaults to `true`.

| Variable set to `false` | Effect |
| --- | --- |
| `TEAM_CHAT_EVENT_FANOUT_ENABLED` | Pauses live chat streams and browser push for team activity and DMs. The team workspace shows a status message and continues polling. Messages, activity and change cursors remain durable. |
| `LEAD_INTAKE_ENABLED` | Hides the lead-intake channel and pauses external sends originating there. |
| `LEAD_INTAKE_EXTERNAL_ACTIONS_ENABLED` | Keeps lead cards, claims and internal notes available. Hides the external compose actions and blocks intake-origin drafts at send time. Ordinary CRM sends continue. |

To resume live activity, enable fanout on each replica. Open tabs reconnect automatically. Clients that missed the retained replay window refresh from the current workspace state. To resume lead-intake sends, enable both lead switches. Staff can then review and reschedule any intake email that became due during the pause in the outbox’s attention view. Scheduled messages still due in the future retain their schedule.

### Team files

Team files have a 2 MiB upload limit and a 64 MiB room quota. The server checks room membership for uploads and downloads. By default, staff can attach validated UTF-8 text and supported PNG images. To enable PDFs and JPEGs, set `TEAM_CHAT_CLAMD_HOST` to a reachable private ClamAV daemon and, if needed, change `TEAM_CHAT_CLAMD_PORT` from 3310. With a scanner configured, a scanner outage pauses all new uploads. Apply signature updates to the scanning service.

## Invite a personal staff administrator

Add the approved email address to the comma-separated `CRM_INVITED_STAFF_EMAILS` service variable and deploy. The staff member sets their first password through **Forgot password?** on the Staff sign-in page. Configure a private recovery SMTP relay for staff without a connected personal mailbox. Membership grants CRM administrative access.
