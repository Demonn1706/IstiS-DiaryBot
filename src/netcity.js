import {teamState,replyKey,canManage,isOwner} from "./roles.js";
import {growthState} from "./growth.js";
import { editionState, recordError, draftState, timetableDelta } from "./edition.js";
import { fetchOfficialGroupSchedule } from "./group-schedule.js";
import { createHash } from "node:crypto";
import iconv from "iconv-lite";
import { parse } from "node-html-parser";
import { attachmentId, attachmentName, readAttachmentBytes } from "./mail-files.js";

const PORTAL = "https://poo.susu.ru";
const SCHOOL_ID = 2;
// Admin diagnostics intentionally store only safe error summaries, never diary credentials.

export class DiaryState {
  constructor(state,env) { this.state = state; this.env=env; }

  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    if(path==="/team" && request.method==="POST")return teamState(this.state.storage,this.env,request);

    if (path === "/connect/token" && request.method === "POST") {
      const { code, user, expiresAt } = await request.json();
      if (!code || !user?.userId || !user?.chatId || !expiresAt) return Response.json({ ok: false }, { status: 400 });
      const codes = await this.state.storage.get("connectCodes") ?? {};
      codes[code] = { user, expiresAt };
      await this.state.storage.put("connectCodes", codes);
      return Response.json({ ok: true });
    }

    if (path === "/connect/failure" && request.method === "POST") {
      const { code, reason } = await request.json();
      const codes = await this.state.storage.get("connectCodes") ?? {};
      const pairing = codes[String(code ?? "")];
      if (!pairing || pairing.expiresAt < Date.now()) return Response.json({ ok: false }, { status: 404 });
      const events = await this.state.storage.get("adminEvents") ?? [];
      events.push({
        type: "connect_failed",
        userId: String(pairing.user.userId),
        username: pairing.user.username,
        reason: String(reason ?? "Неизвестная ошибка").slice(0, 240),
        at: Date.now()
      });
      await this.state.storage.put("adminEvents", events.slice(-50));
      return Response.json({ ok: true });
    }

    if (path === "/connect/complete" && request.method === "POST") {
      const { code, encryptedCredentials, schoolId } = await request.json();
      const codes = await this.state.storage.get("connectCodes") ?? {};
      const pairing = codes[code];
      if (!pairing || pairing.expiresAt < Date.now()) return Response.json({ ok: false, error: "Ссылка недействительна или истекла. Запусти /start в Telegram ещё раз." }, { status: 401 });
      if (!encryptedCredentials?.iv || !encryptedCredentials?.data || !Number.isInteger(Number(schoolId))) return Response.json({ ok: false, error: "Некорректные данные подключения." }, { status: 400 });
      const users = await this.state.storage.get("users") ?? {};
      const userId = String(pairing.user.userId);
      const user = { ...pairing.user, encryptedCredentials, schoolId: Number(schoolId), active: true, createdAt: users[userId]?.createdAt ?? Date.now(), updatedAt: Date.now() };
      users[userId] = user;
      delete codes[code];
      await this.state.storage.put("users", users);
      await this.state.storage.put("connectCodes", codes);
      const events = await this.state.storage.get("adminEvents") ?? [];
      events.push({ type: "connected", userId, username: user.username, at: Date.now() });
      await this.state.storage.put("adminEvents", events.slice(-50));
      return Response.json({ ok: true, user: { userId, chatId: user.chatId, username: user.username, createdAt: user.createdAt } });
    }

    if (path === "/users/monitor" && request.method === "GET") {
      const users = await this.state.storage.get("users") ?? {};
      return Response.json({ users: Object.values(users).filter(user => user.active && user.encryptedCredentials) });
    }

    if (path === "/users" && request.method === "GET") {
      const users = await this.state.storage.get("users") ?? {};
      return Response.json({ users: Object.values(users).map(({ userId, chatId, username, active, createdAt, updatedAt, lastCheckedAt, lastSuccessAt, lastErrorAt, consecutiveErrors, lastError, lastEventCount, encryptedCredentials }) => ({ userId, chatId, username, active, createdAt, updatedAt, lastCheckedAt, lastSuccessAt, lastErrorAt, consecutiveErrors, lastError, lastEventCount, hasCredentials: Boolean(encryptedCredentials) })) });
    }

    if (path === "/admin-events" && request.method === "GET") {
      return Response.json({ events: (await this.state.storage.get("adminEvents")) ?? [] });
    }

    if (path === "/support") {
      const tickets = await this.state.storage.get("supportTickets") ?? {};
      if (request.method === "GET") {
        const ticketId = url.searchParams.get("ticketId"), userId = url.searchParams.get("userId");
        if (ticketId) return Response.json({ ticket: tickets[String(ticketId)] ?? null });
        if (userId) return Response.json({ ticket: Object.values(tickets).filter(item => item.userId === String(userId) && item.status === "open").sort((a,b)=>b.id-a.id)[0] ?? null });
        if (url.searchParams.get("userMode")) { const modes = await this.state.storage.get("supportUserModes") ?? {}; return Response.json({ waitingForMessage: Boolean(modes[String(url.searchParams.get("userMode"))]) }); }
        if (url.searchParams.get("adminReply")) {
          const id=url.searchParams.get("adminReply");
          if(!await canManage(this.state.storage,this.env,id))return Response.json({ok:false},{status:403});
          return Response.json({adminReplyTicketId:await this.state.storage.get(replyKey(id))??null});
        }
        return Response.json({ tickets: Object.values(tickets).sort((a,b)=>a.id-b.id) });
      }
      if (request.method === "POST") {
        const body = await request.json();
        if (body.action === "setUserMode") { const modes = await this.state.storage.get("supportUserModes") ?? {}; if (body.waiting) modes[String(body.userId)] = true; else delete modes[String(body.userId)]; await this.state.storage.put("supportUserModes", modes); return Response.json({ ok: true }); }
        if (["setAdminReply","clearAdminReply"].includes(body.action) || body.from==="admin" || (body.action==="close" && body.actor)) {
          if(!await canManage(this.state.storage,this.env,body.actor))return Response.json({ok:false},{status:403});
          if(body.action==="setAdminReply"){
            if(tickets[String(body.ticketId)]?.status!=="open")return Response.json({ok:false},{status:409});
            await this.state.storage.put(replyKey(body.actor),Number(body.ticketId));
            return Response.json({ok:true});
          }
          if(body.action==="clearAdminReply"){
            await this.state.storage.delete(replyKey(body.actor));
            return Response.json({ok:true});
          }
        }
        if (body.action === "create") {
          const userId = String(body.userId ?? ""); if (!userId || !body.text) return Response.json({ error: "Missing user or message" }, { status: 400 });
          const existing = Object.values(tickets).find(item => item.userId === userId && item.status === "open");
          if (existing) { existing.messages.push({ from: "user", text: String(body.text).slice(0,3500), at: Date.now() }); existing.updatedAt = Date.now(); tickets[String(existing.id)] = existing; await this.state.storage.put("supportTickets", tickets); return Response.json({ ok: true, ticket: existing, created: false }); }
          const id = Number(await this.state.storage.get("supportNextTicketId") ?? 1000) + 1; await this.state.storage.put("supportNextTicketId", id);
          const ticket = { id, userId, chatId: String(body.chatId), username: String(body.username || "Пользователь"), status: "open", createdAt: Date.now(), updatedAt: Date.now(), messages: [{ from: "user", text: String(body.text).slice(0,3500), at: Date.now() }] };
          tickets[String(id)] = ticket; await this.state.storage.put("supportTickets", tickets); return Response.json({ ok: true, ticket, created: true });
        }
        if (body.action === "append") {
          const ticket = tickets[String(body.ticketId)]; if (!ticket || ticket.status !== "open" || !body.text) return Response.json({ error: "Ticket is closed or missing" }, { status: 404 });
          ticket.messages.push({ ...(body.from==="admin"?{adminId:body.actor}:{}), from: body.from === "admin" ? "admin" : "user", text: String(body.text).slice(0,3500), at: Date.now() }); ticket.updatedAt = Date.now(); tickets[String(ticket.id)] = ticket; await this.state.storage.put("supportTickets", tickets); return Response.json({ ok: true, ticket });
        }
        if (body.action === "close") {
          const ticket = tickets[String(body.ticketId)]; if (!ticket) return Response.json({ error: "Ticket not found" }, { status: 404 });
          ticket.status = "closed"; ticket.closedAt = Date.now(); ticket.updatedAt = Date.now(); tickets[String(ticket.id)] = ticket; await this.state.storage.put("supportTickets", tickets); return Response.json({ ok: true, ticket });
        }
      }
    }



    if (path === "/mail-smoke-status") {
      if (request.method === "GET") return Response.json({ status: await this.state.storage.get("mailSmokeStatus") ?? null });
      if (request.method === "PUT") {
        const status = await request.json();
        await this.state.storage.put("mailSmokeStatus", status);
        return Response.json({ ok: true });
      }
    }

    if (path === "/mail-draft") {
      const userId = String(url.searchParams.get("userId") ?? "");
      if (!userId) return Response.json({ error: "Missing user id" }, { status: 400 });
      const drafts = await this.state.storage.get("mailDrafts") ?? {};
      if (request.method === "GET") return Response.json({ draft: drafts[userId] ?? null });
      if (request.method === "PUT") {
        const draft = await request.json();
        if (!draft || !["subject", "body", "confirm"].includes(draft.step)) return Response.json({ error: "Invalid mail draft" }, { status: 400 });
        drafts[userId] = { ...draft, updatedAt: Date.now() };
        await this.state.storage.put("mailDrafts", drafts);
        return Response.json({ ok: true });
      }
      if (request.method === "DELETE") {
        delete drafts[userId];
        await this.state.storage.put("mailDrafts", drafts);
        return Response.json({ ok: true });
      }
    }

    if(path==="/growth")return growthState(this.state.storage,request);
    if(path==="/edition") return editionState(this.state.storage,request);
    if(path==="/broadcast-pending") return draftState(this.state.storage,request);

    if (path === "/group-selection") {
      const userId = String(url.searchParams.get("id") ?? "");
      if (!userId) return Response.json({ error: "Missing user id" }, { status: 400 });
      const selections = await this.state.storage.get("groupSelections") ?? {};
      if (request.method === "GET") return Response.json({ group: selections[userId] ?? null });
      if (request.method === "PUT") {
        const body = await request.json();
        const group = String(body.group ?? "");
        if (!/^\d{3}$/.test(group)) return Response.json({ error: "Invalid group" }, { status: 400 });
        selections[userId] = group;
        await this.state.storage.put("groupSelections", selections);
        return Response.json({ ok: true, group });
      }
    }

    if (path === "/user") {
      const userId = String(url.searchParams.get("id") ?? "");
      const users = await this.state.storage.get("users") ?? {};
      if (request.method === "GET") return Response.json({ user: users[userId] ?? null });
      if (request.method === "DELETE") {
        const existed = Boolean(users[userId]?.encryptedCredentials);
        if (existed) users[userId] = { userId, chatId: users[userId].chatId, username: users[userId].username, active: false, deletedAt: Date.now() };
        await this.state.storage.put("users", users);
        const snapshots = await this.state.storage.get("userSnapshots") ?? {};
        await this.state.storage.delete("watch:"+userId);
        const activity=await this.state.storage.get("appActivity")||{};
        delete activity[userId];
        await this.state.storage.put("appActivity",activity);
        delete snapshots[userId];
        await this.state.storage.put("userSnapshots", snapshots);
        const preferences = await this.state.storage.get("userPreferences") ?? {};
        delete preferences[userId];
        await this.state.storage.put("userPreferences", preferences);
        const reminders = await this.state.storage.get("userReminders") ?? {};
        delete reminders[userId];
        await this.state.storage.put("userReminders", reminders);
        const notifications = await this.state.storage.get("userNotifications") ?? {};
        delete notifications[userId];
        await this.state.storage.put("userNotifications", notifications);
        const absenceStates = await this.state.storage.get("absenceNotificationStates") ?? {};
        delete absenceStates[userId];
        await this.state.storage.put("absenceNotificationStates", absenceStates);
        const diaryStates = await this.state.storage.get("diaryNotificationStates") ?? {};
        delete diaryStates[userId];
        await this.state.storage.put("diaryNotificationStates", diaryStates);
        const mailDrafts = await this.state.storage.get("mailDrafts") ?? {};
        delete mailDrafts[userId];
        await this.state.storage.put("mailDrafts", mailDrafts);
        const aiHistories = await this.state.storage.get("aiHistories") ?? {};
        delete aiHistories[userId];
        await this.state.storage.put("aiHistories", aiHistories);
        const connectCodes = await this.state.storage.get("connectCodes") ?? {};
        for (const [code, value] of Object.entries(connectCodes)) {
          if (String(value?.user?.userId ?? "") === userId) delete connectCodes[code];
        }
        await this.state.storage.put("connectCodes", connectCodes);
        if (existed) {
          const events = await this.state.storage.get("adminEvents") ?? [];
          events.push({ type: "deleted", userId, username: users[userId]?.username, at: Date.now() });
          await this.state.storage.put("adminEvents", events.slice(-50));
        }
        return Response.json({ deleted: existed });
      }
    }

