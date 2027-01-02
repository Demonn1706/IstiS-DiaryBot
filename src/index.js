import {access,isOwner,teamScreen} from "./roles.js";
import {BOT,SITE,shareUrl} from "./growth.js";
import {publicRoute} from "./promotion.js";
import {studentReport} from "./edition.js";
import {editionPage} from "./edition-ui.js";
import { runDiaryMonitor, DiaryState, validateDiaryCredentials, fetchMailList, fetchMailMessage, fetchMailMessageAttachment, probeMailAttachment, fetchMailRecipients, fetchMailReplyDraft, sendMailMessage, fetchCurrentSchedule } from "./netcity.js";
import { newYearGreeting, seasonalMiniApp } from "./new-year.js";
import { MINI_APP_HTML } from "./miniapp.js";
import { buildGroupPicker, getGroup, GROUPS } from "./group-catalog.js";
import { fetchOfficialGroupSchedule, buildGroupScheduleScreen, buildGroupCalendar, chelyabinskDateKey, getOfficialHoliday } from "./group-schedule.js";
import { buildSnapshotGradeAnalytics } from "./grade-stats.js";
import { attachmentName, safeAttachmentFilename, contentDisposition, createDownloadTicket, verifyDownloadTicket } from "./mail-files.js";

// Support tickets are stored separately from diary credentials and snapshots.
// Telegram-facing timetable commands intentionally use cached data to keep replies responsive.

const RELEASE_VERSION = "3.2.3";
const APP_URL = "https://istis-diary-monitor.demoonaqw.workers.dev/app";
const MINI_APP_URL = "https://istis-diary-monitor.demoonaqw.workers.dev/miniapp";

const TELEGRAM_API = "https://api.telegram.org";

export { DiaryState };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if(["GET","HEAD"].includes(request.method) && (url.pathname==="/join" || url.pathname==="/public/schedule" || url.pathname.startsWith("/invite/"))){
      const response=await publicRoute(url,env);
      return request.method==="HEAD" ? new Response(null,{status:response.status,headers:response.headers}) : response;
    }
    if (request.method === "GET" && url.pathname === "/") {
      return json({ ok: true, service: "IstiS Diary Bot", version: RELEASE_VERSION, status: "running", app: MINI_APP_URL, pushSetup: APP_URL });
    }
    if (request.method === "GET" && url.pathname === "/app") return new Response(APP_HTML, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    if (request.method === "GET" && url.pathname === "/miniapp") return new Response(editionPage(await winterOn(env) ? seasonalMiniApp(MINI_APP_HTML) : MINI_APP_HTML), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    if (request.method === "POST" && url.pathname === "/api/miniapp/edition") return editionApi(request,env);
    if (request.method === "POST" && url.pathname === "/api/miniapp/data") return miniAppData(request, env, ctx);
    if (request.method === "POST" && url.pathname === "/api/miniapp/group-schedule") return miniAppGroupSchedule(request, env);
    if (request.method === "POST" && url.pathname === "/api/miniapp/ai") return miniAppAI(request, env);
    if (request.method === "POST" && url.pathname === "/api/miniapp/mail") return miniAppMail(request, env);
    if (["GET", "HEAD"].includes(request.method) && url.pathname.startsWith("/api/miniapp/mail-download/")) return miniAppMailDownload(request, env);
    if (request.method === "POST" && url.pathname === "/api/miniapp/settings") return miniAppSettings(request, env);
    if (request.method === "POST" && url.pathname === "/api/miniapp/notifications") return miniAppNotifications(request, env);
    if (request.method === "GET" && url.pathname === "/connect") return new Response(CONNECT_HTML, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    if (request.method === "POST" && url.pathname === "/api/connect") return connectDiary(request, env);
    if (request.method === "GET" && url.pathname === "/sw.js") return new Response(SERVICE_WORKER, { headers: { "content-type": "application/javascript; charset=utf-8", "service-worker-allowed": "/", "cache-control": "no-cache" } });
    if (request.method === "GET" && url.pathname === "/manifest.webmanifest") return new Response(JSON.stringify({ name: "IstiS — дневник", short_name: "IstiS", start_url: "/app", scope: "/", display: "standalone", background_color: "#08111f", theme_color: "#08111f", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }] }), { headers: { "content-type": "application/manifest+json; charset=utf-8" } });
    if (request.method === "GET" && url.pathname === "/icon.svg") return new Response(APP_ICON, { headers: { "content-type": "image/svg+xml" } });
    if (url.pathname === "/push/public-key" && request.method === "GET") return pushPublicKey(env);
    if (url.pathname === "/push/subscribe" && request.method === "POST") return pushSubscribe(request, env);
    if (url.pathname === "/push/unsubscribe" && request.method === "POST") return pushUnsubscribe(request, env);
    if (request.method === "GET" && url.pathname === "/health") return healthCheck(env);
    if (request.method === "GET" && url.pathname === "/setup") return setupWebhook(url, env);
    if (request.method === "POST" && url.pathname === "/telegram") return handleTelegramUpdate(request, env, ctx);
    return new Response("Not found", { status: 404 });
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil((async () => {
      const mailboxProbeRan = await runMailSmokeTest(env);
      if (!mailboxProbeRan) {
        await runDiaryMonitor(env, controller.scheduledTime).catch(error => {
          console.error("Diary monitor failed:", error?.message ?? "unknown error");
        });
      }
    })());
  }
};


async function verifyMiniAppInitData(initData, botToken) {
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash");
  const authDate = Number(params.get("auth_date"));
  if (!receivedHash || !Number.isFinite(authDate)) return null;
  const now = Math.floor(Date.now() / 1000);
  if (authDate > now + 300 || now - authDate > 86400) return null;
  const checkString = [...params.entries()].filter(([key]) => key !== "hash").sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, value]) => key + "=" + value).join("\n");
  const encoder = new TextEncoder();
  const webAppKey = await crypto.subtle.importKey("raw", encoder.encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const secret = await crypto.subtle.sign("HMAC", webAppKey, encoder.encode(botToken));
  const dataKey = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", dataKey, encoder.encode(checkString)));
  const calculatedHash = [...signature].map(byte => byte.toString(16).padStart(2, "0")).join("");
  if (calculatedHash.length !== receivedHash.length) return null;
  let diff = 0;
  for (let i = 0; i < calculatedHash.length; i++) diff |= calculatedHash.charCodeAt(i) ^ receivedHash.toLowerCase().charCodeAt(i);
  if (diff !== 0) return null;
  try { return JSON.parse(params.get("user") || "null"); } catch { return null; }
}

async function miniAppMail(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Некорректный запрос." }, 400); }
  let user;
  try { user = await verifyMiniAppInitData(String(body.initData || ""), env.TELEGRAM_BOT_TOKEN); }
  catch (error) { console.error("Mini App mail auth failed:", error?.message ?? "unknown error"); }
  if (!user?.id) return json({ ok: false, error: "Не удалось подтвердить Telegram. Открой приложение через кнопку ISTIS в боте." }, 401);
  const userId = String(user.id);
  const action = String(body.action || "");
  try {
    if (action === "list") {
      const folders = ["Inbox", "Sent", "Draft", "Deleted"];
      const folder = folders.includes(body.folder) ? body.folder : "Inbox";
      const page = Math.max(1, Math.min(100, Number(body.page) || 1));
      const result = await fetchMailList(env, userId, folder, page, 15);
      return json({ ok: true, folder, ...result });
    }
    if (action === "open") {
      const messageId = String(body.messageId || "").slice(0, 100);
      if (!messageId) return json({ ok: false, error: "Не указан ID письма." }, 400);
      const item = await fetchMailMessage(env, userId, messageId);
      const safe = {
        id: String(item?.id ?? messageId),
        subject: String(item?.subject ?? "Без темы").slice(0, 300),
        author: String(item?.author?.name ?? item?.authorName ?? "Не указан").slice(0, 200),
        toNames: String(item?.toNames ?? "—").slice(0, 500),
        sent: item?.sent ?? null,
        text: String(item?.text ?? item?.body ?? "").slice(0, 12000),
        attachments: (item?.fileAttachments ?? []).slice(0, 20).map((file, index) => ({
          index, name: attachmentName(file),
          size: Number(file.size ?? file.fileSize ?? 0)
        }))
      };
      return json({ ok: true, message: safe });
    }
    if (["attachment", "attachment-send", "attachment-ticket"].includes(action)) {
      const messageId = String(body.messageId || "").slice(0, 100);
      const index = Number(body.index);
      if (!messageId || body.index === null || body.index === undefined || !Number.isInteger(index) || index < 0 || index > 19) return json({ ok: false, error: "Некорректное вложение." }, 400);
      if (action === "attachment-ticket") {
        // Never expose Telegram initData or portal credentials in a download URL.
        const name = safeAttachmentFilename(body.name);
        const ticket = await createDownloadTicket(env.WEBHOOK_SECRET, {userId,messageId,index,name});
        return new Response(JSON.stringify({ok:true,url:new URL("/api/miniapp/mail-download/"+ticket, MINI_APP_URL).href,filename:name}),{headers:{"content-type":"application/json; charset=utf-8","cache-control":"private, no-store"}});
      }
      const { item, file } = await fetchMailMessageAttachment(env, userId, messageId, index);
      const filename = attachmentName(item, file.filename);
      if (action === "attachment-send") {
        await telegramDocument(env, userId, file.bytes, filename, file.contentType, "📎 Вложение из Сетевого города: " + filename);
        return json({ok:true,filename});
      }
      return mailFileResponse(file, filename);
    }
    if (action === "reply") {
      const messageId = String(body.messageId || "").slice(0, 100);
      if (!messageId) return json({ ok: false, error: "Не указан ID письма." }, 400);
      const draft = await fetchMailReplyDraft(env, userId, messageId);
      const recipients = Array.isArray(draft?.to) ? draft.to.map(person => ({ id: String(person.id ?? ""), name: String(person.name ?? "") })).filter(person => person.id) : [];
      if (!recipients.length) return json({ ok: false, error: "NetCity не предоставил адресата для ответа." }, 409);
      return json({ ok: true, to: recipients, subject: String(draft.subject ?? "Re:").slice(0, 200), text: String(draft.text ?? "").slice(0, 12000) });
    }
    if (action === "recipients") {
      const group = [1,2,3,4,7].includes(Number(body.group)) ? Number(body.group) : 4;
      const people = await fetchMailRecipients(env, userId, group);
      return json({ ok: true, recipients: (Array.isArray(people) ? people : []).slice(0, 100).map(person => ({
        id: String(person.id ?? ""), name: String(person.name ?? "Без имени").slice(0, 150)
      })).filter(person => person.id) });
    }
    if (action === "send") {
      const to = Array.isArray(body.to) ? body.to.map(value => String(value).slice(0, 100)).filter(Boolean).slice(0, 10) : [];
      const rawAttachments = Array.isArray(body.attachments) ? body.attachments.slice(0, 5) : [];
      const attachments = [];
      for (const file of rawAttachments) {
        const name = String(file?.name ?? "attachment").replaceAll("/", "_").replaceAll("\\", "_").replace(/[\r\n]/g, "_").slice(0, 180);
        const encoded = String(file?.data ?? "");
        if (!encoded || encoded.length > 7 * 1024 * 1024) return json({ ok: false, error: "Файл пустой или превышает лимит 5 МБ." }, 413);
        let binary;
        try { binary = atob(encoded); } catch { return json({ ok: false, error: "Не удалось прочитать один из файлов." }, 400); }
        if (!binary.length || binary.length > 5 * 1024 * 1024) return json({ ok: false, error: "Размер каждого файла не должен превышать 5 МБ." }, 413);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        attachments.push({ name, contentType: String(file.type ?? "application/octet-stream").slice(0, 120), bytes });
      }
      const draft = { to, subject: String(body.subject ?? "").slice(0, 200), text: String(body.text ?? "").slice(0, 12000), attachments };
      if (!to.length || !draft.subject.trim() || !draft.text.trim()) return json({ ok: false, error: "Укажи получателя, тему и текст письма." }, 400);
      const result = await sendMailMessage(env, userId, draft);
      return json({ ok: true, messageId: String(result.messageId) });
    }
    return json({ ok: false, error: "Неизвестное действие почты." }, 400);
  } catch (error) {
    console.error("Mini App mail error:", error?.message ?? "unknown error");
    return json({ ok: false, error: String(error?.message ?? "Ошибка почты").slice(0, 240) }, 502);
  }
}

function mailFileResponse(file, filename, head = false) {
  return new Response(head ? null : file.bytes, {headers:{
    "content-type": file.contentType || "application/octet-stream",
    "content-disposition": contentDisposition(filename),
    "cache-control":"private, no-store", "x-content-type-options":"nosniff",
    "referrer-policy":"no-referrer", "access-control-allow-origin":"https://web.telegram.org",
    ...(!head && file.bytes ? {"content-length":String(file.bytes.byteLength)} : {})
  }});
}
async function miniAppMailDownload(request, env) {
  const token = new URL(request.url).pathname.split("/").at(-1);
  const ticket = await verifyDownloadTicket(env.WEBHOOK_SECRET, token);
  if (!ticket) return new Response("Ссылка недействительна или истекла. Открой письмо заново.",{status:401,headers:{"cache-control":"no-store","content-type":"text/plain; charset=utf-8"}});
  try {
    if (request.method === "HEAD") return mailFileResponse({},ticket.name,true);
    const {item,file}=await fetchMailMessageAttachment(env,ticket.userId,ticket.messageId,ticket.index);
    return mailFileResponse(file,attachmentName(item,file.filename));
  } catch (error) {
    return new Response(String(error?.message||"Не удалось скачать вложение."),{status:502,headers:{"cache-control":"no-store","content-type":"text/plain; charset=utf-8","x-content-type-options":"nosniff"}});
  }
}

async function miniAppStateRequest(env, path, method = "GET", body) {
  if (!env.DIARY_STATE) throw new Error("Хранилище дневника недоступно.");
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const response = await stub.fetch("https://diary-state" + path, { method, headers: body === undefined ? undefined : { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!response.ok) throw new Error("Не удалось получить состояние дневника.");
  return response.json();
}
async function winterOn(env){
  if(!newYearGreeting())return false;
  return (await miniAppStateRequest(env,"/edition","POST",{action:"theme"}).catch(()=>({enabled:true}))).enabled;
}

function draftKeyboard(id){
  return {inline_keyboard:[[{text:"✅ Отправить всем активным",callback_data:"b|confirm|"+id},{text:"Отмена",callback_data:"b|cancel|"+id}]]};
}

async function editionApi(request,env){
  const body=await request.json().catch(()=>null);
  const user=await verifyMiniAppInitData(String(body?.initData||""),env.TELEGRAM_BOT_TOKEN).catch(()=>null);
  if(!user?.id)return json({ok:false},401);
  const id=String(user.id),action=body.action;
  const role=await access(env,id);
  if(!role.owner && !["visit","invite"].includes(action) && !(role.admin && action==="overview"))
    return json({ok:false,error:"Недостаточно прав."},403);
  try{
    if(action==="invite")return json(await miniAppStateRequest(env,"/growth","POST",{action:"invite",id}));
    if(["visit","overview","theme"].includes(action)){
      const result=await miniAppStateRequest(env,"/edition","POST",{action,id,enabled:action==="theme"?body.enabled:undefined});
      return json({ok:true,...result,...role});
    }
    if(action!=="draft")return json({ok:false},400);
    const message=String(body.message||"").trim(), label=String(body.label||"").trim(), url=String(body.url||"").trim();
    let validUrl=!url;
    if(url){try{validUrl=new URL(url).protocol==="https:"}catch{}}
    if(!message || message.length>3000 || label.length>50 || url.length>500 || !!label!==!!url ||
       !validUrl)return json({ok:false,error:"Проверь текст, подпись и HTTPS-ссылку."},400);
    const draft={id:crypto.randomUUID(),target:"broadcast",message,button:url?{text:label,url}:null};
    await miniAppStateRequest(env,"/broadcast-pending","POST",draft);
    await telegram(env,"sendMessage",{chat_id:id,text:"Предпросмотр · только тебе · 15 минут на подтверждение\n\n📢 Объявление IstiS\n\n"+message+(url?"\n\n🔗 "+label+" · "+url:""),reply_markup:draftKeyboard(draft.id),disable_web_page_preview:true});
    return json({ok:true});
  }catch{return json({ok:false,error:"Не удалось выполнить действие. Повтори позже."},502)}
}

async function miniAppSettings(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Некорректный запрос." }, 400); }
  let user;
  try { user = await verifyMiniAppInitData(String(body.initData || ""), env.TELEGRAM_BOT_TOKEN); }
  catch (error) { console.error("Mini App settings auth failed:", error?.message ?? "unknown error"); }
  if (!user?.id) return json({ ok: false, error: "Не удалось подтвердить Telegram." }, 401);
  const userId = String(user.id);
  try {
    if (body.action === "get") {
      const result = await miniAppStateRequest(env, "/preferences?id=" + encodeURIComponent(userId), "GET");
      return json({ ok: true, preferences: result.preferences ?? miniAppDefaultPreferences() });
    }
    if (body.action === "save") {
      const input = body.preferences && typeof body.preferences === "object" ? body.preferences : {};
      const current = (await miniAppStateRequest(env, "/preferences?id=" + encodeURIComponent(userId), "GET")).preferences ?? miniAppDefaultPreferences();
      const validTime = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value ?? ""));
      const preferences = {
        notifications: { mark: input.notifications?.mark !== false, dot: input.notifications?.dot !== false, absence: input.notifications?.absence !== false },
        quietHours: { enabled: Boolean(input.quietHours?.enabled), start: validTime(input.quietHours?.start) ? input.quietHours.start : "22:00", end: validTime(input.quietHours?.end) ? input.quietHours.end : "07:00", utcOffset: Math.max(-12, Math.min(14, Number(input.quietHours?.utcOffset ?? current.quietHours?.utcOffset ?? 5))) },
        subjects: Array.isArray(current.subjects) ? current.subjects : [],
        extras: { ...(current.extras ?? {}), groupChanges: input.extras?.groupChanges ?? current.extras?.groupChanges ?? true, morningSummary: input.extras?.morningSummary !== false, eveningSummary: Boolean(input.extras?.eveningSummary), nextLesson: input.extras?.nextLesson !== false }
      };
      const saved = await miniAppStateRequest(env, "/preferences?id=" + encodeURIComponent(userId), "PUT", preferences);
      return json({ ok: true, preferences: saved.preferences ?? preferences });
    }
    return json({ ok: false, error: "Неизвестное действие настроек." }, 400);
  } catch (error) {
    console.error("Mini App settings error:", error?.message ?? "unknown error");
    return json({ ok: false, error: String(error?.message ?? "Ошибка настроек").slice(0, 180) }, 502);
  }
}
async function miniAppNotifications(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Некорректный запрос." }, 400); }
  let user;
  try { user = await verifyMiniAppInitData(String(body.initData || ""), env.TELEGRAM_BOT_TOKEN); }
  catch (error) { console.error("Mini App notifications auth failed:", error?.message ?? "unknown error"); }
  if (!user?.id) return json({ ok: false, error: "Не удалось подтвердить Telegram." }, 401);
  if (!env.DIARY_STATE) return json({ ok: false, error: "Хранилище уведомлений недоступно." }, 503);
  const userId = String(user.id);
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  try {
    if (body.action === "read-all") {
      const response = await stub.fetch("https://diary-state/notifications/read-all", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId })
      });
      if (!response.ok) throw new Error("Не удалось отметить уведомления прочитанными.");
      return json({ ok: true, ...(await response.json()) });
    }
    const response = await stub.fetch("https://diary-state/notifications?userId=" + encodeURIComponent(userId));
    if (!response.ok) throw new Error("Не удалось загрузить уведомления.");
    return json({ ok: true, ...(await response.json()) });
  } catch (error) {
    console.error("Mini App notifications error:", error?.message ?? "unknown error");
    return json({ ok: false, error: String(error?.message ?? "Ошибка уведомлений").slice(0, 180) }, 502);
  }
}

