# IstiS Diary Bot

Telegram bot for personal notifications from the IstiS / SUSU electronic diary.

## Current status

- Cloudflare Worker health check.
- Telegram webhook with secret-header verification.
- Owner-only commands: `/start`, `/status`, `/help`.
- Telegram command menu registration.
- Diary report polling is **not enabled yet**. It will only be added after the official portal's authentication and report-export flow has been verified.

## Cloudflare Worker settings

Worker name: `istis-diary-monitor`

Add these values in **Worker → Settings → Variables and Secrets**:

| Name | Type | Purpose |
| --- | --- | --- |
| `TELEGRAM_BOT_TOKEN` | Secret | Token from BotFather |
| `WEBHOOK_SECRET` | Secret | Random string, 1–256 chars, using only A-Z, a-z, 0-9, underscore and hyphen |
| `SETUP_KEY` | Secret | A separate random setup password |
| `TELEGRAM_USER_ID` | Variable | Numeric Telegram user ID of the owner |

Never commit tokens, passwords, session cookies, or student reports to this repository.

## First-time setup

1. Deploy this repository as a Cloudflare Worker.
2. Add the four values above in Worker settings.
3. Open `https://YOUR-WORKER-DOMAIN/setup?key=YOUR_SETUP_KEY` once in a browser.
4. Open the Telegram bot and send `/start`, then `/status`.

The setup endpoint installs the Telegram webhook and command menu. Keep the setup key private.

## Endpoints

- `GET /` — health check.
- `GET /setup?key=...` — configure Telegram webhook.
- `POST /telegram` — Telegram webhook; requires Telegram's secret header.

## Diary integration

The portal currently exports the student's progress and attendance report as an XLS file. The exact authenticated request and export flow still need to be verified before automatic polling can be implemented. Do not put portal credentials in GitHub or Telegram messages.
