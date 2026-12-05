# IstiS Diary Bot

Telegram bot for personal notifications from the IstiS / SUSU electronic diary.

## Current status

- Cloudflare Worker with Telegram webhook and owner-only commands.
- The portal has been identified as NetCity 5.23.69340.77; the MпК ЮУрГУ school entry is ID `2`.
- NetCity login, report retrieval, and parsing for marks, dot marks, and attendance codes are implemented.
- A Cloudflare Durable Object stores the previous report snapshot.
- Scheduled check: every 10 minutes.
- Activation still requires the student's NetCity login and password to be added as Cloudflare Worker secrets. They must never be committed to GitHub or sent in Telegram.

## Cloudflare Worker settings

Worker name: `istis-diary-monitor`

Add these values in **Worker → Settings → Variables and Secrets**:

| Name | Type | Purpose |
| --- | --- | --- |
| `TELEGRAM_BOT_TOKEN` | Secret | Token from BotFather |
| `WEBHOOK_SECRET` | Secret | Random string, 1–256 chars, using only A-Z, a-z, 0-9, underscore and hyphen |
| `SETUP_KEY` | Secret | A separate random setup password |
| `NETCITY_LOGIN` | Secret | Student login for `poo.susu.ru` |
| `NETCITY_PASSWORD` | Secret | Student password for `poo.susu.ru` |
| `TELEGRAM_USER_ID` | Variable | Numeric Telegram user ID of the owner |
| `NETCITY_SCHOOL_ID` | Variable | `2` for МпК ЮУрГУ |

Never commit tokens, passwords, session cookies, or student reports to this repository.

## First-time setup

1. Deploy this repository as a Cloudflare Worker.
2. Add the required secrets above in Worker settings.
3. Open `https://YOUR-WORKER-DOMAIN/setup?key=YOUR_SETUP_KEY` once in a browser.
4. Open the Telegram bot and send `/start`, then `/status`.

The setup endpoint installs the Telegram webhook and command menu. Keep the setup key private.

## Monitoring behavior

- The Worker checks the NetCity report every 10 minutes.
- The first successful check saves a baseline and does not send old grades as new notifications.
- Later checks notify about newly appearing marks, dot marks, and attendance codes.
- The previous snapshot is stored in a SQLite-backed Durable Object; no KV namespace is needed.
- If the NetCity credentials are missing or invalid, the monitor does not send fabricated notifications.

## Endpoints

- `GET /` — service status.
- `GET /health` — Telegram and configuration health check.
- `GET /setup?key=...` — configure Telegram webhook.
- `POST /telegram` — Telegram webhook; requires Telegram's secret header.

## Compatibility notes

The public portal endpoints were checked from the GitHub Actions runner. The portal reports version `5.23.69340.77`; the MпК ЮУрГУ entry is selected by school ID `2`. The report polling code uses the portal's legacy SignalR long-polling flow for this server version.
