import { getGroup } from "./group-catalog.js";

// Day status and lesson durations come from the official PDF-derived timetable data.

const DEFAULT_DATA_URL = "https://raw.githubusercontent.com/Demonn1706/IstiS-DiaryBot/feature/group-timetables/data/group-schedule.json";
const CHELYABINSK_OFFSET_HOURS = 5;

// Official, date-bounded college announcement (published 23 December 2026).
// Do not infer holidays from a missing daily PDF; after the end date, require
// normal timetable evidence again.
const WINTER_BREAK = Object.freeze({
  start: "2026-12-28",
  end: "2027-01-10",
  resume: "2027-01-11",
  source: "https://www.kistis.susu.ru/index.php/1752-zimnie-kanikuly-43"
});

export function getOfficialHoliday(date) {
  return date >= WINTER_BREAK.start && date <= WINTER_BREAK.end
    ? WINTER_BREAK : null;
}

export function groupScheduleDates(today, dayCount = 21) {
  return Array.from({ length: dayCount }, (_, index) => addDays(today, index));
}

export function resolveGroupScheduleDay(data, date, groupCode) {
  const holiday = getOfficialHoliday(date);
  if (holiday) {
    return { date, status: "holiday", statusSource: holiday.source,
      statusReason: "Зимние каникулы до 10 января включительно. Учёба с 11 января.",
      hasOfficialGroupEntry: false, lessons: [], documentMissing: false };
  }
  const day = data?.days?.[date];
  const documentMissing = !day || !day.groups || typeof day.groups !== "object";
  const hasOfficialGroupEntry = Array.isArray(day?.groups?.[groupCode]);
  const lessons = hasOfficialGroupEntry ? day.groups[groupCode] : [];
  const rawStatus = String(day?.status ?? "").toLowerCase();
  // A group without a column is unknown, even when other groups have classes.
  // An explicit college-wide cancellation is an exception.
  const status = rawStatus === "cancelled" ? "cancelled"
    : !hasOfficialGroupEntry ? "unknown"
    : rawStatus === "unknown" ? "unknown"
    : !lessons.length ? "free"
    : rawStatus === "shortened" ? "shortened" : "study";
  return { date, status, statusSource: day?.statusSource ?? null,
    statusReason: day?.statusReason ?? null, hasOfficialGroupEntry,
    lessons: status === "cancelled" ? [] : lessons, documentMissing };
}

function dateKeyAtOffset(timestamp = Date.now(), offsetHours = CHELYABINSK_OFFSET_HOURS) {
  const shifted = new Date(timestamp + offsetHours * 60 * 60 * 1000);
  return shifted.getUTCFullYear() + "-" +
    String(shifted.getUTCMonth() + 1).padStart(2, "0") + "-" +
    String(shifted.getUTCDate()).padStart(2, "0");
}

function addDays(dateKey, amount) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + amount));
  return date.getUTCFullYear() + "-" +
    String(date.getUTCMonth() + 1).padStart(2, "0") + "-" +
    String(date.getUTCDate()).padStart(2, "0");
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function lessonDurationMinutes(lesson) {
  const parse = value => {
    const match = String(value ?? "").match(/^(\d{1,2}):(\d{2})$/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
  };
  const start = parse(lesson?.startTime), end = parse(lesson?.endTime);
  return Number.isFinite(start) && Number.isFinite(end) && end > start ? end - start : null;
}

function formatDate(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "UTC", weekday: "long", day: "2-digit", month: "long"
  }).format(date);
}

export function chelyabinskDateKey(timestamp = Date.now()) {
  return dateKeyAtOffset(timestamp);
}

export async function fetchOfficialGroupSchedule(env) {
  const url = env.GROUP_SCHEDULE_URL || DEFAULT_DATA_URL;
  const response = await fetch(url, {
    headers: { "Accept": "application/json", "Cache-Control": "no-cache" }
  });
  if (!response.ok) throw new Error("Официальные данные расписания пока недоступны.");
  const data = await response.json();
  if (data?.schemaVersion !== 1 || !data.days || typeof data.days !== "object") {
    throw new Error("Файл расписания имеет неизвестный формат.");
  }
  return data;
}

