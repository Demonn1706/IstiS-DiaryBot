# IstiS Diary Bot

Telegram bot for private notifications from the SUSU / NetCity electronic diary.

## Multi-user mode

- Any Telegram user can start the bot with `/start`.
- The bot issues a one-time HTTPS link to a private connection form.
- Users enter their own NetCity credentials on the Worker domain; credentials are never requested in Telegram.
- The Worker validates the login, encrypts the credentials with AES-GCM using key material derived from the Cloudflare `WEBHOOK_SECRET`, and stores the ciphertext in the SQLite-backed Durable Object.
- Each Telegram user has an isolated credential record and report snapshot.
- The scheduled monitor checks each active user's diary every 10 minutes and sends changes only to that user's Telegram chat.
- The bot owner receives an administrator notification when a diary is connected or deleted.
- `/admin` shows active connections; `/status` shows the current user's status; `/delete` removes the user's credentials and snapshot.
- No credentials or student reports are written to GitHub.

## Cloudflare Worker settings

Worker name: `istis-diary-monitor`

Required secrets / variables:

| Name | Type | Purpose |
| --- | --- | --- |
| `TELEGRAM_BOT_TOKEN` | Secret | Telegram bot token |
| `WEBHOOK_SECRET` | Secret | Telegram webhook secret and root material for credential encryption; keep stable or previously stored credentials cannot be decrypted |
| `SETUP_KEY` | Secret | Separate setup password for the webhook setup endpoint |
| `TELEGRAM_USER_ID` | Variable | Numeric Telegram ID of the bot owner / administrator |
| `NETCITY_SCHOOL_ID` | Variable | `2` for МпК ЮУрГУ |
| `NETCITY_LOGIN` | Secret, optional legacy | Existing owner-only account; new users do not need this |
| `NETCITY_PASSWORD` | Secret, optional legacy | Existing owner-only account; new users do not need this |

Do not rotate `WEBHOOK_SECRET` without first migrating/re-encrypting stored credentials. Never commit tokens, passwords, session cookies, or student reports to this repository.

## First-time setup

1. Deploy this repository as a Cloudflare Worker.
2. Add the secrets and variables above in Worker settings.
3. Open `https://YOUR-WORKER-DOMAIN/setup?key=YOUR_SETUP_KEY` once to configure the Telegram webhook.
4. Send `/start` to the bot and follow the private HTTPS connection link.

## User commands

- `/start` — create a one-time link to connect a NetCity account.
- `/status` — check the current user's diary monitoring status.
- `/delete` — delete the current user's stored credentials and snapshot.
- `/help` — show commands.
- `/admin` — owner-only active-user statistics.

## Monitoring behavior

- Each active account is checked every 10 minutes.
- The first successful report saves a baseline; old marks are not sent as new notifications.
- Later checks notify about new marks, dot marks, and attendance codes.
- Invalid credentials or portal errors are reported only to the affected user.
- User records and snapshots are separated by Telegram user ID in the Durable Object.
- The legacy owner account configured through `NETCITY_LOGIN` and `NETCITY_PASSWORD` remains supported until the owner connects through `/start`.

## Endpoints

- `GET /` — service status.
- `GET /health` — Telegram and configuration health check.
- `GET /setup?key=...` — configure Telegram webhook.
- `GET /connect?code=...` — private one-time credential form.
- `POST /api/connect` — validate and save an encrypted user connection.
- `POST /telegram` — Telegram webhook; requires Telegram's secret header.

## Security notes

The browser sends credentials to the Worker over HTTPS. The Worker validates the credentials with NetCity, encrypts them before persistence, and does not send them to the administrator. The encryption key is derived from the existing Cloudflare secret `WEBHOOK_SECRET`; access to that secret must remain restricted to the Worker runtime and trusted administrators.


## Student features
- `/settings` — independently enable or disable mark, dot, absence, and upcoming-assignment notifications; configure quiet hours, UTC offset, and subject filters.
- `/stats` — average grade by subject and overall, attendance markers, timetable lesson count, and upcoming assignments.
- `/schedule` — timetable for the week, or `/schedule today` / `/schedule tomorrow`.
- `/homework` — upcoming assignments with descriptions, teacher names, and attachments when NetCity provides them.
- `/remind DD.MM.YYYY HH:MM text` — personal reminder. Time uses the UTC offset selected in `/settings`.
- `/reminders` — list and delete personal reminders.
- `/export` — Excel-compatible UTF-8 CSV export containing marks, attendance, assignments, and timetable.
- `/admin` — active/paused accounts, new connections, monitoring errors, and per-user pause/resume controls.

Timetable and assignment data are read from NetCity's student diary API and refreshed about once an hour. If the portal does not return those data for an account, the bot reports that rather than inventing lessons. Homework due tomorrow is sent as a reminder once, with the homework reminder toggle available in `/settings`.

User deletion also clears the saved report snapshot, preferences, and personal reminders.


## NetCity internal mail

- `/mail` opens Inbox, Sent, Drafts, and Deleted folders.
- Mail list shows subject, sender/recipient, date, and unread indicator when available.
- Opening a message shows its full text and attachment names.
- Each attachment has an **Open / Download** button; the bot fetches the original binary from NetCity and sends it to Telegram as an unmodified document, preserving PNG/JPG, PDF, Word, Excel, PowerPoint, archives, and other file formats.
- Mail attachment downloads are limited to NetCity's documented 8 MB per-file limit; oversized or unavailable files return a clear error.
- Replies use the recipient and subject supplied by NetCity.
- New messages let the user choose a recipient group and recipient from the NetCity address book.
- The bot asks for subject and text, then requires an explicit **Send** confirmation before posting the message.
- Mail credentials are never requested in Telegram; the feature uses the existing encrypted per-user NetCity connection.
- A one-time scheduled smoke test checks inbox and recipient-list access without sending a test message.
