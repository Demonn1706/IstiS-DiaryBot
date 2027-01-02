// ISTIS Horizon — shared visual tokens and layout for the Telegram Mini App.
export const HORIZON_CSS = String.raw`
:root{
 --bg:#0a1422;--panel:#122134;--panel2:#182b40;--line:#263951;
 --text:#f2f6fc;--muted:#a2b3c9;--blue:#8debd9;--blue2:#54c9ba;--green:#80e3bb;--gold:#eac58b;--red:#ffa0ad;
 --surface:#122134;--surface-raised:#182b40;--stroke:#7695b629;--stroke-strong:#8debd95c;
 --accent:#8debd9;--accent-ink:#072d30;--radius-card:20px;--radius-control:13px;
 --shadow-soft:0 10px 24px #02091428;
}
html,body{background-color:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
body{background:radial-gradient(ellipse 75% 290px at 85% 0%,#26435a78,transparent),var(--bg);padding-bottom:calc(86px + var(--ui-bottom-safe))}
.app{max-width:780px;padding: max(16px,env(safe-area-inset-top,0px),var(--tg-content-safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) 26px max(16px,env(safe-area-inset-left,0px))}
.top{gap:10px;margin:4px 0 23px;min-height:44px}
.brand{gap:10px;min-width:0;position:relative}
.logo{width:43px;height:43px;flex:none;border-radius:14px;background:linear-gradient(145deg,#2c506a,#162c43);border:1px solid #8aebd95c;box-shadow:inset 0 1px #ddfff626,0 6px 20px #0108113d}
.logo svg{width:26px;height:26px}
.wordmark{font-size:16px;font-weight:840;letter-spacing:.18em;line-height:1.1}
.brand .sub{font-size:11px;text-transform:none;color:var(--muted);font-weight:550;letter-spacing:.015em;margin-top:4px;line-height:1.2}
.top>div:last-child{flex:none;gap:7px!important}
.avatar,.refresh-btn{width:40px;height:40px;border-radius:13px;background:#17283b;border:1px solid #8fabc43b;box-shadow:none;color:#bceee4}
.avatar{background:#203a4c;color:#baf3e8;font-size:15px;cursor:pointer}
.heading{font-size:clamp(27px,7vw,34px);line-height:1.12;letter-spacing:-.043em;font-weight:780;margin-bottom:17px;overflow-wrap:anywhere}
.greeting{font-size:11px;font-weight:650;letter-spacing:.095em;color:var(--accent);margin-bottom:7px}
/* The next lesson is the primary action, not just a decorative banner. */
.hero{padding:20px;border-radius:23px;background:radial-gradient(ellipse at 98% 0%,#32646d 0%,transparent 53%),linear-gradient(145deg,#1d3d51,#142b40 80%);border:1px solid #8debd94a;box-shadow:0 12px 30px #030d1d4d!important;min-height:164px;margin-bottom:0}
.hero:before{display:none}
.hero:after{width:180px;height:180px;right:-89px;top:-78px;border:1px solid #b5fff033;box-shadow:0 0 0 17px #e1fff009,0 0 0 38px #e1fff006;animation:none}
.hero-label{color:#b4f5e6;font-size:10px;font-weight:750;letter-spacing:.13em;display:inline-flex;align-items:center;gap:6px;max-width:100%}
.hero-label:before{content:"";height:6px;width:6px;flex:none;background:#88e8ce;border-radius:50%;box-shadow:0 0 0 3px #8debd91c}
.hero-main{font-size:clamp(22px,5.9vw,29px);font-weight:780;line-height:1.15;letter-spacing:-.035em;margin:12px 0 7px;overflow-wrap:anywhere;max-width:90%}
.hero-meta{font-size:13px;line-height:1.5;color:#c0d5e0;overflow-wrap:anywhere}
.hero-foot{gap:8px;margin-top:18px;position:relative;z-index:1}
.hero-foot .pill{min-height:44px;display:inline-flex;align-items:center;gap:8px;padding:9px 13px;border-radius:12px;line-height:1.2;background:#091a275e;border:1px solid #94e8dc43;color:#d9f7f0;font-weight:650;font-size:12px}
.hero-foot #scheduleCount,.hero-foot #guestSchedule{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.hero-foot button:after{content:"›";font-size:18px;line-height:.75}
.hero-foot [hidden]{display:none!important}
.hero-foot button:active{transform:scale(.97)}
.section-head{margin:24px 1px 11px;gap:10px;min-height:25px}
.section-title{font-size:17px;font-weight:750;line-height:1.25;color:var(--text);letter-spacing:-.018em}
.section-link,.tool-btn,.back{color:var(--accent);font-weight:650;font-size:12px}
.section-link{padding:8px 2px;white-space:nowrap;min-height:34px}
/* Single compact metrics surface with clear dividers. */
.grid{border:1px solid var(--stroke);border-radius:20px;background:var(--panel);gap:0;overflow:hidden;padding:7px 0;box-shadow:var(--shadow-soft)}
.stat{padding:12px 11px 11px;border:0;border-radius:0;background:transparent;box-shadow:none!important;min-width:0}
.stat+.stat{border-left:1px solid #95acca24}
.stat:before{display:none}
.stat-label{font-size:11px;line-height:1.3;font-weight:650;color:#b6c8dc;min-height:29px}
.stat-value{color:#f3f8fc;font-size:clamp(24px,6.6vw,32px);line-height:1.08;letter-spacing:-.045em;margin-top:7px;font-weight:780;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.stat:first-child .stat-value{color:var(--accent)}
.stat-note{font-size:10px;line-height:1.2;color:var(--muted);margin:7px 0 0;overflow-wrap:normal}
/* Compact module tiles and function-specific colors. */
.quick{gap:10px;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr}
.quick-card{position:relative;isolation:isolate;min-height:104px;gap:10px;padding:13px;border-radius:17px;background:#142437;border:1px solid #7899bd30;box-shadow:0 6px 16px #02091420;--tile:#9abfff;--tile-bg:#25426a}
.quick-card[data-go="schedule"]{--tile:#8debd9;--tile-bg:#1d474c}
.quick-card[data-go="grades"]{--tile:#a9c8ff;--tile-bg:#29456c}
.quick-card[data-go="tasks"]{--tile:#eed09a;--tile-bg:#4a3e32}
.quick-card[data-go="ai"]{--tile:#c4b6ff;--tile-bg:#3e365c}
.quick-card[data-go="mail"]{--tile:#a2d8ff;--tile-bg:#24445c}
.quick-card[data-go="calendar"]{--tile:#98c7f5;--tile-bg:#253c57}
.quick-card[data-go="notifications"]{--tile:#f0b5c5;--tile-bg:#4a344c}
.quick-card[data-go="profile"]{--tile:#b6c5dc;--tile-bg:#2b3b51}
.quick-card:before{content:"";position:absolute;right:15px;top:17px;width:7px;height:7px;border-top:1.5px solid var(--tile);border-right:1.5px solid var(--tile);transform:rotate(45deg);opacity:.7;pointer-events:none}
.quick-card .quick-icon{width:34px;height:34px;flex:0 0 34px;border-radius:10px;background:var(--tile-bg);border:1px solid color-mix(in srgb,var(--tile),transparent 82%);color:var(--tile);box-shadow:none}
.quick-card .quick-icon .ui-icon{width:20px;height:20px}
.quick-copy{gap:4px}
.quick-title{font-size:14px;font-weight:720;line-height:1.25}
.quick-sub{font-size:11px;font-weight:450;color:#a6bad1;line-height:1.3}
.quick-card:active{background:#1b3347;border-color:var(--tile);transform:scale(.98)}
@media(hover:hover){.quick-card:hover{border-color:var(--tile);background:#192c40}}
/* Navigation: fixed, generous targets and a clear accent on the selected destination. */
.tabs{padding:7px max(5px,env(safe-area-inset-right,0px)) calc(8px + var(--ui-bottom-safe)) max(5px,env(safe-area-inset-left,0px));background:#0d1b2b!important;border-top:1px solid #7496b638;box-shadow:0 -10px 30px #01071052;border-radius:19px 19px 0 0;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
.tabbar{grid-template-columns:repeat(7,minmax(0,1fr));gap:0;max-width:740px}
.tab{min-height:55px;gap:4px;padding:5px 1px 4px;color:#a1b4cb;background:transparent;font-size:10px;font-weight:620;border-radius:12px}
.tab .ico{width:34px;height:28px;border-radius:10px;color:inherit;transition:background .15s ease,color .15s ease}
.tab.active{background:transparent;color:var(--accent);box-shadow:none}
.tab.active .ico{background:#214847;color:var(--accent)}
.tab .ui-icon{width:20px;height:20px}
.tab-label{line-height:1.15}
/* Common content surfaces, timeline, inbox, settings, and chat. */
.panel,.schedule-group-card,.schedule-week-card{background:var(--panel);border:1px solid var(--stroke);border-radius:20px;box-shadow:var(--shadow-soft);padding:16px}
.panel+.panel{margin-top:11px}
.row-title{font-size:14px;font-weight:700;line-height:1.35;color:var(--text)}
.muted,.item-date,.room,.notice-meta{color:var(--muted);line-height:1.45}
.muted{font-size:12px}
.lesson,.item,.notice-row,.setting-row,.mail-row{border-color:#9bb5d01f}
.subject,.item-subject,.notice-title,.mail-row-title,.schedule-lesson-title{font-size:14px;line-height:1.45;color:var(--text);font-weight:650}
.time,.schedule-lesson-time strong{color:var(--accent);font-size:12px}
.item-date,.notice-meta,.mail-row-meta{font-size:11px}
.grade{border-radius:12px;background:#1a433e;color:#a4f3d9;border:1px solid #8debd92b;font-size:18px}
.grade.low{background:#492b37;color:#ffb1c1;border-color:#ffa0ad2b}
.notice-icon,.item .quick-icon{background:#24404d;color:var(--accent);border:1px solid #8debd928;box-shadow:none;border-radius:11px}
.notice-new,.mail-dot{background:var(--accent);box-shadow:none}
.empty{background:#0f1d2c;border:1px dashed #7c9bb32f;color:#a8bbce;padding:22px 10px;border-radius:14px;line-height:1.5;font-size:13px}
.error{background:#40252f;border-color:#ff9caf40;color:#ffd2da;font-size:13px}
.loader{background:#22384d;height:4px}.loader:after{background:linear-gradient(90deg,#4fb8b0,#b2f6e8,#4fb8b0)}
.back{display:inline-flex;align-items:center;min-height:40px;padding:7px 2px 11px;margin:0 0 3px}
.screen:not(#home)>h1.heading,.screen:not(#home)>.row>.heading{font-size:clamp(27px,7vw,34px);margin-bottom:16px}
#notifications>.row{align-items:flex-start;gap:7px;flex-wrap:wrap;margin-bottom:12px}
#notifications>.row .heading{margin:0!important}
#markNotificationsRead{background:#1b3741;border:1px solid #8debd932;border-radius:11px;min-height:40px;padding:9px 11px;white-space:nowrap}
.schedule-heading{margin:1px 0 16px}
.schedule-heading-icon,.schedule-group-icon{background:#21434b;color:var(--accent);border:1px solid #8debd933;box-shadow:none}
.schedule-eyebrow,.schedule-today-label{color:var(--accent);letter-spacing:.09em}
.schedule-heading .heading{margin:5px 0 0}
.schedule-group-card:after{display:none}
.schedule-group-label{font-size:12px;letter-spacing:.05em;color:#e5f1f5}
.schedule-group-caption{font-size:12px;color:var(--muted);line-height:1.4}
.schedule-week-title{font-size:18px;line-height:1.25}
.schedule-week-count,.schedule-day-info span{font-size:12px;color:var(--muted)}
.schedule-day-card{background:#0e1c2b;border:1px solid #7e9cbb26;border-radius:16px;padding:12px 10px;box-shadow:none}
.schedule-day-card.is-today{background:#142c37;border-color:#8debd955;box-shadow:none}
.schedule-date-tile{background:#203349;color:#9eb8d4;border-radius:11px}
.is-today .schedule-date-tile{background:var(--accent);color:var(--accent-ink);box-shadow:none}
.is-today .schedule-date-tile strong,.is-today .schedule-date-tile small{color:var(--accent-ink)}
.schedule-day-total,.schedule-room,.schedule-lesson-number{background:#ffffff08;color:#b1c4d7;border-color:#ffffff12}
.schedule-lesson-marker:before{background:#43676f}.schedule-lesson-marker span,.schedule-today-label span{background:var(--accent);box-shadow:0 0 0 3px #8debd921}
.schedule-lesson-time span{font-size:11px;color:var(--muted)}
.schedule-lesson-meta{gap:5px}
.schedule-source-note{font-size:11px;color:var(--muted)}
.schedule-no-lessons{font-size:12px;background:#ffffff06}
.schedule-week-arrows .calendar-nav,.calendar-nav{background:#20364a;color:var(--accent);border:1px solid var(--stroke);width:40px;height:40px;border-radius:12px;box-shadow:none}
.calendar-grid{gap:4px}.calendar-weekday{font-size:11px;color:#a7bfd1;font-weight:650}
.calendar-day{background:#192c40;border:1px solid #91accc14;color:#e2ecf6;border-radius:11px;font-size:13px;font-weight:650;min-height:44px}
.calendar-day.muted-day{border:0;background:transparent;opacity:1}
.calendar-day.today{border-color:var(--accent);box-shadow:none}
.calendar-day.selected{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}
.calendar-day.has-event:after{background:var(--accent);box-shadow:none}
.calendar-day.selected.has-event:after{background:#19535a}
.calendar-month{font-size:17px}.calendar-month:first-letter{text-transform:uppercase}.calendar-detail{border-color:#8facbd33;padding-top:16px}
.mail-folders{gap:4px;padding:4px;background:#0d1b2a;border:1px solid #8daac31a;border-radius:13px}
.mail-folder{min-width:0;padding:10px 3px;min-height:44px;border:0;border-radius:9px;background:transparent;color:#a9c0d5;font-size:10px;line-height:1.15;overflow-wrap:anywhere;box-shadow:none}
.mail-folder .folder-compact{display:none}.mail-folder .folder-full{display:inline}
@media(max-width:599px){.mail-folder .folder-full{display:none}.mail-folder .folder-compact{display:inline}}
.mail-row-title,.mail-row-meta{display:block;overflow-wrap:anywhere}
.mail-folder.active{background:#24464d;color:#b4f7e9;box-shadow:none;border:0}
.mail-action,.chat-send{background:var(--accent);border:1px solid transparent;color:var(--accent-ink);border-radius:12px;min-height:44px;box-shadow:none;font-weight:750;font-size:13px}
.mail-action.secondary{background:#22374c;border:1px solid #93abc733;color:#d2e3f3;box-shadow:none}
.mail-attachment{background:#172b3b;border-color:#8cabc82b;border-radius:14px}
.mail-field,.chat-input{background:#0c1928;border:1px solid #7d9bb247;color:#f2f7fc;min-height:44px;border-radius:13px;font-size:16px}
.mail-field:focus,.chat-input:focus{border-color:var(--accent);box-shadow:0 0 0 3px #8debd91d;outline:none}
.mail-field::placeholder,.chat-input::placeholder{color:#839ab3}
.bubble{font-size:14px;line-height:1.55;border-radius:16px}
.bubble.assistant{background:#203246;border:1px solid #88a6bf2a}
.bubble.user{background:#23514f;border-color:#8debd938;color:#ecfff9}
.file-pick{background:#152a38;border-color:#8debd953;color:var(--accent)}
.setting-row{font-size:13px;min-height:51px;line-height:1.4}
.switch{background:#384a60}.switch:checked{background:#349a8d}
.profile-value{color:#eaf3fa;font-size:13px}.save-status{font-size:12px;color:var(--accent)}
.toast{bottom:calc(91px + var(--ui-bottom-safe));background:#142837;border-color:#8debd93d;color:#e3faf4}
:focus-visible,button:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
/* Motion intro matches the same palette. */
#launchIntro{background:radial-gradient(ellipse at 50% 32%,#234b55 0%,#112b3c 34%,#0a1422 73%)}
.intro-logo{background:linear-gradient(145deg,#346779,#173347);border-color:#9aefdf65}
.intro-ring{border-color:#8debd94a;border-top-color:#bdfff3;border-right-color:#8debd98a}
.intro-track:after{background:linear-gradient(90deg,#51c6b8,#c5fff3)}
.intro-subtitle,.intro-status,.intro-skip{color:#b9d1df}
#home>[hidden]{display:none!important}
@media(max-width:374px){
 .app{padding-left:max(12px,env(safe-area-inset-left,0px));padding-right:max(12px,env(safe-area-inset-right,0px))}
 .top{gap:6px}.brand{gap:7px}.logo{width:39px;height:39px}.wordmark{font-size:14px}.brand .sub{font-size:10px}.refresh-btn,.avatar{width:40px;height:40px}.top>div:last-child{gap:5px!important}
 .hero{padding:17px}.hero-main{font-size:22px}.hero-meta{font-size:12px}.hero-foot .pill{padding:8px 10px}
 .stat{padding:11px 8px}.stat-label{font-size:10px}.stat-note{font-size:10px}
 .quick-card{min-height:102px;gap:9px;padding:11px}.quick-title{font-size:13px}.quick-sub{font-size:11px}
 .tabs{padding-left:max(4px,env(safe-area-inset-left,0px));padding-right:max(4px,env(safe-area-inset-right,0px))}.tab{font-size:9px;min-height:54px}.tab .ico{width:30px}
 .panel,.schedule-week-card,.schedule-group-card{padding:12px}.mail-folder{font-size:9px}
}
@media(min-width:680px){
 .app{padding-left:28px;padding-right:28px}.quick{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.quick-card{min-height:115px;padding:15px}
 .hero{padding:24px}.grid{padding:9px 0}.stat{padding:15px 20px}.stat-label{min-height:0}.stat-value{font-size:34px}
 .tabbar{max-width:740px}.tab{font-size:11px}
}
/* Pulse: live lesson timing, compact day planner and assignment filters. */
.hero-countdown{display:flex;align-items:center;gap:7px;width:max-content;max-width:100%;margin-top:13px;padding:7px 10px;border-radius:10px;background:#0a1e2d80;border:1px solid #8debd931;color:#c1faee;font-size:12px;font-weight:650;line-height:1.35}
.countdown-dot{width:7px;height:7px;flex:none;border-radius:50%;background:#8debd9;box-shadow:0 0 0 3px #8debd923}
.lesson-progress,.day-progress{height:5px;border-radius:99px;background:#06131e75;overflow:hidden;margin-top:12px}
.lesson-progress>span,.day-progress>span{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#4fbaaa,#a3f4e4);transition:width .4s ease}
.hero-countdown[hidden],.lesson-progress[hidden],.day-overview[hidden],.day-progress[hidden],.day-task-action[hidden]{display:none!important}
.day-overview{padding:16px;margin:12px 0 0;border-radius:20px;background:var(--panel);border:1px solid var(--stroke);box-shadow:var(--shadow-soft)}
.day-top{display:flex;justify-content:space-between;align-items:center;gap:9px;margin-bottom:12px}
.day-top>div{min-width:0;flex:1}.day-title{font-size:17px;font-weight:760;letter-spacing:-.02em;color:var(--text);line-height:1.15}
.day-source{color:var(--muted);font-size:11px;line-height:1.4;margin-top:4px;overflow-wrap:anywhere}
.day-clock{flex:none;white-space:nowrap;display:inline-flex;align-items:center;gap:5px;color:#b9faeb;background:#1d3d45;border:1px solid #8debd932;border-radius:11px;padding:8px 10px;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
.day-clock:before{content:"";width:6px;height:6px;border-radius:50%;background:var(--accent)}
.day-summary{display:flex;align-items:stretch;gap:10px;justify-content:space-between;padding:11px 0;border-top:1px solid #9bb5d01f}
.day-summary>div{min-width:0;display:grid;align-content:center;gap:5px}
.day-summary>div>strong{font-size:17px;font-weight:760;line-height:1.25;color:#eff8ff;overflow-wrap:anywhere}
.day-summary>div>span{font-size:11px;line-height:1.45;color:var(--muted)}
.day-summary>div>span:empty{display:none}
.day-task-action{display:grid;grid-template-columns:1fr auto;align-content:center;text-align:left;gap:2px 6px;flex:0 0 auto;min-height:47px;max-width:43%;padding:8px 11px;background:#1b3444;border:1px solid #8debd933;border-radius:12px;color:#c4e6ec;font-size:11px;line-height:1.25}
.day-task-action strong{font-size:16px;line-height:1.05;font-weight:800;color:var(--accent);font-variant-numeric:tabular-nums}
.day-task-action span{grid-column:1/-1;color:var(--muted);font-size:10px;line-height:1.3}
.day-progress{margin:0 0 13px;background:#263a4d}
.day-week-title{font-size:12px;font-weight:700;margin:3px 0 9px;color:#d9e7f2}
.day-week{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.day-cell{min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;background:#1a2c40;border:1px solid #7496b622;border-radius:11px;min-height:72px;padding:6px 1px;color:#b5c8dc;font-variant-numeric:tabular-nums;line-height:1.05}
.day-cell>span{font-size:10px;font-weight:650;text-transform:capitalize}.day-cell>strong{font-size:17px;font-weight:760;color:#ecf5fc}.day-cell small{font-size:10px;font-weight:700;color:#9eb3c9}
.day-cell.day-study small,.day-cell.day-shortened small{color:var(--accent)}.day-cell.day-holiday small{color:#a7d8ff}.day-cell.day-cancelled small{color:#ffabb9}.day-cell.day-free small{color:#c4cbd7}
.day-cell.is-today{background:#1d4248;border-color:#8debd973;box-shadow:inset 0 1px #8debd91c}.day-cell.is-today>strong{color:var(--accent)}
.day-cell:active{background:#244653;border-color:var(--accent);transform:scale(.97)}
.day-legend{font-size:10px;line-height:1.35;color:var(--muted);margin:8px 0 0}
.calendar-tools{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 9px}.calendar-tools .muted{min-width:0;overflow-wrap:anywhere;font-size:11px}
#calendarToday{flex:none;border-radius:10px;background:#1e3c46;padding:9px 11px;color:var(--accent);border:1px solid #8debd93b;min-height:36px;font-weight:700}
.calendar-day.has-task:before{content:"";position:absolute;bottom:5px;left:50%;width:4px;height:4px;background:#eac58b;border-radius:50%;transform:translateX(-50%)}
.calendar-day.has-event.has-task:after{left:calc(50% - 4px)}.calendar-day.has-event.has-task:before{left:calc(50% + 4px)}.calendar-day.selected.has-task:before{background:#80551d}
.calendar-legend{display:flex;flex-wrap:wrap;gap:12px;margin:12px 0 0;color:var(--muted);font-size:10px}.calendar-legend span{display:inline-flex;align-items:center;gap:5px}.calendar-legend span:before{content:"";width:6px;height:6px;border-radius:50%;background:var(--accent)}.calendar-legend span+span:before{background:#eac58b}
.calendar-detail-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:7px;margin-bottom:10px}
.calendar-status{font-size:11px;font-weight:650;padding:6px 9px;max-width:100%;color:#aac0d7;background:#1c3043;border:1px solid #7e9cbb26;border-radius:9px;line-height:1.35}
.calendar-status.status-study,.calendar-status.status-shortened{color:var(--accent);background:#193c3f}.calendar-status.status-holiday{color:#aedaff}.calendar-status.status-cancelled{color:#ffabb9}
.calendar-tasks-title{font-size:13px;font-weight:700;margin:15px 0 4px;color:#e1edf9}
.task-controls{padding:12px}.task-search{display:flex;align-items:center;gap:9px;border:1px solid #8daac335;background:#0d1b2a;border-radius:12px;padding:0 12px;min-height:46px;color:var(--muted)}
.task-search svg{width:19px;height:19px;flex:none;color:var(--accent)}.task-search input{font:inherit;font-size:16px;background:transparent;outline:0;border:0;color:var(--text);width:100%;min-width:0;min-height:44px;padding:9px 0}.task-search input::placeholder{font-size:13px;color:var(--muted)}.task-search:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px #8debd91d}
.task-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:10px}.task-filters button{min-width:0;min-height:42px;padding:8px 4px;background:#1a2d41;border:1px solid #8daac329;border-radius:10px;color:#b9c9dc;font-size:11px;font-weight:650;line-height:1.2;overflow-wrap:anywhere}.task-filters button[aria-pressed=true]{background:#24464d;color:var(--accent);border-color:#8debd94d}
.task-result{margin:11px 2px 0;font-size:11px}.task-list{padding:5px 14px}.task-entry{border-bottom:1px solid #9bb5d01f;padding:0}.task-entry:last-child{border-bottom:0}.task-entry summary{display:flex;align-items:center;gap:9px;cursor:pointer;list-style:none;padding:15px 0}.task-entry summary::-webkit-details-marker{display:none}.task-static{padding:15px 0}.task-main{min-width:0;flex:1}.task-title{font-size:14px;font-weight:700;line-height:1.4;overflow-wrap:anywhere}.task-subject{font-size:12px;color:var(--muted);margin:5px 0 8px;line-height:1.4;overflow-wrap:anywhere}.task-tags{display:flex;gap:5px;flex-wrap:wrap}.task-tags>span{font-size:10px;font-weight:650;border-radius:8px;padding:5px 7px;background:#1f3448;border:1px solid #8daac324;color:#c2d4e5;overflow-wrap:anywhere}.task-tags .due-today{color:#ffe0a2;background:#493c2d;border-color:#eac58b45}.task-tags .due-past{color:#ffbec7;background:#412e3c;border-color:#ffa0ad35}.task-tags .due-tomorrow{color:#b4f5e6;background:#1d3c40;border-color:#8debd93a}.task-chevron{font-size:21px;color:var(--accent);flex:none}.task-entry[open] .task-chevron{transform:rotate(90deg)}.task-detail{background:#0e1c2b;border:1px solid #8daac324;border-radius:12px;padding:12px;margin:0 0 13px;overflow-wrap:anywhere}.task-description{white-space:pre-wrap;line-height:1.55;font-size:13px;color:#e3edf8}.task-detail>.muted{margin:7px 0 0;line-height:1.5}
@media(max-width:374px){.day-overview{padding:12px}.day-week{gap:3px}.day-cell{min-height:66px;border-radius:9px}.day-cell>span,.day-cell small{font-size:9px}.day-cell>strong{font-size:16px}.day-clock{font-size:11px;padding:7px 8px}.day-summary>div>strong{font-size:15px}.day-task-action{padding:7px 8px}.task-filters button{font-size:10px}}
@media(min-width:680px){.day-overview{padding:19px}.day-week{gap:9px}.day-cell{min-height:80px}.task-filters{grid-template-columns:repeat(6,minmax(0,1fr))}}
`;