    if (path === "/diary-notifications" && request.method === "POST") {
      const body = await request.json();
      const userId = String(body.userId ?? "");
      if (!userId) return Response.json({ error: "Missing user id" }, { status: 400 });
      const baselineKeys = Array.isArray(body.baselineKeys) ? body.baselineKeys.map(String).filter(Boolean) : [];
      const incomingKeys = Array.isArray(body.keys) ? body.keys.map(String).filter(Boolean) : [];
      const result = await this.state.storage.transaction(async txn => {
        const states = await txn.get("diaryNotificationStates") ?? {};
        const current = states[userId] ?? { initialized: false, keys: [] };
        const known = new Set(current.keys ?? []);
        for (const key of baselineKeys) known.add(key);
        const allowedKeys = [];
        for (const key of incomingKeys) {
          if (!known.has(key)) {
            known.add(key);
            allowedKeys.push(key);
          }
        }
        states[userId] = { initialized: true, keys: [...known].slice(-10000) };
        await txn.put("diaryNotificationStates", states);
        return { initialized: !current.initialized, allowedKeys };
      });
      return Response.json(result);
    }

    if (path === "/diary-notifications/release" && request.method === "POST") {
      const body = await request.json();
      const userId = String(body.userId ?? "");
      if (!userId) return Response.json({ error: "Missing user id" }, { status: 400 });
      const releaseKeys = new Set(Array.isArray(body.keys) ? body.keys.map(String) : []);
      const result = await this.state.storage.transaction(async txn => {
        const states = await txn.get("diaryNotificationStates") ?? {};
        const current = states[userId] ?? { initialized: false, keys: [] };
        const before = current.keys ?? [];
        current.keys = before.filter(key => !releaseKeys.has(key));
        states[userId] = current;
        await txn.put("diaryNotificationStates", states);
        return { released: before.length - current.keys.length };
      });
      return Response.json({ ok: true, ...result });
    }

    if (path === "/absence-notifications" && request.method === "POST") {
      const body = await request.json();
      const userId = String(body.userId ?? "");
      if (!userId) return Response.json({ error: "Missing user id" }, { status: 400 });
      const baselineKeys = Array.isArray(body.baselineKeys) ? body.baselineKeys.map(String).filter(Boolean) : [];
      const incomingKeys = Array.isArray(body.keys) ? body.keys.map(String).filter(Boolean) : [];
      const result = await this.state.storage.transaction(async txn => {
        const states = await txn.get("absenceNotificationStates") ?? {};
        const current = states[userId] ?? { initialized: false, keys: [] };
        if (!current.initialized) {
          states[userId] = { initialized: true, keys: [...new Set([...current.keys, ...baselineKeys, ...incomingKeys])].slice(-5000) };
          await txn.put("absenceNotificationStates", states);
          return { initialized: true, allowedKeys: [] };
        }
        const allowedKeys = [];
        const known = new Set(current.keys);
        for (const key of incomingKeys) {
          if (!known.has(key)) {
            known.add(key);
            allowedKeys.push(key);
          }
        }
        states[userId] = { initialized: true, keys: [...known].slice(-5000) };
        await txn.put("absenceNotificationStates", states);
        return { initialized: false, allowedKeys };
      });
      return Response.json(result);
    }

    if (path === "/notifications") {
      const userId = String(url.searchParams.get("userId") ?? "");
      if (!userId) return Response.json({ error: "Missing user id" }, { status: 400 });
      if (request.method === "GET") {
        const all = await this.state.storage.get("userNotifications") ?? {};
        const notifications = (all[userId] ?? []).slice().sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
        return Response.json({ notifications, unreadCount: notifications.filter(item => !item.readAt).length });
      }
      if (request.method === "POST") {
        const body = await request.json();
        const incoming = Array.isArray(body.notifications) ? body.notifications.slice(0, 100) : [];
        const result = await this.state.storage.transaction(async txn => {
          const all = await txn.get("userNotifications") ?? {};
          const current = all[userId] ?? [];
          const known = new Set(current.map(item => item.key));
          const added = [];
          for (const raw of incoming) {
            if (!raw || typeof raw.key !== "string" || !raw.key || known.has(raw.key)) continue;
            const item = {
              key: raw.key.slice(0, 500),
              type: String(raw.type ?? "event").slice(0, 32),
              title: String(raw.title ?? "Новое событие").slice(0, 240),
              detail: String(raw.detail ?? "").slice(0, 500),
              date: String(raw.date ?? "").slice(0, 32),
              icon: String(raw.icon ?? "•").slice(0, 8),
              createdAt: Number.isFinite(Number(raw.createdAt)) ? Number(raw.createdAt) : Date.now(),
              readAt: null
            };
            known.add(item.key);
            added.push(item);
          }
          all[userId] = [...current, ...added].slice(-150);
          await txn.put("userNotifications", all);
          return { added: added.length, unreadCount: all[userId].filter(item => !item.readAt).length };
        });
        return Response.json({ ok: true, ...result });
      }
    }

    if (path === "/notifications/read-all" && request.method === "POST") {
      const body = await request.json();
      const userId = String(body.userId ?? "");
      if (!userId) return Response.json({ error: "Missing user id" }, { status: 400 });
      const now = Date.now();
      const result = await this.state.storage.transaction(async txn => {
        const all = await txn.get("userNotifications") ?? {};
        const list = all[userId] ?? [];
        let changed = 0;
        for (const item of list) {
          if (!item.readAt) { item.readAt = now; changed++; }
        }
        all[userId] = list;
        await txn.put("userNotifications", all);
        return { changed, unreadCount: 0 };
      });
      return Response.json({ ok: true, ...result });
    }

    if (path === "/user-snapshot") {
      const userId = String(url.searchParams.get("id") ?? "");
      if (!userId) return Response.json({ error: "Missing user id" }, { status: 400 });
      const snapshots = await this.state.storage.get("userSnapshots") ?? {};
      if (request.method === "GET") return Response.json(snapshots[userId] ?? null);
      if (request.method === "PUT") {
        snapshots[userId] = await request.json();
        await this.state.storage.put("userSnapshots", snapshots);
        return Response.json({ ok: true });
      }
    }

    if (path === "/ai-history") {
      const userId = String(url.searchParams.get("userId") ?? "");
      if (!userId) return Response.json({ error: "Missing user id" }, { status: 400 });
      const histories = await this.state.storage.get("aiHistories") ?? {};
      if (request.method === "GET") return Response.json({ messages: histories[userId] ?? [] });
      if (request.method === "PUT") {
        const body = await request.json();
        const messages = Array.isArray(body.messages) ? body.messages
          .filter(item => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string")
          .slice(-12).map(item => ({ role: item.role, content: item.content.slice(0, 4000) })) : [];
        histories[userId] = messages;
        await this.state.storage.put("aiHistories", histories);
        return Response.json({ ok: true });
      }
      if (request.method === "DELETE") {
        delete histories[userId];
        await this.state.storage.put("aiHistories", histories);
        return Response.json({ ok: true });
      }
    }

    if (path === "/preferences") {
      const userId = String(url.searchParams.get("id") ?? "");
      if (!userId) return Response.json({ error: "Missing user id" }, { status: 400 });
      const preferences = await this.state.storage.get("userPreferences") ?? {};
      if (request.method === "GET") return Response.json({ preferences: preferences[userId] ?? null });
      if (request.method === "PUT") {
        const value = await request.json();
        const current = preferences[userId] ?? {};
        preferences[userId] = {
          notifications: { mark: true, dot: true, absence: true, ...(current.notifications ?? {}), ...(value.notifications ?? {}) },
          quietHours: { enabled: false, start: "22:00", end: "07:00", utcOffset: 5, ...(current.quietHours ?? {}), ...(value.quietHours ?? {}) },
          subjects: Array.isArray(value.subjects) ? value.subjects.slice(0, 100) : (current.subjects ?? []),
          extras: { morningSummary: true, eveningSummary: false, nextLesson: true, weakSubjectAlert: false, achievements: false, ...(current.extras ?? {}), ...(value.extras ?? {}) }
        };
        await this.state.storage.put("userPreferences", preferences);
        return Response.json({ ok: true, preferences: preferences[userId] });
      }
    }

    if (path === "/reminders") {
      const userId = String(url.searchParams.get("userId") ?? "");
      if (!userId) return Response.json({ error: "Missing user id" }, { status: 400 });
      const reminders = await this.state.storage.get("userReminders") ?? {};
      if (request.method === "GET") return Response.json({ reminders: reminders[userId] ?? [] });
      if (request.method === "POST") {
        const body = await request.json();
        if (!body.reminder?.id || !Number.isFinite(body.reminder?.dueAt) || !body.reminder?.text) return Response.json({ error: "Invalid reminder" }, { status: 400 });
        const list = reminders[userId] ?? [];
        reminders[userId] = [...list, body.reminder].slice(-50);
        await this.state.storage.put("userReminders", reminders);
        return Response.json({ ok: true });
      }
      if (request.method === "DELETE") {
        const reminderId = String(url.searchParams.get("reminderId") ?? "");
        const before = reminders[userId] ?? [];
        reminders[userId] = before.filter(item => item.id !== reminderId);
        await this.state.storage.put("userReminders", reminders);
        return Response.json({ deleted: before.length !== reminders[userId].length });
      }
    }

    if (path === "/user-monitoring" && request.method === "POST") {
      const body = await request.json();
      const userId = String(body.userId ?? "");
      const users = await this.state.storage.get("users") ?? {};
      if (!users[userId]?.encryptedCredentials) return Response.json({ error: "User not found" }, { status: 404 });
      if(!isOwner(this.env,body.actor)){
        if(!await canManage(this.state.storage,this.env,body.actor) || await canManage(this.state.storage,this.env,userId))
          return Response.json({ok:false},{status:403});
      }
      users[userId].active = Boolean(body.active);
      users[userId].updatedAt = Date.now();
      await this.state.storage.put("users", users);
      const events = await this.state.storage.get("adminEvents") ?? [];
      events.push({ ...(body.actor?{adminId:body.actor}:{}), type: users[userId].active ? "resumed" : "paused", userId, username: users[userId].username, at: Date.now() });
      await this.state.storage.put("adminEvents", events.slice(-50));
      return Response.json({ ok: true, active: users[userId].active });
    }

    if (path === "/user-monitor-status" && request.method === "POST") {
      const body = await request.json();
      const userId = String(body.userId ?? "");
      const users = await this.state.storage.get("users") ?? {};
      if (!users[userId]) return Response.json({ ok: false }, { status: 404 });
      users[userId].lastCheckedAt = Number(body.lastCheckedAt ?? Date.now());
      if (body.lastError) {
        await recordError(this.state.storage,body.lastError).catch(()=>{});
        users[userId].lastError = String(body.lastError).slice(0, 300);
        users[userId].lastErrorAt = users[userId].lastCheckedAt;
        users[userId].consecutiveErrors = Number(users[userId].consecutiveErrors ?? 0) + 1;
      } else {
        users[userId].lastError = null;
        users[userId].lastSuccessAt = users[userId].lastCheckedAt;
        users[userId].consecutiveErrors = 0;
      }
      users[userId].lastErrorNotified = body.lastError
        ? Boolean(body.lastErrorNotified ?? users[userId].lastErrorNotified)
        : false;
      users[userId].lastEventCount = Number(body.lastEventCount ?? 0);
      await this.state.storage.put("users", users);
      return Response.json({ ok: true });
    }

    if (path === "/snapshot") {
      if (request.method === "GET") return Response.json((await this.state.storage.get("snapshot")) ?? null);
      if (request.method === "PUT") {
        await this.state.storage.put("snapshot", await request.json());
        return Response.json({ ok: true });
      }
    }

    if (path === "/push/public-key" && request.method === "GET") {
      const vapid = await this.ensureVapidKeys();
      return Response.json({ publicKey: vapid.publicKey });
    }
    if (path === "/push/pairing" && request.method === "POST") {
      const { code, expiresAt } = await request.json();
      await this.state.storage.put("pushPairing", { code, expiresAt });
      return Response.json({ ok: true });
    }
    if (path === "/push/subscribe" && request.method === "POST") {
      const { code, subscription } = await request.json();
      const pairing = await this.state.storage.get("pushPairing");
      if (!pairing || pairing.code !== code || pairing.expiresAt < Date.now()) return Response.json({ ok: false, error: "Код привязки недействителен или истёк" }, { status: 401 });
      if (!subscription?.endpoint?.startsWith("https://") || !subscription?.keys?.p256dh || !subscription?.keys?.auth) return Response.json({ ok: false, error: "Некорректная push-подписка" }, { status: 400 });
      const subscriptions = await this.state.storage.get("pushSubscriptions") ?? [];
      await this.state.storage.put("pushSubscriptions", [...subscriptions.filter(item => item.endpoint !== subscription.endpoint), subscription]);
      await this.state.storage.delete("pushPairing");
      return Response.json({ ok: true });
    }
    if (path === "/push/unsubscribe" && request.method === "POST") {
      const { endpoint } = await request.json();
      const subscriptions = await this.state.storage.get("pushSubscriptions") ?? [];
      await this.state.storage.put("pushSubscriptions", subscriptions.filter(item => item.endpoint !== endpoint));
      return Response.json({ ok: true });
    }
    if (path === "/push/data" && request.method === "GET") {
      return Response.json({ vapid: await this.state.storage.get("vapidKeys"), subscriptions: (await this.state.storage.get("pushSubscriptions")) ?? [] });
    }
    return new Response("Not found", { status: 404 });
  }

