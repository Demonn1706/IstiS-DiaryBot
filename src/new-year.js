import { chelyabinskDateKey, getOfficialHoliday } from "./group-schedule.js";

export function newYearGreeting(date = chelyabinskDateKey()) {
  const holiday = getOfficialHoliday(date);
  if (!holiday || holiday.start.slice(5, 7) !== "12" || holiday.end.slice(5, 7) !== "01") return "";
  return date < holiday.end.slice(0, 4) + "-01-01"
    ? "С наступающим!"
    : "С Новым годом!";
}

export function seasonalMiniApp(html, date = chelyabinskDateKey()) {
  const greeting = newYearGreeting(date);
  if (!greeting) return html;
  const resume = new Date(getOfficialHoliday(date).resume + "T00:00:00Z")
    .toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" });
  return html.replace("</head>", styles + "</head>")
    .replace('<div class="sub">Учебный помощник</div>', '<div class="sub">' + greeting + "</div>")
    .replace('<button class="refresh-btn" id="refreshBtn"', toggle + '<button class="refresh-btn" id="refreshBtn"')
    .replace('<div class="hero">', '<div class="hero" data-resume="' + resume + '" data-holiday-start="' + getOfficialHoliday(date).start + '" data-holiday-end="' + getOfficialHoliday(date).end + '">' + landscape)
    .replace("</body>", snowfall + "</body>");
}

const styles = String.raw`<style id="winterStyle">
body{background:radial-gradient(ellipse 75% 340px at 90% 0%,#225b6378,transparent),radial-gradient(ellipse 90% 430px at 10% 0%,#27465f,transparent),var(--bg)}
.brand .sub{color:#aceadb;letter-spacing:.04em;text-transform:none;font-size:11px}
.hero{background:radial-gradient(ellipse at 95% 0%,#2c6e70,transparent 59%),linear-gradient(124deg,#24475b,#152e41 85%);border-color:#90def44d}
.hero:after{display:none}
.hero-meta{max-width:79%}
.winter-scene{position:absolute;right:0;bottom:0;height:100%;width:42%;pointer-events:none;z-index:-1}
#snowToggle{display:grid;place-items:center;padding:0;color:#a6bad2}
#snowToggle[aria-pressed=true]{color:#dbfffa;background:#21606b;border-color:#94fff57d}
@media(max-width:360px){.brand{gap:7px}.brand .sub{font-size:10px;letter-spacing:0}.brand .logo{width:37px;height:37px}}
#snowfall{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:20;contain:strict}
#snowfall svg{position:absolute;top:-16px;color:#ebfcff;animation:winterFall linear infinite}
#snowfall.paused svg{animation-play-state:paused}
@keyframes winterFall{
  0%{transform:translate3d(0,0,0) rotate(0deg)}
  33%{transform:translate3d(13px,34vh,0) rotate(60deg)}
  66%{transform:translate3d(-9px,68vh,0) rotate(120deg)}
  100%{transform:translate3d(6px,calc(100vh + 36px),0) rotate(180deg)}
}
@media(prefers-reduced-motion:reduce){#snowToggle,#snowfall{display:none}}
</style>`;

const flake = `<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
${[0,60,120].map(angle => '<path transform="rotate(' + angle + ' 12 12)" d="M12 1v22M9 3l3 3 3-3M9 21l3-3 3 3"/>').join("")}</svg>`;
const toggle = '<button id="snowToggle" type="button" class="refresh-btn" aria-label="Снег" aria-pressed="false">' + flake + '</button>';

const landscape = `<svg class="winter-scene" aria-hidden="true" viewBox="0 0 160 210" preserveAspectRatio="xMaxYMax meet">
<defs>
 <path id="pine" d="M0 0l-10 22 5-2-12 21 9-3-15 24 20-3v7h6v-7l20 3-15-24 9 3-12-21 5 2Z"/>
 <path id="spark" d="M0-6L1-1 5 0 1 1 0 6-1 1-5 0-1-1Z"/>
</defs>
<path fill="#fff1cd" d="M132 20a16 16 0 1 0 11 25 17 17 0 0 1-11-25"/>
<g fill="#e1fff9"><use href="#spark" x="92" y="46"/><use href="#spark" x="145" y="79"/>
<circle cx="64" cy="21" r="1.5"/><circle cx="112" cy="68" r="1"/><circle cx="78" cy="85" r="1.5"/></g>
<path fill="#8ad9eb" opacity=".22" d="M0 210Q76 193 160 143V210Z"/>
<g fill="#5996ae"><use href="#pine" transform="translate(103 146) scale(.8)"/><use href="#pine" transform="translate(151 117) scale(1.2)"/></g>
<use href="#pine" transform="translate(130 108) scale(1.6)" fill="#0b3247"/>
<path d="M115 142l15-31 15 31-15-12ZM105 172l14-23 11 6 11-6 14 23-25-10Z" fill="#b9e8ef" opacity=".8"/>
<g fill="#ffda91"><use href="#spark" x="130" y="105"/><circle cx="129" cy="141" r="2"/><circle cx="116" cy="176" r="2"/><circle cx="142" cy="182" r="2"/></g>
<path fill="#a9ddf1" d="M40 210Q100 202 160 185V210Z"/></svg>`;

const snowfall = String.raw`<div id="snowfall" aria-hidden="true" hidden></div>
<script>
(() => {
  const layer = document.getElementById("snowfall");
  const button = document.getElementById("snowToggle");
  if (!button) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const key = "istis.snow";
  let enabled = true;
  try { enabled = localStorage.getItem(key) !== "off"; } catch {}
  function updateSnow() {
    const active = enabled && !motion.matches;
    button.setAttribute("aria-pressed", String(active));
    button.title = active ? "Выключить снег" : "Включить снег";
    layer.hidden = !active;
    if (!active || layer.childElementCount) return;
    const count = Math.min(42, Math.ceil(innerWidth / 18));
    for (let i = 0; i < count; i++) {
      const snow = button.firstElementChild.cloneNode(true);
      const size = 5 + Math.random() * 7;
      const duration = 12 + Math.random() * 13;
      snow.style.width = snow.style.height = size + "px";
      snow.style.left = (i + Math.random()) * 100 / count + "%";
      snow.style.opacity = 0.22 + Math.random() * 0.38;
      snow.style.animationDuration = duration + "s";
      snow.style.animationDelay = -Math.random() * duration + "s";
      layer.append(snow);
    }
  }
  button.addEventListener("click", () => {
    enabled = !enabled;
    try { localStorage.setItem(key, enabled ? "on" : "off"); } catch {}
    updateSnow();
  });
  document.addEventListener("visibilitychange", () => layer.classList.toggle("paused", document.hidden));
  motion.addEventListener("change", updateSnow);
  updateSnow();
})();
</script>`;
