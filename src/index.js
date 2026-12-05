import { runDiaryMonitor, DiaryState } from "./netcity.js";

const TELEGRAM_API = "https://api.telegram.org";

export { DiaryState };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") {
      return json({ ok: true, service: "IstiS Diary Bot", status: "running" });
    }
    if (request.method === "GET" && url.pathname === "/health") return healthCheck(env);
    if (request.method === "GET" && url.pathname === "/setup") return setupWebhook(url, env);
    if (request.method === "POST" && url.pathname === "/telegram") return handleTelegramUpdate(request, env);
    return new Response("Not found", { status: 404 });
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(runDiaryMonitor(env).catch(error => {
      console.error("Diary monitor failed:", error?.message ?? "unknown error");
    }));
  }
};

async function setupWebhook(url, env) {
  if (!env.SETUP_KEY || url.searchParams.get("key") !== env.SETUP_KEY) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!env.TELEGRAM_BOT_TOKEN || !env.WEBHOOK_SECRET) {
    return json({ ok: false, error: "Set TELEGRAM_BOT_TOKEN and WEBHOOK_SECRET in Cloudflare Worker secrets." }, 500);
  }

  const webhookUrl = new URL("/telegram", url.origin).toString();
  try {
    const webhook = await telegram(env, "setWebhook", {
      url: webhookUrl,
      secret_token: env.WEBHOOK_SECRET,
      allowed_updates: ["message"]
    });
    await telegram(env, "setMyCommands", {
      commands: [
        { command: "start", description: "Запустить бота" },
        { command: "status", description: "Статус мониторинга" },
        { command: "help", description: "Помощь" }
      ]
    });
    return json({ ok: true, webhook: webhook.description || "Webhook configured" });
  } catch {
    return json({ ok: false, error: "Telegram не принял настройку webhook. Проверь секреты и URL Worker." }, 502);
  }
}

async function handleTelegramUpdate(request, env) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.WEBHOOK_SECRET || !env.TELEGRAM_USER_ID) {
    return new Response("Bot is not configured", { status: 503 });
  }
  if (request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET) {
    return new Response("Unauthorized", { status: 401 });
  }

  let update;
  try { update = await request.json(); } catch { return new Response("Bad request", { status: 400 }); }

  const message = update.message;
  if (!message?.chat?.id || !message?.text) return new Response("OK");
  if (String(message.from?.id) !== String(env.TELEGRAM_USER_ID)) {
    if (message.chat.type === "private") {
      try {
        await telegram(env, "sendMessage", {
          chat_id: message.chat.id,
          text: "Сообщение дошло до бота, но этот Telegram-аккаунт пока не привязан. Ваш Telegram ID: " + String(message.from?.id ?? "не определён") + ". Пришлите этот номер в чат поддержки, чтобы я настроил доступ."
        });
      } catch {
        return new Response("Telegram delivery failed", { status: 502 });
      }
    }
    return new Response("OK");
  }

  const command = message.text.trim().split(/\s+/)[0].split("@")[0].toLowerCase();
  let reply;

  switch (command) {
    case "/start":
      reply = "Привет! Это IstiS Diary Bot.\n\nЯ подготовлен для уведомлений о новых оценках, точках и пропусках. Автоматическая проверка дневника запускается после защищённого подключения данных входа.\n\nКоманды: /status, /help";
      break;
    case "/help":
      reply = "Команды бота:\n/start — запуск\n/status — состояние бота и мониторинга\n/help — помощь";
      break;
    case "/status": {
      const diaryConfigured = Boolean(env.NETCITY_LOGIN && env.NETCITY_PASSWORD && env.DIARY_STATE);
      reply = "Связь с Telegram: работает.\nПортал: " +
        (diaryConfigured ? "настроен, проверка каждые 10 минут." : "ожидает защищённые данные входа.") +
        "\nХранилище истории: " + (env.DIARY_STATE ? "подключено." : "не подключено.");
      break;
    }
    default:
      reply = "Неизвестная команда. Напиши /help.";
  }

  try {
    await telegram(env, "sendMessage", { chat_id: message.chat.id, text: reply });
  } catch {
    return new Response("Telegram delivery failed", { status: 502 });
  }
  return new Response("OK");
}

async function telegram(env, method, payload) {
  const response = await fetch(`${TELEGRAM_API}/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(`Telegram API error: ${response.status}`);
  return data;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });
}

async function healthCheck(env) {
  const configured = {
    telegram_bot_token: Boolean(env.TELEGRAM_BOT_TOKEN),
    webhook_secret: Boolean(env.WEBHOOK_SECRET),
    setup_key: Boolean(env.SETUP_KEY),
    telegram_user_id: Boolean(env.TELEGRAM_USER_ID),
    netcity_login: Boolean(env.NETCITY_LOGIN),
    netcity_password: Boolean(env.NETCITY_PASSWORD),
    persistent_state: Boolean(env.DIARY_STATE)
  };

  if (!env.TELEGRAM_BOT_TOKEN) {
    return json({ ok: false, service: "IstiS Diary Bot", configured, telegram_api: "not_checked" }, 503);
  }

  try {
    const info = await telegram(env, "getWebhookInfo", {});
    const webhook = info.result || {};
    return json({
      ok: true,
      service: "IstiS Diary Bot",
      configured,
      telegram_api: "connected",
      diary_monitor: configured.netcity_login && configured.netcity_password && configured.persistent_state ? "ready" : "waiting_for_credentials",
      webhook: {
        configured: Boolean(webhook.url),
        url: webhook.url || null,
        pending_update_count: webhook.pending_update_count ?? 0,
        last_error_date: webhook.last_error_date ?? null,
        last_error_message: webhook.last_error_message ?? null
      }
    });
  } catch {
    return json({ ok: false, service: "IstiS Diary Bot", configured, telegram_api: "error", webhook: null }, 502);
  }
}