  async ensureVapidKeys() {
    let vapid = await this.state.storage.get("vapidKeys");
    if (vapid) return vapid;
    const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const publicRaw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
    const privateJwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
    vapid = { publicKey: b64urlEncode(publicRaw), privateJwk };
    await this.state.storage.put("vapidKeys", vapid);
    return vapid;
  }
}

function b64urlEncode(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function md5Windows1251(value) {
  return createHash("md5").update(iconv.encode(value, "windows-1251")).digest("hex");
}

function passwordFields(salt, password) {
  const hash = md5Windows1251(password);
  const pw2 = md5Windows1251(salt + hash);
  return { pw: pw2.substring(0, password.length), pw2 };
}

function absorbCookies(session, headers) {
  const combined = headers.get("set-cookie");
  const values = typeof headers.getSetCookie === "function"
    ? headers.getSetCookie()
    : (combined ? combined.split(/,(?=\s*[^;,]+=)/) : []);

  for (const header of values) {
    const pair = header.split(";")[0];
    const separator = pair.indexOf("=");
    if (separator <= 0) continue;
    session.cookies.set(pair.slice(0, separator).trim(), pair.slice(separator + 1).trim());
  }
}

async function requestPortal(session, path, options = {}) {
  const {
    method = "GET",
    params,
    jsonBody,
    formData,
    body,
    rawResponse = false,
    minimalHeaders = false,
    skipSecurityRetry = false,
    headers: extraHeaders = {}
  } = options;

  const url = new URL("/webapi/" + path.replace(/^\//, ""), PORTAL);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
    }
  }

  const headers = new Headers(extraHeaders);
  // The diary API is called by the portal's own frontend with the access-token
  // header. Do not spoof browser-only fetch metadata from a Cloudflare Worker.
  if (!minimalHeaders) {
    headers.set("Accept", "application/json, text/plain, */*");
    headers.set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36");
    if (!headers.has("Referer")) headers.set("Referer", PORTAL + "/");
  }
  if (method !== "GET" && method !== "HEAD") headers.set("Origin", PORTAL);
  if (session.cookies.size) {
    headers.set("Cookie", [...session.cookies].map(([key, value]) => key + "=" + value).join("; "));
  }
  if (session.accessToken) headers.set("at", session.accessToken);

  let requestBody = body;
  if (jsonBody !== undefined) {
    headers.set("Content-Type", "application/json; charset=utf-8");
    requestBody = JSON.stringify(jsonBody);
  } else if (formData) {
    requestBody = formData;
  }

  // NetCity occasionally returns transient edge/origin errors (520/502/503/504).
  // Retry a small, bounded number of times before reporting the portal outage.
  let response;
  let lastNetworkError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      response = await fetch(url, {
        method,
        headers,
        body: method === "GET" || method === "HEAD" ? undefined : requestBody,
        // NetCity redirects attachment URLs (HTTP 301); follow them to retrieve the actual file.
        redirect: "follow"
      });
      absorbCookies(session, response.headers);
      const transientStatus = [502, 503, 504, 520].includes(response.status);
      if (!transientStatus || attempt === 2) break;
    } catch (error) {
      lastNetworkError = error;
      if (attempt === 2) {
        throw new Error("NetCity: временная ошибка соединения с порталом (" + String(error?.message ?? "network error").slice(0, 100) + ")");
      }
    }
    await new Promise(resolve => setTimeout(resolve, attempt === 0 ? 350 : 900));
  }
  if (!response) {
    throw new Error("NetCity: портал не ответил" + (lastNetworkError ? " (" + String(lastNetworkError.message ?? "").slice(0, 100) + ")" : ""));
  }

  // NetSchool may return an HTML security-warning page instead of diary JSON.
  // Its own client acknowledges this page with WarnType=2 and retries the request.
  if (!skipSecurityRetry && (response.headers.get("content-type") ?? "").includes("text/html")) {
    const warningPage = await response.clone().text();
    if (warningPage.length < 2000 && warningPage.includes("/asp/SecurityWarning.asp")) {
      const form = new FormData();
      form.append("at", session.accessToken ?? "");
      form.append("WarnType", "2");
      try {
        await requestPortal(session, "../asp/SecurityWarning.asp", {
          method: "POST",
          formData: form,
          skipSecurityRetry: true
        });
        return await requestPortal(session, path, { ...options, skipSecurityRetry: true });
      } catch (error) {
        console.warn("NetCity security-warning acknowledgement failed:", error?.message ?? "unknown error");
      }
    }
  }

  if (rawResponse) {
    if (!response.ok) {
      const contentType = response.headers.get("content-type") ?? "unknown";
      throw new Error("NetCity: не удалось скачать вложение (HTTP " + response.status + ", " + path + ", " + contentType.split(";")[0] + ")");
    }
    return { response, bytes: await response.arrayBuffer(), text: "" };
  }
  const text = await response.text();

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "unknown";
    const diagnostic = response.status === 401 ? "сессия не авторизована" :
      response.status === 403 ? "портал запретил доступ к этому разделу" :
      response.status === 404 ? "раздел не найден" :
      response.status >= 500 ? "ошибка на стороне портала" : "неожиданный ответ портала";
    // Keep only safe, short server diagnostics for known failure points.
    // Never include request headers, cookies, access tokens, or raw request bodies.
    let bodyHint = "";
    if (response.status === 403 && path === "student/diary") {
      bodyHint = text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
    } else if (response.status === 409 && path === "login") {
      try {
        const payload = JSON.parse(text);
        const message = payload?.message ?? payload?.error ?? payload?.errorMessage ?? payload?.description;
        if (typeof message === "string") bodyHint = message.replace(/<[^>]*>/g, " ").replace(/[\r\n\t]+/g, " ").trim().slice(0, 180);
      } catch {
        if (!text.trim().startsWith("{") && !text.trim().startsWith("<")) {
          bodyHint = text.replace(/[\r\n\t]+/g, " ").trim().slice(0, 120);
        }
      }
    }
    const detail = bodyHint ? "; ответ сервера: " + bodyHint : "";
    const conflict = response.status === 409 && path === "login" ? "конфликт авторизации" : diagnostic;
    throw new Error("NetCity: " + conflict + " (HTTP " + response.status + ", " + path + ", " + contentType.split(";")[0] + detail + ")");
  }

  return { response, text };
}

async function portalJson(session, path, options) {
  const result = await requestPortal(session, path, options);
  try {
    return JSON.parse(result.text);
  } catch {
    throw new Error("Портал вернул неожиданный ответ на " + path);
  }
}

async function loginPortal(env, credentials, schoolIdOverride, options = {}) {
  const mailOnly = options.mailOnly === true;
  const session = { cookies: new Map(), accessToken: null, version: null };

  const loginInfo = await portalJson(session, "logindata");
  session.serverVersion = loginInfo.version;

  const authData = await portalJson(session, "auth/getData", { method: "POST" });
  session.version = authData.ver;
  const [schools, formDefaults] = await Promise.all([
    portalJson(session, "schools/search"),
    portalJson(session, "prepareloginform")
  ]);
  const schoolId = Number(schoolIdOverride || env.NETCITY_SCHOOL_ID || SCHOOL_ID);
  const school = schools.find(item => Number(item.id) === schoolId);

  if (!school) throw new Error("Не найдена организация МпК ЮУрГУ в списке портала");
  if (!authData.lt || !authData.salt || !authData.ver) {
    throw new Error("Портал не выдал параметры авторизации");
  }

  const values = {
    un: credentials.login,
    lt: authData.lt,
    ver: authData.ver,
    loginType: "1",
    cid: formDefaults.cid,
    sid: formDefaults.sid,
    pid: school.provinceId,
    cn: school.cityId,
    sft: "2",
    scid: school.id,
    ...passwordFields(authData.salt, credentials.password)
  };
  const loginBody = new URLSearchParams(
    Object.entries(values).map(([key, value]) => [key, String(value)])
  ).toString();

  const loginResult = await portalJson(session, "login", {
    method: "POST",
    body: loginBody,
    headers: { "Content-Type": "application/x-www-form-urlencoded" }
  });
  if (!loginResult.at) {
    const reason = loginResult.message || loginResult.error || loginResult.errorMessage;
    throw new Error(reason
      ? "NetCity не принял авторизацию: " + String(reason).replace(/[<>]/g, "").slice(0, 160)
      : "NetCity не выдал токен входа. Возможные причины: неверный логин/пароль, ограничение аккаунта или временный сбой портала.");
  }
  session.accessToken = loginResult.at;

  const [context, reportFilters, schoolCard] = mailOnly
    ? [null, await portalJson(session, "reports/studentGrades"), null]
    : await Promise.all([
        portalJson(session, "context"),
        portalJson(session, "reports/studentGrades"),
        portalJson(session, "schools/" + schoolId + "/card")
      ]);
  let diaryInit = null;
  try { diaryInit = await portalJson(session, "student/diary/init"); }
  catch (error) { console.warn("NetCity diary initialization unavailable:", error?.message ?? "unknown error"); }

  return { session, context, reportFilters, schoolCard, diaryInit };
}
 
export async function validateDiaryCredentials(env, credentials, schoolId) {
  const { session } = await loginPortal(env, credentials, schoolId);
  try {
    return { ok: true };
  } finally {
    const logoutBody = new URLSearchParams({ at: session.accessToken, ver: session.version }).toString();
    try {
      await requestPortal(session, "../asp/logout.asp", {
        method: "POST",
        body: logoutBody,
        headers: { "Content-Type": "application/x-www-form-urlencoded" }
      });
    } catch (error) {
      console.warn("NetCity validation logout warning:", error?.message ?? "unknown error");
    }
  }
}


async function withMailSession(env, userId, operation) {
  const record = await multiStateRequest(env, "/user?id=" + encodeURIComponent(userId), "GET");
  const user = record?.user;
  if (!user?.active || !user?.encryptedCredentials) throw new Error("Сначала подключи активный дневник командой /start.");
  const credentials = await decryptCredentials(env.WEBHOOK_SECRET, user.encryptedCredentials);
  const { session, reportFilters, diaryInit } = await loginPortal(env, credentials, user.schoolId, { mailOnly: true });
  try {
    const studentId = findDiaryStudentId(diaryInit, reportFilters);
    if (!studentId) throw new Error("NetCity не вернул ID ученика для внутренней почты.");
    return await operation(session, studentId, Number(user.schoolId));
  } finally {
    const logoutBody = new URLSearchParams({ at: session.accessToken, ver: session.version }).toString();
    try { await requestPortal(session, "../asp/logout.asp", { method: "POST", body: logoutBody, headers: { "Content-Type": "application/x-www-form-urlencoded" } }); }
    catch (error) { console.warn("NetCity mail logout warning:", error?.message ?? "unknown error"); }
  }
}

export async function fetchMailList(env, userId, folder = "Inbox", page = 1, pageSize = 10) {
  const labels = { Inbox: "Входящие", Sent: "Отправленные", Draft: "Черновики", Deleted: "Удалённые" };
  return withMailSession(env, userId, async (session, studentId) => {
    const [result, unread] = await Promise.all([
      portalJson(session, "mail/registry", {
        method: "POST",
        jsonBody: {
          filterContext: { selectedData: [
            { filterId: "MailBox", filterValue: folder, filterText: labels[folder] ?? folder },
            { filterId: "MessageType", filterValue: "All", filterText: "Все" }
          ], params: null },
          fields: ["id", "author", "subject", "sent", "toNames"],
          page: Math.max(1, Number(page) || 1),
          pageSize: Math.max(1, Math.min(20, Number(pageSize) || 10)),
          search: null,
          order: { fieldId: "sent", ascending: false }
        }
      }),
      portalJson(session, "mail/messages/unread", { params: { userId: studentId } }).catch(() => null)
    ]);
    return { rows: Array.isArray(result?.rows) ? result.rows : [], page: Number(result?.page ?? page), totalItems: Number(result?.totalItems ?? 0), unreadIds: Array.isArray(unread) ? unread.map(String) : [], unreadAvailable: Array.isArray(unread) };
  });
}

export async function fetchMailMessage(env, userId, messageId) {
  return withMailSession(env, userId, async (session, studentId) =>
    portalJson(session, "mail/messages/" + encodeURIComponent(messageId) + "/read", { params: { userId: studentId } })
  );
}