async function miniAppAI(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Некорректный запрос." }, 400); }
  let user;
  try { user = await verifyMiniAppInitData(String(body.initData || ""), env.TELEGRAM_BOT_TOKEN); }
  catch (error) { console.error("Mini App AI auth failed:", error?.message ?? "unknown error"); }
  if (!user?.id) return json({ ok: false, error: "Не удалось подтвердить Telegram. Открой приложение через кнопку ISTIS в боте." }, 401);
  if (!env.DIARY_STATE) return json({ ok: false, error: "Хранилище диалога пока недоступно." }, 503);
  const userId = String(user.id);
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const historyUrl = "https://diary-state/ai-history?userId=" + encodeURIComponent(userId);
  if (body.action === "clear") {
    const cleared = await stub.fetch(historyUrl, { method: "DELETE" });
    if (!cleared.ok) return json({ ok: false, error: "Не удалось очистить диалог." }, 502);
    return json({ ok: true, messages: [] });
  }
  const historyResponse = await stub.fetch(historyUrl);
  const historyData = historyResponse.ok ? await historyResponse.json() : { messages: [] };
  const history = Array.isArray(historyData.messages) ? historyData.messages.slice(-10) : [];
  if (body.action === "history") return json({ ok: true, messages: history });
  const prompt = String(body.message ?? "").trim().slice(0, 2500);
  if (!prompt) return json({ ok: false, error: "Напиши вопрос." }, 400);
  if (!env.AI?.run) return json({ ok: false, error: "ИИ сейчас не подключён к Worker." }, 503);
  const snapshot = await loadJournalSnapshot(env, userId);
  const subjectStats = buildSnapshotGradeAnalytics(snapshot ?? {}).subjects;
  const todayKey = chelyabinskDateKey();
  const compact = snapshot ? {
    marks: (snapshot.marks ?? []).slice(-80).map(x => ({ date:x.date, subject:x.subject, mark:x.mark, type:x.type })),
    subjectStats,
    dots: (snapshot.dots ?? []).slice(-40).map(x => ({ date:x.date, subject:x.subject, value:x.value, title:x.title })),
    absences: (snapshot.absences ?? []).slice(-40).map(x => ({ date:x.date, subject:x.subject, value:x.value, reason:x.reason })),
    assignments: (snapshot.assignments ?? []).slice(-40).map(x => ({ dueDate:x.dueDate, subject:x.subject, title:x.title, mark:x.mark })),
    upcomingAssignments: (snapshot.assignments ?? []).filter(x => x.dueDate && x.dueDate >= todayKey && x.mark == null).sort((a,b) => String(a.dueDate).localeCompare(String(b.dueDate))).slice(0, 15).map(x => ({ dueDate:x.dueDate, subject:x.subject, title:x.title })),
    schedule: (snapshot.schedule ?? []).slice(0,21).map(day => ({ date:day.date, lessons:(day.lessons ?? []).map(x => ({ subject:x.subject, startTime:x.startTime, endTime:x.endTime, room:x.room })) }))
  } : null;
  const system = "Ты — ИИ-помощник IstiS для студента колледжа. Отвечай по-русски, естественно, без канцелярита. Сначала дай прямой ответ; обычно 1–4 предложения, но расчёты и планы раскрывай достаточно, чтобы ими можно было пользоваться. Не начинай с фраз «Конечно» и не заканчивай шаблонным предложением задать ещё вопрос. Для анализа успеваемости опирайся на subjectStats и marks: сравни предметы, выдели сильные и слабые стороны, не делай вывод по одной оценке. Для балла NetCity используй только portalAverages: weighted — явно средневзвешенный, configured — официальный балл с настройками колледжа, arithmetic — обычный. Если данных нет, не подменяй их ordinaryAverage; это отдельный обычный средний только по полученным оценкам. При нескольких периодах не объединяй баллы. Просроченные обязательные точки учитываются в NetCity по весу задания и минимальной оценке колледжа; не выдумывай веса, сроки или минимальную оценку. Для планирования используй реальные даты заданий и расписания; сначала ближайшие невыполненные задания. Объясняй учебные темы структурно и простыми словами, при необходимости добавляй короткий пример. По вопросам дневника используй только переданные данные, не выдумывай оценки, пропуски или пары; укажи, если данных недостаточно или они могут быть устаревшими. Не утверждай, что изменил NetCity. Данные дневника (JSON): " + JSON.stringify(compact);
  try {
    const result = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
      messages: [{ role: "system", content: system }, ...history, { role: "user", content: prompt }],
      max_tokens: 700,
      temperature: 0.3
    });
    const answer = String(result?.response ?? result?.choices?.[0]?.message?.content ?? "").trim();
    if (!answer) throw new Error("ИИ вернул пустой ответ");
    const messages = [...history, { role: "user", content: prompt }, { role: "assistant", content: answer }].slice(-12);
    const saved = await stub.fetch(historyUrl, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages }) });
    if (!saved.ok) throw new Error("Не удалось сохранить историю диалога");
    return json({ ok: true, messages });
  } catch (error) {
    console.error("Mini App AI error:", error?.message ?? "unknown error");
    return json({ ok: false, error: "ИИ не смог ответить: " + String(error?.message ?? "ошибка модели").slice(0, 180) }, 502);
  }
}

async function miniAppGroupSchedule(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Некорректный запрос." }, 400); }
  let user;
  try { user = await verifyMiniAppInitData(String(body.initData || ""), env.TELEGRAM_BOT_TOKEN); } catch {}
  if (!user?.id) return json({ ok: false, error: "Открой Mini App через кнопку ISTIS в Telegram." }, 401);
  if (!env.DIARY_STATE) return json({ ok: false, error: "Хранилище выбора группы недоступно." }, 503);
  const userId = String(user.id);
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  try {
    if (body.action === "save") {
      const group = getGroup(body.group);
      if (!group) return json({ ok: false, error: "Выбери группу из официального списка." }, 400);
      const saved = await stub.fetch("https://diary-state/group-selection?id=" + encodeURIComponent(userId), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ group: group.code }) });
      if (!saved.ok) throw new Error("Не удалось сохранить выбранную группу.");
    }
    const selectedResponse = await stub.fetch("https://diary-state/group-selection?id=" + encodeURIComponent(userId));
    if (!selectedResponse.ok) throw new Error("Не удалось загрузить выбранную группу.");
    const selectedData = await selectedResponse.json();
    const selected = getGroup(selectedData.group);
    const data = await fetchOfficialGroupSchedule(env);
    const today = chelyabinskDateKey();
    const schedule = selected ? buildGroupCalendar(data, selected.code, today).map(day => ({
      ...day, lessons: day.lessons.map(lesson => ({ number: String(lesson.number ?? ""), startTime: String(lesson.startTime ?? ""), endTime: String(lesson.endTime ?? ""), subject: String(lesson.subject ?? ""), room: String(lesson.room ?? "") }))
    })) : [];
    return json({ ok: true, groups: GROUPS.map(group => ({ code: group.code, course: group.course, specialty: group.specialty })), selectedGroup: selected ? { code: selected.code, course: selected.course, specialty: selected.specialty } : null, schedule, generatedAt: data.generatedAt ?? null });
  } catch (error) {
    console.error("Mini App group schedule error:", error?.message ?? "unknown error");
    return json({ ok: false, error: String(error?.message ?? "Не удалось загрузить расписание").slice(0, 220) }, 502);
  }
}
async function miniAppData(request, env, ctx = null) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Некорректный запрос." }, 400); }
  let user;
  try { user = await verifyMiniAppInitData(String(body.initData || ""), env.TELEGRAM_BOT_TOKEN); }
  catch (error) { console.error("Mini App auth failed:", error?.message ?? "unknown error"); }
  if (!user?.id) return json({ ok: false, error: "Не удалось подтвердить Telegram. Закрой приложение и открой его через кнопку ISTIS в боте." }, 401);
  let snapshot = await loadJournalSnapshot(env, String(user.id));
  if (!snapshot) return json({ ok: false, error: "Дневник ещё не подключён или данные пока не загружены. Отправь /start в боте." }, 404);
  // Refresh the timetable when the saved copy is missing or older than one hour.
  // Keep the last known schedule if NetCity is temporarily unavailable.
  const now = Date.now();
  const scheduleAge = now - Number(snapshot.scheduleFetchedAt || 0);
  const scheduleRetryDue = !snapshot.scheduleAttemptedAt || now - Number(snapshot.scheduleAttemptedAt) > 10 * 60 * 1000;
  if (scheduleRetryDue && (!Array.isArray(snapshot.schedule) || !snapshot.schedule.length || !snapshot.scheduleFetchedAt || scheduleAge > 60 * 60 * 1000)) {
    try {
      // Return the saved snapshot immediately; refresh the timetable in the background.
      // On a first connection the schedule appears after the background refresh completes.
      snapshot = await refreshScheduleSnapshot(env, String(user.id), ctx) ?? snapshot;
    } catch (error) {
      snapshot = { ...snapshot, scheduleError: String(error?.message ?? "Не удалось обновить расписание").slice(0, 320) };
      console.warn("Mini App schedule refresh failed:", snapshot.scheduleError);
    }
  }
  const safeSnapshot = {
    report:studentReport(snapshot),
    marks: (snapshot.marks ?? []).slice(-100),
    analytics: buildSnapshotGradeAnalytics(snapshot),
    dots: (snapshot.dots ?? []).slice(-100),
    absences: (snapshot.absences ?? []).slice(-100),
    assignments: (snapshot.assignments ?? []).slice(-100),
    schedule: (snapshot.schedule ?? []).slice(0, 21),
    updatedAt: snapshot.updatedAt ?? snapshot.lastUpdatedAt ?? null
  };
  const [record, preferences] = await Promise.all([
    miniAppStateRequest(env, "/user?id=" + encodeURIComponent(String(user.id)), "GET").catch(() => ({})),
    miniAppStateRequest(env, "/preferences?id=" + encodeURIComponent(String(user.id)), "GET").catch(() => ({}))
  ]);
  const account = record.user ?? {};
  return json({ ok: true,
    user: { ...await access(env,String(user.id)), id: String(user.id), firstName: user.first_name ?? "", lastName: user.last_name ?? "", username: user.username ?? "", schoolId: account.schoolId ?? null, connectedAt: account.createdAt ?? null, updatedAt: account.updatedAt ?? null, monitoringActive: Boolean(account.active), lastSuccessAt: account.lastSuccessAt ?? null, lastCheckedAt: account.lastCheckedAt ?? null, hasCredentials: Boolean(account.encryptedCredentials) },
    preferences: preferences.preferences ?? miniAppDefaultPreferences(), snapshot: safeSnapshot });
}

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

const APP_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#294d7c"/><stop offset="1" stop-color="#091525"/></linearGradient><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d8e6ff"/><stop offset="1" stop-color="#78a8ff"/></linearGradient></defs><rect width="128" height="128" rx="30" fill="url(#g)"/><rect x="7" y="7" width="114" height="114" rx="25" fill="none" stroke="#9bbdff" stroke-opacity=".35" stroke-width="2"/><path d="M64 20 101 39v50l-37 19L27 89V39l37-19Z" fill="#ffffff" fill-opacity=".06" stroke="url(#a)" stroke-width="3"/><path d="M47 43h34M64 43v43M47 86h34" stroke="#fff" stroke-width="8" stroke-linecap="round"/><circle cx="64" cy="64" r="48" stroke="#d7e5ff" stroke-opacity=".12" stroke-width="1"/></svg>`;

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

