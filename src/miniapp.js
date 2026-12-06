export const MINI_APP_HTML = String.raw`<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#090d16"><title>ISTIS</title>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
:root{color-scheme:dark;--bg:#090d16;--panel:#111827;--panel2:#151e2e;--line:#253247;--text:#f4f7fc;--muted:#8795aa;--blue:#79a9ff;--blue2:#3e78d8;--green:#69d6a5;--red:#ff7f8e;--gold:#e5bd75}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{margin:0;min-height:100%;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",sans-serif}body{padding:env(safe-area-inset-top) 0 calc(82px + env(safe-area-inset-bottom));background:radial-gradient(ellipse at 85% -8%,#203b66 0,transparent 36%),var(--bg)}
button{font:inherit;color:inherit;border:0;cursor:pointer}.app{max-width:760px;margin:0 auto;padding:18px 17px 24px}.top{display:flex;justify-content:space-between;align-items:center;margin:3px 1px 24px}.brand{display:flex;align-items:center;gap:11px}.logo{width:42px;height:42px;border-radius:14px;background:linear-gradient(145deg,#294b7b,#111d31);border:1px solid #8db7ff55;display:grid;place-items:center;box-shadow:inset 0 1px #ffffff25}.logo svg{width:25px}.wordmark{font-size:15px;font-weight:850;letter-spacing:.2em}.sub{font-size:10px;color:var(--muted);letter-spacing:.14em;text-transform:uppercase;margin-top:3px}.avatar{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#1a2b44;border:1px solid #38577f;color:#cfe0ff;font-weight:750}
.greeting{font-size:13px;color:var(--muted);margin:0 0 5px}.heading{font-size:29px;font-weight:780;letter-spacing:-.045em;margin:0 0 19px}.hero{position:relative;overflow:hidden;padding:21px;border-radius:23px;background:linear-gradient(125deg,#1d3558,#14243b 60%,#111b2b);border:1px solid #759bd52c;box-shadow:0 18px 50px #0005;margin-bottom:17px}.hero:after{content:"";position:absolute;width:170px;height:170px;border-radius:50%;right:-65px;top:-75px;border:1px solid #a9c8ff20;box-shadow:0 0 0 18px #a9c8ff08,0 0 0 38px #a9c8ff05}.hero-label{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#b6cbed}.hero-main{font-size:23px;font-weight:760;letter-spacing:-.03em;margin:10px 0 6px;max-width:82%}.hero-meta{font-size:13px;color:#b2c3dc}.hero-foot{display:flex;gap:7px;flex-wrap:wrap;margin-top:17px}.pill{font-size:11px;padding:7px 10px;border-radius:999px;background:#ffffff12;border:1px solid #ffffff16;color:#d9e6f8}
.section-head{display:flex;justify-content:space-between;align-items:center;margin:23px 2px 12px}.section-title{font-size:16px;font-weight:740}.section-link{font-size:12px;color:var(--blue);background:none;padding:6px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.stat{padding:14px 12px;border-radius:17px;background:linear-gradient(145deg,#151f30,#101724);border:1px solid #ffffff0d;min-width:0}.stat-label{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.stat-value{font-size:24px;font-weight:780;letter-spacing:-.04em;margin-top:8px}.stat-note{font-size:10px;color:var(--muted);margin-top:3px}
.quick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.quick-card{display:flex;align-items:center;gap:12px;text-align:left;padding:14px;border-radius:17px;background:#121b2a;border:1px solid #ffffff0e;min-width:0}.quick-icon{width:39px;height:39px;border-radius:13px;display:grid;place-items:center;background:#243957;color:#a9c9ff;font-size:18px;flex:0 0 39px}.quick-title{font-size:13px;font-weight:700}.quick-sub{font-size:10px;color:var(--muted);margin-top:4px}
.panel{padding:15px;border-radius:18px;background:#111a28;border:1px solid #ffffff0d;margin-bottom:10px}.row{display:flex;align-items:center;justify-content:space-between;gap:12px}.row-title{font-size:13px;font-weight:680}.muted{color:var(--muted);font-size:11px}.lesson{padding:14px 0;border-bottom:1px solid #ffffff0c}.lesson:last-child{border-bottom:0;padding-bottom:0}.time{font-size:12px;color:var(--blue);font-weight:720;min-width:90px}.subject{font-size:13px;font-weight:680;line-height:1.35}.room{font-size:11px;color:var(--muted);margin-top:4px}
.item{display:flex;align-items:center;gap:12px;padding:13px 0;border-bottom:1px solid #ffffff0c}.item:last-child{border-bottom:0}.grade{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:16px;font-weight:800;background:#203d34;color:#83e0b5;flex:0 0 38px}.grade.low{background:#45272f;color:#ff9daa}.item-main{min-width:0;flex:1}.item-subject{font-size:13px;font-weight:680;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.item-date{font-size:11px;color:var(--muted);margin-top:4px}
.tabs{position:fixed;z-index:10;bottom:0;left:0;right:0;padding:9px 10px calc(9px + env(safe-area-inset-bottom));background:#0d1421ed;border-top:1px solid #ffffff12;backdrop-filter:blur(22px);display:flex;justify-content:center}.tabbar{width:100%;max-width:620px;display:grid;grid-template-columns:repeat(5,1fr);gap:4px}.tab{background:transparent;color:#77869c;border-radius:13px;padding:7px 2px 5px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:9px;font-weight:650}.tab .ico{font-size:18px;line-height:20px}.tab.active{color:#a9c9ff;background:#1c2b43}
.screen{display:none}.screen.active{display:block}.back{background:none;color:var(--blue);font-size:13px;padding:8px 0 14px}.empty{padding:24px 16px;text-align:center;color:var(--muted);font-size:13px;line-height:1.55}.error{padding:14px;border-radius:14px;background:#46252c;color:#ffc2c9;font-size:12px;margin:12px 0}.chat-log{display:flex;flex-direction:column;gap:10px;min-height:180px;max-height:48vh;overflow:auto;padding:2px 0 12px}.bubble{max-width:88%;padding:12px 14px;border-radius:16px;font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}.bubble.user{align-self:flex-end;background:linear-gradient(135deg,#315f9f,#244879);border:1px solid #8dbaff35;border-bottom-right-radius:5px}.bubble.assistant{align-self:flex-start;background:#1a2638;border:1px solid #ffffff10;border-bottom-left-radius:5px}.chat-form{display:flex;gap:8px;align-items:flex-end;margin-top:10px}.chat-input{flex:1;min-width:0;resize:none;min-height:44px;max-height:110px;border:1px solid #30435f;border-radius:14px;background:#0b1422;color:var(--text);padding:12px;font:inherit;font-size:13px;outline:none}.chat-send{width:46px;height:44px;flex:0 0 46px;border-radius:14px;background:linear-gradient(145deg,#477fe0,#2858ad);font-size:19px}.chat-tools{display:flex;justify-content:space-between;align-items:center;margin-top:10px}.tool-btn{background:transparent;color:var(--blue);font-size:11px;padding:7px}.refresh-btn{width:36px;height:36px;border-radius:12px;background:#17263a;border:1px solid #ffffff16;color:#b8d2ff;font-size:17px}.chat-hint{font-size:10px;color:var(--muted);line-height:1.4;margin-top:8px}.loader{height:3px;background:#1a2940;border-radius:5px;overflow:hidden;margin:5px 0 18px}.loader:after{content:"";display:block;width:35%;height:100%;background:var(--blue);animation:load 1s infinite ease-in-out}@keyframes load{from{transform:translateX(-110%)}to{transform:translateX(310%)}}
@media(min-width:600px){.app{padding:28px 25px}.heading{font-size:34px}.hero{padding:25px}.grid{gap:13px}.stat{padding:17px}.quick{grid-template-columns:repeat(4,minmax(0,1fr))}}
</style></head>
<body><main class="app">
<header class="top"><div class="brand"><div class="logo"><svg viewBox="0 0 32 32" fill="none"><path d="M7 8.5 16 4l9 4.5v15L16 28l-9-4.5v-15Z" stroke="#b9d2ff" stroke-width="1.5"/><path d="M12 11h8M16 11v11M12 22h8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg></div><div><div class="wordmark">ISTIS</div><div class="sub">STUDENT SPACE</div></div></div><div style="display:flex;align-items:center;gap:9px"><button class="refresh-btn" id="refreshBtn" aria-label="Обновить дневник">↻</button><div class="avatar" id="avatar">I</div></div></header>
<section id="home" class="screen active"><p class="greeting" id="greeting">ТВОЙ УЧЕБНЫЙ ПРОСТРАНСТВО</p><h1 class="heading" id="welcome">Добро пожаловать</h1>
<div class="hero"><div class="hero-label">СЕГОДНЯ · МОЙ ДЕНЬ</div><div class="hero-main" id="nextTitle">Загружаем расписание</div><div class="hero-meta" id="nextMeta">Секунду, получаем данные дневника</div><div class="hero-foot"><span class="pill" id="scheduleCount">Расписание</span><span class="pill" id="taskCount">Задания</span></div></div>
<div class="section-head"><div class="section-title">Успеваемость</div><button class="section-link" data-go="grades">Все оценки →</button></div>
<div class="grid"><div class="stat"><div class="stat-label">Средний балл</div><div class="stat-value" id="average">—</div><div class="stat-note">по оценкам</div></div><div class="stat"><div class="stat-label">Точки</div><div class="stat-value" id="dots">—</div><div class="stat-note">в дневнике</div></div><div class="stat"><div class="stat-label">Пропуски</div><div class="stat-value" id="absences">—</div><div class="stat-note">записей</div></div></div>
<div class="section-head"><div class="section-title">Быстрый доступ</div></div>
<div class="quick"><button class="quick-card" data-go="schedule"><span class="quick-icon">▦</span><span><span class="quick-title">Расписание</span><span class="quick-sub">Занятия и аудитории</span></span></button><button class="quick-card" data-go="grades"><span class="quick-icon">✧</span><span><span class="quick-title">Оценки</span><span class="quick-sub">История результатов</span></span></button><button class="quick-card" data-go="tasks"><span class="quick-icon">✓</span><span><span class="quick-title">Задания</span><span class="quick-sub">Что нужно выполнить</span></span></button><button class="quick-card" data-go="ai"><span class="quick-icon">✳</span><span><span class="quick-title">ИИ-помощник</span><span class="quick-sub">Задать вопрос</span></span></button></div>
<div class="section-head"><div class="section-title">Ближайшие занятия</div><button class="section-link" data-go="schedule">Все →</button></div><div class="panel" id="homeLessons"><div class="loader"></div></div>
</section>
<section id="schedule" class="screen"><button class="back" data-go="home">← Главная</button><h1 class="heading">Расписание</h1><div id="scheduleList" class="panel"><div class="loader"></div></div></section>
<section id="grades" class="screen"><button class="back" data-go="home">← Главная</button><h1 class="heading">Оценки</h1><div class="panel"><div class="row"><span class="row-title">Последние оценки</span><span class="muted" id="gradeTotal"></span></div><div id="gradeList"><div class="loader"></div></div></div><div class="section-head"><div class="section-title">Точки</div></div><div class="panel" id="dotList"></div></section>
<section id="tasks" class="screen"><button class="back" data-go="home">← Главная</button><h1 class="heading">Задания</h1><div class="panel" id="taskList"><div class="loader"></div></div></section>
<section id="ai" class="screen"><button class="back" data-go="home">← Главная</button><h1 class="heading">ИИ-помощник</h1><div class="panel"><div class="muted">ИИ-ПОМОЩНИК ISTIS</div><p style="font-size:14px;line-height:1.5;margin:9px 0 0;color:#dce7f7">Спроси об оценках, расписании, пропусках или любой учебной теме. ИИ учитывает сохранённые данные твоего дневника.</p></div><div class="panel"><div id="chatLog" class="chat-log"><div class="empty">Загружаем историю диалога…</div></div><form id="chatForm" class="chat-form"><textarea id="chatInput" class="chat-input" rows="1" maxlength="2500" placeholder="Напиши сообщение…"></textarea><button class="chat-send" id="chatSend" type="submit" aria-label="Отправить">↑</button></form><div class="chat-tools"><span class="chat-hint">Ответы ИИ могут содержать ошибки</span><button class="tool-btn" id="clearChat">Очистить диалог</button></div></div></section>
<section id="profile" class="screen"><button class="back" data-go="home">← Главная</button><h1 class="heading">Профиль</h1><div class="panel"><div class="row"><span class="muted">Аккаунт Telegram</span><strong id="profileName">—</strong></div><div class="row" style="margin-top:15px"><span class="muted">Статус дневника</span><strong style="color:var(--green)">Подключён</strong></div></div><div class="panel"><div class="row-title">IstiS · Digital student service</div><p class="muted" style="line-height:1.5;margin:7px 0 0">Твой учебный кабинет в Telegram.</p></div></section>
</main>
<nav class="tabs"><div class="tabbar"><button class="tab active" data-tab="home"><span class="ico">⌂</span>Главная</button><button class="tab" data-tab="schedule"><span class="ico">▦</span>Расписание</button><button class="tab" data-tab="grades"><span class="ico">✧</span>Оценки</button><button class="tab" data-tab="tasks"><span class="ico">✓</span>Задания</button><button class="tab" data-tab="profile"><span class="ico">◉</span>Профиль</button></div></nav>
<script>
(function(){
const tg=window.Telegram&&window.Telegram.WebApp?window.Telegram.WebApp:null;
if(tg){tg.ready();tg.expand();try{tg.setHeaderColor("#090d16");tg.setBackgroundColor("#090d16")}catch(e){}}
const data={marks:[],dots:[],absences:[],assignments:[],schedule:[]};
const $=id=>document.getElementById(id);
function dateLabel(value){if(!value)return "";const p=String(value).split("-");return p.length===3?p[2]+"."+p[1]+"."+p[0]:String(value)}
function esc(value){return String(value==null?"":value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function go(name){document.querySelectorAll(".screen").forEach(x=>x.classList.toggle("active",x.id===name));document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.dataset.tab===name));window.scrollTo(0,0);if(name==="ai")loadAIHistory();if(tg)tg.HapticFeedback&&tg.HapticFeedback.selectionChanged()}
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.tab)));
function render(){
const marks=data.marks||[],dots=data.dots||[],abs=data.absences||[],tasks=data.assignments||[],days=data.schedule||[];
const avg=marks.map(x=>Number(x.mark)).filter(x=>Number.isFinite(x)&&x>0);$("average").textContent=avg.length?(avg.reduce((a,b)=>a+b,0)/avg.length).toFixed(2).replace(".",","):"—";
$("dots").textContent=dots.length;$("absences").textContent=abs.length;$("gradeTotal").textContent=marks.length+" записей";
$("taskCount").textContent="Заданий: "+tasks.length;$("scheduleCount").textContent="Дней: "+days.length;
const lessons=[];days.forEach(day=>(day.lessons||[]).forEach(item=>lessons.push({date:day.date,...item})));
lessons.sort((a,b)=>(a.date+a.startTime).localeCompare(b.date+b.startTime));
const now=new Date(),today=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
const todayLessons=lessons.filter(x=>x.date===today);
$("nextTitle").textContent=todayLessons.length?todayLessons[0].subject||"Занятие":"Нет занятий сегодня";
$("nextMeta").textContent=todayLessons.length?((todayLessons[0].startTime||"")+" · ауд. "+(todayLessons[0].room||"—")):"Посмотри расписание на ближайшие дни";
$("welcome").textContent="Твой учебный день";$("greeting").textContent=new Intl.DateTimeFormat("ru-RU",{weekday:"long",day:"numeric",month:"long"}).format(now).toUpperCase();
const lessonHtml=lessons.slice(0,4).map(x=>'<div class="lesson"><div class="row"><span class="time">'+esc(dateLabel(x.date))+' · '+esc(x.startTime||"")+'</span><span class="muted">ауд. '+esc(x.room||"—")+'</span></div><div class="subject">'+esc(x.subject||"Занятие")+'</div></div>').join("");
$("homeLessons").innerHTML=lessonHtml||'<div class="empty">Расписание пока не найдено</div>';
$("scheduleList").innerHTML=days.map(day=>'<div class="lesson"><div class="row-title">'+esc(dateLabel(day.date))+'</div>'+(day.lessons||[]).map(x=>'<div class="lesson"><div class="row"><span class="time">'+esc(x.startTime||"")+'–'+esc(x.endTime||"")+'</span><span class="muted">ауд. '+esc(x.room||"—")+'</span></div><div class="subject">'+esc(x.subject||"Занятие")+'</div></div>').join("")+'</div>').join("")||'<div class="empty">Расписание пока не найдено</div>';
$("gradeList").innerHTML=marks.slice().reverse().slice(0,40).map(x=>'<div class="item"><div class="grade '+(Number(x.mark)<=2?"low":"")+'">'+esc(x.mark??"—")+'</div><div class="item-main"><div class="item-subject">'+esc(x.subject||"Предмет")+'</div><div class="item-date">'+esc(dateLabel(x.date))+'</div></div></div>').join("")||'<div class="empty">Оценок пока нет</div>';
$("dotList").innerHTML=dots.slice().reverse().slice(0,25).map(x=>'<div class="item"><div class="grade">'+esc(x.value??"•")+'</div><div class="item-main"><div class="item-subject">'+esc(x.subject||x.title||"Точка")+'</div><div class="item-date">'+esc(dateLabel(x.date))+'</div></div></div>').join("")||'<div class="empty">Точек пока нет</div>';
$("taskList").innerHTML=tasks.map(x=>'<div class="item"><div class="quick-icon">✓</div><div class="item-main"><div class="item-subject">'+esc(x.title||"Задание")+'</div><div class="item-date">'+esc(x.subject||"")+' · '+esc(dateLabel(x.dueDate))+'</div></div></div>').join("")||'<div class="empty">Нет сохранённых заданий</div>';
}
let aiMessages=[],aiBusy=false;
function renderAI(){
const log=$("chatLog");
log.innerHTML=aiMessages.length?aiMessages.map(m=>'<div class="bubble '+(m.role==="user"?"user":"assistant")+'">'+esc(m.content)+'</div>').join(""):'<div class="empty">Пока здесь пусто. Напиши первый вопрос ИИ-помощнику.</div>';
log.scrollTop=log.scrollHeight;
}
async function aiRequest(payload){
const response=await fetch("/api/miniapp/ai",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData:tg.initData,...payload})});
const result=await response.json();
if(!response.ok||!result.ok)throw new Error(result.error||"Не удалось выполнить запрос");
return result;
}
async function loadAIHistory(){
if(!tg||!tg.initData)return;
try{const result=await aiRequest({action:"history"});aiMessages=result.messages||[];renderAI()}catch(e){$("chatLog").innerHTML='<div class="error">'+esc(e.message)+'</div>'}
}
$("chatForm").addEventListener("submit",async event=>{
event.preventDefault();const field=$("chatInput"),message=field.value.trim();
if(!message||aiBusy)return;
aiBusy=true;$("chatSend").disabled=true;field.disabled=true;
aiMessages.push({role:"user",content:message});renderAI();field.value="";
const waiting=document.createElement("div");waiting.className="bubble assistant";waiting.id="aiWaiting";waiting.textContent="Думаю…";$("chatLog").appendChild(waiting);$("chatLog").scrollTop=$("chatLog").scrollHeight;
try{const result=await aiRequest({action:"send",message});aiMessages=result.messages||[];renderAI()}
catch(e){$("aiWaiting")?.remove();const err=document.createElement("div");err.className="error";err.textContent=e.message;$("chatLog").appendChild(err)}
finally{aiBusy=false;$("chatSend").disabled=false;field.disabled=false;field.focus()}
});
$("clearChat").addEventListener("click",async()=>{
if(aiBusy)return;
try{const result=await aiRequest({action:"clear"});aiMessages=result.messages||[];renderAI()}
catch(e){const err=document.createElement("div");err.className="error";err.textContent=e.message;$("chatLog").appendChild(err)}
});
$("refreshBtn").addEventListener("click",async()=>{const btn=$("refreshBtn");btn.disabled=true;btn.textContent="…";await load();btn.disabled=false;btn.textContent="↻";if(tg&&tg.HapticFeedback)tg.HapticFeedback.notificationOccurred("success")});
async function load(){
if(!tg||!tg.initData){$("homeLessons").innerHTML='<div class="error">Открой приложение через кнопку ISTIS в Telegram, чтобы загрузить личный дневник.</div>';return}
try{const r=await fetch("/api/miniapp/data",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData:tg.initData})});const j=await r.json();if(!r.ok||!j.ok)throw new Error(j.error||"Не удалось загрузить дневник");Object.assign(data,j.snapshot||{});const u=j.user||{};$("avatar").textContent=(u.firstName||"I").slice(0,1).toUpperCase();$("profileName").textContent=[u.firstName,u.lastName].filter(Boolean).join(" ")||u.username||"Пользователь";render()}catch(e){$("homeLessons").innerHTML='<div class="error">'+esc(e.message)+'</div>'}
}
load();
})();
</script></body></html>`;