// Follow the same authenticated attachment endpoint used by NetCity clients.
// A manual redirect retains new same-origin cookies; never forward cookies or
// the access-token header to a different host or an insecure URL.
export async function downloadMailAttachmentWithSession(session, id, expectedName = "") {
  id = attachmentId({ id });
  if (!id) throw new Error("У вложения некорректный идентификатор.");
  let url = new URL("/webapi/attachments/" + encodeURIComponent(id), PORTAL);
  for (let hop=0; hop<6; hop++) {
    const headers = new Headers({Accept:"*/*", Referer:PORTAL+"/"});
    if (session.accessToken) headers.set("at",session.accessToken);
    if (session.cookies.size) headers.set("Cookie",[...session.cookies].map(([k,v])=>k+"="+v).join("; "));
    let response;
    for (let attempt=0; attempt<3; attempt++) {
      try { response=await fetch(url,{headers,redirect:"manual"}); }
      catch { response=null; if(attempt===2)throw new Error("NetCity: не удалось соединиться с сервером вложений."); }
      if(response && ![502,503,504,520].includes(response.status))break;
      if(attempt<2){await response?.body?.cancel().catch(()=>{});await new Promise(r=>setTimeout(r,350*(attempt+1)));}
    }
    if(!response)throw new Error("NetCity не ответил при скачивании вложения.");
    absorbCookies(session,response.headers);
    if([301,302,303,307,308].includes(response.status)){
      const location=response.headers.get("location");await response.body?.cancel().catch(()=>{});
      if(!location)throw new Error("NetCity вернул перенаправление без адреса.");
      const next=new URL(location,url);
      if(next.hostname===new URL(PORTAL).hostname && next.protocol==="http:" && !next.port)next.protocol="https:";
      if(next.origin!==PORTAL || next.username || next.password)throw new Error("NetCity перенаправил файл на другой сервер; авторизация не передана.");
      url=next;continue;
    }
    if(!response.ok){await response.body?.cancel().catch(()=>{});throw new Error("NetCity: не удалось скачать вложение (HTTP "+response.status+").");}
    return readAttachmentBytes(response,expectedName);
  }
  throw new Error("NetCity: слишком много перенаправлений при скачивании.");
}

export async function fetchMailAttachment(env, userId, attachmentId) {
  return withMailSession(env, userId, session => downloadMailAttachmentWithSession(session, attachmentId));
}

export async function fetchMailMessageAttachment(env, userId, messageId, attachmentIndex) {
  return withMailSession(env, userId, async (session, studentId) => {
    const mail = await portalJson(session, "mail/messages/" + encodeURIComponent(messageId) + "/read", { params: { userId: studentId } });
    if (!Number.isInteger(attachmentIndex) || attachmentIndex < 0 || attachmentIndex > 19) {
      throw new Error("Некорректный номер вложения.");
    }
    const item = (mail.fileAttachments ?? [])[attachmentIndex];
    if (!item) throw new Error("Вложение не найдено в этом письме.");
    const id = attachmentId(item);
    if (!id) throw new Error("NetCity не вернул идентификатор файла.");
    const file = await downloadMailAttachmentWithSession(session, id, attachmentName(item));
    return { item, file };
  });
}

// Owner-only smoke check uses already-read or sent messages; never send a test
// email, forward an attachment, or retain any mail contents in storage/logs.
export async function probeMailAttachment(env,userId,candidates) {
  return withMailSession(env,userId,async(session,studentId)=>{
    for (const id of candidates.slice(0,5)) {
      const message=await portalJson(session,"mail/messages/"+encodeURIComponent(id)+"/read",{params:{userId:studentId}});
      const item=(message?.fileAttachments??[]).find(x=>attachmentId(x));
      if(!item)continue;
      await downloadMailAttachmentWithSession(session,attachmentId(item),attachmentName(item));
      return true;
    }
    return false;
  });
}

export async function fetchMailRecipients(env, userId, group = 4) {
  return withMailSession(env, userId, async (session, studentId, schoolId) =>
    portalJson(session, "mail/recipients", { params: { userId: studentId, organizationId: schoolId, funcType: 2, orgType: 1, group: Number(group) } })
  );
}

export async function fetchMailReplyDraft(env, userId, messageId) {
  return withMailSession(env, userId, async session =>
    portalJson(session, "mail/messages/" + encodeURIComponent(messageId) + "/edit", { params: { action: "reply" } })
  );
}

export async function sendMailMessage(env, userId, draft) {
  if (!Array.isArray(draft?.to) || !draft.to.length) throw new Error("Не выбран получатель письма.");
  if (!String(draft.subject ?? "").trim()) throw new Error("Укажи тему письма.");
  if (!String(draft.text ?? "").trim()) throw new Error("Напиши текст письма.");
  const attachments = Array.isArray(draft.attachments) ? draft.attachments.slice(0, 5) : [];
  return withMailSession(env, userId, async session => {
    const fileAttachmentGuids = [];
    for (const file of attachments) {
        const name = String(file?.name ?? "attachment").replaceAll("/", "_").replaceAll("\\", "_").replace(/[\r\n]/g, "_").slice(0, 180);
      const bytes = file?.bytes instanceof Uint8Array ? file.bytes : new Uint8Array(file?.bytes ?? []);
      if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw new Error("Каждое вложение должно быть не пустым и не больше 5 МБ.");
      const form = new FormData();
      form.append("file", new Blob([bytes], { type: String(file.contentType || "application/octet-stream") }), name);
      const uploaded = await portalJson(session, "attachments", { method: "POST", formData: form });
      if (typeof uploaded !== "string" || !uploaded) throw new Error("NetCity не вернул идентификатор загруженного файла.");
      fileAttachmentGuids.push(uploaded);
    }
    const result = await portalJson(session, "mail/messages", {
      method: "POST",
      jsonBody: {
        subject: String(draft.subject).slice(0, 200),
        text: String(draft.text).slice(0, 12000),
        to: draft.to, cc: [], bcc: [], notify: false, draft: false, fileAttachmentGuids
      }
    });
    if (!result?.messageId) throw new Error("NetCity не подтвердил отправку письма.");
    return { messageId: result.messageId };
  });
}

function dateToPortal(value) {
  const date = new Date(value);
  const pad = number => String(number).padStart(2, "0");
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + "T00:00";
}

function findFilter(sources, id) {
  return sources.find(source => source.filterId === id);
}

async function getJournalHtml(session, context, reportFilters, schoolCard) {
  const sources = reportFilters.filterSources ?? [];
  const studentSource = findFilter(sources, "SID");
  const classSource = findFilter(sources, "PCLID_IUP");
  const termSource = findFilter(sources, "TERMID");

  const studentValue = studentSource?.defaultValue ?? studentSource?.items?.[0]?.value;
  const classValue = classSource?.defaultValue ?? classSource?.items?.[0]?.value;
  const termValue = termSource?.defaultValue ?? termSource?.items?.[0]?.value ?? "-1";

  if (!studentValue || !classValue) {
    throw new Error("Портал не вернул данные студента или учебной группы");
  }

  let periodSource = findFilter(sources, "period");
  let range = periodSource?.defaultRange ?? periodSource?.range;

  try {
    const initialized = await portalJson(session, "v2/reports/studentgrades/initfilters", {
      method: "POST",
      jsonBody: {
        params: null,
        selectedData: [{ filterId: "TERMID", filterValue: termValue }]
      }
    });
    const selectedPeriod = initialized.find(item => item.filterId === "period");
    if (selectedPeriod?.range) range = selectedPeriod.range;
  } catch {
    // Older portal builds may expose the period range directly in reports/studentGrades.
  }

  const yearStart = context.schoolyear?.startDate ?? new Date().toISOString();
  const yearEnd = context.schoolyear?.endDate ?? new Date().toISOString();
  const start = new Date(range?.start ?? yearStart);
  let end = new Date(range?.end ?? yearEnd);
  const now = new Date();
  if (end > now) end = now;
  if (start > end) throw new Error("Портал вернул некорректный период отчёта");

  const fullSchoolName =
    schoolCard?.commonInfo?.fullSchoolName ??
    schoolCard?.commonInfo?.schoolName ??
    context.organizationName ??
    "МпК ЮУрГУ";

  const params = [
    { name: "DATEFORMAT", value: context.dateFormat ?? "dd.MM.yyyy" },
    { name: "SCHOOLYEARID", value: String(context.schoolyear.id) },
    { name: "SERVERTIMEZONE", value: 3 },
    { name: "FULLSCHOOLNAME", value: fullSchoolName }
  ];

  const filters = [
    { filterId: "SID", filterValue: String(studentValue) },
    { filterId: "PCLID", filterValue: String(parseInt(classValue, 10)) },
    { filterId: "TERMID", filterValue: String(termValue) },
    { filterId: "period", filterValue: dateToPortal(start) + " - " + dateToPortal(end) }
  ];

  const task = await portalJson(session, "reports/studenttotal/queue", {
    method: "POST",
    jsonBody: { params, selectedData: filters }
  });
  if (!task.taskId) throw new Error("Портал не создал задачу формирования отчёта");

  const query = {
    _: session.version,
    at: session.accessToken,
    transport: "webSockets",
    clientProtocol: "1.5",
    connectionData: '[{"name":"queuehub"}]'
  };

  const negotiate = await portalJson(session, "signalr/negotiate", { params: query });
  query.tid = String(negotiate.ConnectionId ?? "").slice(0, 1);
  query.connectionToken = negotiate.ConnectionToken;
  query.transport = "longPolling";

  const connection = await portalJson(session, "signalr/connect", {
    method: "POST",
    params: query
  });
  let messageId = connection.C;
  if (!messageId) throw new Error("Не удалось открыть соединение отчёта");

  const started = await portalJson(session, "signalr/start", { params: query });
  if (started.Response !== "started") throw new Error("Не удалось запустить получение отчёта");

  await requestPortal(session, "signalr/send", {
    method: "POST",
    params: query,
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body: "data=" + JSON.stringify({
      I: 0,
      H: "queuehub",
      M: "StartTask",
      A: [task.taskId]
    })
  });

  let fileCode;
  const deadline = Date.now() + 120000;

  while (!fileCode && Date.now() < deadline) {
    const pollBody = new URLSearchParams({ messageId: String(messageId ?? "") }).toString();
    const polled = await portalJson(session, "signalr/poll", {
      method: "POST",
      params: query,
      body: pollBody,
      headers: { "Content-Type": "application/x-www-form-urlencoded" }
    });

    messageId = polled.C ?? messageId;
    const messages = polled.M ?? [];
    const error = messages.find(message => message.M === "error")?.A?.[0]?.Details;
    if (error) throw new Error("Ошибка отчёта: " + error);

    fileCode = messages.find(message => message.M === "complete")?.A?.[0]?.Data;
  }

  if (!fileCode) throw new Error("Время ожидания формирования отчёта истекло");

  const file = await requestPortal(session, "files/" + encodeURIComponent(fileCode));
  return { html: file.text, start, end };
}

const SAME_YEAR_MONTHS = {
  "Январь": 0, "Февраль": 1, "Март": 2, "Апрель": 3,
  "Май": 4, "Июнь": 5, "Июль": 6, "Август": 7,
  "Сентябрь": 8, "Октябрь": 9, "Ноябрь": 10, "Декабрь": 11
};

const SCHOOL_YEAR_MONTHS = {
  "Сентябрь": 8, "Октябрь": 9, "Ноябрь": 10, "Декабрь": 11,
  "Январь": 12, "Февраль": 13, "Март": 14, "Апрель": 15,
  "Май": 16, "Июнь": 17, "Июль": 18, "Август": 19
};

// The portal's StudentTotal report already applies the institution's averaging
// setting, assignment weights and overdue mandatory work. Do not infer weights
// from the marks/dots matrix or assume a school's minimum grade.
function reportColumns(rows) {
  const grid = [];
  for (const [r, row] of rows.entries()) {
    grid[r] ??= [];
    let c = 0;
    for (const cell of row.querySelectorAll(":scope > th, :scope > td")) {
      while (grid[r][c]) c++;
      const width = Math.min(1000, Math.max(1, Number(cell.getAttribute("colspan")) || 1));
      const height = Math.min(rows.length, Math.max(1, Number(cell.getAttribute("rowspan")) || 1));
      for (let y = r; y < Math.min(rows.length, r + height); y++) {
        grid[y] ??= [];
        for (let x = c; x < c + width; x++) grid[y][x] = cell;
      }
      c += width;
    }
  }
  return grid;
}

function reportCellText(cell) {
  return String(cell?.structuredText || cell?.text || "").replace(/\s+/g, " ").trim();
}

function portalAverageKind(label) {
  if (/средне\s*взвеш|ср\.?\s*взв\.?/i.test(label)) return "weighted";
  if (/среднеарифмет|сред\.?\s*арифм/i.test(label)) return "arithmetic";
  // The documented report labels the configured school average “Средн. оценка”,
  // even when it is weighted. Preserve that distinction (mode not explicit).
  if (/средн(?:яя|ий|ее|\.)?\s*(?:оценк[аеи]|балл)|ср\.\s*(?:оценк[аеи]|балл)/i.test(label)) return "configured";
  return null;
}

