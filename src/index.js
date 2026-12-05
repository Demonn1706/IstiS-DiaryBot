import { runDiaryMonitor, DiaryState } from "./netcity.js";

const APP_URL = "https://istis-diary-monitor.demoonaqw.workers.dev/app";

const TELEGRAM_API = "https://api.telegram.org";

export { DiaryState };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") {
      return json({ ok: true, service: "IstiS Diary Bot", status: "running", app: APP_URL });
    }
    if (request.method === "GET" && url.pathname === "/app") return new Response(APP_HTML, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    if (request.method === "GET" && url.pathname === "/sw.js") return new Response(SERVICE_WORKER, { headers: { "content-type": "application/javascript; charset=utf-8", "service-worker-allowed": "/", "cache-control": "no-cache" } });
    if (request.method === "GET" && url.pathname === "/manifest.webmanifest") return new Response(JSON.stringify({ name: "IstiS — дневник", short_name: "IstiS", start_url: "/app", scope: "/", display: "standalone", background_color: "#f5f7fb", theme_color: "#18243a", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }] }), { headers: { "content-type": "application/manifest+json; charset=utf-8" } });
    if (request.method === "GET" && url.pathname === "/icon.svg") return new Response(APP_ICON, { headers: { "content-type": "image/svg+xml" } });
    if (url.pathname === "/push/public-key" && request.method === "GET") return pushPublicKey(env);
    if (url.pathname === "/push/subscribe" && request.method === "POST") return pushSubscribe(request, env);
    if (url.pathname === "/push/unsubscribe" && request.method === "POST") return pushUnsubscribe(request, env);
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


async function pushPublicKey(env) {
  if (!env.DIARY_STATE) return json({ ok: false, error: "Push storage is not configured" }, 503);
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("owner-diary"));
  const response = await stub.fetch("https://diary-state/push/public-key");
  if (!response.ok) return json({ ok: false, error: "Push key unavailable" }, 502);
  return new Response(await response.text(), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

async function pushSubscribe(request, env) {
  if (!env.DIARY_STATE) return json({ ok: false, error: "Push storage is not configured" }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Invalid JSON" }, 400); }
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("owner-diary"));
  const response = await stub.fetch("https://diary-state/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json; charset=utf-8" } });
}