export function buildGroupScheduleScreen(data, groupCode, mode = "week", now = Date.now()) {
  const group = getGroup(groupCode);
  if (!group) {
    return {
      text: "Сначала выбери свою учебную группу.",
      reply_markup: { inline_keyboard: [[{ text: "👥 Выбрать группу", callback_data: "m|group" }]] }
    };
  }

  const today = dateKeyAtOffset(now);
  const targetDate = mode === "today" ? today
    : mode === "tomorrow" ? addDays(today, 1)
    : /^\d{4}-\d{2}-\d{2}$/.test(String(mode)) ? String(mode)
    : null;
  // Render the complete requested calendar window, not only dates present in
  // the feed. A missing daily PDF must remain visible as "unknown" rather than
  // silently disappearing from the week and looking like a free day.
  const dates = targetDate
    ? [targetDate]
    : groupScheduleDates(today, 7);

  const lines = [
    "🔷 <b>ISTIS</b> <i>· STUDENT SPACE</i>",
    "📅 <b>РАСПИСАНИЕ МпК-" + group.code + "</b>",
    "━━━━━━━━━━━━━━━━━━━━",
    "<i>" + escapeHtml(group.specialty) + " · " + group.course + " курс</i>",
    ""
  ];

  if (!dates.length) {
    lines.push("На запрошенный период нет дат для отображения.");
  } else {
    for (const date of dates) {
      const day = resolveGroupScheduleDay(data, date, group.code);
      if (day.documentMissing && day.status === "unknown") {
        lines.push("🔹 <b>" + escapeHtml(formatDate(date)) + "</b>");
        lines.push("⚪ Официальный ежедневный документ на эту дату не найден.");
        lines.push("<i>Это не означает, что занятий нет или они отменены.</i>", "");
        continue;
      }
      const { status, lessons } = day;
      const statusLabels = {
        holiday: "❄️ Зимние каникулы. Учёба с 11 января.",
        cancelled: "🔴 Пары отменены по официальному уведомлению.",
        shortened: "🟡 Сокращённые пары по официальному расписанию.",
        study: "🟢 Учебный день.",
        free: "☕ Для этой группы в официальном расписании занятий нет.",
        unknown: "⚪ Нет подтверждённых данных о занятиях для этой группы."
      };
      lines.push("🔹 <b>" + escapeHtml(formatDate(date)) + "</b>");
      lines.push(statusLabels[status] || statusLabels.unknown);
      if (!lessons.length) {
        if (status === "unknown") lines.push("В документе не найдена колонка этой группы; это не означает, что занятия отменены.");
      } else {
        for (const lesson of lessons) {
          const time = lesson.startTime ? lesson.startTime + (lesson.endTime ? "–" + lesson.endTime : "") + " · " : "";
          const room = lesson.room ? " · ауд. " + escapeHtml(lesson.room) : "";
          const shortenedTag = lessonDurationMinutes(lesson) !== null && lessonDurationMinutes(lesson) < 45 ? " · 🟡 сокращённая" : "";
          lines.push("   <code>" + escapeHtml(time || "Время не указано") + "</code>  <b>" + escapeHtml(lesson.number) + " пара</b>");
          lines.push("   " + escapeHtml(lesson.subject) + room + shortenedTag);
        }
      }
      lines.push("");
    }
  }

  const generatedAt = Date.parse(data?.generatedAt ?? "");
  if (!Number.isFinite(generatedAt)) {
    lines.push("⚠️ <i>В данных отсутствует корректная дата обновления. Сверь расписание с официальным источником.</i>");
  } else if (generatedAt > now + 5 * 60 * 1000) {
    lines.push("⚠️ <i>Время формирования данных выглядит некорректно. Сверь расписание с официальным источником.</i>");
  } else if (now - generatedAt > 36 * 60 * 60 * 1000) {
    lines.push("⚠️ <i>Файл расписания давно не обновлялся. Проверь официальные изменения.</i>");
  } else {
    lines.push("<i>Данные обновлены: " + escapeHtml(new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Yekaterinburg", dateStyle: "short", timeStyle: "short" }).format(new Date(generatedAt))) + " (ЕКБ)</i>");
  }
  lines.push("", "<i>Источник: официальные ежедневные расписания колледжа.</i>");
  if (dates.some(date => getOfficialHoliday(date))) {
    lines.push('<a href="' + WINTER_BREAK.source + '">Официальное объявление о каникулах</a>');
  }

  const keyboard = [];
  if (targetDate) {
    keyboard.push([
      { text: "Сегодня", callback_data: "m|schedule-day|" + today },
      { text: "Завтра", callback_data: "m|schedule-day|" + addDays(today, 1) },
      { text: "Неделя", callback_data: "m|schedule-week" }
    ]);
  } else {
    keyboard.push([
      { text: "Сегодня", callback_data: "m|schedule-day|" + today },
      { text: "Завтра", callback_data: "m|schedule-day|" + addDays(today, 1) }
    ]);
  }
  keyboard.push([
    { text: "👥 Сменить группу", callback_data: "m|group" },
    { text: "⌂ Меню", callback_data: "m|home" }
  ]);
  return { text: lines.join("\n"), parse_mode: "HTML", reply_markup: { inline_keyboard: keyboard } };
}