function parsePortalAverages(table, rows) {
  const headers = reportColumns(table.querySelectorAll("tr").slice(0, 2));
  const columns = [];
  for (let c = 1; c < (headers[1]?.length ?? 0); c++) {
    const upper = headers[0]?.[c], lower = headers[1]?.[c];
    const label = [...new Set([upper, lower].filter(Boolean))].map(reportCellText).filter(Boolean).join(" ");
    const kind = portalAverageKind(label);
    if (kind) columns.push({ c, label, kind });
  }
  if (!columns.length) return [];
  const results = [];
  for (const row of rows) {
    const subject = reportCellText(row.querySelector("td:nth-child(1)"));
    if (!subject) continue;
    const cells = reportColumns([row])[0] ?? [];
    const values = columns.flatMap(({ c, label, kind }) => {
      const raw = reportCellText(cells[c]);
      if (!/^[1-5](?:[.,]\d+)?$/.test(raw)) return [];
      const value = Number(raw.replace(",", "."));
      return value >= 1 && value <= 5 ? [{ label, kind, value }] : [];
    });
    if (values.length) results.push({ subject, values });
  }
  return results;
}

export function parseJournal(html, start, end) {
  const root = parse(html);
  const table = root.querySelector("table.table-print");
  if (!table) throw new Error("В отчёте не найдена таблица успеваемости");

  const dayHeaders = table.querySelectorAll("tr:nth-child(2) > th");
  const monthHeaders = table.querySelectorAll("tr:nth-child(1) > th[colspan]");
  const days = dayHeaders.map(header => Number(header.text.trim()));
  const sameYear = start.getFullYear() === end.getFullYear();
  const monthMap = sameYear ? SAME_YEAR_MONTHS : SCHOOL_YEAR_MONTHS;
  const dates = [];

  for (const header of monthHeaders) {
    const monthName = header.text.trim();
    const monthNumber = monthMap[monthName];
    const length = Number(header.getAttribute("colspan") ?? 0);
    if (!Number.isInteger(monthNumber) || !length) continue;

    const offset = dates.length;
    for (let index = offset; index < offset + length; index++) {
      if (!days[index]) {
        dates.push(null);
        continue;
      }
      const date = new Date(start);
      date.setDate(days[index]);
      date.setMonth(monthNumber);
      dates.push(date);
    }
  }

  const marks = [];
  const dots = [];
  const absences = [];
  const rows = table.querySelectorAll("tr").slice(2);

  for (const row of rows) {
    const subject = row.querySelector("td:nth-child(1)")?.text.trim();
    if (!subject) continue;

    const cells = row.querySelectorAll("td:not([class])");
    cells.forEach((cell, index) => {
      const date = dates[index];
      const content = cell.text.trim();
      if (!date || !content) return;

      const dateKey = date.getFullYear() + "-" +
        String(date.getMonth() + 1).padStart(2, "0") + "-" +
        String(date.getDate()).padStart(2, "0");

      for (const mark of content.match(/\d/g) ?? []) {
        marks.push({ key: subject + "|" + dateKey + "|" + mark, subject, date: dateKey, mark });
      }
      for (const dot of content.match(/\./g) ?? []) {
        dots.push({ key: subject + "|" + dateKey + "|.", subject, date: dateKey });
      }
      for (const type of content.match(/[А-Яа-яЁё]+/g) ?? []) {
        absences.push({ key: subject + "|" + dateKey + "|" + type, subject, date: dateKey, type });
      }
    });
  }

  if (!rows.length) throw new Error("В отчёте нет строк с предметами");
  return { marks, dots, absences, portalAverages: parsePortalAverages(table, rows), range: { start: dateToPortal(start), end: dateToPortal(end) } };
}

function portalDateAtOffset(daysFromToday = 0, utcOffset = 5) {
  const shifted = new Date(Date.now() + utcOffset * 60 * 60 * 1000);
  const date = new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() + daysFromToday));
  return date.getUTCFullYear() + "-" + String(date.getUTCMonth() + 1).padStart(2, "0") + "-" + String(date.getUTCDate()).padStart(2, "0");
}

function findDiaryStudentId(diaryInit, reportFilters) {
  // The documented NetCity browser flow uses students[0].studentId from
  // /student/diary/init. Keep report SID only as a fallback.
  const sources = reportFilters?.filterSources ?? [];
  const studentSource = sources.find(source => source.filterId === "SID");
  const reportStudentId = studentSource?.defaultValue ?? studentSource?.items?.[0]?.value;
  const candidates = [
    diaryInit?.students?.[0]?.studentId,
    diaryInit?.currentStudent?.studentId,
    diaryInit?.currentStudent?.id,
    diaryInit?.currentStudentId,
    diaryInit?.studentId,
    diaryInit?.student?.studentId,
    diaryInit?.student?.id,
    diaryInit?.students?.[0]?.id,
    reportStudentId
  ];
  const found = candidates.find(value => value !== undefined && value !== null && String(value).trim() !== "");
  return found === undefined ? null : String(found);
}

async function getStudentDiaryData(session, diaryInit, context, reportFilters) {
  // The diary init endpoint differs between NetCity installations. The SID
  // report filter is the same student identifier used by the working grades report.
  const studentId = diaryInit?.students?.[0]?.studentId ?? findDiaryStudentId(diaryInit, reportFilters);
  // NetSchool's appContext.yearId maps to context.year.id. The older
  // schoolyear.id field is used by reports as SCHOOLYEARID and is not
  // guaranteed to be the same identifier expected by student/diary.
  const yearId = context?.year?.id ?? context?.yearId ??
    context?.currentYearId ?? context?.currentYear?.id ??
    diaryInit?.yearId ?? diaryInit?.year?.id ?? context?.schoolyear?.id;
  if (!studentId) throw new Error("NetCity не вернул studentId из student/diary/init или фильтра SID");
  if (yearId === undefined || yearId === null || String(yearId).trim() === "") {
    throw new Error("NetCity не вернул yearId текущего учебного года в context");
  }
  // NetSchool's own client takes the initial weekStart from
  // student/diary/init and requests an exclusive end date exactly 7 days later.
  // Recomputing Monday..Sunday locally can produce a range the portal rejects.
  const initialWeekStart = diaryInit?.weekStart ? new Date(diaryInit.weekStart) : null;
  if (!initialWeekStart || Number.isNaN(initialWeekStart.getTime())) {
    throw new Error("NetCity не вернул weekStart из student/diary/init");
  }
  const schedule = [];
  const assignmentMap = new Map();

  for (let week = 0; week < 2; week++) {
    const start = new Date(initialWeekStart);
    start.setUTCDate(start.getUTCDate() + week * 7);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
    const dateText = value => value.toISOString().slice(0, 10);
    let diary;
    try {
      diary = await portalJson(session, "student/diary", {
        // Match the published NetSchool client exactly: only the required query parameters.
        minimalHeaders: true,
        headers: { Referer: PORTAL + "/angular/school/studentdiary/" },
        params: {
          studentId,
          weekStart: dateText(start),
          weekEnd: dateText(end),
          yearId
        }
      });
    } catch (error) {
      // The current week is essential. If the portal blocks a future week,
      // keep the valid current-week timetable instead of discarding everything.
      if (week === 0) {
        throw new Error(String(error?.message ?? error) + " (период " + dateText(start) + " — " + dateText(end) + ")");
      }
      console.warn("Next NetCity diary week unavailable:", error?.message ?? "unknown error");
      break;
    }
    for (const day of diary.weekDays ?? []) {
      const lessons = [];
      for (const lesson of day.lessons ?? []) {
        const subject = lesson.subjectName ?? "Предмет не указан";
        const lessonDate = String(day.date ?? lesson.day ?? "").slice(0, 10);
        const assignments = [];
        for (const assignment of lesson.assignments ?? []) {
          const item = {
            id: assignment.id ?? assignment.assignmentId ?? null,
            subject,
            date: lessonDate,
            dueDate: String(assignment.dueDate ?? "").slice(0, 10),
            title: assignment.assignmentName ?? "Задание",
            typeId: assignment.typeId ?? null,
            mark: assignment.mark?.mark ?? assignment.mark?.value ?? null,
            description: "",
            teacher: "",
            attachments: []
          };
          if (item.id !== null) assignmentMap.set(String(item.id), item);
          assignments.push(item);
        }
        lessons.push({
          date: lessonDate,
          number: lesson.number ?? null,
          startTime: lesson.startTime ?? "",
          endTime: lesson.endTime ?? "",
          subject,
          room: lesson.room ?? "",
          assignments
        });
      }
      schedule.push({ date: String(day.date ?? "").slice(0, 10), lessons });
    }
  }

  const upcoming = [...assignmentMap.values()]
    .filter(item => item.id !== null && item.dueDate && item.dueDate >= portalDateAtOffset(0) && item.dueDate <= portalDateAtOffset(14) && item.mark === null)
    .slice(0, 20);
  for (const assignment of upcoming) {
    try {
      const detail = await portalJson(session, "student/diary/assigns/" + encodeURIComponent(assignment.id), { params: { studentId } });
      assignment.title = detail.assignmentName || assignment.title;
      assignment.description = detail.description || "";
      assignment.teacher = (detail.teachers ?? []).map(item => item.name).filter(Boolean).join(", ") || detail.teacher?.name || "";
      assignment.attachments = (detail.attachments ?? []).map(item => item.originalFileName || item.name).filter(Boolean);
    } catch (error) {
      console.warn("Assignment details unavailable:", assignment.id, error?.message ?? "unknown error");
    }
  }
  return { schedule, assignments: [...assignmentMap.values()] };
}

async function fetchCurrentSnapshot(env, credentials, schoolId, includeSchedule = false) {
  const { session, context, reportFilters, schoolCard, diaryInit } = await loginPortal(env, credentials, schoolId);
  try {
    const report = await getJournalHtml(session, context, reportFilters, schoolCard);
    const snapshot = parseJournal(report.html, report.start, report.end);
    if (includeSchedule) {
      try {
        const diaryData = await getStudentDiaryData(session, diaryInit, context, reportFilters);
        snapshot.schedule = diaryData.schedule;
        snapshot.assignments = diaryData.assignments;
        snapshot.scheduleFetchedAt = Date.now();
        snapshot.scheduleError = null;
      } catch (error) {
        snapshot.schedule = [];
        snapshot.assignments = [];
        snapshot.scheduleFetchedAt = Date.now();
        snapshot.scheduleError = error?.message ?? "Не удалось получить расписание";
        console.warn("NetCity schedule fetch failed:", snapshot.scheduleError);
      }
    }
    return snapshot;
  } finally {
    const logoutBody = new URLSearchParams({
      at: session.accessToken,
      ver: session.version
    }).toString();
    try {
      await requestPortal(session, "../asp/logout.asp", {
        method: "POST",
        body: logoutBody,
        headers: { "Content-Type": "application/x-www-form-urlencoded" }
      });
    } catch (error) {
      console.warn("NetCity logout warning:", error?.message ?? "unknown error");
    }
  }
}

export async function fetchCurrentSchedule(env, userId) {
  const record = await multiStateRequest(env, "/user?id=" + encodeURIComponent(userId), "GET");
  const user = record?.user;
  let credentials;
  let schoolId;
  if (user?.active && user?.encryptedCredentials) {
    credentials = await decryptCredentials(env.WEBHOOK_SECRET, user.encryptedCredentials);
    schoolId = user.schoolId;
  } else if (String(userId) === String(env.TELEGRAM_USER_ID) && env.NETCITY_LOGIN && env.NETCITY_PASSWORD) {
    credentials = { login: env.NETCITY_LOGIN, password: env.NETCITY_PASSWORD };
    schoolId = Number(env.NETCITY_SCHOOL_ID || SCHOOL_ID);
  } else {
    throw new Error("Активное подключение NetCity не найдено. Подключи дневник командой /start.");
  }

  const { session, context, reportFilters, diaryInit } = await loginPortal(env, credentials, schoolId);
  try {
    return await getStudentDiaryData(session, diaryInit, context, reportFilters);
  } finally {
    const logoutBody = new URLSearchParams({ at: session.accessToken, ver: session.version }).toString();
    try {
      await requestPortal(session, "../asp/logout.asp", {
        method: "POST",
        body: logoutBody,
        headers: { "Content-Type": "application/x-www-form-urlencoded" }
      });
    } catch (error) {
      console.warn("NetCity schedule logout warning:", error?.message ?? "unknown error");
    }
  }
}

async function multiStateRequest(env, path, method = "GET", body) {
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const response = await stub.fetch("https://diary-state" + path, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  if (!response.ok) throw new Error("Не удалось получить состояние мониторинга");
  return method === "GET" ? response.json() : null;
}

async function decryptCredentials(secret, encrypted) {
  const material = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("IstiS credentials encryption v1:" + secret));
  const key = await crypto.subtle.importKey("raw", material, "AES-GCM", false, ["decrypt"]);
  const decode = value => {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
    return Uint8Array.from(binary, char => char.charCodeAt(0));
  };
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: decode(encrypted.iv) }, key, decode(encrypted.data));
  return JSON.parse(new TextDecoder().decode(plain));
}

async function stateRequest(env, userId, method, snapshot) {
  const path = "/user-snapshot?id=" + encodeURIComponent(userId);
  if (method === "GET") return multiStateRequest(env, path, "GET");
  return multiStateRequest(env, path, "PUT", snapshot);
}