async function pushUnsubscribe(request, env) {
  if (!env.DIARY_STATE) return json({ ok: false, error: "Push storage is not configured" }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Invalid JSON" }, 400); }
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("owner-diary"));
  const response = await stub.fetch("https://diary-state/push/unsubscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return new Response(await response.text(), { status: response.status, headers: { "content-type": "application/json; charset=utf-8" } });
}

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

const APP_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#18243a"/><path d="M32 28h48l16 16v56H32z" fill="#fff"/><path d="M80 28v18h16" fill="none" stroke="#18243a" stroke-width="5"/><path d="M45 62h38M45 76h38M45 90h25" stroke="#4263eb" stroke-width="7" stroke-linecap="round"/></svg>`;

const SERVICE_WORKER = `
self.addEventListener("install", event => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("push", event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch {}
  event.waitUntil(self.registration.showNotification(data.title || "IstiS — дневник", {
    body: data.body || "В дневнике появились изменения",
    icon: "/icon.svg",
    badge: "/icon.svg",
    data: { url: data.url || "/app" },
    tag: "istis-diary-update",
    renotify: true
  }));
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/app", self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const client of list) {
      if ("focus" in client) { client.navigate(target); return client.focus(); }
    }
    return self.clients.openWindow(target);
  }));
});
`;

const APP_HTML = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#18243a"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="IstiS"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon.svg"><title>IstiS — дневник</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#f5f7fb;color:#18243a;font:16px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:flex;align-items:center;justify-content:center;padding:24px}.card{width:100%;max-width:440px;background:#fff;border-radius:24px;padding:28px;box-shadow:0 12px 40px #18243a12}h1{font-size:26px;margin:0 0 8px}p{line-height:1.5;color:#5e687b}.step{background:#f1f4fa;border-radius:14px;padding:14px;margin:18px 0;font-size:14px;line-height:1.5}input,button{width:100%;font:inherit;border-radius:12px;padding:15px;margin-top:12px}input{border:1px solid #d5dbea;letter-spacing:2px;text-align:center;font-size:18px}button{border:0;background:#315be8;color:white;font-weight:650}button:disabled{opacity:.55}#status{min-height:48px;font-size:14px;margin-top:16px;white-space:pre-line}.muted{font-size:13px;color:#7a8495}
</style></head><body><main class="card"><h1>IstiS — дневник</h1><p>Push-уведомления о новых оценках, точках и пропусках прямо на iPhone.</p><div class="step"><b>Перед подключением</b><br>На iPhone сначала добавь эту страницу на экран «Домой» через Safari → «Поделиться» → «На экран Домой». Затем открой приложение с нового значка.</div><label for="code">Одноразовый код из Telegram</label><input id="code" maxlength="24" autocomplete="one-time-code" placeholder="Вставь код привязки"><button id="enable">Включить push-уведомления</button><div id="status" role="status"></div><p class="muted">Telegram останется включённым. Push работает на iPhone с iOS 16.4 и новее, если приложение открыто с экрана «Домой».</p></main>
<script>
const statusEl=document.getElementById("status"),button=document.getElementById("enable");
function decodeKey(value){const s=value.replace(/-/g,"+").replace(/_/g,"/");const raw=atob(s+"=".repeat((4-s.length%4)%4));return Uint8Array.from(raw,c=>c.charCodeAt(0))}
async function start(){
 if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window)){statusEl.textContent="Этот браузер не поддерживает push-уведомления.";return}
 const isStandalone=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
 if(/iPhone|iPad|iPod/.test(navigator.userAgent)&&!isStandalone){statusEl.textContent="Сначала добавь страницу на экран «Домой» и открой её с нового значка. Только после этого iPhone разрешает web push.";return}
 const code=document.getElementById("code").value.trim();
 if(!code){statusEl.textContent="Введи одноразовый код из Telegram.";return}
 button.disabled=true;statusEl.textContent="Подключаем уведомления…";
 try{
  const permission=await Notification.requestPermission();
  if(permission!=="granted")throw new Error("Разрешение на уведомления не выдано. Разреши уведомления в настройках iPhone.");
  const registration=await navigator.serviceWorker.register("/sw.js",{scope:"/"});
  await navigator.serviceWorker.ready;
  const keyResponse=await fetch("/push/public-key");
  if(!keyResponse.ok)throw new Error("Не удалось получить ключ push.");
  const {publicKey}=await keyResponse.json();
  let subscription=await registration.pushManager.getSubscription();
  if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(publicKey)});
  const response=await fetch("/push/subscribe",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code,subscription:subscription.toJSON()})});
  const result=await response.json();
  if(!response.ok||!result.ok)throw new Error(result.error||"Не удалось сохранить подписку. Получи новый код командой /push в Telegram.");
  document.getElementById("code").value="";
  statusEl.textContent="Готово! Push-уведомления подключены. Новые события будут приходить и сюда, и в Telegram.";
 }catch(error){statusEl.textContent=error.message||"Не удалось подключить push.";button.disabled=false}
}
button.addEventListener("click",start);
if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js",{scope:"/"}).catch(()=>{});
</script></body></html>`;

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
        { command: "help", description: "Помощь" },
        { command: "push", description: "Подключить push на iPhone" }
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
      reply = "Привет! Это IstiS Diary Bot.\n\nЯ подготовлен для уведомлений о новых оценках, точках и пропусках. Автоматическая проверка дневника запускается после защищённого подключения данных входа.\n\nКоманды: /status, /push, /help";
      break;
    case "/help":
      reply = "Команды бота:\n/start — запуск\n/status — состояние бота и мониторинга\n/push — подключить push-уведомления на iPhone\n/help — помощь";
      break;
    case "/push": {
      if (!env.DIARY_STATE) {
        reply = "Хранилище push пока не подключено.";
        break;
      }
      const code = base64Url(crypto.getRandomValues(new Uint8Array(9)));
      const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("owner-diary"));
      const saved = await stub.fetch("https://diary-state/push/pairing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, expiresAt: Date.now() + 15 * 60 * 1000 })
      });
      if (!saved.ok) {
        reply = "Не удалось создать код привязки. Попробуй ещё раз.";
        break;
      }
      reply = "Подключение push-уведомлений на iPhone\\n\\n1. Открой ссылку в Safari: " + APP_URL +
        "\\n2. Нажми «Поделиться» → «На экран Домой».\\n3. Запусти приложение с нового значка на экране Домой.\\n4. Введи одноразовый код: " +
        code + "\\n5. Нажми «Включить push-уведомления» и разреши уведомления.\\n\\nКод действует 15 минут. Telegram продолжит получать все уведомления.";
      break;
    }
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