const CONNECT_HTML = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#08111f"><title>Подключение дневника — IstiS</title>
<style>
:root{color-scheme:dark;--bg:#08111f;--panel:#111e31;--line:#263954;--text:#f4f7fc;--muted:#a9b8cc;--blue:#77a7ff;--shadow:0 28px 80px #02081799}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 15% 0%,#1b3456 0,transparent 42%),radial-gradient(ellipse at 100% 100%,#142a49 0,transparent 40%),var(--bg);color:var(--text);font:16px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:flex;align-items:center;justify-content:center;padding:24px}
.card{position:relative;overflow:hidden;width:100%;max-width:460px;background:linear-gradient(155deg,#17263b,#101b2c 58%,#0d192a);border:1px solid #ffffff18;border-radius:28px;padding:30px;box-shadow:var(--shadow)}.card:before{content:"";position:absolute;inset:0 0 auto;height:3px;background:linear-gradient(90deg,#6e9eff,#c8d9ff 48%,#b99b62)}
.brand{display:flex;align-items:center;gap:13px;margin-bottom:28px}.brand-mark{width:46px;height:46px;flex:0 0 46px;border-radius:15px;background:linear-gradient(145deg,#315b94,#152943);border:1px solid #8bb5ff55;display:grid;place-items:center;box-shadow:inset 0 1px #ffffff30}.brand-mark svg{width:29px;height:29px}.brand-name{font-size:15px;font-weight:800;letter-spacing:.18em}.brand-sub{font-size:11px;color:var(--muted);letter-spacing:.11em;text-transform:uppercase;margin-top:3px}
.eyebrow{display:inline-flex;align-items:center;gap:7px;padding:7px 10px;border:1px solid #7faaff3b;border-radius:999px;background:#24416a55;color:#c5d9ff;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;margin-bottom:15px}.eyebrow:before{content:"";width:6px;height:6px;border-radius:50%;background:#83b0ff;box-shadow:0 0 12px #83b0ff}
h1{font-size:27px;line-height:1.16;letter-spacing:-.035em;margin:0 0 10px;font-weight:760}p{line-height:1.62;color:var(--muted);margin:0 0 17px}label{display:block;margin-top:18px;font-weight:650;font-size:13px;color:#dce7f7}
input,button{width:100%;font:inherit;border-radius:14px;padding:15px;margin-top:9px}input{border:1px solid #344964;background:#0b1728;color:var(--text);outline:none;transition:border-color .2s,box-shadow .2s}input:focus{border-color:#80aaff;box-shadow:0 0 0 3px #6599ed25}input::placeholder{color:#71839b}
button{border:1px solid #9dbfff55;background:linear-gradient(135deg,#477fe0,#2858ad);color:white;font-weight:750;letter-spacing:.01em;margin-top:22px;box-shadow:0 9px 24px #1d4e9a55;cursor:pointer;transition:transform .15s,filter .15s}button:active{transform:translateY(1px)}button:disabled{opacity:.55;cursor:wait}
#status{min-height:42px;margin-top:17px;font-size:13px;line-height:1.5;color:#c7d7ed;white-space:pre-line}.note,.step{font-size:13px;line-height:1.6;background:linear-gradient(135deg,#1b2d46,#14243a);border:1px solid #ffffff14;color:#bdcce0;padding:15px;border-radius:16px;margin:20px 0}.note b,.step b{color:#eef4ff}
.security{display:flex;gap:9px;align-items:flex-start;color:#9eafc5;font-size:12px;line-height:1.5;margin-top:20px}.footer{border-top:1px solid #ffffff17;margin-top:26px;padding-top:16px;color:#8294ad;font-size:11px;letter-spacing:.06em;display:flex;justify-content:space-between;gap:12px}.footer strong{color:#c6d6ee;font-weight:650}
@media(max-width:480px){body{padding:14px;align-items:center}.card{padding:24px 21px;border-radius:24px}.brand{margin-bottom:24px}h1{font-size:25px}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head><body><main class="card"><div class="brand"><div class="brand-mark"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M7 8.5 16 4l9 4.5v15L16 28l-9-4.5v-15Z" stroke="#b9d2ff" stroke-width="1.5"/><path d="M12 11h8M16 11v11M12 22h8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg></div><div><div class="brand-name">ISTIS</div><div class="brand-sub">Digital student service</div></div></div><div class="eyebrow">Защищённое подключение</div><h1>Подключение дневника</h1><p>IstiS подключит твой личный аккаунт NetCity и будет сообщать о новых оценках, точках и пропусках.</p><div class="note">Данные отправляются на защищённое HTTPS-соединение. Пароль шифруется перед сохранением и не показывается администратору или другим пользователям. Не вводи данные, если ссылка открыта не на домене istis-diary-monitor.demoonaqw.workers.dev.</div>
<form id="connect"><label for="login">Логин NetCity</label><input id="login" name="login" autocomplete="username" required maxlength="200"><label for="password">Пароль NetCity</label><input id="password" name="password" type="password" autocomplete="current-password" required maxlength="300"><input id="code" name="code" type="hidden"><button id="submit" type="submit">Подключить дневник</button></form><div id="status" role="status"></div><div class="security"><span>◆</span><span>Передача по HTTPS · пароль хранится в зашифрованном виде и недоступен администратору</span></div><div class="footer"><strong>ISTIS</strong><span>Учебная информация под контролем</span></div></main>
<script>
const params=new URLSearchParams(location.search),code=params.get("code")||"",form=document.getElementById("connect"),statusEl=document.getElementById("status"),button=document.getElementById("submit");
document.getElementById("code").value=code;
if(!code){statusEl.textContent="В ссылке нет кода. Вернись в Telegram и отправь /connect." ;button.disabled=true}
form.addEventListener("submit",async event=>{event.preventDefault();if(!code)return;button.disabled=true;statusEl.textContent="Проверяем подключение…";
try{const response=await fetch("/api/connect",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code,login:document.getElementById("login").value,password:document.getElementById("password").value,schoolId:2})});const result=await response.json();if(!response.ok||!result.ok)throw new Error(result.error||"Не удалось подключить дневник.");form.reset();statusEl.textContent="Готово! Вернись в Telegram — бот пришлёт подтверждение.";form.hidden=true}
catch(error){statusEl.textContent=error.message||"Ошибка подключения.";button.disabled=false}
});
</script></body></html>`;

const APP_HTML = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#08111f"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="IstiS"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon.svg"><title>IstiS — дневник</title>
<style>
:root{color-scheme:dark;--bg:#08111f;--panel:#111e31;--line:#263954;--text:#f4f7fc;--muted:#a9b8cc;--blue:#77a7ff;--shadow:0 28px 80px #02081799}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 15% 0%,#1b3456 0,transparent 42%),radial-gradient(ellipse at 100% 100%,#142a49 0,transparent 40%),var(--bg);color:var(--text);font:16px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:flex;align-items:center;justify-content:center;padding:24px}
.card{position:relative;overflow:hidden;width:100%;max-width:460px;background:linear-gradient(155deg,#17263b,#101b2c 58%,#0d192a);border:1px solid #ffffff18;border-radius:28px;padding:30px;box-shadow:var(--shadow)}.card:before{content:"";position:absolute;inset:0 0 auto;height:3px;background:linear-gradient(90deg,#6e9eff,#c8d9ff 48%,#b99b62)}
.brand{display:flex;align-items:center;gap:13px;margin-bottom:28px}.brand-mark{width:46px;height:46px;flex:0 0 46px;border-radius:15px;background:linear-gradient(145deg,#315b94,#152943);border:1px solid #8bb5ff55;display:grid;place-items:center;box-shadow:inset 0 1px #ffffff30}.brand-mark svg{width:29px;height:29px}.brand-name{font-size:15px;font-weight:800;letter-spacing:.18em}.brand-sub{font-size:11px;color:var(--muted);letter-spacing:.11em;text-transform:uppercase;margin-top:3px}
.eyebrow{display:inline-flex;align-items:center;gap:7px;padding:7px 10px;border:1px solid #7faaff3b;border-radius:999px;background:#24416a55;color:#c5d9ff;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;margin-bottom:15px}.eyebrow:before{content:"";width:6px;height:6px;border-radius:50%;background:#83b0ff;box-shadow:0 0 12px #83b0ff}
h1{font-size:27px;line-height:1.16;letter-spacing:-.035em;margin:0 0 10px;font-weight:760}p{line-height:1.62;color:var(--muted);margin:0 0 17px}label{display:block;margin-top:18px;font-weight:650;font-size:13px;color:#dce7f7}
input,button{width:100%;font:inherit;border-radius:14px;padding:15px;margin-top:9px}input{border:1px solid #344964;background:#0b1728;color:var(--text);outline:none;transition:border-color .2s,box-shadow .2s}input:focus{border-color:#80aaff;box-shadow:0 0 0 3px #6599ed25}input::placeholder{color:#71839b}
button{border:1px solid #9dbfff55;background:linear-gradient(135deg,#477fe0,#2858ad);color:white;font-weight:750;letter-spacing:.01em;margin-top:22px;box-shadow:0 9px 24px #1d4e9a55;cursor:pointer;transition:transform .15s,filter .15s}button:active{transform:translateY(1px)}button:disabled{opacity:.55;cursor:wait}
#status{min-height:42px;margin-top:17px;font-size:13px;line-height:1.5;color:#c7d7ed;white-space:pre-line}.note,.step{font-size:13px;line-height:1.6;background:linear-gradient(135deg,#1b2d46,#14243a);border:1px solid #ffffff14;color:#bdcce0;padding:15px;border-radius:16px;margin:20px 0}.note b,.step b{color:#eef4ff}
.security{display:flex;gap:9px;align-items:flex-start;color:#9eafc5;font-size:12px;line-height:1.5;margin-top:20px}.footer{border-top:1px solid #ffffff17;margin-top:26px;padding-top:16px;color:#8294ad;font-size:11px;letter-spacing:.06em;display:flex;justify-content:space-between;gap:12px}.footer strong{color:#c6d6ee;font-weight:650}
@media(max-width:480px){body{padding:14px;align-items:center}.card{padding:24px 21px;border-radius:24px}.brand{margin-bottom:24px}h1{font-size:25px}}@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head><body><main class="card"><div class="brand"><div class="brand-mark"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M7 8.5 16 4l9 4.5v15L16 28l-9-4.5v-15Z" stroke="#b9d2ff" stroke-width="1.5"/><path d="M12 11h8M16 11v11M12 22h8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg></div><div><div class="brand-name">ISTIS</div><div class="brand-sub">Digital student service</div></div></div><div class="eyebrow">Персональные уведомления</div><h1>IstiS — дневник</h1><p>Push-уведомления о новых оценках, точках и пропусках прямо на iPhone.</p><div class="step"><b>Перед подключением</b><br>На iPhone сначала добавь эту страницу на экран «Домой» через Safari → «Поделиться» → «На экран Домой». Затем открой приложение с нового значка.</div><label for="code">Одноразовый код из Telegram</label><input id="code" maxlength="24" autocomplete="one-time-code" placeholder="Вставь код привязки"><button id="enable">Включить push-уведомления</button><div id="status" role="status"></div><p class="muted">Telegram останется включённым. Push работает на iPhone с iOS 16.4 и новее, если приложение открыто с экрана «Домой».</p><div class="footer"><strong>ISTIS</strong><span>Secure · Personal · Academic</span></div></main>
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

const USER_COMMANDS = [
  { command: "myid", description: "Узнать свой Telegram ID" },
  { command: "start", description: "Начать работу с ISTIS" },
  { command: "invite", description: "Пригласить друзей и посмотреть счётчик" },
  { command: "connect", description: "Подключить NetCity" },
  { command: "menu", description: "Главный экран IstiS" },
  { command: "plan", description: "Учебный планировщик" },
  { command: "status", description: "Статус мониторинга" },
  { command: "journal", description: "История оценок и посещаемости" },
  { command: "today", description: "Мой учебный день" },
  { command: "schedule", description: "Расписание моей группы" },
  { command: "group", description: "Выбрать учебную группу" },
  { command: "homework", description: "Домашние задания" },
  { command: "mail", description: "Почта Сетевого города" },
  { command: "ai", description: "ИИ-помощник IstiS" },
  { command: "ai_reset", description: "Очистить диалог с ИИ" },
  { command: "stats", description: "Успеваемость и статистика" },
  { command: "settings", description: "Настройки уведомлений" },
  { command: "remind", description: "Создать напоминание" },
  { command: "reminders", description: "Мои напоминания" },
  { command: "export", description: "Экспорт данных в CSV" },
  { command: "delete", description: "Удалить дневник и данные" },
  { command: "contact", description: "Контакты поддержки" },
  { command: "admin", description: "Написать администратору" },
  { command: "close", description: "Закрыть обращение" },
  { command: "help", description: "Помощь и список команд" }
];

async function syncAdminMenu(env,change){
  const scope={type:"chat",chat_id:Number(change.target)};
  if(change.op==="remove")return telegram(env,"deleteMyCommands",{scope});
  const commands=[...USER_COMMANDS.filter(c=>c.command!=="admin"),
    {command:"admin",description:"Панель администратора"},
    {command:"tickets",description:"Обращения пользователей"}];
  return telegram(env,"setMyCommands",{scope,commands});
}

async function configureBotProfile(env, chatId = null) {
  const profileCalls = [
    ["setMyName", { name: "IstiS | Электронный дневник" }],
    ["setMyDescription", { description: "IstiS — учебный дневник и ИИ-помощник. Оценки, расписание, задания, статистика, почта и ответы на вопросы." }],
    ["setMyShortDescription", { short_description: "Оценки, посещаемость и расписание. Поддержка: @kodirovchhik" }]
  ];
  try { await telegram(env, "setChatMenuButton", { ...(chatId ? { chat_id: Number(chatId) } : {}), menu_button: { type: "web_app", text: "ISTIS", web_app: { url: MINI_APP_URL } } }); }
  catch (error) { console.warn("Mini App menu button update failed:", error?.message ?? "unknown error"); }
  if(chatId && !isOwner(env,String(chatId)))return;
  for (const [method, payload] of profileCalls) {
    try { await telegram(env, method, payload); }
    catch (error) { console.warn("Bot profile update failed:", method, error?.message ?? "unknown error"); }
  }
  try {
    await telegram(env, "setMyCommands", {
      commands: USER_COMMANDS,
      scope: { type: "all_private_chats" }
    });
  } catch (error) { console.warn("User commands update failed:", error?.message ?? "unknown error"); }
  if (env.TELEGRAM_USER_ID) {
    try {
      await telegram(env, "setMyCommands", {
        commands: [...USER_COMMANDS.filter(item => item.command !== "admin"), { command: "admin", description: "Панель администратора" }, { command: "tickets", description: "Обращения пользователей" }, { command: "admins", description:"Управление администраторами" }, { command:"addadmin",description:"Назначить по Telegram ID" }, { command:"deladmin",description:"Снять права по Telegram ID" }, { command: "broadcast", description: "Объявление пользователям" }],
        scope: { type: "chat", chat_id: Number(env.TELEGRAM_USER_ID) }
      });
    } catch (error) { console.warn("Admin commands update failed:", error?.message ?? "unknown error"); }
  }
}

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
      allowed_updates: ["message", "callback_query"]
    });
    await configureBotProfile(env);
    return json({ ok: true, webhook: webhook.description || "Webhook configured" });
  } catch {
    return json({ ok: false, error: "Telegram не принял настройку webhook. Проверь секреты и URL Worker." }, 502);
  }
}



function escapeHtml(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function journalDateLabel(value) {
  const [year, month, day] = String(value).split("-");
  return day + "." + month + "." + year;
}

function getJournalEvents(snapshot, filter = "all", date = null) {
  const kinds = filter === "all" ? ["mark", "dot", "absence"] :
    filter === "mark" ? ["mark"] : filter === "dot" ? ["dot"] : ["absence"];
  const events = [];
  for (const kind of kinds) {
    const source = kind === "mark" ? snapshot?.marks : kind === "dot" ? snapshot?.dots : snapshot?.absences;
    for (const item of source ?? []) {
      if (!date || item.date === date) events.push({ kind, item });
    }
  }
  const order = { mark: 0, dot: 1, absence: 2 };
  return events.sort((a, b) => String(b.item.date).localeCompare(String(a.item.date)) ||
    order[a.kind] - order[b.kind] || String(a.item.subject).localeCompare(String(b.item.subject)));
}

function journalFilterButtons(view, date, filter) {
  const choices = [
    ["all", "Все"], ["dot", "Точки"], ["absence", "Пропуски"], ["mark", "Оценки"]
  ];
  return [choices.map(([value, label]) => ({
    text: (filter === value ? "✓ " : "") + label,
    callback_data: view === "day"
      ? "j|day|" + date + "|" + value
      : "j|dates|0|" + value
  }))];
}

function buildJournalScreen(snapshot, view = "dates", page = 0, filter = "all", date = null, itemKind = null, itemIndex = 0) {
  const events = getJournalEvents(snapshot, filter);
  const dates = [...new Set(events.map(event => event.item.date))].sort((a, b) => b.localeCompare(a));
  const keyboard = [];

  if (view === "dates") {
    const pageSize = 8;
    const pageCount = Math.max(1, Math.ceil(dates.length / pageSize));
    page = Math.max(0, Math.min(Number(page) || 0, pageCount - 1));
    const visibleDates = dates.slice(page * pageSize, (page + 1) * pageSize);
    const lines = ["◆ <b>ISTIS</b>  <i>· ЛИЧНЫЙ ДНЕВНИК</i>", "━━━━━━━━━━━━━━━━━━", "", "📚 <b>История дневника</b>", "Выбери дату, чтобы посмотреть записи."];
    keyboard.push(...journalFilterButtons("dates", null, filter));
    for (let i = 0; i < visibleDates.length; i += 2) {
      const row = visibleDates.slice(i, i + 2).map(day => {
        const count = getJournalEvents(snapshot, filter, day).length;
        return { text: journalDateLabel(day) + " · " + count, callback_data: "j|day|" + day + "|" + filter };
      });
      keyboard.push(row);
    }
    if (dates.length) {
      const nav = [];
      if (page > 0) nav.push({ text: "← Новее", callback_data: "j|dates|" + (page - 1) + "|" + filter });
      nav.push({ text: (page + 1) + "/" + pageCount, callback_data: "j|dates|" + page + "|" + filter });
      if (page < pageCount - 1) nav.push({ text: "Старее →", callback_data: "j|dates|" + (page + 1) + "|" + filter });
      if (nav.length) keyboard.push(nav);
      lines.push("", "Найдено дней: <b>" + dates.length + "</b>");
    } else {
      lines.push("", "Записей с таким фильтром пока нет.");
    }
    return { text: lines.join("\n"), reply_markup: { inline_keyboard: keyboard } };
  }

  if (view === "day") {
    const dayEvents = getJournalEvents(snapshot, filter, date);
    const lines = ["◆ <b>ISTIS</b>  <i>· ИСТОРИЯ</i>", "━━━━━━━━━━━━━━━━━━", "", "📅 <b>" + journalDateLabel(date) + "</b>", "Записи за выбранный день:"];
    keyboard.push(...journalFilterButtons("day", date, filter));
    dayEvents.slice(0, 20).forEach((event, index) => {
      const icon = event.kind === "mark" ? "📝" : event.kind === "dot" ? "•" : "⚠️";
      const label = event.kind === "mark" ? "Оценка " + (event.item.mark ?? "") :
        event.kind === "dot" ? "Точка" : "Пропуск " + (event.item.type ?? "");
      keyboard.push([{ text: icon + " " + label + " — " + String(event.item.subject ?? "Предмет").slice(0, 35),
        callback_data: "j|item|" + date + "|" + filter + "|" + event.kind + "|" + index }]);
    });
    if (dayEvents.length > 20) lines.push("", "Показаны первые 20 записей.");
    if (!dayEvents.length) lines.push("", "За этот день записей с таким фильтром нет.");
    keyboard.push([{ text: "← К списку дат", callback_data: "j|dates|0|" + filter }]);
    return { text: lines.join("\n"), reply_markup: { inline_keyboard: keyboard } };
  }

  if (view === "item") {
    const dayEvents = getJournalEvents(snapshot, filter, date);
    const event = dayEvents[Number(itemIndex)];
    const lines = ["◆ <b>ISTIS</b>  <i>· КАРТОЧКА ЗАПИСИ</i>", "━━━━━━━━━━━━━━━━━━", "", "🔎 <b>Подробности записи</b>"];
    if (!event || event.kind !== itemKind) {
      lines.push("", "Эта запись больше не найдена в сохранённом дневнике.");
    } else {
      const item = event.item;
      const typeLabel = event.kind === "mark" ? "Оценка" : event.kind === "dot" ? "Точка" : "Пропуск";
      lines.push("", "<b>Тип:</b> " + typeLabel);
      lines.push("<b>Предмет:</b> " + escapeHtml(item.subject || "Не указан"));
      lines.push("<b>Дата:</b> " + journalDateLabel(item.date));
      if (event.kind === "mark") lines.push("<b>Оценка:</b> " + escapeHtml(item.mark ?? "—"));
      if (event.kind === "absence") lines.push("<b>Обозначение:</b> " + escapeHtml(item.type ?? "—"));
      const details = [
        ["Урок", item.lesson], ["Тема урока", item.topic], ["Тип работы", item.workType],
        ["Описание", item.description], ["Комментарий преподавателя", item.comment],
        ["Преподаватель", item.teacher]
      ];
      for (const [label, value] of details) {
        if (value !== undefined && value !== null && String(value).trim()) {
          lines.push("<b>" + label + ":</b> " + escapeHtml(value));
        }
      }
      if (details.every(([, value]) => value === undefined || value === null || !String(value).trim())) {
        lines.push("", "<i>Дополнительные сведения пока не передаются текущим отчётом NetCity.</i>");
      }
    }
    keyboard.push([{ text: "← К записям за " + journalDateLabel(date), callback_data: "j|day|" + date + "|" + filter }]);
    keyboard.push([{ text: "📅 К списку дат", callback_data: "j|dates|0|" + filter }]);
    return { text: lines.join("\n"), reply_markup: { inline_keyboard: keyboard } };
  }

  return buildJournalScreen(snapshot, "dates", 0, "all");
}

async function refreshScheduleSnapshot(env, userId, ctx = null) {
  const snapshot = await loadJournalSnapshot(env, userId);
  if (!snapshot) return null;
  // Return the last saved timetable immediately; refresh NetCity in the background
  // so Telegram never waits for the portal's slow diary/assignment requests.
  if (ctx?.waitUntil) {
    ctx.waitUntil((async () => {
      try {
        const live = await fetchCurrentSchedule(env, userId);
        const latest = await loadJournalSnapshot(env, userId) ?? snapshot;
        const updated = { ...latest, schedule: live.schedule, assignments: live.assignments, scheduleFetchedAt: Date.now(), scheduleError: null };
        const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
        await stub.fetch("https://diary-state/user-snapshot?id=" + encodeURIComponent(userId), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updated) });
      } catch (error) {
        const latest = await loadJournalSnapshot(env, userId) ?? snapshot;
        const updated = { ...latest, scheduleError: String(error?.message ?? "Не удалось обновить расписание").slice(0, 320), scheduleAttemptedAt: Date.now() };
        const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
        await stub.fetch("https://diary-state/user-snapshot?id=" + encodeURIComponent(userId), { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updated) });
        console.warn("Background schedule refresh failed:", updated.scheduleError);
      }
    })());
    return snapshot;
  }
  try {
    const live = await fetchCurrentSchedule(env, userId);
    const updated = {
      ...snapshot,
      schedule: live.schedule,
      assignments: live.assignments,
      scheduleFetchedAt: Date.now(),
      scheduleError: null
    };
    const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
    await stub.fetch("https://diary-state/user-snapshot?id=" + encodeURIComponent(userId), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated)
    });
    return updated;
  } catch (error) {
    const updated = {
      ...snapshot,
      scheduleError: String(error?.message ?? "Не удалось обновить расписание").slice(0, 320),
      scheduleAttemptedAt: Date.now()
    };
    const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
    await stub.fetch("https://diary-state/user-snapshot?id=" + encodeURIComponent(userId), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated)
    });
    return updated;
  }
}

async function loadJournalSnapshot(env, userId) {
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const response = await stub.fetch("https://diary-state/user-snapshot?id=" + encodeURIComponent(userId));
  if (response.ok) {
    const snapshot = await response.json();
    if (snapshot) return snapshot;
  }
  if (String(userId) === String(env.TELEGRAM_USER_ID)) {
    const ownerStub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("owner-diary"));
    const legacy = await ownerStub.fetch("https://diary-state/snapshot");
    if (legacy.ok) return await legacy.json();
  }
  return null;
}

async function handleJournalCallback(callback, env) {
  const userId = String(callback.from?.id ?? "");
  const message = callback.message;
  if (!message?.chat?.id || String(message.chat.id) !== userId || message.chat.type !== "private") {
    try { await callbackFeedback(env, callback, "Открой дневник в личном чате с ботом."); } catch {}
    return;
  }
  try {
    const parts = String(callback.data ?? "").split("|");
    if (parts[0] !== "j") return;
    const snapshot = await loadJournalSnapshot(env, userId);
    if (!snapshot) {
      await callbackFeedback(env, callback, "Данные дневника не найдены.");
      return;
    }
    let screen;
    if (parts[1] === "dates") screen = buildJournalScreen(snapshot, "dates", Number(parts[2] || 0), parts[3] || "all");
    else if (parts[1] === "day") screen = buildJournalScreen(snapshot, "day", 0, parts[3] || "all", parts[2]);
    else if (parts[1] === "item") screen = buildJournalScreen(snapshot, "item", 0, parts[3] || "all", parts[2], parts[4], Number(parts[5] || 0));
    else return;
    await telegram(env, "editMessageText", {
      chat_id: message.chat.id,
      message_id: message.message_id,
      text: screen.text,
      parse_mode: "HTML",
      reply_markup: screen.reply_markup
    });

  } catch (error) {
    console.error("Journal navigation failed:", error?.message ?? "unknown error");
    try { await callbackFeedback(env, callback, "Не удалось открыть раздел. Попробуй ещё раз."); } catch {}
  }
}




async function buildMainMenuScreen(snapshot, isAdmin, env) {
  const marks = snapshot?.marks ?? [];
  const dots = snapshot?.dots ?? [];
  const absences = snapshot?.absences ?? [];
  const subjectStats = buildSnapshotGradeAnalytics(snapshot ?? {}).subjects;
  const subjectSummary = subjectStats.length
    ? subjectStats.slice(0, 4).map(row => "   • " + escapeHtml(row.subject) + ": <b>" + formatPortalAverage(row) + "</b>").join("\n") +
      (subjectStats.length > 4 ? "\n   <i>Остальные предметы — в разделе «Успеваемость»</i>" : "")
    : "   <i>Пока нет данных по предметам.</i>";
  const recent = [...marks].sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
  const greeting = await winterOn(env) ? newYearGreeting() : "";
  const lines = [
    greeting ? "❄️ <b>ISTIS</b> <i>· STUDENT SPACE</i>" : "🔷 <b>ISTIS</b> <i>· STUDENT SPACE</i>",
    "<i>ТВОЙ УЧЕБНЫЙ ЦЕНТР</i>",
    "━━━━━━━━━━━━━━━━━━━━",
    "",
    greeting ? "🎄 <b>" + greeting + "</b> Пусть в новом году будет больше пятёрок и времени на себя!" : "Добро пожаловать! Рад видеть тебя 👋",
    "",
    "🔹 <b>ТВОЯ УЧЁБА</b>",
    "┌ Оценок в истории: <b>" + marks.length + "</b>",
    "├ Баллы NetCity по предметам:",
    subjectSummary,
    "├ Точек: <b>" + dots.length + "</b>",
    "└ Пропусков: <b>" + absences.length + "</b>",
    "",
    recent ? "📝 <b>Последняя оценка</b>\n" + escapeHtml(recent.mark) + " · " + escapeHtml(recent.subject) : "📝 <i>Новых оценок в сохранённой истории пока нет.</i>",
    "",
    "━━━━━━━━━━━━━━━━━━━━",
    "<i>Выбери раздел — всё самое важное под рукой.</i>"
  ];
  const keyboard = [
    [{text:"🗓 Мой день",callback_data:"m|today"},{text:"📅 Расписание",callback_data:"m|schedule"}],
    [{text:"👥 Моя группа",callback_data:"m|group"}],
    [{text:"📘 Задания",callback_data:"m|homework"},{text:"🗂 Планировщик",callback_data:"m|plan"}],
    [{text:"✉️ Почта NetCity",callback_data:"m|mail"}],
    [{text:"🧠 ИИ-помощник",callback_data:"m|ai"}],
    [{text:"📚 История",callback_data:"m|journal"},{text:"📊 Успеваемость",callback_data:"m|stats"}],
    [{text:"⚙️ Настройки",callback_data:"m|settings"},{text:"⏰ Напоминания",callback_data:"m|reminders"}],
    [{text:"➕ Создать напоминание",callback_data:"m|remind"}],
    [{text:"📢 Канал обновлений ISTIS",url:"https://t.me/ISTISUpdates"}]
  ];
  keyboard.push([{text:"✦ Пригласить друзей",web_app:{url:MINI_APP_URL+"?open=invite"}}]);
  if(greeting) keyboard.unshift([{text:"🎄 Мои итоги 2026",web_app:{url:MINI_APP_URL+"?open=year"}}]);
  if (isAdmin) keyboard.push([{text:"🛠 Панель администратора",callback_data:"m|admin"},{text:"📨 Обращения",callback_data:"m|tickets"}]);
  return {text:lines.join("\n"),parse_mode:"HTML",reply_markup:{inline_keyboard:keyboard}};
}

async function buildPlannerScreen(env, userId, snapshot) {
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const prefs = await loadPreferences(stub, userId);
  const offset = Math.max(-12, Math.min(14, Number(prefs.quietHours?.utcOffset ?? 5)));
  const now = new Date(Date.now() + offset * 60 * 60 * 1000);
  const todayKey = now.getUTCFullYear()+"-"+String(now.getUTCMonth()+1).padStart(2,"0")+"-"+String(now.getUTCDate()).padStart(2,"0");
  const tasks = (snapshot?.assignments ?? []).filter(item=>item.dueDate && item.dueDate >= todayKey && item.mark === null).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  const reminderResponse = await stub.fetch("https://diary-state/reminders?userId="+encodeURIComponent(userId));
  const reminders = (await reminderResponse.json()).reminders ?? [];
  const schedule = (snapshot?.schedule ?? []).filter(day=>day.date>=todayKey).slice(0,5);
  const lines = [
    "◆ <b>ISTIS</b>  <i>· УЧЕБНЫЙ ПЛАНИРОВЩИК</i>",
    "━━━━━━━━━━━━━━━━━━",
    "",
    "Собранный план занятий, заданий и личных напоминаний.",
    "",
    "📅 <b>БЛИЖАЙШИЕ ЗАНЯТИЯ</b>"
  ];
  if (!schedule.length) lines.push("Расписание пока не загружено из NetCity.");
  for (const day of schedule) {
    const [,month,date] = day.date.split("-");
    lines.push("<b>"+date+"."+month+"</b>");
    for (const lesson of (day.lessons ?? []).slice(0,8)) {
      lines.push((lesson.startTime ? lesson.startTime+" · " : "")+escapeHtml(lesson.subject)+(lesson.room ? " · ауд. "+escapeHtml(lesson.room) : ""));
    }
  }
  lines.push("","📘 <b>НЕСДАННЫЕ ЗАДАНИЯ</b>");
  if (!tasks.length) lines.push("Нет предстоящих заданий без оценки в сохранённых данных.");
  for (const task of tasks.slice(0,8)) {
    const [year,month,date] = task.dueDate.split("-");
    lines.push("• <b>"+date+"."+month+"</b> · "+escapeHtml(task.subject)+" — "+escapeHtml(task.title));
  }
  lines.push("","⏰ <b>ЛИЧНЫЕ НАПОМИНАНИЯ</b>");
  if (!reminders.length) lines.push("Личных напоминаний пока нет.");
  for (const item of reminders.slice(0,6)) lines.push("• "+escapeHtml(formatAtOffset(item.dueAt,offset))+" — "+escapeHtml(item.text));
  lines.push("","Добавляй личные задачи как напоминания — IstiS пришлёт их в нужное время.");
  const keyboard = [
    [{text:"Сегодня",callback_data:"m|today"},{text:"Завтра",callback_data:"m|tomorrow"}],
    [{text:"Все задания",callback_data:"m|homework"},{text:"Мои напоминания",callback_data:"m|reminders"}],
    [{text:"➕ Добавить задачу",callback_data:"m|remind"}],
    [{text:"⌂ Главный экран",callback_data:"m|home"}]
  ];
  return {text:lines.join("\n").slice(0,3900),reply_markup:{inline_keyboard:keyboard}};
}

async function buildReminderScreen(env, userId) {
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const response = await stub.fetch("https://diary-state/reminders?userId="+encodeURIComponent(userId));
  const reminders = (await response.json()).reminders ?? [];
  const prefs = await loadPreferences(stub,userId);
  const offset = Math.max(-12,Math.min(14,Number(prefs.quietHours?.utcOffset ?? 5)));
  const lines = ["◆ <b>ISTIS</b>  <i>· ЛИЧНЫЕ НАПОМИНАНИЯ</i>","━━━━━━━━━━━━━━━━━━","","⏰ <b>Твои задачи и напоминания</b>",""];
  const keyboard = [];
  if (!reminders.length) lines.push("Пока нет активных напоминаний.");
  for (const item of reminders.slice(0,30)) {
    lines.push("• <b>"+escapeHtml(formatAtOffset(item.dueAt,offset))+"</b> — "+escapeHtml(item.text));
    keyboard.push([{text:"Удалить · "+String(item.text).slice(0,28),callback_data:"r|delete|"+item.id}]);
  }
  keyboard.push([{text:"➕ Создать напоминание",callback_data:"m|remind"}],[{text:"⌂ Главный экран",callback_data:"m|home"}]);
  return {text:lines.join("\n").slice(0,3900),reply_markup:{inline_keyboard:keyboard}};
}


async function getMailDraftState(stub, userId, method = "GET", draft = null) {
  const response = await stub.fetch("https://diary-state/mail-draft?userId=" + encodeURIComponent(userId), {
    method,
    headers: draft ? { "Content-Type": "application/json" } : undefined,
    body: draft ? JSON.stringify(draft) : undefined
  });
  if (!response.ok) throw new Error("Не удалось сохранить черновик почты.");
  return method === "GET" ? response.json() : null;
}

function mailFolderLabel(folder) {
  return ({ Inbox: "Входящие", Sent: "Отправленные", Draft: "Черновики", Deleted: "Удалённые" })[folder] ?? "Входящие";
}

async function buildMailFolderScreen(env, userId, folder = "Inbox", page = 1) {
  const result = await fetchMailList(env, userId, folder, page, 10);
  const rows = result.rows ?? [];
  const pageNumber = Number(result.page ?? page);
  const pageCount = Math.max(1, Math.ceil(Number(result.totalItems ?? 0) / 10));
  const lines = [
    "◆ <b>ISTIS</b>  <i>· ПОЧТА NETCITY</i>", "━━━━━━━━━━━━━━━━━━", "",
    "✉️ <b>" + mailFolderLabel(folder).toUpperCase() + "</b>",
    "Писем: <b>" + Number(result.totalItems ?? rows.length) + "</b> · Страница " + pageNumber + "/" + pageCount, ""
  ];
  const keyboard = [[
    { text: (folder === "Inbox" ? "✓ " : "") + "Входящие", callback_data: "e|folder|Inbox|1" },
    { text: (folder === "Sent" ? "✓ " : "") + "Отправленные", callback_data: "e|folder|Sent|1" }
  ],[
    { text: (folder === "Draft" ? "✓ " : "") + "Черновики", callback_data: "e|folder|Draft|1" },
    { text: (folder === "Deleted" ? "✓ " : "") + "Удалённые", callback_data: "e|folder|Deleted|1" }
  ]];
  if (!rows.length) lines.push("В этой папке пока нет сообщений.");
  for (const row of rows) {
    const messageId = row.id ?? row.messageId;
    const unread = (result.unreadIds ?? []).includes(String(messageId));
    const sender = String(row.author ?? row.toNames ?? "Без имени");
    const subject = String(row.subject ?? "Без темы");
    const sent = String(row.sent ?? "").replace("T", " ").slice(0, 16);
    lines.push((unread ? "🔵 " : "• ") + "<b>" + escapeHtml(subject) + "</b>");
    lines.push("   " + escapeHtml(sender) + (sent ? " · " + escapeHtml(sent) : ""));
    if (messageId !== undefined && messageId !== null && String(messageId).trim()) {
      keyboard.push([{ text: (unread ? "● " : "") + subject.slice(0, 42), callback_data: "e|open|" + messageId + "|" + folder + "|" + pageNumber }]);
    } else {
      lines.push("   ⚠️ Не удалось получить ID письма от NetCity.");
    }
  }
  const nav = [];
  if (pageNumber > 1) nav.push({ text: "← Новее", callback_data: "e|folder|" + folder + "|" + (pageNumber - 1) });
  if (pageNumber < pageCount) nav.push({ text: "Старее →", callback_data: "e|folder|" + folder + "|" + (pageNumber + 1) });
  if (nav.length) keyboard.push(nav);
  keyboard.push([{ text: "✉️ Новое письмо", callback_data: "e|new" }],[{ text: "⌂ Главный экран", callback_data: "m|home" }]);
  return { text: lines.join("\n").slice(0, 3900), reply_markup: { inline_keyboard: keyboard } };
}

function buildMailMessageScreen(message, folder, page) {
  const author = message?.author?.name ?? message?.authorName ?? "Не указан";
  const sent = String(message?.sent ?? "").replace("T", " ").slice(0, 16);
  const lines = [
    "◆ <b>ISTIS</b>  <i>· ПРОСМОТР ПИСЬМА</i>", "━━━━━━━━━━━━━━━━━━", "",
    "<b>Тема:</b> " + escapeHtml(message?.subject || "Без темы"),
    "<b>От:</b> " + escapeHtml(author),
    "<b>Кому:</b> " + escapeHtml(message?.toNames || "—"),
    "<b>Дата:</b> " + escapeHtml(sent || "—"), "", "<b>Сообщение</b>",
    escapeHtml(message?.text || "Текст сообщения пуст.")
  ];
  const attachments = message?.fileAttachments ?? [];
  const keyboard = [];
  if (attachments.length) {
    lines.push("", "<b>Вложения · " + attachments.length + "</b>");
    attachments.slice(0, 20).forEach((item, index) => {
      const name = attachmentName(item);
      const size = Number(item.size ?? item.fileSize ?? 0);
      lines.push("📎 " + escapeHtml(name) + (size > 0 ? " · " + (size / 1024).toFixed(0) + " КБ" : ""));
      keyboard.push([{ text: "⬇️ Получить: " + String(name).slice(0, 38), callback_data: "e|attachment|" + message.id + "|" + index }]);
    });
    if (attachments.length > 20) lines.push("Показаны первые 20 вложений.");
  }
  if (folder === "Inbox" && message?.noReply !== true) {
    keyboard.push([{ text: "↩️ Ответить", callback_data: "e|reply|" + message.id }]);
  }
  keyboard.push([{ text: "← К списку писем", callback_data: "e|folder|" + folder + "|" + page }]);
  return { text: lines.join("\n").slice(0, 3900), reply_markup: { inline_keyboard: keyboard } };
}


async function handleMailCallback(callback, env) {
  const userId = String(callback.from?.id ?? "");
  const message = callback.message;
  if (!message?.chat?.id || String(message.chat.id) !== userId || message.chat.type !== "private") {
    try { await callbackFeedback(env, callback, "Открой почту в личном чате с ботом."); } catch {}
    return;
  }
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const parts = String(callback.data ?? "").split("|");
  const action = parts[1];
  try {
    let screen;
    if (action === "folder") {
      screen = await buildMailFolderScreen(env, userId, parts[2] || "Inbox", Number(parts[3] || 1));
    } else if (action === "open") {
      const folder = parts[3] || "Inbox", page = Number(parts[4] || 1);
      const item = await fetchMailMessage(env, userId, parts[2]);
      screen = buildMailMessageScreen({ ...item, id: item?.id ?? parts[2] }, folder, page);
    } else if (action === "attachment") {
      const messageId = parts[2];
      const attachmentIndex = Number(parts[3]);
      if (!Number.isInteger(attachmentIndex) || attachmentIndex < 0 || attachmentIndex > 19) {
        throw new Error("Некорректный номер вложения.");
      }
      const { item, file } = await fetchMailMessageAttachment(env, userId, messageId, attachmentIndex);
      const filename = attachmentName(item, file.filename);
      await telegramDocument(env, message.chat.id, file.bytes, filename, file.contentType,
        "📎 Вложение из Сетевого города: " + filename);
      // The document is sent as a separate Telegram message; no edit is needed.

      return;
    } else if (action === "new") {
      screen = {
        text: "◆ <b>ISTIS</b>  <i>· НОВОЕ ПИСЬМО</i>\n━━━━━━━━━━━━━━━━━━\n\nВыбери группу получателей:",
        reply_markup: { inline_keyboard: [
          [{ text: "Администрация", callback_data: "e|group|1" }, { text: "Завучи", callback_data: "e|group|2" }],
          [{ text: "Классные руководители", callback_data: "e|group|3" }],
          [{ text: "Преподаватели", callback_data: "e|group|4" }, { text: "Одногруппники", callback_data: "e|group|7" }],
          [{ text: "← К входящим", callback_data: "e|folder|Inbox|1" }]
        ]}
      };
    } else if (action === "group") {
      const group = Number(parts[2]);
      const recipients = await fetchMailRecipients(env, userId, group);
      if (!Array.isArray(recipients) || !recipients.length) throw new Error("В этой группе адресатов нет.");
      screen = {
        text: "◆ <b>ISTIS</b>  <i>· ВЫБОР ПОЛУЧАТЕЛЯ</i>\n━━━━━━━━━━━━━━━━━━\n\nВыбери адресата:",
        reply_markup: { inline_keyboard: recipients.slice(0, 20).map((person, index) => [{ text: String(person.name || "Без имени").slice(0, 55), callback_data: "e|choose|" + group + "|" + index }]).concat([[{ text: "← Назад", callback_data: "e|new" }]]) }
      };
    } else if (action === "choose") {
      const group = Number(parts[2]), index = Number(parts[3]);
      const recipients = await fetchMailRecipients(env, userId, group);
      const person = recipients[index];
      if (!person?.id) throw new Error("Адресат больше недоступен. Выбери его заново.");
      await getMailDraftState(stub, userId, "PUT", { step: "subject", to: [person.id], recipientName: person.name || "Получатель", subject: "", text: "" });
      screen = { text: "◆ <b>ISTIS</b>  <i>· СОЗДАНИЕ ПИСЬМА</i>\n━━━━━━━━━━━━━━━━━━\n\nПолучатель: <b>" + escapeHtml(person.name || "Получатель") + "</b>\n\nОтправь следующим сообщением <b>тему</b> письма.\nДля отмены: /cancel", reply_markup: { inline_keyboard: [[{ text: "Отмена", callback_data: "e|cancel" }]] } };
    } else if (action === "reply") {
      const draft = await fetchMailReplyDraft(env, userId, parts[2]);
      if (!Array.isArray(draft?.to) || !draft.to.length) throw new Error("NetCity не предоставил адресата для ответа.");
      await getMailDraftState(stub, userId, "PUT", { step: "body", to: draft.to.map(person => person.id), recipientName: draft.to.map(person => person.name).join(", "), subject: draft.subject || "Re:", text: draft.text || "" });
      screen = { text: "◆ <b>ISTIS</b>  <i>· ОТВЕТ НА ПИСЬМО</i>\n━━━━━━━━━━━━━━━━━━\n\nКому: <b>" + escapeHtml(draft.to.map(person => person.name).join(", ")) + "</b>\nТема: <b>" + escapeHtml(draft.subject || "Re:") + "</b>\n\nОтправь текст ответа следующим сообщением.\nДля отмены: /cancel", reply_markup: { inline_keyboard: [[{ text: "Отмена", callback_data: "e|cancel" }]] } };
    } else if (action === "confirm") {
      const saved = await getMailDraftState(stub, userId);
      const draft = saved.draft;
      if (!draft || draft.step !== "confirm") throw new Error("Черновик письма не найден.");
      const sent = await sendMailMessage(env, userId, draft);
      await getMailDraftState(stub, userId, "DELETE");
      screen = { text: "◆ <b>ISTIS</b>  <i>· ПИСЬМО ОТПРАВЛЕНО</i>\n━━━━━━━━━━━━━━━━━━\n\n✅ Сообщение отправлено.\nПолучатель: <b>" + escapeHtml(draft.recipientName) + "</b>\nТема: <b>" + escapeHtml(draft.subject) + "</b>\nID письма: <code>" + escapeHtml(sent.messageId) + "</code>", reply_markup: { inline_keyboard: [[{ text: "✉️ Открыть отправленные", callback_data: "e|folder|Sent|1" }],[{ text: "⌂ Главный экран", callback_data: "m|home" }]] } };
    } else if (action === "cancel") {
      await getMailDraftState(stub, userId, "DELETE");
      screen = { text: "Создание письма отменено.", reply_markup: { inline_keyboard: [[{ text: "✉️ К почте", callback_data: "e|folder|Inbox|1" }]] } };
    } else {
      screen = await buildMailFolderScreen(env, userId, "Inbox", 1);
    }
    await telegram(env, "editMessageText", { chat_id: message.chat.id, message_id: message.message_id, text: screen.text, parse_mode: "HTML", reply_markup: screen.reply_markup });

  } catch (error) {
    const messageText = String(error?.message ?? "Не удалось выполнить действие с почтой.").slice(0, 700);
    console.error("Mail navigation failed:", messageText);
    try {
      await telegram(env, "sendMessage", {
        chat_id: message.chat.id,
        text: (action === "attachment" ? "⚠️ Не удалось открыть вложение." : "⚠️ Не удалось выполнить действие с почтой.") + "\n\nПопробуй открыть /mail ещё раз."
      });
    } catch (notifyError) {
      console.error("Could not send mail error to user:", notifyError?.message ?? "unknown error");
    }

  }
}

async function loadSelectedGroup(env, userId) {
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const response = await stub.fetch("https://diary-state/group-selection?id=" + encodeURIComponent(userId));
  if (!response.ok) throw new Error("Не удалось загрузить выбранную группу.");
  const data = await response.json();
  return getGroup(data.group);
}

async function handleGroupCallback(callback, env) {
  const userId = String(callback.from?.id ?? "");
  const message = callback.message;
  if (!message?.chat?.id || String(message.chat.id) !== userId || message.chat.type !== "private") {
    try { await callbackFeedback(env, callback, "Открой выбор группы в личном чате с ботом."); } catch {}
    return;
  }
  const parts = String(callback.data ?? "").split("|");
  const action = parts[1];
  try {
    let selected = await loadSelectedGroup(env, userId);
    let screen;
    if (action === "select") {
      const group = getGroup(parts[2]);
      if (!group) throw new Error("Такой группы нет в официальном списке.");
      const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
      const response = await stub.fetch("https://diary-state/group-selection?id=" + encodeURIComponent(userId), {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ group: group.code })
      });
      if (!response.ok) throw new Error("Не удалось сохранить выбор группы.");
      selected = group;
      screen = {
        text: "✅ <b>ГРУППА СОХРАНЕНА</b>\n━━━━━━━━━━━━━━━━━━\n\nТвой выбор: <b>МпК-" + group.code + "</b>\nКурс: " + group.course + "\nСпециальность: " + escapeHtml(group.specialty) + "\n\nИзменить выбор можно командой /group.",
        reply_markup: { inline_keyboard: [[{ text: "📅 Расписание группы", callback_data: "m|schedule" }], [{ text: "Изменить группу", callback_data: "g|page|0" }, { text: "⌂ Главное меню", callback_data: "m|home" }]] }
      };
    } else {
      const page = action === "page" ? Number(parts[2] || 0) : 0;
      screen = buildGroupPicker(selected?.code ?? null, page);
    }
    await telegram(env, "editMessageText", { chat_id: message.chat.id, message_id: message.message_id, text: screen.text, parse_mode: "HTML", reply_markup: screen.reply_markup });

  } catch (error) {
    console.error("Group selection failed:", error?.message ?? "unknown error");
    try { await callbackFeedback(env, callback, "Не удалось сохранить группу. Попробуй ещё раз."); } catch {}
  }
}

async function handleMenuCallback(callback, env, ctx) {
  const userId = String(callback.from?.id ?? "");
  const message = callback.message;
  if (!message?.chat?.id || String(message.chat.id)!==userId || message.chat.type!=="private") {
    try { await callbackFeedback(env, callback, "Открой IstiS в личном чате с ботом."); } catch {}
    return;
  }
  try {
    const callbackParts = String(callback.data ?? "").split("|");
    const action = callbackParts[1] ?? "home";
    const role=["admin","tickets","home"].includes(action)?await access(env,userId):{};
    const selectedScheduleDate = callbackParts[2] ?? null;
    const needsSnapshot = ["home","today","tomorrow","homework","journal","stats","settings","plan"].includes(action);
    const snapshotPromise = needsSnapshot ? loadJournalSnapshot(env,userId) : Promise.resolve(null);
    let screen;
    if (action==="home") { const snapshot=await snapshotPromise; screen = await buildMainMenuScreen(snapshot,role.admin,env); }
    else if (action==="today") { const snapshot=await snapshotPromise; screen = {text:snapshot?buildTodayText(snapshot):"Сначала подключи дневник командой /connect.",reply_markup:{inline_keyboard:[[{text:"⌂ Главный экран",callback_data:"m|home"}]]}}; }
    else if (action==="tomorrow") { const snapshot=await snapshotPromise; screen = {text:snapshot?buildScheduleText(snapshot,"tomorrow"):"Сначала подключи дневник командой /connect.",reply_markup:{inline_keyboard:[[{text:"🗂 Планировщик",callback_data:"m|plan"},{text:"⌂ Главный экран",callback_data:"m|home"}]]}}; }
    else if (action==="schedule" || action==="schedule-week" || action==="schedule-day") {
      const selected = await loadSelectedGroup(env,userId);
      if (!selected) screen = buildGroupPicker(null,0);
      else {
        const data = await fetchOfficialGroupSchedule(env);
        screen = buildGroupScheduleScreen(data, selected.code, action === "schedule-day" && selectedScheduleDate ? selectedScheduleDate : "week");
      }
    }
    else if (action==="homework") { const snapshot=await snapshotPromise; screen = {text:snapshot?buildHomeworkText(snapshot):"Сначала подключи дневник командой /connect.",reply_markup:{inline_keyboard:[[{text:"🗂 Планировщик",callback_data:"m|plan"},{text:"⌂ Главный экран",callback_data:"m|home"}]]}}; }
    else if (action==="group") { const selected = await loadSelectedGroup(env,userId); screen = buildGroupPicker(selected?.code ?? null,0); }
    else if (action==="mail") screen = await buildMailFolderScreen(env,userId,"Inbox",1);
    else if (action==="ai") { screen = {text:"🧠 <b>ИИ-помощник IstiS</b>\n\nНажми «Начать диалог» и отправь вопрос обычным сообщением. Можно спрашивать об учёбе, оценках, расписании и любых других темах.",reply_markup:{inline_keyboard:[[{text:"Начать диалог",callback_data:"m|ai-start"},{text:"🧹 Очистить",callback_data:"m|ai-reset"}],[{text:"⌂ Главное меню",callback_data:"m|home"}]]}}; }
    else if (action==="ai-start") { screen = {text:"🧠 <b>ИИ готов к диалогу</b>\n\nПросто отправь мне сообщение следующим сообщением.",reply_markup:{inline_keyboard:[[{text:"🧹 Очистить диалог",callback_data:"m|ai-reset"},{text:"⌂ Меню",callback_data:"m|home"}]]}}; }
    else if (action==="ai-reset") { await env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state")).fetch("https://diary-state/ai-history?userId="+encodeURIComponent(userId),{method:"DELETE"}); screen = {text:"🧹 <b>Диалог с ИИ очищен.</b>\nМожешь начать разговор заново.",reply_markup:{inline_keyboard:[[{text:"Начать диалог",callback_data:"m|ai-start"},{text:"⌂ Меню",callback_data:"m|home"}]]}}; }
    else if (action==="journal") { const snapshot=await snapshotPromise; screen = snapshot?buildJournalScreen(snapshot,"dates",0,"all"):{text:"Сначала подключи дневник командой /connect.",reply_markup:{inline_keyboard:[[{text:"⌂ Главный экран",callback_data:"m|home"}]]}}; }
    else if (action==="stats") { const snapshot=await snapshotPromise; screen = {text:snapshot?buildStatsText(snapshot):"Сначала подключи дневник командой /connect.",reply_markup:{inline_keyboard:[[{text:"⌂ Главный экран",callback_data:"m|home"}]]}}; }
    else if (action==="settings") { const [snapshot,prefs]=await Promise.all([snapshotPromise,loadPreferences(env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state")),userId)]); screen = buildSettingsScreen(prefs,snapshot); }
    else if (action==="plan") { const snapshot=await snapshotPromise; screen = await buildPlannerScreen(env,userId,snapshot); }
    else if (action==="reminders") screen = await buildReminderScreen(env,userId);
    else if (action==="remind") screen = {text:"➕ <b>Новое личное напоминание</b>\n\nОтправь команду в формате:\n<code>/remind ДД.ММ.ГГГГ ЧЧ:ММ Текст задачи</code>\n\nНапример:\n<code>/remind 10.12.2026 09:00 Подготовить доклад</code>\n\nЧасовой пояс берётся из настроек IstiS.",reply_markup:{inline_keyboard:[[{text:"← Назад к планировщику",callback_data:"m|plan"}],[{text:"⌂ Главный экран",callback_data:"m|home"}]]}};
    else if (action==="admin" && role.admin) screen = await buildAdminScreen(env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state")),env,userId);
    else if (action==="tickets" && role.admin) screen = await buildSupportTicketsScreen(env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state")));
    else { const snapshot=await loadJournalSnapshot(env,userId); screen = await buildMainMenuScreen(snapshot,false,env); }
    await telegram(env,"editMessageText",{chat_id:message.chat.id,message_id:message.message_id,text:screen.text,parse_mode:"HTML",reply_markup:screen.reply_markup});

  } catch (error) {
    console.error("Main menu navigation failed:",error?.message ?? "unknown error");
    try { await callbackFeedback(env, callback, "Не удалось открыть раздел. Попробуй ещё раз."); } catch {}
  }
}

function buildScheduleText(snapshot, mode = "week") {
  const scheduleDate = mode === "today" ? chelyabinskDateKey()
    : mode === "tomorrow" ? chelyabinskDateKey(Date.now() + 86400000)
    : /^\d{4}-\d{2}-\d{2}$/.test(mode) ? mode : null;
  if (scheduleDate && getOfficialHoliday(scheduleDate)) {
    return "❄️ <b>Зимние каникулы</b>\nЗанятий нет до 10 января включительно. Учёба с 11 января.";
  }
  const schedule = snapshot?.schedule ?? [];
  if (!schedule.length) {
    return snapshot?.scheduleError
      ? "Не удалось получить расписание из NetCity: " + escapeHtml(snapshot.scheduleError)
      : "Расписание пока не сохранено. Оно обновляется автоматически примерно раз в час после подключения дневника.";
  }
  const today = new Date(Date.now() + 5 * 60 * 60 * 1000);
  const todayKey = today.getUTCFullYear() + "-" + String(today.getUTCMonth()+1).padStart(2,"0") + "-" + String(today.getUTCDate()).padStart(2,"0");
  const tomorrowDate = new Date(today); tomorrowDate.setUTCDate(tomorrowDate.getUTCDate()+1);
  const tomorrowKey = tomorrowDate.getUTCFullYear() + "-" + String(tomorrowDate.getUTCMonth()+1).padStart(2,"0") + "-" + String(tomorrowDate.getUTCDate()).padStart(2,"0");
  const weekStart = new Date(todayKey + "T00:00:00Z");
  weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
  const weekStartKey = weekStart.toISOString().slice(0, 10);
  const weekEndKey = weekEnd.toISOString().slice(0, 10);
  const selected = /^\d{4}-\d{2}-\d{2}$/.test(mode);
  const filtered = schedule.filter(day => selected ? day.date === mode : mode === "today" ? day.date === todayKey : mode === "tomorrow" ? day.date === tomorrowKey : day.date >= weekStartKey && day.date <= weekEndKey);
  const weekday = ["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"];
  const lines = [
    "🔷 <b>ISTIS</b> <i>· РАСПИСАНИЕ</i>",
    selected ? "🗓 <b>ТВОЙ УЧЕБНЫЙ ДЕНЬ</b>" : "📅 <b>ТВОЯ УЧЕБНАЯ НЕДЕЛЯ</b>",
    "━━━━━━━━━━━━━━━━━━━━",
    ""
  ];
  if (snapshot?.scheduleError) lines.push("⚠️ <i>Показана последняя сохранённая версия расписания.</i>", "");
  if (!filtered.length) return lines.join("\n") + "На выбранную дату занятий нет.";
  for (const day of filtered) {
    const [year,month,date] = day.date.split("-");
    const dayName = weekday[new Date(day.date + "T12:00:00Z").getUTCDay()];
    lines.push("🔹 <b>" + dayName.toUpperCase() + " · " + date + "." + month + "." + year + "</b>");
    if (!day.lessons?.length) lines.push("   · Пар нет");
    for (const [index,lesson] of (day.lessons ?? []).entries()) {
      const time = lesson.startTime ? lesson.startTime + (lesson.endTime ? "–" + lesson.endTime : "") : (lesson.number ? "Пара " + lesson.number : "Время не указано");
      lines.push("   <code>" + escapeHtml(time) + "</code>  <b>· " + (index+1) + " пара</b>");
      lines.push("   " + escapeHtml(lesson.subject || "Предмет не указан"));
      if (lesson.room) lines.push("   <i>Аудитория " + escapeHtml(lesson.room) + "</i>");
      for (const task of lesson.assignments ?? []) lines.push("   ↳ " + escapeHtml(task.title));
      if (index < (day.lessons ?? []).length-1) lines.push("");
    }
    lines.push("");
  }
  return lines.join("\n").slice(0, 3900);
}

function buildScheduleScreen(snapshot, mode = "week") {
  const schedule = snapshot?.schedule ?? [];
  const selected = /^\d{4}-\d{2}-\d{2}$/.test(mode) ? mode : null;
  const weekday = ["Вс","Пн","Вт","Ср","Чт","Пт","Сб"];
  const days = schedule.slice(0, 21);
  const keyboard = [];
  let row = [];
  for (const day of days) {
    const [year,month,date] = day.date.split("-");
    const label = weekday[new Date(day.date + "T12:00:00Z").getUTCDay()] + " " + date + "." + month;
    row.push({ text: (selected === day.date ? "✓ " : "") + label, callback_data: "m|schedule-day|" + day.date });
    if (row.length === 3) { keyboard.push(row); row = []; }
  }
  if (row.length) keyboard.push(row);
  keyboard.push([{text:"📅 Вся неделя",callback_data:"m|schedule-week"},{text:"⌂ Главное меню",callback_data:"m|home"}]);
  return { text: buildScheduleText(snapshot, selected || "week"), reply_markup: { inline_keyboard: keyboard } };
}

function buildTodayText(snapshot) {
  const offset = 5;
  const now = new Date(Date.now() + offset * 60 * 60 * 1000);
  const todayKey = now.getUTCFullYear()+"-"+String(now.getUTCMonth()+1).padStart(2,"0")+"-"+String(now.getUTCDate()).padStart(2,"0");
  const lessons = (snapshot?.schedule ?? []).find(day=>day.date===todayKey)?.lessons ?? [];
  const tasks = (snapshot?.assignments ?? []).filter(item=>item.dueDate===todayKey&&item.mark===null);
  const lines = ["🗓 <b>Мой учебный день</b>","",buildScheduleText(snapshot,"today"),""];
  if (tasks.length) {
    lines.push("📘 <b>Сдать сегодня:</b>");
    for (const task of tasks.slice(0,15)) lines.push("• "+escapeHtml(task.subject)+" — "+escapeHtml(task.title));
  } else lines.push("📘 Заданий со сроком сдачи сегодня нет в сохранённых данных.");
  const recent = (snapshot?.marks ?? []).filter(item=>item.date===todayKey);
  if (recent.length) {
    lines.push("","📝 <b>Оценки за сегодня:</b>");
    for (const mark of recent) lines.push("• "+escapeHtml(mark.subject)+": "+escapeHtml(mark.mark));
  }
  return lines.join("\n").slice(0,3900);
}

function buildHomeworkText(snapshot) {
  const today = new Date(Date.now() + 5 * 60 * 60 * 1000);
  const todayKey = today.getUTCFullYear() + "-" + String(today.getUTCMonth()+1).padStart(2,"0") + "-" + String(today.getUTCDate()).padStart(2,"0");
  const tasks = (snapshot?.assignments ?? []).filter(item => item.dueDate && item.dueDate >= todayKey && item.mark === null).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  if (!tasks.length) {
    if (snapshot?.scheduleError) return "⚠️ Не удалось проверить задания: NetCity не отдал актуальное расписание. Пустой список не означает, что заданий нет.\n\nПричина: " + escapeHtml(snapshot.scheduleError);
    return "📘 В сохранённом расписании нет предстоящих заданий без оценки.";
  }
  const lines = ["◆ <b>ISTIS</b>  <i>· УЧЕБНЫЕ ЗАДАЧИ</i>","━━━━━━━━━━━━━━━━━━",""];
  if (snapshot?.scheduleError) lines.push("⚠️ <i>Показаны сохранённые данные: актуальное расписание пока не обновилось.</i>","");
  lines.push("📘 <b>Предстоящие задания</b>","");
  for (const item of tasks.slice(0,35)) {
    const [y,m,d] = item.dueDate.split("-");
    lines.push("<b>"+d+"."+m+"."+y+"</b> · "+escapeHtml(item.subject));
    lines.push(escapeHtml(item.title));
    if (item.description) lines.push(escapeHtml(item.description.slice(0,250)));
    if (item.teacher) lines.push("Преподаватель: "+escapeHtml(item.teacher));
    if (item.attachments?.length) lines.push("Файлы: "+escapeHtml(item.attachments.join(", ")));
    lines.push("");
  }
  return lines.join("\n").slice(0,3900);
}

function formatAtOffset(timestamp, offset) {
  return new Date(Number(timestamp) + Number(offset) * 60 * 60 * 1000).toISOString().slice(0, 16).replace("T", " ");
}

function miniAppDefaultPreferences() {
  return {
    notifications: { mark: true, dot: true, absence: true, homework: true },
    quietHours: { enabled: false, start: "22:00", end: "07:00", utcOffset: 5 },
    subjects: [],
    extras: { morningSummary: true, eveningSummary: false, nextLesson: true, weakSubjectAlert: true, achievements: true }
  };
}

function uniqueSubjects(snapshot) {
  return [...new Set([...(snapshot?.marks ?? []), ...(snapshot?.dots ?? []), ...(snapshot?.absences ?? [])].map(item => item.subject).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ru"));
}

function buildSettingsScreen(preferences, snapshot) {
  const prefs = { ...miniAppDefaultPreferences(), ...(preferences ?? {}) };
  prefs.notifications = { ...miniAppDefaultPreferences().notifications, ...(preferences?.notifications ?? {}) };
  prefs.quietHours = { ...miniAppDefaultPreferences().quietHours, ...(preferences?.quietHours ?? {}) };
  prefs.extras = { ...miniAppDefaultPreferences().extras, ...(preferences?.extras ?? {}) };
  const labels = [["mark","📝 Оценки"],["dot","• Точки"],["absence","⚠️ Пропуски"],["homework","📘 Напоминания о заданиях"]];
  const keyboard = labels.map(([key,label]) => [{ text: (prefs.notifications[key] ? "✅ " : "❌ ") + label, callback_data: "s|toggle|" + key }]);
  const extraLabels = [["morningSummary","☀️ Утренний отчёт"],["eveningSummary","🌙 Вечерняя сводка"],["nextLesson","🔔 Напоминание о паре"],["weakSubjectAlert","📉 Контроль слабых предметов"],["achievements","🏆 Достижения"]];
  keyboard.push(...extraLabels.map(([key,label])=>[{text:(prefs.extras[key]?"✅ ":"❌ ")+label,callback_data:"s|extra|"+key}]));
  keyboard.push([{ text: (prefs.quietHours.enabled ? "🌙 Тихий режим: ВКЛ" : "🌙 Тихий режим: ВЫКЛ"), callback_data: "s|quiet" }]);
  keyboard.push([{ text: "Часовой пояс: UTC" + (prefs.quietHours.utcOffset >= 0 ? "+" : "") + prefs.quietHours.utcOffset, callback_data: "s|timezone" }]);
  const subjects = uniqueSubjects(snapshot);
  if (subjects.length) {
    keyboard.push([{ text: "📚 Фильтр по предметам (пусто = все)", callback_data: "s|noop" }]);
    subjects.slice(0, 20).forEach((subject,index) => {
      const selected = prefs.subjects?.includes(subject);
      keyboard.push([{ text: (selected ? "✅ " : "▫️ ") + subject.slice(0, 48), callback_data: "s|subject|" + index }]);
    });
    keyboard.push([{ text: "Сбросить фильтр предметов", callback_data: "s|subjects-clear" }]);
  }
  return { text: "◆ <b>ISTIS</b>  <i>· ПЕРСОНАЛЬНЫЕ ПАРАМЕТРЫ</i>\n━━━━━━━━━━━━━━━━━━\n\n⚙️ <b>Настройки уведомлений</b>\n\nВыбери, о каких событиях получать сообщения. Тихий режим переносит уведомления до утра. Фильтр предметов действует только на уведомления, история сохраняется полностью.", reply_markup: { inline_keyboard: keyboard } };
}

async function loadPreferences(stub, userId) {
  const response = await stub.fetch("https://diary-state/preferences?id=" + encodeURIComponent(userId));
  const data = await response.json();
  return data.preferences ?? miniAppDefaultPreferences();
}

async function savePreferences(stub, userId, preferences) {
  await stub.fetch("https://diary-state/preferences?id=" + encodeURIComponent(userId), {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(preferences)
  });
}

async function handleSettingsCallback(callback, env) {
  const userId = String(callback.from?.id ?? "");
  const message = callback.message;
  if (!message?.chat?.id || String(message.chat.id) !== userId || message.chat.type !== "private") return;
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const parts = String(callback.data ?? "").split("|");
  const [prefs, snapshot] = await Promise.all([
    loadPreferences(stub, userId),
    loadJournalSnapshot(env, userId)
  ]);
  if (parts[1] === "toggle" && ["mark","dot","absence","homework"].includes(parts[2])) prefs.notifications[parts[2]] = !prefs.notifications[parts[2]];
  else if (parts[1] === "extra" && ["morningSummary","eveningSummary","nextLesson","weakSubjectAlert","achievements"].includes(parts[2])) prefs.extras[parts[2]] = !prefs.extras[parts[2]];
  else if (parts[1] === "quiet") prefs.quietHours.enabled = !prefs.quietHours.enabled;
  else if (parts[1] === "timezone") prefs.quietHours.utcOffset = prefs.quietHours.utcOffset >= 14 ? -12 : prefs.quietHours.utcOffset + 1;
  else if (parts[1] === "subject") {
    const subject = uniqueSubjects(snapshot)[Number(parts[2])];
    if (subject) prefs.subjects = prefs.subjects.includes(subject) ? prefs.subjects.filter(item => item !== subject) : [...prefs.subjects, subject];
  } else if (parts[1] === "subjects-clear") prefs.subjects = [];
  await savePreferences(stub, userId, prefs);
  const screen = buildSettingsScreen(prefs, snapshot);
  await telegram(env, "editMessageText", { chat_id: message.chat.id, message_id: message.message_id, text: screen.text, parse_mode: "HTML", reply_markup: screen.reply_markup });

}

function formatPortalAverage(row, includeLabel = false) {
  if (!row.portalAverages.length) return "нет данных NetCity";
  return row.portalAverages.map(item => item.value.toFixed(2).replace(".", ",") +
    (includeLabel || row.portalAverages.length > 1 ? " (" + escapeHtml(item.label) + ")" : "")).join(" · ");
}

function buildStatsText(snapshot) {
  const marks = snapshot.marks ?? [], absences = snapshot.absences ?? [], dots = snapshot.dots ?? [];
  const lessonsCount = (snapshot.schedule ?? []).reduce((sum, day) => sum + (day.lessons?.length ?? 0), 0);
  const todayKey = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().slice(0,10);
  const upcomingTasks = (snapshot.assignments ?? []).filter(item => item.dueDate && item.dueDate >= todayKey && item.mark === null).length;
  const rows = buildSnapshotGradeAnalytics(snapshot).subjects;
  const monthly = new Map();
  for (const item of marks) {
    const key = String(item.date ?? "").slice(0,7);
    const value = Number(item.mark);
    if (key.length !== 7 || key[4] !== "-" || !Number.isFinite(Number(key.slice(0, 4))) || !Number.isFinite(Number(key.slice(5, 7))) || !Number.isFinite(value)) continue;
    const valuesForMonth = monthly.get(key) ?? [];
    valuesForMonth.push(value);
    monthly.set(key, valuesForMonth);
  }
  const nowKey = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().slice(0,10);
  const sevenDaysAgo = new Date(Date.now() + 5 * 60 * 60 * 1000 - 7 * 86400000).toISOString().slice(0,10);
  const fourteenDaysAgo = new Date(Date.now() + 5 * 60 * 60 * 1000 - 14 * 86400000).toISOString().slice(0,10);
  const recentValues = marks.filter(item=>item.date>=sevenDaysAgo&&item.date<=nowKey).map(item=>Number(item.mark)).filter(Number.isFinite);
  const previousValues = marks.filter(item=>item.date>=fourteenDaysAgo&&item.date<sevenDaysAgo).map(item=>Number(item.mark)).filter(Number.isFinite);
  const recentAverage = recentValues.length ? recentValues.reduce((a,b)=>a+b,0)/recentValues.length : null;
  const previousAverage = previousValues.length ? previousValues.reduce((a,b)=>a+b,0)/previousValues.length : null;
  const comparison = recentAverage===null ? "недостаточно данных" : previousAverage===null ? "нет данных за предыдущую неделю" : (recentAverage-previousAverage>=0?"+":"")+(recentAverage-previousAverage).toFixed(2)+" к прошлой неделе";
  const lines = ["📊 <b>Успеваемость IstiS</b>","", "Оценок: " + marks.length,"Точек: " + dots.length,"Отметок посещаемости: " + absences.length,"Занятий в расписании (2 недели): " + lessonsCount,"Предстоящих заданий без оценки: " + upcomingTasks,"","<b>Сравнение обычных оценок (без весов и точек):</b>","За 7 дней: "+(recentAverage===null?"нет оценок":recentAverage.toFixed(2))+" ("+recentValues.length+" оценок)","За предыдущие 7 дней: "+(previousAverage===null?"нет оценок":previousAverage.toFixed(2)),"Изменение: <b>"+comparison+"</b>",""];
  if (monthly.size) {
    lines.push("<b>Динамика обычного среднего (без весов):</b>");
    for (const [month, monthValues] of [...monthly.entries()].sort((a,b)=>a[0].localeCompare(b[0])).slice(-6)) {
      const monthAverage = monthValues.reduce((sum,value)=>sum+value,0)/monthValues.length;
      lines.push(month.slice(5) + "  " + "▰".repeat(Math.max(1,Math.round(monthAverage*2))) + " " + monthAverage.toFixed(2));
    }
  }
  lines.push("", "<b>Баллы по предметам из NetCity:</b>");
  for (const row of rows.slice(0,40)) lines.push("• " + escapeHtml(row.subject) + ": <b>" + formatPortalAverage(row, true) + "</b> (" + row.count + " оценок, " + row.dots + " точек)");
  if (rows.length > 40) lines.push("<i>Показаны первые 40 предметов.</i>");
  if (!rows.length) lines.push("Пока нет данных по предметам.");
  lines.push("","<i>Баллы берутся из отчёта NetCity за его учебный период, с настройками колледжа. Просроченные обязательные точки учитываются системой по весу задания. Если NetCity не вернул балл, мы его не угадываем.</i>");
  return lines.join("\n");
}

function csvCell(value) {
  const text = String(value ?? "");
  return '"' + text.replace(/"/g, '""') + '"';
}

async function sendDiaryExport(env, chatId, snapshot) {
  const rows = [["Дата","Тип","Предмет","Значение"]];
  for (const item of snapshot.marks ?? []) rows.push([item.date,"Оценка",item.subject,item.mark]);
  for (const item of snapshot.dots ?? []) rows.push([item.date,"Точка",item.subject,"."]);
  for (const item of snapshot.absences ?? []) rows.push([item.date,"Посещаемость",item.subject,item.type]);
  for (const item of snapshot.assignments ?? []) rows.push([item.dueDate,"Задание",item.subject,item.title + (item.description ? " — " + item.description : "")]);
  for (const day of snapshot.schedule ?? []) for (const lesson of day.lessons ?? []) rows.push([day.date,"Расписание",lesson.subject,(lesson.startTime || "") + " " + (lesson.room || "")]);
  rows.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
  const csv = "\uFEFF" + rows.map(row=>row.map(csvCell).join(";")).join("\r\n");
  const form = new FormData();
  form.set("chat_id", String(chatId));
  form.set("caption", "Экспорт дневника IstiS — CSV для Excel");
  form.set("document", new File([csv], "istis-diary.csv", { type: "text/csv;charset=utf-8" }));
  const response = await fetch(TELEGRAM_API + "/bot" + env.TELEGRAM_BOT_TOKEN + "/sendDocument", { method: "POST", body: form });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error("Не удалось отправить экспорт");
}

async function buildAdminScreen(stub, env, actor, page = 0, errorsOnly = false) {
  const response = await stub.fetch("https://diary-state/users");
  const data = await response.json();
  const users = data.users ?? [];
  const connected = users.filter(user=>user.hasCredentials);
  const owner=isOwner(env,actor);
  const protectedIds=new Set([String(env.TELEGRAM_USER_ID)]);
  {
    const res=await stub.fetch("https://diary-state/team",{method:"POST",body:JSON.stringify({action:"protected",actor})});
    if(!res.ok)throw new Error("Недостаточно прав");
    for(const id of (await res.json()).ids??[])protectedIds.add(id);
  }
  const active = connected.filter(user=>user.active);
  const inactive = connected.filter(user=>!user.active);
  const deleted = users.length - connected.length;
  const weekAgo = Date.now() - 7*24*60*60*1000;
  const recent = connected.filter(user=>Number(user.createdAt)>=weekAgo).length;
  const errors = active.filter(user=>user.lastError).length;
  const checked = active.filter(user=>user.lastSuccessAt).length;
  const stale = active.filter(user => !user.lastSuccessAt || Date.now() - Number(user.lastSuccessAt) > 60 * 60 * 1000).length;
  const filtered = (errorsOnly ? connected.filter(user => user.lastError) : connected).slice().reverse();
  const pages = Math.max(1, Math.ceil(filtered.length / 5));
  page = Math.max(0, Math.min(pages - 1, Math.trunc(Number(page)) || 0));
  const eventsResponse = await stub.fetch("https://diary-state/admin-events");
  const events = (await eventsResponse.json()).events ?? [];
  const eventLabels = { connected: "подключил дневник", connect_failed: "не смог подключить дневник", deleted: "удалил дневник", paused: "мониторинг на паузе", resumed: "мониторинг возобновлён" };
  const lines = ["🛠 <b>Панель администратора IstiS</b>","","Подключённых аккаунтов: <b>"+connected.length+"</b>","Активных: <b>"+active.length+"</b>","На паузе: "+inactive.length,"Удалённых: "+deleted,"Новых за 7 дней: "+recent,"Успешно проверены: "+checked,"С ошибками последней проверки: "+errors,"Без успешной проверки за час: "+stale,"","<b>Последние события:</b>"];
  for (const event of events.slice(-5).reverse()) {
    lines.push("• "+escapeHtml(event.username || event.userId)+" — "+(eventLabels[event.type] || event.type)+" ("+new Date(event.at).toLocaleString("ru-RU")+")");
    if (owner && event.type === "connect_failed" && event.reason) lines.push("   Причина: "+escapeHtml(String(event.reason).slice(0,100)));
  }
  if (!events.length) lines.push("Пока событий нет.");
  lines.push("", "<b>Пользователи (последние проверки):</b>");
  const keyboard = [];
  lines.push("Страница " + (page + 1) + "/" + pages + (errorsOnly ? " · Только ошибки" : ""));
  for (const user of filtered.slice(page * 5, page * 5 + 5)) {
    const status = user.active ? "🟢" : "⏸";
    const detail = user.lastError ? "ошибка" : user.lastSuccessAt ? "проверен" : "ожидает проверки";
    lines.push(status+" "+escapeHtml(user.username || user.userId)+" — "+detail);
    lines.push("   Последняя попытка: "+(user.lastCheckedAt ? new Date(user.lastCheckedAt).toLocaleString("ru-RU") : "ещё не было"));
    lines.push("   Успешная проверка: "+(user.lastSuccessAt ? new Date(user.lastSuccessAt).toLocaleString("ru-RU") : "пока не было"));
    if (owner && user.lastError) lines.push("   ⚠️ Ошибка ("+(user.consecutiveErrors ?? 1)+" подряд): "+escapeHtml(String(user.lastError).slice(0,140)));
    const id=String(user.userId);
    if(owner || !protectedIds.has(id)){
      const row=[{text:(user.active ? "⏸ Пауза " : "▶️ Включить ")+String(user.username || id).slice(0,24),callback_data:"a|toggle|"+id}];
      if(owner && !protectedIds.has(id))row.push({text:"Назначить админом",callback_data:"team|add|"+id});
      keyboard.push(row);
    }
  }
  keyboard.push([{text:"Все",callback_data:"a|page|0|all"},{text:"Ошибки",callback_data:"a|page|0|errors"}]);
  const nav = [];
  if (page > 0) nav.push({text:"←",callback_data:"a|page|"+(page-1)+"|"+(errorsOnly?"errors":"all")});
  if (page+1 < pages) nav.push({text:"→",callback_data:"a|page|"+(page+1)+"|"+(errorsOnly?"errors":"all")});
  if(nav.length) keyboard.push(nav);
  keyboard.push([{ text: "📨 Обращения пользователей", callback_data: "t|list" }]);
  if(owner)keyboard.push([{text:"👑 Администраторы",callback_data:"team|list|0"}]);
  keyboard.push([{text:owner?"⚙️ Онлайн, ошибки и рассылки":"📊 Статистика и ошибки",web_app:{url:MINI_APP_URL+"?open=admin"}}]);
  keyboard.push([{ text: "🔄 Обновить статистику", callback_data: "a|refresh" }]);
  return { text: lines.join("\n"), reply_markup: { inline_keyboard: keyboard } };
}

async function handleAdminCallback(callback, env) {
  const userId = String(callback.from?.id ?? "");
  const role=await access(env,userId);
  if (!role.admin) {
    await callbackFeedback(env, callback, "Недостаточно прав.");
    return;
  }
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const parts = String(callback.data ?? "").split("|");
  if (parts[1] === "toggle" && parts[2]) {
    const usersResponse = await stub.fetch("https://diary-state/users");
    const users = (await usersResponse.json()).users ?? [];
    const target = users.find(user=>String(user.userId)===String(parts[2]));
    if (target) {
      const updated=await stub.fetch("https://diary-state/user-monitoring",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({actor:userId,userId:target.userId,active:!target.active})});
      if(!updated.ok){ await callbackFeedback(env, callback, "Нет доступа к изменению этого пользователя или изменение не сохранено."); return; }
    }
  }
  const screen = await buildAdminScreen(stub, env, userId, parts[1] === "page" ? parts[2] : 0, parts[3] === "errors");
  await telegram(env, "editMessageText", { chat_id: callback.message.chat.id, message_id: callback.message.message_id, text: screen.text, parse_mode:"HTML", reply_markup:screen.reply_markup });

}

async function handleBroadcastCallback(callback, env) {
  const userId = String(callback.from?.id ?? "");
  if (!isOwner(env,userId)) {
    await callbackFeedback(env, callback, "Недостаточно прав.");
    return;
  }
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const [,action,id]=String(callback.data||"").split("|");
  if(!["confirm","cancel"].includes(action) || String(callback.message?.chat?.id)!==userId)return;
  const response=await stub.fetch("https://diary-state/broadcast-pending?id="+encodeURIComponent(id||""),{method:"DELETE"});
  const pending=(await response.json()).message;
  if(!pending || action==="cancel"){
    await telegram(env,"editMessageText",{chat_id:userId,message_id:callback.message.message_id,text:pending?"Рассылка отменена.":"Подтверждение устарело или уже использовано. Повторной отправки нет."});
    return;
  }
  const usersResponse = await stub.fetch("https://diary-state/users");
  const users = (await usersResponse.json()).users ?? [];
  const recipients = users.filter(user => user.active && user.hasCredentials);
  let sent = 0, failed = 0;
  const broadcastPayload = {
    text: "📢 Объявление IstiS\n\n" + pending.message
  };
  if (pending.button?.text && pending.button?.url) {
    broadcastPayload.reply_markup = {
      inline_keyboard: [[{ text: pending.button.text, url: pending.button.url }]]
    };
  }
  for (const user of recipients) {
    try { await telegram(env, "sendMessage", { chat_id: user.chatId, ...broadcastPayload }); sent++; }
    catch { failed++; }
  }
  await telegram(env, "editMessageText", { chat_id: callback.message.chat.id, message_id: callback.message.message_id, text: "Рассылка завершена.\nОтправлено: " + sent + "\nОшибок: " + failed });
}



async function handleReminderCallback(callback, env) {
  const userId = String(callback.from?.id ?? "");
  if (!callback.message?.chat?.id || String(callback.message.chat.id) !== userId || callback.message.chat.type !== "private") return;
  const parts = String(callback.data ?? "").split("|");
  if (parts[1] === "delete" && parts[2]) {
    const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
    await stub.fetch("https://diary-state/reminders?userId=" + encodeURIComponent(userId) + "&reminderId=" + encodeURIComponent(parts[2]), { method:"DELETE" });
  }
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const response = await stub.fetch("https://diary-state/reminders?userId=" + encodeURIComponent(userId));
  const reminders = (await response.json()).reminders ?? [];
  const prefs = await loadPreferences(stub, userId);
  const offset = Math.max(-12, Math.min(14, Number(prefs.quietHours?.utcOffset ?? 5)));
  const text = reminders.length ? "⏰ <b>Твои напоминания</b>\n\n" + reminders.map(item=>formatAtOffset(item.dueAt,offset)+" — "+escapeHtml(item.text)).join("\n") : "Активных напоминаний нет.";
  const keyboard = reminders.map(item=>[{text:"Удалить: "+item.text.slice(0,28),callback_data:"r|delete|"+item.id}]);
  keyboard.push([{text:"⌂ Главное меню",callback_data:"m|home"}]);
  await telegram(env,"editMessageText",{chat_id:callback.message.chat.id,message_id:callback.message.message_id,text,parse_mode:"HTML",reply_markup:{inline_keyboard:keyboard}});

}

async function supportRequest(stub, method, body = {}, query = "") {
  return stub.fetch("https://diary-state/support" + query, {
    method,
    ...(method === "POST" ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {})
  });
}

async function notifyAdminAboutTicket(env, ticket, isNew = false) {
  if (!env.TELEGRAM_USER_ID) return;
  const last = ticket.messages[ticket.messages.length - 1];
  const text = (isNew ? "📩 <b>Новое обращение</b>" : "💬 <b>Новое сообщение</b>") +
    "\n\n<b>Тикет:</b> #" + ticket.id +
    "\n<b>Пользователь:</b> " + escapeHtml(ticket.username || "Пользователь") +
    "\n<b>Telegram ID:</b> <code>" + escapeHtml(ticket.userId) + "</code>\n\n" +
    "<b>Текст:</b>\n" + escapeHtml(last?.text || "").slice(0, 3000);
  await telegram(env, "sendMessage", { chat_id: env.TELEGRAM_USER_ID, text, parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[
      { text: "↩️ Ответить", callback_data: "t|reply|" + ticket.id },
      { text: "🔒 Закрыть", callback_data: "t|close|" + ticket.id }
    ]] } });
}

async function buildSupportTicketsScreen(stub) {
  const response = await supportRequest(stub, "GET");
  const tickets = (await response.json()).tickets ?? [];
  const open = tickets.filter(ticket => ticket.status === "open").sort((a,b)=>b.id-a.id);
  const lines = ["◆ <b>ISTIS</b>  <i>· ЦЕНТР ОБРАЩЕНИЙ</i>", "━━━━━━━━━━━━━━━━━━", "", "📨 <b>Обращения пользователей</b>", "", "Открытых тикетов: <b>" + open.length + "</b>"];
  const keyboard = [];
  for (const ticket of open.slice(0, 20)) {
    lines.push("• #" + ticket.id + " — " + escapeHtml(ticket.username || ticket.userId) + " · сообщений: " + ticket.messages.length);
    keyboard.push([{ text: "#" + ticket.id + " · " + String(ticket.username || ticket.userId).slice(0, 28), callback_data: "t|open|" + ticket.id }]);
  }
  if (!open.length) lines.push("Открытых обращений пока нет.");
  keyboard.push([{ text: "🔄 Обновить", callback_data: "t|list" }]);
  return { text: lines.join("\n"), reply_markup: { inline_keyboard: keyboard } };
}

async function handleSupportCallback(callback, env) {
  const actor=String(callback.from?.id??"");
  if (!(await access(env,actor)).admin) {
    await callbackFeedback(env, callback, "Недостаточно прав."); return;
  }
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const [, action, rawId] = String(callback.data ?? "").split("|");
  if (action === "list") {
    const screen = await buildSupportTicketsScreen(stub);
    await telegram(env, "editMessageText", { chat_id: callback.message.chat.id, message_id: callback.message.message_id, text: screen.text, parse_mode: "HTML", reply_markup: screen.reply_markup });
  } else {
    const response = await supportRequest(stub, "GET", {}, "?ticketId=" + encodeURIComponent(rawId));
    const ticket = (await response.json()).ticket;
    if (!ticket) { await callbackFeedback(env, callback, "Тикет не найден."); return; }
    if (action === "reply") {
      if(!(await supportRequest(stub, "POST", { action: "setAdminReply", actor, ticketId: ticket.id })).ok){ await callbackFeedback(env, callback, "Не удалось открыть ответ на тикет."); return; }
      await telegram(env, "editMessageText", { chat_id: callback.message.chat.id, message_id: callback.message.message_id,
        text: "↩️ Ответ на тикет <b>#" + ticket.id + "</b>\n\nОтправь следующим сообщением текст ответа пользователю. Отмена — /cancel.", parse_mode: "HTML" });
    } else if (action === "close") {
      if(!(await supportRequest(stub, "POST", { action: "close", actor, ticketId: ticket.id })).ok){ await callbackFeedback(env, callback, "Не удалось закрыть тикет."); return; }
      await telegram(env, "sendMessage", { chat_id: ticket.chatId, text: "🔒 Обращение #" + ticket.id + " закрыто администратором. Если понадобится помощь, снова напиши /admin." });
      await telegram(env, "editMessageText", { chat_id: callback.message.chat.id, message_id: callback.message.message_id, text: "🔒 Тикет #" + ticket.id + " закрыт." });
    } else if (action === "open") {
      const lines = ["📨 <b>Тикет #" + ticket.id + "</b>", "Статус: " + (ticket.status === "open" ? "🟢 открыт" : "🔒 закрыт"),
        "Пользователь: " + escapeHtml(ticket.username || ticket.userId), "Telegram ID: <code>" + escapeHtml(ticket.userId) + "</code>", ""];
      for (const item of ticket.messages.slice(-12)) lines.push((item.from === "admin" ? "👨‍💻 Администратор" : "👤 Пользователь") + " · " + new Date(item.at).toLocaleString("ru-RU"), escapeHtml(item.text), "");
      const buttons = ticket.status === "open" ? [[{ text: "↩️ Ответить", callback_data: "t|reply|" + ticket.id }, { text: "🔒 Закрыть", callback_data: "t|close|" + ticket.id }]] : [];
      buttons.push([{ text: "← К обращениям", callback_data: "t|list" }]);
      await telegram(env, "editMessageText", { chat_id: callback.message.chat.id, message_id: callback.message.message_id, text: lines.join("\n").slice(0, 3900), parse_mode: "HTML", reply_markup: { inline_keyboard: buttons } });
    }
  }

}

async function answerWithAI(env, userId, chatId, prompt) {
  if (!env.AI?.run) {
    await telegram(env, "sendMessage", { chat_id: chatId, text: "ИИ пока не подключён к Worker. Проверь привязку Workers AI в Cloudflare." });
    return;
  }
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const historyResponse = await stub.fetch("https://diary-state/ai-history?userId=" + encodeURIComponent(userId));
  const historyData = historyResponse.ok ? await historyResponse.json() : { messages: [] };
  const history = Array.isArray(historyData.messages) ? historyData.messages.slice(-10) : [];
  const snapshot = await loadJournalSnapshot(env, userId);
  const compact = snapshot ? {
    analytics: buildSnapshotGradeAnalytics(snapshot),
    today: chelyabinskDateKey(),
    marks: (snapshot.marks ?? []).slice(-60).map(x => ({ date:x.date, subject:x.subject, mark:x.mark, type:x.type })),
    dots: (snapshot.dots ?? []).slice(-30).map(x => ({ date:x.date, subject:x.subject, value:x.value, title:x.title })),
    absences: (snapshot.absences ?? []).slice(-30).map(x => ({ date:x.date, subject:x.subject, value:x.value, reason:x.reason })),
    assignments: (snapshot.assignments ?? []).slice(-30).map(x => ({ dueDate:x.dueDate, subject:x.subject, title:x.title, mark:x.mark })),
    schedule: (snapshot.schedule ?? []).slice(0,14).map(day => ({ date:day.date, lessons:(day.lessons ?? []).map(x => ({ subject:x.subject, startTime:x.startTime, endTime:x.endTime, room:x.room })) }))
  } : null;
  const system = "Ты — ИИ-помощник Telegram-бота IstiS. Отвечай по-русски, естественно, прямо и по существу. Сначала дай ответ именно на заданный вопрос, не уходи в сторону. По умолчанию отвечай кратко: обычно 1–4 предложения; раскрывай подробности, только если пользователь просит объяснить подробнее, привести примеры или составить конспект. Не начинай ответ с общих вступлений. Не добавляй шаблонные заключения, рекламу своих возможностей, фразы вроде «эта тема наверняка встретится на занятиях», «если будут вопросы — спрашивай» и навязчивые предложения продолжить разговор. Не используй эмодзи без необходимости. Не повторяй вопрос пользователя. Если вопрос неоднозначный, уточни только необходимое. Помогай с учёбой и обычными вопросами. Если вопрос касается оценок, точек, пропусков, расписания или заданий, используй только переданные данные дневника. Для баллов NetCity используй только analytics.subjects[].portalAverages, с отдельными периодами и указанным видом (weighted — явно средневзвешенный, configured — настроенный в NetCity, arithmetic — обычный). analytics.average и ordinaryAverage — обычный средний по полученным оценкам, без весов и точек; не подменяй им балл NetCity. Просроченные обязательные точки учитываются по весу задания и минимальной оценке колледжа; не выдумывай веса, сроки или минимальную оценку. Не придумывай отсутствующие записи и прямо говори, если данных нет или они могут быть устаревшими. Не утверждай, что выполнил действия в NetCity или изменил дневник. Не проси пароли, токены и другие секреты. Форматируй ответ обычным текстом Telegram, без Markdown-таблиц. Данные дневника (JSON): " + JSON.stringify(compact);
  try {
    await telegram(env, "sendChatAction", { chat_id: chatId, action: "typing" });
    const result = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
      messages: [{ role: "system", content: system }, ...history, { role: "user", content: prompt.slice(0, 3500) }],
      max_tokens: 700,
      temperature: 0.3
    });
    const answer = String(result?.response ?? result?.choices?.[0]?.message?.content ?? "").trim();
    if (!answer) throw new Error("ИИ вернул пустой ответ");
    const updated = [...history, { role: "user", content: prompt.slice(0, 3500) }, { role: "assistant", content: answer }].slice(-12);
    await stub.fetch("https://diary-state/ai-history?userId=" + encodeURIComponent(userId), {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: updated })
    });
    await telegram(env, "sendMessage", { chat_id: chatId, text: answer.slice(0, 3900), reply_markup: { inline_keyboard: [[{ text: "🧹 Очистить диалог", callback_data: "m|ai-reset" }, { text: "⌂ Меню", callback_data: "m|home" }]] } });
  } catch (error) {
    console.error("IstiS AI error:", error?.message ?? "unknown error");
    await telegram(env, "sendMessage", { chat_id: chatId, text: "⚠️ Сейчас ИИ не смог ответить. Попробуй ещё раз чуть позже.\n\nТехническая причина: " + String(error?.message ?? "ошибка модели").slice(0, 220) });
  }
}

async function showAIIntro(env, userId, chatId) {
  const response = await env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"))
    .fetch("https://diary-state/ai-history?userId=" + encodeURIComponent(userId));
  const count = response.ok ? ((await response.json()).messages ?? []).length : 0;
  await telegram(env, "sendMessage", {
    chat_id: chatId,
    text: "🧠 ISTIS · ИИ-ПОМОЩНИК\n━━━━━━━━━━━━━━━━━━\n\nМожешь просто написать вопрос следующим сообщением — я отвечу прямо здесь.\n\nПомогаю разбирать оценки и успеваемость, объяснять учебные темы, готовиться к зачётам, планировать задания и отвечать на обычные вопросы. Для вопросов о дневнике использую сохранённые данные NetCity и не выдумываю записи.\n\nКонтекст диалога сохранён: " + count + " сообщений.\nОчистить его: /ai_reset",
    reply_markup: { inline_keyboard: [[{ text: "🧹 Очистить диалог", callback_data: "m|ai-reset" }, { text: "⌂ Главное меню", callback_data: "m|home" }]] }
  });
}

async function handleTelegramUpdate(request, env, ctx) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.WEBHOOK_SECRET || !env.DIARY_STATE) {
    return new Response("Bot is not configured", { status: 503 });
  }
  if (request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET) {
    return new Response("Unauthorized", { status: 401 });
  }

  let update;
  try { update = await request.json(); } catch { return new Response("Bad request", { status: 400 }); }
  if (update.callback_query) {
    const callback = update.callback_query;
    const callbackData = String(callback.data ?? "");
    const actor=String(callback.from?.id??"");
    if (!callback.id) return new Response("OK");
    const privateChat = actor && String(callback.message?.chat?.id) === actor && callback.message?.chat?.type === "private";
    if (!privateChat || (/^(team|b)\|/.test(callbackData) && !isOwner(env, actor))) {
      await acknowledgeCallback(env, callback, privateChat ? "Недостаточно прав." : "Открой бот в личном чате.");
      return new Response("OK");
    }
    // Acknowledge once, before storage or NetCity. Expired deliveries must not
    // replay actions such as toggles, mail sends, or role changes.
    if (await acknowledgeCallback(env, callback) === "expired") return new Response("OK");
    const run = async () => {
      try {
        if (callbackData.startsWith("team|")){
          const [,op,value]=callbackData.split("|");
          if(["confirm","cancel","list","remove","add"].includes(op)){
            const screen=await teamScreen(env,actor,telegram,op,value,value);
            const {change,...message}=screen;
            try {
              await telegram(env,"editMessageText",{chat_id:actor,message_id:callback.message.message_id,...message});
            } finally {
              if(change)await syncAdminMenu(env,change).catch(()=>console.warn("Could not sync admin menu"));
            }
          }
        }
        else if (callbackData.startsWith("g|")) await handleGroupCallback(callback, env);
        else if (callbackData.startsWith("e|")) await handleMailCallback(callback, env);
        else if (callbackData.startsWith("s|")) await handleSettingsCallback(callback, env);
        else if (callbackData.startsWith("a|")) await handleAdminCallback(callback, env);
        else if (callbackData.startsWith("r|")) await handleReminderCallback(callback, env);
        else if (callbackData.startsWith("b|")) await handleBroadcastCallback(callback, env);
        else if (callbackData.startsWith("t|")) await handleSupportCallback(callback, env);
        else if (callbackData.startsWith("m|")) await handleMenuCallback(callback, env, ctx);
        else if (callbackData.startsWith("j|")) await handleJournalCallback(callback, env);
        else await callbackFeedback(env, callback, "Эта кнопка устарела. Открой /start.");
      } catch (error) {
        console.error("Callback failed:", callbackData.split("|")[0], error?.name ?? "Error");
        await callbackFeedback(env, callback, "Не удалось выполнить действие. Проверь результат и попробуй снова.");
      }
    };
    // Read-only navigation may finish after the webhook response. Keep
    // state-changing actions and large mail/broadcast operations in-request.
    const readOnly = /^(j\||g\|page(?:\||$)|a\|(page|refresh)(?:\||$)|t\|(list|open)(?:\||$)|m\|(home|today|tomorrow|schedule(?:-week|-day)?|homework|group|ai|ai-start|journal|stats|settings|plan|reminders|remind|admin|tickets)(?:\||$))/.test(callbackData);
    if (readOnly && typeof ctx?.waitUntil === "function") ctx.waitUntil(run());
    else await run();
    return new Response("OK");
  }
  const message = update.message;
  if (!message?.chat?.id || !message?.text || message.chat.type !== "private") return new Response("OK");

  const userId = String(message.from?.id ?? message.chat.id);
  const chatId = String(message.chat.id);
  const username = message.from?.username ? "@" + message.from.username : (message.from?.first_name || "Пользователь");
  if(chatId!==userId || !message.from?.id)return new Response("OK");
  const {admin:isAdmin,owner}=await access(env,userId);
  const command = message.text.trim().split(/\s+/)[0].split("@")[0].toLowerCase();
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const plainText = !message.text.trim().startsWith("/");

  if (plainText) {
    const pendingMailResponse = await stub.fetch("https://diary-state/mail-draft?userId=" + encodeURIComponent(userId));
    const pendingMail = (await pendingMailResponse.json()).draft;
    if (pendingMail) {
      if (pendingMail.step === "subject") {
        pendingMail.subject = message.text.trim().slice(0, 200);
        pendingMail.step = "body";
        await getMailDraftState(stub, userId, "PUT", pendingMail);
        await telegram(env, "sendMessage", { chat_id: chatId, text: "Тема сохранена: " + pendingMail.subject + "\n\nТеперь отправь текст письма." });
        return new Response("OK");
      }
      if (pendingMail.step === "body") {
        pendingMail.text = message.text.trim().slice(0, 12000);
        pendingMail.step = "confirm";
        await getMailDraftState(stub, userId, "PUT", pendingMail);
        await telegram(env, "sendMessage", {
          chat_id: chatId,
          text: "ПРОВЕРЬ ПИСЬМО ПЕРЕД ОТПРАВКОЙ\n\nКому: " + pendingMail.recipientName + "\nТема: " + pendingMail.subject + "\n\n" + pendingMail.text.slice(0, 2800) + "\n\nОтправить сообщение в Сетевой город?",
          reply_markup: { inline_keyboard: [[{ text: "✓ Отправить", callback_data: "e|confirm" }, { text: "Отмена", callback_data: "e|cancel" }]] }
        });
        return new Response("OK");
      }
      if (pendingMail.step === "confirm") {
        await telegram(env, "sendMessage", { chat_id: chatId, text: "Письмо уже ожидает подтверждения. Нажми кнопку «Отправить» или «Отмена»." });
        return new Response("OK");
      }
    }
  }

  if (isAdmin && plainText) {
    const pending = await supportRequest(stub, "GET", {}, "?adminReply="+encodeURIComponent(userId));
    const ticketId = (await pending.json()).adminReplyTicketId;
    if (ticketId) {
      const ticketResult = await supportRequest(stub, "GET", {}, "?ticketId=" + encodeURIComponent(ticketId));
      const ticket = (await ticketResult.json()).ticket;
      await supportRequest(stub, "POST", { action: "clearAdminReply", actor:userId });
      if (ticket?.status === "open") {
        const appended=await supportRequest(stub,"POST",{action:"append",ticketId,from:"admin",actor:userId,text:message.text.trim()});
        if(!appended.ok)return new Response("OK");
        await telegram(env, "sendMessage", { chat_id: ticket.chatId, text: "👨‍💻 Ответ администратора · тикет #" + ticket.id + "\n\n" + message.text.trim().slice(0, 3500) });
        await telegram(env, "sendMessage", { chat_id: chatId, text: "✅ Ответ отправлен по тикету #" + ticket.id + "." });
      } else await telegram(env, "sendMessage", { chat_id: chatId, text: "Тикет закрыт или не найден. Открой /tickets." });
      return new Response("OK");
    }
  }
  if (!isAdmin && plainText) {
    const modeResult = await supportRequest(stub, "GET", {}, "?userMode=" + encodeURIComponent(userId));
    const waiting = (await modeResult.json()).waitingForMessage;
    const activeResult = await supportRequest(stub, "GET", {}, "?userId=" + encodeURIComponent(userId));
    const activeTicket = (await activeResult.json()).ticket;
    if (waiting || activeTicket) {
      const resultResponse = await supportRequest(stub, "POST", waiting
        ? { action: "create", userId, chatId, username, text: message.text.trim() }
        : { action: "append", ticketId: activeTicket.id, from: "user", text: message.text.trim() });
      const result = await resultResponse.json();
      if (result.ticket) {
        await supportRequest(stub, "POST", { action: "setUserMode", userId, waiting: false });
        await notifyAdminAboutTicket(env, result.ticket, Boolean(result.created));
        await telegram(env, "sendMessage", { chat_id: chatId, text: (result.created ? "✅ Обращение создано." : "📨 Сообщение добавлено в обращение.") +
          "\nНомер тикета: #" + result.ticket.id + "\nАдминистратор ответит сюда. Продолжай переписку обычными сообщениями. Для завершения используй /close." });
      }
      return new Response("OK");
    }
  }
  if (plainText) {
    await answerWithAI(env, userId, chatId, message.text.trim());
    return new Response("OK");
  }
  let reply = "";
  let replyMarkup = null;
  let parseMode = null;

  try {
    switch (command) {
      case "/myid": {
        reply="Твой Telegram ID\n<code>"+userId+"</code>";
        parseMode="HTML";
        break;
      }
      case "/admins":
      case "/addadmin":
      case "/deladmin": {
        const op=command==="/admins"?"list":command==="/addadmin"?"add":"remove";
        const screen=await teamScreen(env,userId,telegram,op,message.text.trim().split(/\s+/).slice(1).join(" "));
        reply=screen.text;replyMarkup=screen.reply_markup;
        break;
      }
      case "/invite": {
        const card=await miniAppStateRequest(env,"/growth","POST",{id:userId,action:"invite"});
        reply="Приглашено друзей · "+card.count+"\n\nТвоя ссылка\n"+card.link+"\n\nУчитывается первый запуск бота новым участником по этой ссылке. Подключать дневник не нужно.";
        replyMarkup={inline_keyboard:[[{text:"Отправить другу",url:shareUrl(card.link)}],[{text:"Мой QR-код и истории",web_app:{url:MINI_APP_URL+"?open=invite"}}]]};
        break;
      }
      case "/start": {
        const arg=message.text.trim().split(/\s+/)[1]||"";
        const code=/^r_[a-f0-9]{24}$/.test(arg)?arg.slice(2):"";
        await miniAppStateRequest(env,"/growth","POST",{id:userId,action:"start",code}).catch(()=>console.warn("Start counter unavailable"));
        if(ctx?.waitUntil)ctx.waitUntil(configureBotProfile(env,chatId));else await configureBotProfile(env,chatId);
        const account=await miniAppStateRequest(env,"/user?id="+encodeURIComponent(userId));
        const connected=!!account.user?.encryptedCredentials;
        reply="✦ ISTIS · Учебный помощник\n\nРасписание ИСТиС доступно без входа. Выбери группу, чтобы узнать время пар, аудитории и изменения в расписании.\n\n"+
          (connected?"Твой дневник уже подключён. Открой приложение, чтобы посмотреть оценки и задания.":"Если хочешь получать оценки, уведомления и почту, подключи NetCity через /connect.")+
          "\n\nНезависимый студенческий проект · /help";
        replyMarkup={inline_keyboard:[
          [{text:"📅 Расписание без входа",web_app:{url:SITE+"/join#schedule"}}],
          [{text:"👥 Выбрать мою группу",callback_data:"m|group"}],
          [{text:"Открыть ISTIS",web_app:{url:MINI_APP_URL}}],
          ...(!connected?[[{text:"Подключить дневник",url:BOT+"?start=connect"}]]:[]),
          [{text:"Пригласить друзей",web_app:{url:MINI_APP_URL+"?open=invite"}},{text:"Канал",url:"https://t.me/ISTISUpdates"}]
        ]};
        if(arg!=="connect")break;
      }
      // A private connection link is only issued on an explicit request.
      case "/connect": {
        replyMarkup={inline_keyboard:[[{text:"Открыть ISTIS",web_app:{url:MINI_APP_URL}}]]};
        const code = base64Url(crypto.getRandomValues(new Uint8Array(18)));
        const saved = await stub.fetch("https://diary-state/connect/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            user: { userId, chatId, username },
            expiresAt: Date.now() + 15 * 60 * 1000
          })
        });
        if (!saved.ok) throw new Error("Не удалось создать ссылку подключения");
        reply="Подключение NetCity\n\nhttps://istis-diary-monitor.demoonaqw.workers.dev/connect?code="+code+
          "\n\nСсылка действует 15 минут. Не пересылай её. Вводи данные только на странице подключения. Бот хранит учётные данные в зашифрованном виде и использует их для проверки дневника. Отключение и удаление дневника — /delete.";
        break;
      }
      case "/ai": { await showAIIntro(env, userId, chatId); return new Response("OK"); }
      case "/ai_reset": { await stub.fetch("https://diary-state/ai-history?userId=" + encodeURIComponent(userId), { method: "DELETE" }); reply = "🧹 История диалога с ИИ очищена."; break; }
      case "/contact":
        reply = "Для обращения в поддержку используй /admin — бот создаст тикет и передаст сообщение администратору.\nТакже можно написать напрямую: @kodirovchhik";
        break;
      case "/menu": {
        const snapshot = await loadJournalSnapshot(env, userId);
        const screen = await buildMainMenuScreen(snapshot, isAdmin,env);
        reply = screen.text; replyMarkup = screen.reply_markup; parseMode = "HTML";
        break;
      }
      case "/plan": {
        const snapshot = await loadJournalSnapshot(env, userId);
        const screen = await buildPlannerScreen(env, userId, snapshot);
        reply = screen.text; replyMarkup = screen.reply_markup; parseMode = "HTML";
        break;
      }
      case "/admin": {
        if (isAdmin) {
          const screen = await buildAdminScreen(stub,env,userId);
          reply = screen.text; replyMarkup = screen.reply_markup; parseMode = "HTML";
        } else {
          await supportRequest(stub, "POST", { action: "setUserMode", userId, waiting: true });
          const activeResult = await supportRequest(stub, "GET", {}, "?userId=" + encodeURIComponent(userId));
          const activeTicket = (await activeResult.json()).ticket;
          reply = activeTicket
            ? "📨 У тебя открыт тикет #" + activeTicket.id + ". Напиши сообщение — я передам его администратору."
            : "✦ IstiS | ПОДДЕРЖКА\n\nНапиши следующим сообщением, с чем нужна помощь. Я создам тикет с уникальным номером и передам его администратору. Ответ придёт сюда.";
        }
        break;
      }
      case "/close": {
        if (isAdmin) { reply = "Закрывай обращения кнопкой в карточке тикета."; break; }
        const activeResult = await supportRequest(stub, "GET", {}, "?userId=" + encodeURIComponent(userId));
        const activeTicket = (await activeResult.json()).ticket;
        if (!activeTicket) reply = "У тебя нет открытого обращения.";
        else {
          await supportRequest(stub, "POST", { action: "close", ticketId: activeTicket.id });
          if (env.TELEGRAM_USER_ID) await telegram(env, "sendMessage", { chat_id: env.TELEGRAM_USER_ID, text: "🔒 Пользователь закрыл тикет #" + activeTicket.id + "\n" + (activeTicket.username || activeTicket.userId) });
          reply = "🔒 Тикет #" + activeTicket.id + " закрыт. Чтобы обратиться снова, напиши /admin.";
        }
        break;
      }
      case "/tickets": {
        if (!isAdmin) { reply = "Команда доступна только администратору."; break; }
        const screen = await buildSupportTicketsScreen(stub);
        reply = screen.text; replyMarkup = screen.reply_markup; parseMode = "HTML";
        break;
      }
      case "/help":
        reply = "✦ IstiS | СПРАВОЧНЫЙ ЦЕНТР\n\n" +
          "МОЙ ДНЕВНИК\n/start — открыть ISTIS\n/menu — главный экран с кнопками\n/plan — учебный планировщик\n/status — состояние мониторинга\n/today — мой учебный день\n/journal — история оценок, точек и пропусков\n/schedule — расписание моей группы (today/tomorrow)\n/group — выбрать учебную группу\n/homework — домашние задания\n/mail — почта Сетевого города\n/cancel — отменить создание письма\n\n" +
          "АНАЛИТИКА И УПРАВЛЕНИЕ\n/stats — средний балл и посещаемость\n/export — экспорт истории в CSV\n/settings — параметры уведомлений и тихие часы\n\n" +
          "НАПОМИНАНИЯ\n/remind — создать напоминание\n/reminders — список напоминаний\n\n" +
          "АККАУНТ\n/delete — отключить дневник и удалить сохранённые данные\n/help — показать эту справку\n\n" +
          "Мониторинг проверяет изменения автоматически. Уведомления отправляются только владельцу подключённого дневника.\n\n📢 Новости и новые версии: https://t.me/ISTISUpdates\n\n" +
          "ВОПРОСЫ И ПОДДЕРЖКА\n/admin — создать тикет и написать администратору\n/close — закрыть своё обращение\n/contact — контакты поддержки\nTelegram: @kodirovchhik";
        if (isAdmin) reply += "\n/admin — панель администратора\n/tickets — обращения пользователей";
        if(owner)reply+="\n/admins — администраторы\n/broadcast — объявление всем активным пользователям";
        break;
      case "/mail": {
        const screen = await buildMailFolderScreen(env, userId, "Inbox", 1);
        reply = screen.text; replyMarkup = screen.reply_markup; parseMode = "HTML";
        break;
      }
      case "/cancel": {
        await stub.fetch("https://diary-state/mail-draft?userId=" + encodeURIComponent(userId), { method: "DELETE" });
        if(isAdmin)await supportRequest(stub,"POST",{action:"clearAdminReply",actor:userId});
        reply=isAdmin?"Отменены ожидание ответа на тикет и черновик письма.":"Черновик письма отменён.";
        break;
      }
      case "/journal": {
        const snapshot = await loadJournalSnapshot(env, userId);
        if (!snapshot) {
          reply = "📚 История дневника пока недоступна. Сначала подключи дневник командой /connect. После первой проверки появятся доступные даты.";
        } else {
          const screen = buildJournalScreen(snapshot, "dates", 0, "all");
          reply = screen.text;
          replyMarkup = screen.reply_markup;
          parseMode = "HTML";
        }
        break;
      }
      case "/settings": {
        const preferencesResult = await stub.fetch("https://diary-state/preferences?id=" + encodeURIComponent(userId));
        const preferencesData = await preferencesResult.json();
        const snapshot = await loadJournalSnapshot(env, userId);
        const settingsScreen = buildSettingsScreen(preferencesData.preferences ?? miniAppDefaultPreferences(), snapshot);
        reply = settingsScreen.text;
        replyMarkup = settingsScreen.reply_markup;
        parseMode = "HTML";
        break;
      }
      case "/stats": {
        const snapshot = await loadJournalSnapshot(env, userId);
        reply = snapshot ? buildStatsText(snapshot) : "Сначала подключи дневник командой /connect. После первой проверки появится статистика.";
        parseMode = "HTML";
        break;
      }
      case "/export": {
        const snapshot = await loadJournalSnapshot(env, userId);
        if (!snapshot) reply = "Сначала подключи дневник командой /connect.";
        else {
          await sendDiaryExport(env, chatId, snapshot);
          reply = "📄 Отправил файл CSV. Его можно открыть в Excel или Numbers.";
        }
        break;
      }
      case "/remind": {
        const match = message.text.trim().match(/^\/remind(?:@\w+)?\s+(\d{2}\.\d{2}\.\d{4})\s+(\d{2}:\d{2})\s+(.+)$/i);
        if (!match) {
          reply = "Формат: /remind ДД.ММ.ГГГГ ЧЧ:ММ текст\nПример: /remind 10.12.2026 09:00 Контрольная по истории\nВремя задаётся по Челябинску (UTC+5).";
          break;
        }
        const [, dateText, timeText, reminderText] = match;
        const [day, month, year] = dateText.split(".").map(Number);
        const [hour, minute] = timeText.split(":").map(Number);
        const prefs = await loadPreferences(stub, userId);
        const offset = Math.max(-12, Math.min(14, Number(prefs.quietHours?.utcOffset ?? 5)));
        const checkDate = new Date(Date.UTC(year, month - 1, day));
        const validDate = checkDate.getUTCFullYear() === year && checkDate.getUTCMonth() === month - 1 && checkDate.getUTCDate() === day;
        const dueAt = Date.UTC(year, month - 1, day, hour - offset, minute);
        if (!validDate || hour < 0 || hour > 23 || minute < 0 || minute > 59 || !Number.isFinite(dueAt) || dueAt <= Date.now()) {
          reply = "Проверь дату и время. Напоминание должно быть в будущем.";
          break;
        }
        const id = base64Url(crypto.getRandomValues(new Uint8Array(6)));
        const response = await stub.fetch("https://diary-state/reminders?userId=" + encodeURIComponent(userId), {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reminder: { id, dueAt, text: reminderText.slice(0, 500), createdAt: Date.now() } })
        });
        if (!response.ok) throw new Error("Не удалось сохранить напоминание");
        reply = "✅ Напоминание сохранено на " + dateText + " в " + timeText + " (UTC" + (offset >= 0 ? "+" : "") + offset + ").";
        break;
      }
      case "/reminders": {
        const response = await stub.fetch("https://diary-state/reminders?userId=" + encodeURIComponent(userId));
        const data = await response.json();
        const reminders = data.reminders ?? [];
        if (!reminders.length) reply = "У тебя пока нет активных напоминаний.";
        else {
          const prefs = await loadPreferences(stub, userId);
          const offset = Math.max(-12, Math.min(14, Number(prefs.quietHours?.utcOffset ?? 5)));
          reply = "⏰ Твои напоминания:\n\n" + reminders.map((item, index) => (index + 1) + ". " + formatAtOffset(item.dueAt, offset) + " — " + item.text).join("\n");
          replyMarkup = { inline_keyboard: reminders.map(item => [{ text: "Удалить: " + item.text.slice(0, 28), callback_data: "r|delete|" + item.id }]) };
        }
        break;
      }
      case "/today": {
        const snapshot = await loadJournalSnapshot(env, userId);
        reply = snapshot ? buildTodayText(snapshot) : "Сначала подключи дневник командой /connect.";
        parseMode = "HTML";
        break;
      }
      case "/group": {
        const selected = await loadSelectedGroup(env, userId);
        const screen = buildGroupPicker(selected?.code ?? null, 0);
        reply = screen.text; replyMarkup = screen.reply_markup; parseMode = "HTML";
        break;
      }
      case "/schedule": {
        const selected = await loadSelectedGroup(env,userId);
        if (!selected) {
          const screen = buildGroupPicker(null,0);
          reply = screen.text; replyMarkup = screen.reply_markup;
        } else {
          const mode = message.text.trim().split(/\s+/)[1]?.toLowerCase() ?? "week";
          const data = await fetchOfficialGroupSchedule(env);
          const screen = buildGroupScheduleScreen(data,selected.code,["today","tomorrow"].includes(mode) ? mode : "week");
          reply = screen.text; replyMarkup = screen.reply_markup;
        }
        parseMode = "HTML";
        break;
      }
      case "/homework": {
        const snapshot = await refreshScheduleSnapshot(env, userId);
        reply = snapshot ? buildHomeworkText(snapshot) : "Сначала подключи дневник командой /connect.";
        parseMode = "HTML";
        break;
      }
      case "/status": {
        const response = await stub.fetch("https://diary-state/user?id=" + encodeURIComponent(userId));
        const data = await response.json();
        if (data.user?.active) {
          const checked = data.user.lastCheckedAt ? "\nПоследняя проверка: " + new Date(data.user.lastCheckedAt).toLocaleString("ru-RU") : "";
          const error = data.user.lastError ? "\nПоследняя ошибка: " + data.user.lastError : "";
          reply = "Твой дневник подключён. Проверка выполняется по очереди; фактический интервал зависит от числа активных аккаунтов и отклика NetCity." + checked + error;
        } else if (data.user?.deletedAt) {
          reply = "Мониторинг отключён, сохранённые данные удалены. Чтобы подключить снова, напиши /connect.";
        } else if (data.user && data.user.active === false && data.user.encryptedCredentials) {
          reply = "Мониторинг временно приостановлен. Обратись к администратору.";
        } else {
          reply = "Дневник пока не подключён. Напиши /connect и перейди по защищённой ссылке.";
        }
        break;
      }
      case "/delete": {
        await miniAppStateRequest(env,"/growth","POST",{action:"remove",id:userId}).catch(()=>{});
        const response = await stub.fetch("https://diary-state/user?id=" + encodeURIComponent(userId), { method: "DELETE" });
        const data = await response.json();
        reply = data.deleted
          ? "Твой дневник и сохранённые данные удалены. Чтобы подключить снова, напиши /connect."
          : "У тебя пока нет подключённого дневника.";
        if (data.deleted && env.TELEGRAM_USER_ID) {
          try { await telegram(env, "sendMessage", { chat_id: env.TELEGRAM_USER_ID, text: "ℹ️ Пользователь отключил дневник IstiS.\\nПользователь: " + username + "\\nTelegram ID: " + userId }); } catch {}
        }
        break;
      }
      case "/broadcast": {
        if (!owner) { reply = "Рассылки доступны только владельцу."; break; }
        const raw = message.text.trim().replace(/^\/broadcast(?:@\w+)?\s*/i, "").trim();
        if (!raw) {
          reply = "Формат:\n/broadcast текст объявления\nКНОПКА: Открыть ISTIS\nССЫЛКА: https://t.me/IstiS_DiaryBot\n\nКнопка необязательна. Рассылка уйдёт активным пользователям только после подтверждения.";
          break;
        }
        const buttonTextMatch = raw.match(/^([\s\S]*?)\nКНОПКА:\s*(.+?)\s*\nССЫЛКА:\s*(https:\/\/\S+)\s*$/i);
        let text = raw;
        let button = null;
        if (buttonTextMatch) {
          text = buttonTextMatch[1].trim();
          const buttonLabel = buttonTextMatch[2].trim().slice(0, 50);
          const buttonUrl = buttonTextMatch[3].trim();
          try {
            const parsedUrl = new URL(buttonUrl);
            if (parsedUrl.protocol !== "https:") throw new Error("Only HTTPS links are allowed");
            button = { text: buttonLabel, url: parsedUrl.toString() };
          } catch {
            reply = "❌ Ссылка кнопки некорректна. Используй полный адрес, начинающийся с https://";
            break;
          }
        }
        if (!text) { reply = "Добавь текст объявления перед настройками кнопки."; break; }
        if(chatId!==userId || text.length>3000 || button?.url?.length>500){reply="Используй личный чат, текст до 3000 символов и ссылку до 500.";break;}
        const pending = { id:crypto.randomUUID(), message:text, target: "broadcast", ...(button ? { button } : {}) };
        await stub.fetch("https://diary-state/broadcast-pending", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pending) });
        reply = "📢 <b>Подтвердить рассылку?</b>\n\nПолучателей: активные подключённые пользователи.\n\n" + escapeHtml(text);
        if (button) reply += "\n\n🔗 Кнопка: " + escapeHtml(button.text) + "\n" + escapeHtml(button.url);
        replyMarkup = draftKeyboard(pending.id);
        parseMode = "HTML";
        break;
      }
      case "/push": {
        if (!owner) {
          reply = "Push-привязка администратора пока доступна только владельцу бота.";
          break;
        }
        const pushCode = base64Url(crypto.getRandomValues(new Uint8Array(9)));
        const ownerStub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("owner-diary"));
        const saved = await ownerStub.fetch("https://diary-state/push/pairing", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: pushCode, expiresAt: Date.now() + 15 * 60 * 1000 })
        });
        if (!saved.ok) throw new Error("Не удалось создать код push-привязки");
        reply = "Подключение push на iPhone\n\n1. Открой " + APP_URL +
          "\n2. Добавь страницу на экран Домой и запусти с иконки.\n3. Введи код: " + pushCode +
          "\n4. Разреши уведомления.\n\nКод действует 15 минут.";
        break;
      }
      default:
        reply = "Неизвестная команда. Напиши /help.";
    }
  } catch (error) {
    console.error("Telegram command failed:", error?.message ?? "unknown error");
    reply = "Не удалось выполнить команду. Попробуй ещё раз позже.";
  }

  if(command==="/help")reply+="\n/myid — мой Telegram ID\n/invite — персональная ссылка и приглашения\n/connect — подключить NetCity\n/schedule — расписание без дневника";
  if (reply && command !== "/start") {
    const sections = {
      "/menu": "ГЛАВНЫЙ ЭКРАН", "/plan": "ПЛАНИРОВЩИК", "/today": "МОЙ ДЕНЬ", "/schedule": "РАСПИСАНИЕ", "/homework": "ЗАДАНИЯ", "/mail": "ПОЧТА",
      "/stats": "АНАЛИТИКА", "/settings": "НАСТРОЙКИ", "/journal": "ИСТОРИЯ",
      "/admin": isAdmin ? "АДМИНИСТРАТОР" : "ПОДДЕРЖКА", "/tickets": "ОБРАЩЕНИЯ",
      "/help": "ЦЕНТР ПОМОЩИ", "/status": "СТАТУС АККАУНТА", "/contact": "ПОДДЕРЖКА"
    };
    const section = sections[command] || "ЛИЧНЫЙ КАБИНЕТ";
    const brandHeader = parseMode === "HTML"
      ? "<b>◆ ISTIS</b>  <i>· " + section + "</i>\n━━━━━━━━━━━━━━━━━━\n\n"
      : "◆ ISTIS  ·  " + section + "\n━━━━━━━━━━━━━━━━━━\n\n";
    reply = brandHeader + reply;
  }

  try {
    await telegram(env, "sendMessage", {
      chat_id: chatId,
      disable_web_page_preview:true,
      text: reply,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
      ...(parseMode ? { parse_mode: parseMode } : {})
    });
  } catch {
    return new Response("Telegram delivery failed", { status: 502 });
  }
  return new Response("OK");
}

async function connectDiary(request, env) {
  if (!env.DIARY_STATE || !env.WEBHOOK_SECRET) return json({ ok: false, error: "Сервис подключения временно недоступен." }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Некорректный запрос." }, 400); }
  const code = String(body.code ?? "").trim();
  const login = String(body.login ?? "").trim();
  const password = String(body.password ?? "");
  const schoolId = Number(body.schoolId ?? 2);
  if (!code || !login || !password || login.length > 200 || password.length > 300 || !Number.isInteger(schoolId)) {
    return json({ ok: false, error: "Проверь код, логин и пароль." }, 400);
  }

  try {
    await validateDiaryCredentials(env, { login, password }, schoolId);
    const encryptedCredentials = await encryptCredentials(env.WEBHOOK_SECRET, { login, password });
    const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
    const response = await stub.fetch("https://diary-state/connect/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, encryptedCredentials, schoolId })
    });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      return json({ ok: false, error: result.error || "Код недействителен или истёк. Запусти /connect в Telegram ещё раз." }, response.status);
    }

    const user = result.user;
    const ownerId = String(env.TELEGRAM_USER_ID ?? "");
    if (ownerId) {
      const adminText = "✅ Новое подключение IstiS\n\nПользователь: " + (user.username || "не указан") +
        "\nTelegram ID: " + user.userId +
        "\nСтатус: дневник успешно подключён, мониторинг добавлен.";
      try { await telegram(env, "sendMessage", { chat_id: ownerId, text: adminText }); }
      catch (error) { console.warn("Admin notification failed:", error?.message ?? "unknown error"); }
    }
    try {
      await telegram(env, "sendMessage", {
        chat_id: user.chatId,
        text: "✅ Дневник успешно подключён! Проверки выполняются по очереди; интервал зависит от числа активных аккаунтов и отклика NetCity. Команды: /status, /delete, /help."
      });
    } catch (error) { console.warn("User confirmation failed:", error?.message ?? "unknown error"); }
    return json({ ok: true });
  } catch (error) {
    let reason = String(error?.message ?? "Неизвестная ошибка").replace(/[<>]/g, "");
    // A portal error page must never cause submitted credentials to enter logs or diagnostics.
    if (login) reason = reason.split(login).join("[логин]");
    if (password) reason = reason.split(password).join("[пароль]");
    reason = reason.slice(0, 220);
    console.error("Diary connection failed:", reason);
    try {
      const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
      await stub.fetch("https://diary-state/connect/failure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, reason })
      });
    } catch (recordError) {
      console.warn("Could not record connection failure:", recordError?.message ?? "unknown error");
    }
    const friendly = /HTTP 520|HTTP 502|HTTP 503|HTTP 504/.test(reason)
      ? "NetCity временно не отвечает (ошибка шлюза). ISTIS автоматически повторил запрос несколько раз, но портал продолжил возвращать ошибку. Данные не сохранены. Подожди 2–5 минут и повтори подключение; если ссылка /start уже истекла, запроси новую."
      : /HTTP 409/.test(reason)
        ? reason + ". NetCity отклонил запрос авторизации с конфликтом. Проверь, что вход в дневник работает напрямую, выйди из активной сессии NetCity и попробуй снова. Если ошибка повторится, сохрани этот текст для диагностики."
        : /HTTP 401|HTTP 403/.test(reason)
          ? reason + ". Если в Safari дневник открывается, попробуй выйти из NetCity и войти снова, затем повторить подключение."
          : reason;
    return json({ ok: false, error: "Не удалось подключить дневник: " + friendly }, 502);
  }
}

async function encryptCredentials(secret, credentials) {
  const material = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("IstiS credentials encryption v1:" + secret));
  const key = await crypto.subtle.importKey("raw", material, "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(credentials)));
  return { iv: base64Url(iv), data: base64Url(new Uint8Array(encrypted)) };
}

async function telegramDocument(env, chatId, bytes, filename, contentType, caption) {
  const form = new FormData();
  form.append("chat_id", String(chatId));
  form.append("document", new Blob([bytes], { type: contentType || "application/octet-stream" }), filename);
  if (caption) form.append("caption", caption.slice(0, 900));
  const response = await fetch(`${TELEGRAM_API}/bot${env.TELEGRAM_BOT_TOKEN}/sendDocument`, {
    method: "POST",
    body: form
  });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(data.description || "Telegram не смог отправить вложение.");
  return data.result;
}

// Do not let a failed or expired callback acknowledgement poison the webhook.
async function acknowledgeCallback(env, callback, text) {
  try {
    await telegram(env, "answerCallbackQuery", { callback_query_id: callback.id, ...(text ? { text } : {}) });
    return "ok";
  } catch (error) {
    if (/query is too old|query id is invalid|QUERY_ID_INVALID|QUERY_TOO_OLD/i.test(error?.message ?? "")) return "expired";
    console.warn("Callback acknowledgement failed:", error?.name ?? "Error");
    return "failed";
  }
}

// Once Telegram has been answered, errors are visible as a private message
// instead of an ignored second answerCallbackQuery.
async function callbackFeedback(env, callback, text) {
  const chat = callback.message?.chat;
  if (!text || chat?.type !== "private" || String(chat.id) !== String(callback.from?.id)) return;
  try { await telegram(env, "sendMessage", { chat_id: chat.id, text }); }
  catch { console.warn("Could not send callback feedback"); }
}

async function telegram(env, method, payload) {
  const response = await fetch(`${TELEGRAM_API}/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(method === "answerCallbackQuery" ? 3000 : 12000)
  });
  const data = await response.json();
  if (!response.ok || !data.ok) {
    const description = String(data.description || "unknown error");
    // Refreshing an unchanged screen is a successful no-op, not a webhook error.
    if (method === "editMessageText" && response.status === 400 && /message is not modified|MESSAGE_NOT_MODIFIED/i.test(description)) return { ok: true, result: true };
    throw new Error(`Telegram API error: ${response.status} — ${description}`);
  }
  return data;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });
}


async function runMailSmokeTest(env) {
  if (!env.DIARY_STATE || !env.TELEGRAM_USER_ID) return false;
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  try {
    const statusResponse = await stub.fetch("https://diary-state/mail-smoke-status");
    const previous = (await statusResponse.json()).status;
    if (previous?.completed && previous.attachmentProbeVersion === 1) return false;

    const usersResponse = await stub.fetch("https://diary-state/users/monitor");
    const users = (await usersResponse.json()).users ?? [];
    const selected = users.find(user => String(user.userId) === String(env.TELEGRAM_USER_ID)) ?? null;
    if (!selected) {
      const status = { completed: true, attachmentProbeVersion: 1, ok: false, skipped: true, reason: "Собственный аккаунт владельца не подключён", checkedAt: Date.now() };
      await stub.fetch("https://diary-state/mail-smoke-status", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(status) });
      try { await telegram(env, "sendMessage", { chat_id: env.TELEGRAM_USER_ID, text: "✉️ IstiS: автоматическая проверка почты пропущена — собственный аккаунт владельца не подключён." }); } catch {}
      return true;
    }

    try {
      const inbox = await fetchMailList(env, selected.userId, "Inbox", 1, 15);
      const recipients = await fetchMailRecipients(env, selected.userId, 4);
      const readIds = inbox.unreadAvailable ? inbox.rows.map(row=>String(row.id??row.messageId??"")).filter(id=>id&&!inbox.unreadIds.includes(id)) : [];
      const sent = await fetchMailList(env,selected.userId,"Sent",1,5);
      const candidates = [...readIds.slice(0,4),...sent.rows.map(row=>String(row.id??row.messageId??"")).filter(Boolean).slice(0,5-readIds.slice(0,4).length)];
      const attachmentAccessible = candidates.length ? await probeMailAttachment(env,selected.userId,candidates) : false;
      const status = { completed: true, attachmentProbeVersion:1, ok: true, checkedAt: Date.now(), userId: String(selected.userId), inboxAccessible: true, recipientsAccessible: Array.isArray(recipients), attachmentAccessible };
      await stub.fetch("https://diary-state/mail-smoke-status", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(status) });
      try {
        await telegram(env, "sendMessage", {
          chat_id: env.TELEGRAM_USER_ID,
          text: "✉️ IstiS " + RELEASE_VERSION + " · Проверка почты NetCity\n\n✅ Входящие читаются.\n✅ Список получателей доступен.\n" + (attachmentAccessible ? "✅ Вложение из твоей почты успешно получено и проверено." : "ℹ️ В проверенных прочитанных или отправленных письмах не найдено вложение для теста.") + "\n\nПисьма и файлы никому не отправлялись, содержимое не сохранялось."
        });
      } catch {}
      return true;
    } catch (error) {
      const reason = String(error?.message ?? "Неизвестная ошибка").replace(/[<>]/g, "").slice(0, 220);
      const status = { completed: true, attachmentProbeVersion:1, ok: false, checkedAt: Date.now(), userId: String(selected.userId), reason };
      await stub.fetch("https://diary-state/mail-smoke-status", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(status) });
      try { await telegram(env, "sendMessage", { chat_id: env.TELEGRAM_USER_ID, text: "⚠️ IstiS · Проверка почты NetCity не прошла\n\n" + reason }); } catch {}
      return true;
    }
  } catch (error) {
    console.error("Mailbox smoke test failed:", error?.message ?? "unknown error");
    return false;
  }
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
      version: RELEASE_VERSION,
      ai_configured: Boolean(env.AI?.run),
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