function scheduleSignature(schedule = []) {
  return JSON.stringify((schedule ?? []).map(day=>({
    date: day.date,
    lessons: (day.lessons ?? []).map(lesson=>({
      number: lesson.number ?? null,
      startTime: lesson.startTime ?? "",
      endTime: lesson.endTime ?? "",
      subject: lesson.subject ?? "",
      room: lesson.room ?? ""
    }))
  })));
}

function diffItems(previous = [], current = []) {
  const seen = new Set(previous.map(item => item.key));
  return current.filter(item => !seen.has(item.key));
}

const DIARY_NOTIFICATION_HISTORY_DAYS = 7;

export function isRecentDiaryEvent(event, now = Date.now()) {
  const kind = String(event?.kind ?? "");
  if (!["mark", "dot", "absence"].includes(kind)) return true;
  const date = String(event?.item?.date ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const cutoff = new Date(now - DIARY_NOTIFICATION_HISTORY_DAYS * 86400000).toISOString().slice(0, 10);
  return date >= cutoff;
}

// Array.filter passes (value, index, array). Wrap the predicate so an index
// can never be mistaken for the current timestamp by isRecentDiaryEvent.
export function filterRecentDiaryEvents(events, now = Date.now()) {
  return (Array.isArray(events) ? events : []).filter(event => isRecentDiaryEvent(event, now));
}

function formatDate(value) {
  const [year, month, day] = value.split("-");
  return day + "." + month + "." + year;
}

async function sendTelegramText(env, chatId, text, parseMode = null) {
  const payload = { chat_id: chatId, text };
  if (parseMode) payload.parse_mode = parseMode;
  const response = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error("Не удалось отправить уведомление в Telegram");
}

async function persistUserNotifications(env, userId, events) {
  if (!userId || !events?.length) return;
  const notifications = events.map(event => {
    const item = event.item ?? {};
    const kind = String(event.kind ?? "event");
    const identity = String(item.key ?? item.id ?? JSON.stringify(item));
    let title = "Новое событие", detail = String(item.subject ?? ""), icon = "•";
    if (kind === "mark") { title = "Новая оценка: " + String(item.mark ?? "—"); icon = "✧"; }
    else if (kind === "dot") { title = "Новая точка в дневнике"; detail = [detail, item.value ?? item.title].filter(Boolean).join(" · "); icon = "•"; }
    else if (kind === "absence") { title = "Отметка посещаемости"; detail = [detail, item.type ?? item.value].filter(Boolean).join(" · "); icon = "!"; }
    else if (kind === "homework") { title = "Скоро срок сдачи задания"; detail = [detail, item.title ?? "Домашнее задание"].filter(Boolean).join(" · "); icon = "✓"; }
    else if (kind === "schedule") { title = "Расписание изменилось"; detail = item.title || "Проверь актуальные занятия"; icon = "▦"; }
    return {
      key: kind + "|" + identity, type: kind, title, detail,
      date: String(item.date ?? item.dueDate ?? new Date().toISOString().slice(0, 10)),
      icon, createdAt: Date.now()
    };
  });
  await multiStateRequest(env, "/notifications?userId=" + encodeURIComponent(String(userId)), "POST", { notifications });
}

export async function sendDiaryNotifications(env, chatId, events, onDelivered = () => {}) {
  if (!events.length) return;

  const html = value => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const lines = events.map(event => {
    const item = event.item ?? {};
    if (event.kind === "mark") return "🔷 <b>НОВАЯ ОЦЕНКА</b>\n<code>" + html(item.mark) + "</code> · " + html(item.subject) + "\n<i>" + html(formatDate(item.date)) + "</i>";
    if (event.kind === "dot") return "🔹 <b>НОВАЯ ТОЧКА</b>\n" + html(item.subject) + "\n<i>" + html(formatDate(item.date)) + "</i>";
    if (event.kind === "homework") return "📘 <b>СРОК ЗАДАНИЯ</b>\n" + html(item.title || "Задание") + " — " + html(item.subject) + (item.description ? "\n" + html(item.description.slice(0, 180)) : "");
    return "⚠️ <b>ОТМЕТКА ПОСЕЩАЕМОСТИ</b>\n" + html(item.type) + " — " + html(item.subject) + "\n<i>" + html(formatDate(item.date)) + "</i>";
  });

  const chunks = [];
  let chunk = "", items = [];
  for (const [index, line] of lines.entries()) {
    if (chunk && (chunk + "\n" + line).length > 3500) {
      chunks.push({text:chunk,events:items});
      chunk = line; items = [];
    } else {
      chunk = chunk ? chunk + "\n" + line : line;
    }
    items.push(events[index]);
  }
  if (chunk) chunks.push({text:chunk,events:items});

  try {
    for (const chunk of chunks) {
      await sendTelegramText(env, chatId, chunk.text, "HTML");
      onDelivered(chunk.events);
    }
  } catch (error) {
    console.error("Telegram notification error:", error?.message ?? "unknown error");
    throw error;
  }

  if (String(chatId) === String(env.TELEGRAM_USER_ID)) {
    try {
      const { sendWebPushNotifications } = await import("./push.js");
      await sendWebPushNotifications(env, events);
    } catch (error) {
      console.warn("Web push notification error:", error?.message ?? "unknown error");
    }
  }
}


function smartLocalClock(offset) {
  const local = new Date(Date.now() + offset * 60 * 60 * 1000);
  const date = local.getUTCFullYear() + "-" + String(local.getUTCMonth()+1).padStart(2,"0") + "-" + String(local.getUTCDate()).padStart(2,"0");
  return { date, minutes: local.getUTCHours()*60 + local.getUTCMinutes(), local };
}

function numericAverage(items) {
  const values = (items ?? []).map(item => Number(item.mark)).filter(Number.isFinite);
  return values.length ? values.reduce((sum,value)=>sum+value,0)/values.length : null;
}

async function sendSmartNotifications(env, chatId, current, previous, preferences, events = []) {
  const extras = { morningSummary: true, eveningSummary: false, nextLesson: true, weakSubjectAlert: true, achievements: true, ...(preferences.extras ?? {}) };
  const offset = Math.max(-12, Math.min(14, Number(preferences.quietHours?.utcOffset ?? 5)));
  const clock = smartLocalClock(offset);
  const date = clock.date;
  const state = current.smartState ?? previous?.smartState ?? { digestDates: {}, nextLessonKeys: [], achievementKeys: [], weakAlertAt: {} };
  state.digestDates ??= {};
  state.nextLessonKeys ??= [];
  state.achievementKeys ??= [];
  state.weakAlertAt ??= {};
  // Smart notifications contain Telegram HTML markup; always render it.
  const send = async (message, parseMode = "HTML") => {
    try { await sendTelegramText(env, chatId, message, parseMode); return true; }
    catch (error) { console.warn("Smart notification failed:", error?.message ?? "unknown error"); return false; }
  };
  const html = value => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const lessonsToday = (current.schedule ?? []).find(day=>day.date===date)?.lessons ?? [];
  const tomorrowDate = new Date(clock.local); tomorrowDate.setUTCDate(tomorrowDate.getUTCDate()+1);
  const tomorrow = tomorrowDate.getUTCFullYear()+"-"+String(tomorrowDate.getUTCMonth()+1).padStart(2,"0")+"-"+String(tomorrowDate.getUTCDate()).padStart(2,"0");
  const tasks = (current.assignments ?? []).filter(item=>item.dueDate===date || item.dueDate===tomorrow);
  const dateLabel = value => { const [y,m,d]=value.split("-"); return d+"."+m; };

  if (extras.morningSummary && clock.minutes >= 420 && clock.minutes < 440 && state.digestDates.morning !== date) {
    const lines = ["🔷 <b>ISTIS</b> <i>· ДОБРОЕ УТРО</i>", "━━━━━━━━━━━━━━━━━━━━", "", "☀️ <b>ТВОЙ УЧЕБНЫЙ ДЕНЬ</b>", "Расписание на сегодня:", ""];
    if (lessonsToday.length) {
      lines.push("📚 <b>Сегодня пары:</b>", "");
      for (const lesson of lessonsToday) {
        const time = lesson.startTime || (lesson.number ? "Пара " + lesson.number : "Время не указано");
        lines.push("🕒 <b>" + html(time) + " — " + html(lesson.subject) + "</b>");
        if (lesson.room) lines.push("📍 Ауд. " + html(lesson.room));
        lines.push("");
      }
      if (lines[lines.length - 1] === "") lines.pop();
    } else lines.push("На сегодня в сохранённом расписании пар нет.");
    const dueToday = tasks.filter(item=>item.dueDate===date);
    const dueTomorrow = tasks.filter(item=>item.dueDate===tomorrow);
    if (dueToday.length) lines.push("", "📘 Заданий на сегодня: " + dueToday.length);
    if (dueTomorrow.length) lines.push("Заданий на завтра: " + dueTomorrow.length);
    if (!current.schedule?.length && !current.assignments?.length) lines.push("Расписание и задания пока недоступны в NetCity.");
    lines.push("", "━━━━━━━━━━━━━━━━━━━━", "<i>Хорошего учебного дня! 💙</i>");
    if (await send(lines.join("\n"), "HTML")) state.digestDates.morning = date;
  }

  if (extras.eveningSummary && clock.minutes >= 1140 && clock.minutes < 1160 && state.digestDates.evening !== date) {
    const newMarks = events.filter(event=>event.kind==="mark").length;
    const newDots = events.filter(event=>event.kind==="dot").length;
    const newAbsences = events.filter(event=>event.kind==="absence").length;
    const dueTomorrow = tasks.filter(item=>item.dueDate===tomorrow);
    const lines = ["🌙 <b>Итоги учебного дня</b>","","Новые оценки: "+newMarks,"Новые точки: "+newDots,"Новые отметки посещаемости: "+newAbsences];
    if (dueTomorrow.length) lines.push("","📘 На завтра заданий: "+dueTomorrow.length);
    if (await send(lines.join("\n"))) state.digestDates.evening = date;
  }

  if (extras.nextLesson) {
    const upcoming = lessonsToday.map(lesson=>{
      const match=String(lesson.startTime??"").match(/^(\d{1,2}):(\d{2})/);
      if(!match)return null;
      const start=Number(match[1])*60+Number(match[2]);
      return {lesson,start,key:date+"|"+lesson.startTime+"|"+lesson.subject};
    }).filter(Boolean).filter(item=>item.start-clock.minutes>=0&&item.start-clock.minutes<=15&&!state.nextLessonKeys.includes(item.key)).sort((a,b)=>a.start-b.start)[0];
    if(upcoming) {
      const lesson=upcoming.lesson;
      const minutesLeft=upcoming.start-clock.minutes;
      const minuteWord=minutesLeft%10===1&&minutesLeft%100!==11?"минуту":minutesLeft%10>=2&&minutesLeft%10<=4&&(minutesLeft%100<12||minutesLeft%100>14)?"минуты":"минут";
      const msg="🔔 <b>НАПОМИНАНИЕ О ЗАНЯТИИ</b>\n━━━━━━━━━━━━━━━━━━\n\nСледующее занятие начнётся через <b>"+minutesLeft+" "+minuteWord+"</b>.\n\n<b>Время:</b> "+html(lesson.startTime)+"\n<b>Дисциплина:</b> "+html(lesson.subject || "Занятие")+(lesson.room?"\n<b>Аудитория:</b> "+html(lesson.room):"")+"\n\n<i>Желаем продуктивного учебного дня!</i>\n<b>ISTIS · Учебный помощник</b>";
      if(await send(msg)) state.nextLessonKeys=[...state.nextLessonKeys,upcoming.key].slice(-200);
    }
  }

  if (extras.weakSubjectAlert) {
    for (const event of events.filter(item=>item.kind==="mark"&&item.item?.subject)) {
      const subject=event.item.subject;
      const recent=(current.marks??[]).filter(item=>item.subject===subject).sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,5);
      const average=numericAverage(recent);
      const last=Number(state.weakAlertAt[subject]??0);
      if(average!==null&&recent.length>=3&&average<3.5&&Date.now()-last>7*24*60*60*1000) {
        const msg="📉 <b>Обрати внимание на предмет</b>\n\n"+html(subject)+"\nСредний балл последних "+recent.length+" оценок: "+average.toFixed(2)+". Возможно, стоит уделить предмету больше внимания.";
        if(await send(msg)) state.weakAlertAt[subject]=Date.now();
      }
    }
  }

  if (extras.achievements) {
    const average=numericAverage(current.marks);
    const oldAverage=numericAverage(previous?.marks);
    for(const threshold of [4,4.5,5]) {
      const key="average-"+threshold;
      if(average!==null&&average>=threshold&&(oldAverage===null||oldAverage<threshold)&&!state.achievementKeys.includes(key)) {
        if(await send("🏆 <b>Новое достижение!</b>\n\nСредний балл достиг "+threshold.toFixed(1)+". Отличная работа!")) state.achievementKeys.push(key);
      }
    }
    const absentDates=new Set((current.absences??[]).map(item=>String(item.date??"").slice(0,10)));
    const studyDays=(current.schedule??[]).filter(day=>day.date<=date&&(day.lessons??[]).length).map(day=>day.date).sort().reverse();
    let streak=0;
    for(const day of studyDays) { if(absentDates.has(day)) break; streak++; }
    const oldStudyDays=(previous?.schedule??[]).filter(day=>day.date<=date&&(day.lessons??[]).length).map(day=>day.date);
    const oldAbsent=new Set((previous?.absences??[]).map(item=>String(item.date??"").slice(0,10)));
    let oldStreak=0; for(const day of [...oldStudyDays].sort().reverse()){if(oldAbsent.has(day))break;oldStreak++;}
    for(const milestone of [5,10,20]) {
      const key="attendance-"+milestone;
      if(streak>=milestone&&oldStreak<milestone&&!state.achievementKeys.includes(key)) {
        if(await send("🏅 <b>Достижение: "+milestone+" учебных дней без зафиксированных пропусков!</b>\n\nПродолжай в том же духе.")) state.achievementKeys.push(key);
      }
    }
  }

  current.smartState = state;
}

