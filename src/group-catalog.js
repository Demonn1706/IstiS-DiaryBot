export const GROUPS = [
  { code: "100", course: 1, specialty: "Правоохранительная деятельность" },
  { code: "101", course: 1, specialty: "Правоохранительная деятельность" },
  { code: "102", course: 1, specialty: "Правоохранительная деятельность" },
  { code: "103", course: 1, specialty: "Правоохранительная деятельность" },
  { code: "106", course: 1, specialty: "Юриспруденция" },
  { code: "107", course: 1, specialty: "Юриспруденция" },
  { code: "110", course: 1, specialty: "Правоохранительная деятельность" },
  { code: "112", course: 1, specialty: "Юриспруденция" },
  { code: "120", course: 1, specialty: "Туризм и гостеприимство" },
  { code: "121", course: 1, specialty: "Туризм и гостеприимство" },
  { code: "140", course: 1, specialty: "Педагогика дополнительного образования" },
  { code: "160", course: 1, specialty: "Информационные системы и программирование" },
  { code: "161", course: 1, specialty: "Информационные системы и программирование" },
  { code: "200", course: 2, specialty: "Правоохранительная деятельность" },
  { code: "201", course: 2, specialty: "Правоохранительная деятельность" },
  { code: "202", course: 2, specialty: "Правоохранительная деятельность" },
  { code: "203", course: 2, specialty: "Правоохранительная деятельность" },
  { code: "204", course: 2, specialty: "Правоохранительная деятельность" },
  { code: "206", course: 2, specialty: "Юриспруденция" },
  { code: "207", course: 2, specialty: "Юриспруденция" },
  { code: "210", course: 2, specialty: "Правоохранительная деятельность" },
  { code: "212", course: 2, specialty: "Юриспруденция" },
  { code: "220", course: 2, specialty: "Туризм и гостеприимство" },
  { code: "221", course: 2, specialty: "Туризм и гостеприимство" },
  { code: "230", course: 2, specialty: "Туризм и гостеприимство" },
  { code: "260", course: 2, specialty: "Информационные системы и программирование" },
  { code: "270", course: 2, specialty: "Информационные системы и программирование" },
  { code: "300", course: 3, specialty: "Правоохранительная деятельность" },
  { code: "301", course: 3, specialty: "Правоохранительная деятельность" },
  { code: "302", course: 3, specialty: "Правоохранительная деятельность" },
  { code: "303", course: 3, specialty: "Правоохранительная деятельность" },
  { code: "304", course: 3, specialty: "Правоохранительная деятельность" },
  { code: "306", course: 3, specialty: "Юриспруденция" },
  { code: "307", course: 3, specialty: "Юриспруденция" },
  { code: "310", course: 3, specialty: "Правоохранительная деятельность" },
  { code: "320", course: 3, specialty: "Туризм и гостеприимство" },
  { code: "321", course: 3, specialty: "Туризм и гостеприимство" },
  { code: "340", course: 3, specialty: "Педагогика дополнительного образования" },
  { code: "350", course: 3, specialty: "Педагогика дополнительного образования" },
  { code: "360", course: 3, specialty: "Информационные системы и программирование" },
  { code: "361", course: 3, specialty: "Информационные системы и программирование" },
  { code: "370", course: 3, specialty: "Информационные системы и программирование" },
  { code: "400", course: 4, specialty: "Правоохранительная деятельность" },
  { code: "401", course: 4, specialty: "Правоохранительная деятельность" },
  { code: "402", course: 4, specialty: "Правоохранительная деятельность" },
  { code: "403", course: 4, specialty: "Правоохранительная деятельность" },
  { code: "404", course: 4, specialty: "Правоохранительная деятельность" },
  { code: "405", course: 4, specialty: "Правоохранительная деятельность" },
  { code: "440", course: 4, specialty: "Педагогика дополнительного образования" },
  { code: "460", course: 4, specialty: "Информационные системы и программирование" },
  { code: "461", course: 4, specialty: "Информационные системы и программирование" },
  { code: "462", course: 4, specialty: "Информационные системы и программирование" }
];

export function getGroup(code) {
  return GROUPS.find(group => group.code === String(code)) ?? null;
}

export function buildGroupPicker(selectedCode = null, page = 0) {
  const pageSize = 12;
  const maxPage = Math.ceil(GROUPS.length / pageSize) - 1;
  const currentPage = Math.max(0, Math.min(maxPage, Number(page) || 0));
  const groups = GROUPS.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const keyboard = [];
  for (let index = 0; index < groups.length; index += 3) {
    keyboard.push(groups.slice(index, index + 3).map(group => ({
      text: (group.code === selectedCode ? "✓ " : "") + group.code,
      callback_data: "g|select|" + group.code
    })));
  }
  const navigation = [];
  if (currentPage > 0) navigation.push({ text: "←", callback_data: "g|page|" + (currentPage - 1) });
  navigation.push({ text: (currentPage + 1) + "/" + (maxPage + 1), callback_data: "g|page|" + currentPage });
  if (currentPage < maxPage) navigation.push({ text: "→", callback_data: "g|page|" + (currentPage + 1) });
  keyboard.push(navigation);
  keyboard.push([{ text: "⌂ Главное меню", callback_data: "m|home" }]);
  const course = groups[0]?.course ?? 1;
  const specialty = groups[0]?.specialty ?? "";
  return {
    text: "👥 <b>ВЫБОР УЧЕБНОЙ ГРУППЫ</b>\n━━━━━━━━━━━━━━━━━━\n\nВыбери свою группу. Выбор сохраняется отдельно для твоего Telegram-аккаунта.\n\n<b>Курс " + course + " · " + specialty + "</b>\nСтраница " + (currentPage + 1) + " из " + (maxPage + 1) + (selectedCode ? "\nТекущая группа: <b>" + selectedCode + "</b>" : ""),
    reply_markup: { inline_keyboard: keyboard }
  };
}
