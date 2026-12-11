import { getGroup } from "./group-catalog.js";

// Day status and lesson durations come from the official PDF-derived timetable data.

const DEFAULT_DATA_URL = "https://raw.githubusercontent.com/Demonn1706/IstiS-DiaryBot/feature/group-timetables/data/group-schedule.json";
const CHELYABINSK_OFFSET_HOURS = 5;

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
  const availableDates = Object.keys(data?.days ?? {}).sort();
  const dates = targetDate
    ? (data?.days?.[targetDate] ? [targetDate] : [])
    : availableDates.filter(date => date >= today && date <= addDays(today, 6)).slice(0, 7);

  const lines = [
    "🔷 <b>ISTIS</b> <i>· STUDENT SPACE</i>",
    "📅 <b>РАСПИСАНИЕ · МпК-" + group.code + "</b>",
    "━━━━━━━━━━━━━━━━━━━━",
    "<i>" + escapeHtml(group.specialty) + " · " + group.course + " курс</i>",
    ""
  ];

  if (!dates.length) {
    const requested = targetDate ? formatDate(targetDate) : "ближайшие 7 дней";
    lines.push("На " + escapeHtml(requested) + " официальный ежедневный документ с расписанием пока не найден.");
    lines.push("", "Я не буду подставлять неподтверждённые пары. Попробуй позже или проверь выбор группы.");
  } else {
    for (const date of dates) {
      const day = data.days[date];
      const hasOfficialGroupEntry = Array.isArray(day?.groups?.[group.code]);
      const lessons = hasOfficialGroupEntry ? day.groups[group.code] : [];
      const status = day?.status || (lessons.length ? "study" : hasOfficialGroupEntry ? "free" : "unknown");
      const statusLabels = {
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
  if (Number.isFinite(generatedAt) && now - generatedAt > 36 * 60 * 60 * 1000) {
    lines.push("⚠️ <i>Файл расписания давно не обновлялся. Проверь официальные изменения.</i>");
  }
  lines.push("", "<i>Источник: официальные ежедневные расписания колледжа.</i>");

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