function knownAlreadySentOwnerDiaryKeys(userId) {
  if (String(userId) !== "1731939621") return [];
  return [
    "mark|Предоставление туроператорских услуг|2026-12-04|5",
    "mark|Предоставление туроператорских услуг|2026-12-07|4",
    "mark|Предоставление туроператорских услуг|2026-12-07|5",
    "absence|Сервисная деятельность в туризме и гостеприимстве|2026-12-08|ОТ",
    "absence|Историко-культурное наследие региона|2026-12-07|ОТ"
  ];
}

async function monitorUser(env, user) {
  const credentials = await decryptCredentials(env.WEBHOOK_SECRET, user.encryptedCredentials);
  const previous = await stateRequest(env, user.userId, "GET");
  // Keep the 10-minute grades/attendance poll independent from the timetable API.
  // Timetable requests are isolated from time-critical Telegram notifications.
  // NetCity currently returns HTTP 403 for student/diary; do not let that slow notifications.
  const current = await fetchCurrentSnapshot(env, credentials, user.schoolId, false);
  current.schedule = previous?.schedule ?? [];
  current.assignments = previous?.assignments ?? [];
  current.scheduleFetchedAt = previous?.scheduleFetchedAt ?? null;
  current.scheduleError = previous?.scheduleError ?? null;

  // Schedule polling is intentionally separate from the 10-minute grade monitor.
  current.scheduleChangePending = Boolean(previous?.scheduleChangePending);
  const preferencesResult = await multiStateRequest(env, "/preferences?id=" + encodeURIComponent(user.userId), "GET");
  const preferences = { ...(preferencesResult.preferences ?? defaultUserPreferences()), extras: { ...(preferencesResult.preferences?.extras ?? {}), weakSubjectAlert: false, achievements: false } };
  if (!previous) {
    current.notificationBaselineVersion = 2;
    current.pendingNotifications = [];
    await stateRequest(env, user.userId, "PUT", current);
    await sendTelegramText(env, user.chatId,
      "Мониторинг дневника подключён. Сохранено начальное состояние: " +
      current.marks.length + " оценок, " + current.dots.length +
      " точек и " + current.absences.length +
      " отметок посещаемости. Новые события буду отправлять автоматически."
    );
    await updateMonitorStatus(env, user.userId, { lastCheckedAt: Date.now(), lastError: null, lastEventCount: 0 });
    return { initialized: true, userId: user.userId };
  }
  // One-time rebaseline: older snapshots may use outdated event identities.
  // Treat the current diary as known history and discard any queued legacy events.
  if (Number(previous.notificationBaselineVersion ?? 0) < 2) {
    current.notificationBaselineVersion = 2;
    current.pendingNotifications = [];
    current.remindedAssignmentIds = previous.remindedAssignmentIds ?? [];
    current.smartState = previous.smartState ?? {};
    await stateRequest(env, user.userId, "PUT", current);
    await updateMonitorStatus(env, user.userId, { lastCheckedAt: Date.now(), lastError: null, lastEventCount: 0 });
    return { rebaselined: true, userId: user.userId };
  }
  current.notificationBaselineVersion = 2;
  const events = [
    ...diffItems(previous.marks, current.marks).map(item => ({ kind: "mark", item })),
    ...diffItems(previous.dots, current.dots).map(item => ({ kind: "dot", item })),
    ...diffItems(previous.absences, current.absences).map(item => ({ kind: "absence", item }))
  ].filter(event => isRecentDiaryEvent(event));
  const offset = Math.max(-12, Math.min(14, Number(preferences.quietHours?.utcOffset ?? 5)));
  const shifted = new Date(Date.now() + offset * 60 * 60 * 1000);
  const tomorrow = new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() + 1));
  const tomorrowKey = tomorrow.getUTCFullYear() + "-" + String(tomorrow.getUTCMonth() + 1).padStart(2, "0") + "-" + String(tomorrow.getUTCDate()).padStart(2, "0");
  const alreadyReminded = new Set(previous.remindedAssignmentIds ?? []);
  const homeworkReminders = (current.assignments ?? [])
    .filter(item => item.id !== null && item.dueDate === tomorrowKey && item.mark === null && !alreadyReminded.has(String(item.id)))
    .map(item => ({ kind: "homework", item }));
  current.remindedAssignmentIds = [...alreadyReminded, ...homeworkReminders.map(event => String(event.item.id))].slice(-1000);
  const eligible = filterEventsByPreferences([...events, ...homeworkReminders], preferences);
  const pendingMap = new Map();
  for (const event of [...(previous.pendingNotifications ?? []).filter(event => isRecentDiaryEvent(event)), ...eligible]) {
    const identity = event.kind + "|" + String(event.item?.key ?? event.item?.id ?? JSON.stringify(event.item));
    pendingMap.set(identity, event);
  }
  const pending = [...pendingMap.values()].slice(-100);
  if (isQuietTime(preferences)) {
    current.pendingNotifications = pending;
  } else {
    current.pendingNotifications = [];
    // Atomic persistent deduplication for grades, dots and absences.
    // Seed from the previous snapshot (already known history), then claim only
    // newly discovered events. This survives Worker restarts and overlapping runs.
    const diaryKinds = new Set(["mark", "dot", "absence"]);
    const eventIdentity = event => String(event?.item?.key ?? [
      event?.item?.subject, event?.item?.date,
      event?.kind === "mark" ? event?.item?.mark : event?.item?.type
    ].join("|"));
    const diaryPending = pending.filter(event => diaryKinds.has(event.kind));
    // Keep events queued during quiet hours eligible: they already exist in
    // the previous snapshot, but must not be absorbed into the known baseline.
    const queuedKeys = new Set(diaryPending.map(event => event.kind + "|" + eventIdentity(event)));
    const baselineKeys = knownAlreadySentOwnerDiaryKeys(user.userId);
    for (const kind of diaryKinds) {
      for (const item of previous?.[kind === "mark" ? "marks" : kind === "dot" ? "dots" : "absences"] ?? []) {
        const key = kind + "|" + String(item.key ?? [item.subject, item.date, item.mark ?? item.type].join("|"));
        if (!queuedKeys.has(key)) baselineKeys.push(key);
      }
    }
    const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
    const response = await stub.fetch("https://diary-state/diary-notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: String(user.userId),
        baselineKeys,
        keys: diaryPending.map(event => event.kind + "|" + eventIdentity(event))
      })
    });
    if (!response.ok) throw new Error("Не удалось проверить историю отправленных оценок и пропусков");
    const claim = await response.json();
    const allowed = new Set(claim.allowedKeys ?? []);
    const deliverablePending = pending.filter(event =>
      !diaryKinds.has(event.kind) || allowed.has(event.kind + "|" + eventIdentity(event))
    );
    const outstanding = new Set(allowed);
    const delivered = [];
    try {
      await sendDiaryNotifications(env, user.chatId, deliverablePending, batch => {
        delivered.push(...batch);
        for (const event of batch) outstanding.delete(event.kind + "|" + eventIdentity(event));
      });
    } catch (error) {
      // Release only claims acquired by this run that Telegram has not acknowledged.
      const release = await stub.fetch("https://diary-state/diary-notifications/release", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: String(user.userId), keys: [...outstanding] })
      });
      if (!release.ok) console.error("Could not release failed notification claims");
      if (delivered.length) await persistUserNotifications(env, String(user.userId), delivered).catch(() => {});
      throw error;
    }
    // A Mini App history write failure must never re-enable sent Telegram alerts.
    await persistUserNotifications(env, String(user.userId), delivered).catch(error => console.warn("Notification history write failed:", error?.message));
  }
  if (!isQuietTime(preferences)) {
    if (current.scheduleChangePending) {
      try {
        await sendTelegramText(env, user.chatId, "📅 Расписание изменилось. Проверь актуальные пары командой /schedule или открой /today.");
        await persistUserNotifications(env, user.userId, [{ kind: "schedule", item: { key: "schedule|" + String(current.scheduleFetchedAt ?? Date.now()), date: new Date().toISOString().slice(0, 10) } }]);
        current.scheduleChangePending = false;
      } catch (error) { console.warn("Schedule change alert failed:", error?.message ?? "unknown error"); }
    }
    await sendSmartNotifications(env, user.chatId, current, previous, preferences, events);
  }
  await stateRequest(env, user.userId, "PUT", current);
  await updateMonitorStatus(env, user.userId, { lastCheckedAt: Date.now(), lastError: null, lastEventCount: events.length });
  return { initialized: false, userId: user.userId, newEvents: events.length, queued: isQuietTime(preferences) ? pending.length : 0 };
}

function defaultUserPreferences() {
  return {
    notifications: { mark: true, dot: true, absence: true },
    quietHours: { enabled: false, start: "22:00", end: "07:00", utcOffset: 5 },
    subjects: []
  };
}

function filterEventsByPreferences(events, preferences) {
  const notifications = preferences.notifications ?? {};
  const subjects = Array.isArray(preferences.subjects) ? preferences.subjects : [];
  return events.filter(event => {
    if (notifications[event.kind] === false) return false;
    if (subjects.length && !subjects.includes(event.item.subject)) return false;
    return true;
  });
}

function isQuietTime(preferences) {
  const quiet = preferences.quietHours ?? {};
  if (!quiet.enabled) return false;
  const offset = Math.max(-12, Math.min(14, Number(quiet.utcOffset ?? 5)));
  const now = new Date(Date.now() + offset * 60 * 60 * 1000);
  const minutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const toMinutes = (value, fallback) => {
    const match = String(value ?? "").match(/^(\d{1,2}):(\d{2})$/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : fallback;
  };
  const start = toMinutes(quiet.start, 22 * 60);
  const end = toMinutes(quiet.end, 7 * 60);
  if (start === end) return true;
  return start < end ? minutes >= start && minutes < end : minutes >= start || minutes < end;
}

async function updateMonitorStatus(env, userId, status) {
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  await stub.fetch("https://diary-state/user-monitor-status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, ...status })
  });
}

async function deliverDueReminders(env, user) {
  const path = "/reminders?userId=" + encodeURIComponent(user.userId);
  const data = await multiStateRequest(env, path, "GET");
  const due = (data.reminders ?? []).filter(item => Number(item.dueAt) <= Date.now());
  for (const reminder of due) {
    try {
      await sendTelegramText(env, user.chatId, "⏰ Напоминание IstiS\n\n" + reminder.text);
      await multiStateRequest(env, path + "&reminderId=" + encodeURIComponent(reminder.id), "DELETE");
    } catch (error) {
      console.warn("Reminder delivery failed:", error?.message ?? "unknown error");
    }
  }
}

async function monitorLegacyOwner(env) {
  if (!env.NETCITY_LOGIN || !env.NETCITY_PASSWORD || !env.TELEGRAM_USER_ID) return null;
  const ownerId = String(env.TELEGRAM_USER_ID);
  const userResponse = await multiStateRequest(env, "/user?id=" + encodeURIComponent(ownerId), "GET");
  if (userResponse.user?.encryptedCredentials || userResponse.user?.deletedAt) return null;
  const stub = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("owner-diary"));
  const previousResponse = await stub.fetch("https://diary-state/snapshot");
  const previous = previousResponse.ok ? await previousResponse.json() : null;
  // Keep the legacy owner's grade/attendance poll fast as well.
  const current = await fetchCurrentSnapshot(env, { login: env.NETCITY_LOGIN, password: env.NETCITY_PASSWORD }, Number(env.NETCITY_SCHOOL_ID || SCHOOL_ID), false);
  current.schedule = previous?.schedule ?? [];
  current.assignments = previous?.assignments ?? [];
  current.scheduleFetchedAt = previous?.scheduleFetchedAt ?? null;
  current.scheduleError = previous?.scheduleError ?? null;

  // Schedule polling is intentionally separate from the 10-minute grade monitor.
  current.scheduleChangePending = Boolean(previous?.scheduleChangePending);
  const preferencesResult = await multiStateRequest(env, "/preferences?id=" + encodeURIComponent(ownerId), "GET");
  const preferences = { ...(preferencesResult.preferences ?? defaultUserPreferences()), extras: { ...(preferencesResult.preferences?.extras ?? {}), weakSubjectAlert: false, achievements: false } };
  if (!previous) {
    current.notificationBaselineVersion = 2;
    current.pendingNotifications = [];
    current.remindedAssignmentIds = [];
    await stub.fetch("https://diary-state/snapshot", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(current) });
    await sendTelegramText(env, ownerId, "Мониторинг твоего дневника продолжает работать. Начальное состояние сохранено.");
    return { initialized: true, legacyOwner: true };
  }
  // Match the multi-user monitor: silently absorb old diary history once.
  if (Number(previous.notificationBaselineVersion ?? 0) < 2) {
    current.notificationBaselineVersion = 2;
    current.pendingNotifications = [];
    current.remindedAssignmentIds = previous.remindedAssignmentIds ?? [];
    current.smartState = previous.smartState ?? {};
    await stub.fetch("https://diary-state/snapshot", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(current) });
    return { rebaselined: true, legacyOwner: true };
  }
  current.notificationBaselineVersion = 2;
  const events = [
    ...diffItems(previous.marks, current.marks).map(item => ({ kind: "mark", item })),
    ...diffItems(previous.dots, current.dots).map(item => ({ kind: "dot", item })),
    ...diffItems(previous.absences, current.absences).map(item => ({ kind: "absence", item }))
  ].filter(event => isRecentDiaryEvent(event));
  const offset = Math.max(-12, Math.min(14, Number(preferences.quietHours?.utcOffset ?? 5)));
  const shifted = new Date(Date.now() + offset * 60 * 60 * 1000);
  const tomorrow = new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() + 1));
  const tomorrowKey = tomorrow.getUTCFullYear() + "-" + String(tomorrow.getUTCMonth() + 1).padStart(2, "0") + "-" + String(tomorrow.getUTCDate()).padStart(2, "0");
  const alreadyReminded = new Set(previous.remindedAssignmentIds ?? []);
  const homeworkReminders = (current.assignments ?? [])
    .filter(item => item.id !== null && item.dueDate === tomorrowKey && item.mark === null && !alreadyReminded.has(String(item.id)))
    .map(item => ({ kind: "homework", item }));
  current.remindedAssignmentIds = [...alreadyReminded, ...homeworkReminders.map(event => String(event.item.id))].slice(-1000);
  const eligible = filterEventsByPreferences([...events, ...homeworkReminders], preferences);
  const pendingMap = new Map();
  for (const event of [...(previous.pendingNotifications ?? []).filter(event => isRecentDiaryEvent(event)), ...eligible]) {
    const identity = event.kind + "|" + String(event.item?.key ?? event.item?.id ?? JSON.stringify(event.item));
    pendingMap.set(identity, event);
  }
  const pending = [...pendingMap.values()].slice(-100);
  if (isQuietTime(preferences)) current.pendingNotifications = pending;
  else {
    current.pendingNotifications = [];
    const diaryKinds = new Set(["mark", "dot", "absence"]);
    const eventIdentity = event => String(event?.item?.key ?? [
      event?.item?.subject, event?.item?.date,
      event?.kind === "mark" ? event?.item?.mark : event?.item?.type
    ].join("|"));
    const diaryPending = pending.filter(event => diaryKinds.has(event.kind));
    const queuedKeys = new Set(diaryPending.map(event => event.kind + "|" + eventIdentity(event)));
    const baselineKeys = knownAlreadySentOwnerDiaryKeys(ownerId);
    for (const kind of diaryKinds) {
      for (const item of previous?.[kind === "mark" ? "marks" : kind === "dot" ? "dots" : "absences"] ?? []) {
        const key = kind + "|" + String(item.key ?? [item.subject, item.date, item.mark ?? item.type].join("|"));
        if (!queuedKeys.has(key)) baselineKeys.push(key);
      }
    }
    const ledger = env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
    const claimResponse = await ledger.fetch("https://diary-state/diary-notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: ownerId, baselineKeys, keys: diaryPending.map(event => event.kind + "|" + eventIdentity(event)) })
    });
    if (!claimResponse.ok) throw new Error("Не удалось проверить историю уведомлений владельца");
    const claim = await claimResponse.json();
    const allowed = new Set(claim.allowedKeys ?? []);
    const deliverablePending = pending.filter(event => !diaryKinds.has(event.kind) || allowed.has(event.kind + "|" + eventIdentity(event)));
    const outstanding = new Set(allowed);
    const delivered = [];
    try {
      await sendDiaryNotifications(env, ownerId, deliverablePending, batch => {
        delivered.push(...batch);
        for (const event of batch) outstanding.delete(event.kind + "|" + eventIdentity(event));
      });
    } catch (error) {
      // Release only claims acquired by this run that Telegram has not acknowledged.
      const release = await ledger.fetch("https://diary-state/diary-notifications/release", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: ownerId, keys: [...outstanding] })
      });
      if (!release.ok) console.error("Could not release failed notification claims");
      if (delivered.length) await persistUserNotifications(env, ownerId, delivered).catch(() => {});
      throw error;
    }
    // A Mini App history write failure must never re-enable sent Telegram alerts.
    await persistUserNotifications(env, ownerId, delivered).catch(error => console.warn("Notification history write failed:", error?.message));
    if (current.scheduleChangePending) {
      try {
        await sendTelegramText(env, ownerId, "📅 Расписание изменилось. Проверь актуальные пары командой /schedule или открой /today.");
        await persistUserNotifications(env, ownerId, [{ kind: "schedule", item: { key: "schedule|" + String(current.scheduleFetchedAt ?? Date.now()), date: new Date().toISOString().slice(0, 10) } }]);
        current.scheduleChangePending = false;
      } catch (error) { console.warn("Legacy schedule change alert failed:", error?.message ?? "unknown error"); }
    }
  }
  if (!isQuietTime(preferences)) await sendSmartNotifications(env, ownerId, current, previous, preferences, events);
  await stub.fetch("https://diary-state/snapshot", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(current) });
  return { legacyOwner: true, newEvents: events.length, queued: isQuietTime(preferences) ? pending.length : 0 };
}

export async function refreshUserSchedule(env, userId) {
  const userResult = await multiStateRequest(env, "/user?id=" + encodeURIComponent(userId), "GET");
  const user = userResult.user;
  if (!user?.active || !user.encryptedCredentials) throw new Error("Дневник не подключён или мониторинг приостановлен");
  const previous = await stateRequest(env, userId, "GET");
  const credentials = await decryptCredentials(env.WEBHOOK_SECRET, user.encryptedCredentials);
  const fresh = await fetchCurrentSnapshot(env, credentials, user.schoolId, true);
  const merged = {
    ...(previous ?? {}),
    ...fresh,
    pendingNotifications: previous?.pendingNotifications ?? [],
    remindedAssignmentIds: previous?.remindedAssignmentIds ?? [],
    smartState: previous?.smartState ?? {},
    scheduleChangePending: Boolean(previous?.scheduleChangePending)
  };
  await stateRequest(env, userId, "PUT", merged);
  return merged;
}

async function checkGroupChanges(env,user){
  const stub=env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const state=async(action,baseline)=>{
    const res=await stub.fetch("https://diary-state/edition",{method:"POST",body:JSON.stringify({id:user.userId,action,baseline})});
    if(!res.ok)throw new Error("Schedule cache unavailable");
    return res.json();
  };
  const {group,baseline}=await state("watch");
  if(!group)return;
  const {preferences}=await multiStateRequest(env,"/preferences?id="+encodeURIComponent(user.userId));
  const result=timetableDelta(await fetchOfficialGroupSchedule(env),group,baseline);
  if(result.changes.length && preferences?.extras?.groupChanges!==false){
    if(isQuietTime(preferences||{}))return;
    const message="📅 Группа "+group+" · Изменилось расписание на "+result.changes.join(", ")+". Открой календарь в ISTIS.";
    await sendTelegramText(env,user.chatId,message);
    await persistUserNotifications(env,user.userId,[{kind:"schedule",item:{key:"group|"+Date.now(),date:portalDateAtOffset(0),title:message}}]).catch(()=>{});
  }
  if(JSON.stringify(baseline)!==JSON.stringify(result.baseline))await state("baseline",result.baseline);
}

export async function runDiaryMonitor(env, scheduledTime = Date.now()) {
  if (!env.DIARY_STATE || !env.WEBHOOK_SECRET) return { skipped: true, reason: "Persistent storage or encryption secret is not configured" };
  const data = await multiStateRequest(env, "/users/monitor", "GET");
  const users = (data.users ?? []).filter(user => user.active);
  // A single NetCity report may require many SignalR polling requests.
  // Process only one connected account per Cron invocation to keep each
  // invocation safely below Cloudflare's subrequest limit.
  const now = Number(scheduledTime || Date.now());
  const minuteSlot = Math.floor(now / 60000);
  // Do not log in to NetCity every minute for the same account.
  // The documented user-facing monitoring interval is 10 minutes.
  const selected = users
    .filter(user => !Number(user.lastCheckedAt) || now - Number(user.lastCheckedAt) >= 10 * 60 * 1000)
    .sort((a, b) => Number(a.lastCheckedAt || 0) - Number(b.lastCheckedAt || 0))[0] ?? null;
  const results = [];
  if (selected) {
    const statusBefore = await multiStateRequest(env, "/user?id=" + encodeURIComponent(selected.userId), "GET").catch(() => ({}));
    const wasErrorNotified = Boolean(statusBefore.user?.lastErrorNotified);
    try {
      try {
        results.push(await monitorUser(env, selected));
      } catch (firstError) {
        // Retry once in the same scheduled run: temporary portal/network errors
        // should not be reported as a persistent account problem.
        console.warn("Diary monitor first attempt failed; retrying:", firstError?.message ?? "unknown error");
        results.push(await monitorUser(env, selected));
      }
      if (wasErrorNotified) {
        try {
          await sendTelegramText(env, selected.chatId, "🟢 Проверка дневника снова работает. Мониторинг оценок, точек и пропусков восстановлен.");
        } catch (notifyError) {
          console.warn("Diary recovery notification failed:", notifyError?.message ?? "unknown error");
        }
      }
    } catch (error) {
      console.error("Diary monitor failed after retry for user", selected.userId, error?.message ?? "unknown error");
      const status = await multiStateRequest(env, "/user?id=" + encodeURIComponent(selected.userId), "GET").catch(() => ({}));
      const consecutiveErrors = Number(status.user?.consecutiveErrors ?? 0) + 1;
      const shouldNotify = consecutiveErrors >= 3 && !status.user?.lastErrorNotified;
      const reason = String(error?.message ?? "Ошибка мониторинга").slice(0, 240);
      if (shouldNotify) {
        try {
          await sendTelegramText(
            env,
            selected.chatId,
            "⚠️ Не удаётся проверить дневник уже " + consecutiveErrors + " проверки подряд.\nПричина: " + reason + "\nПроверь доступ к аккаунту или подключи его заново командой /start."
          );
          await updateMonitorStatus(env, selected.userId, {
            lastCheckedAt: Date.now(),
            lastError: reason,
            lastEventCount: 0,
            lastErrorNotified: true
          });
        } catch (notifyError) {
          console.warn("Diary error notification failed:", notifyError?.message ?? "unknown error");
          await updateMonitorStatus(env, selected.userId, {
            lastCheckedAt: Date.now(),
            lastError: reason,
            lastEventCount: 0,
            lastErrorNotified: false
          }).catch(() => {});
        }
      } else {
        await updateMonitorStatus(env, selected.userId, {
          lastCheckedAt: Date.now(),
          lastError: reason,
          lastEventCount: 0,
          lastErrorNotified: false
        }).catch(() => {});
      }
    }
    try { await deliverDueReminders(env, selected); } catch (error) {
      console.warn("Reminder scan failed for user", selected.userId, error?.message ?? "unknown error");
    }
  }

  // Keep the legacy owner account on its own 10-minute slot, separate from
  // the rotating multi-user queue.
  if (minuteSlot % 10 === 0) {
    try { await monitorLegacyOwner(env); }
    catch (error) { console.error("Legacy diary monitor failed:", error?.message ?? "unknown error"); }
    const ownerId = String(env.TELEGRAM_USER_ID ?? "");
    if (ownerId && env.NETCITY_LOGIN && env.NETCITY_PASSWORD && !users.some(user => String(user.userId) === ownerId)) {
      const ownerRecord = await multiStateRequest(env, "/user?id=" + encodeURIComponent(ownerId), "GET");
      if (!ownerRecord.user?.encryptedCredentials && !ownerRecord.user?.deletedAt) {
        try { await deliverDueReminders(env, { userId: ownerId, chatId: ownerId }); }
        catch (error) { console.warn("Legacy owner reminder scan failed:", error?.message ?? "unknown error"); }
      }
    }
  }
  if(selected) await checkGroupChanges(env,selected).catch(()=>console.warn("Group timetable check unavailable"));
  return { monitoredUsers: users.length, processedUserId: selected?.userId ?? null, results };
}
