import qrcode from "qrcode-generator";
import {getGroup,GROUPS} from "./group-catalog.js";
import {fetchOfficialGroupSchedule,buildGroupCalendar,chelyabinskDateKey} from "./group-schedule.js";
import {BOT,inviteUrl,isInvite} from "./growth.js";
import {stories} from "./stories.js";

export function qrImage(link){
  const qr=qrcode(0,"M");
  qr.addData(link,"Byte");qr.make();
  return qr.createSvgTag({cellSize:8,margin:32,scalable:true});
}

export async function publicRoute(url,env){
  const hdr={"X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
  const send=(content,type,age=600)=>new Response(content,{headers:{...hdr,"content-type":type,"cache-control":"public, max-age="+age}});
  const ref=url.searchParams.get("ref");
  if(url.pathname==="/join"){
    return send(landing(inviteUrl(ref)),"text/html; charset=utf-8",120);
  }
  if(url.pathname==="/invite/qr.svg"){
    if(ref!==null && !isInvite(ref))return new Response("Invalid code",{status:400});
    return send(qrImage(inviteUrl(ref)),"image/svg+xml");
  }
  const story=url.pathname.match(/^\/invite\/(campus|diary)\.jpg$/);
  if(story){
    const bytes=Uint8Array.from(atob(stories[story[1]]),c=>c.charCodeAt(0));
    return send(bytes,"image/jpeg",86400);
  }
  if(url.pathname==="/public/schedule"){
    const group=getGroup(url.searchParams.get("group"));
    if(!group)return Response.json({error:"Группа не найдена"},{status:400});
    let data;
    try{data=await fetchOfficialGroupSchedule(env)}catch{data=null}
    const days=buildGroupCalendar(data,group.code,chelyabinskDateKey()).map(({date,status,lessons})=>({
      date,status,lessons:lessons.map(l=>Object.fromEntries(["number","startTime","endTime","subject","room","teacher"]
        .map(k=>[k,["string","number"].includes(typeof l[k])?String(l[k]).slice(0,240):""])))
    }));
    return send(JSON.stringify({group:group.code,days,available:!!data,updated:typeof data?.generatedAt==="string"?data.generatedAt:null}),"application/json; charset=utf-8",data?180:15);
  }
  return new Response("Not found",{status:404});
}

function landing(bot){
  return String.raw`<!doctype html>
<html lang="ru"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#081329"><title>ISTIS · Расписание колледжа и дневник</title>
<meta name="description" content="Выбери группу и посмотри расписание ИСТиС без регистрации. Оценки, почта и напоминания доступны в Telegram.">
<meta property="og:title" content="ISTIS · Твои пары и оценки"><meta property="og:description" content="Узнай, во сколько первая пара и где она пройдёт. Вход в дневник не нужен.">
<style>
*{box-sizing:border-box}html{background:#071225;color:#f5f8ff;color-scheme:dark;font:16px/1.5 Arial,sans-serif;scroll-behavior:smooth}
body{margin:0;background:radial-gradient(ellipse 52% 540px at 78% 12%,#1e5279,transparent),radial-gradient(ellipse 52% 500px at 32% 5%,#142f60,transparent)}
main{max-width:1050px;margin:auto;padding:0 28px 48px}nav,footer,.row{display:flex;align-items:center;justify-content:space-between;gap:12px}
a{text-decoration:none;color:#a8e9ff}nav{padding:24px 0}nav b{letter-spacing:.24em;font-size:19px}nav a{font-size:14px}
header{display:grid;grid-template-columns:1.2fr 1fr;align-items:center;gap:30px;padding:48px 0 74px}
h1,h2,p{margin:0}h1{font-size:clamp(44px,6.1vw,76px);letter-spacing:-.055em;line-height:1.02;margin:18px 0 22px}
em{font-style:normal;color:#99f2db}p,small,footer{color:#b4c7e1}header p{max-width:425px;font-size:18px}
.tag{color:#83e5d7;font-weight:700;font-size:11px;letter-spacing:.16em;text-transform:uppercase}
.btn,button,select{font:inherit;border:1px solid #82bfff48;border-radius:16px;background:#142b4b;color:#f4faff;padding:13px 18px;font-weight:600;cursor:pointer}
.btn{display:inline-flex;justify-content:center;align-items:center;gap:12px}
.actions{display:flex;gap:12px;margin:27px 0 0;flex-wrap:wrap}
.primary{color:#092d3a;background:#9af7df;border-color:transparent}
.btn:hover,button:hover{filter:brightness(1.13)}
.art{position:relative;display:grid;place-items:center;min-height:320px;isolation:isolate}
.art:before,.art:after{content:"";position:absolute;width:72%;aspect-ratio:1;border:1px solid #a3d8fc42;border-radius:50%;z-index:-1;box-shadow:0 0 0 30px #96e5ff09,0 0 0 65px #96e5ff05}
.art:after{border-radius:26px;height:176px;width:78%;transform:rotate(11deg) translate(12px,4px);background:#699fff60;box-shadow:none}
.paper{width:82%;background:linear-gradient(125deg,#f6fcff,#cce7ff);border-radius:26px;color:#10294d;transform:rotate(-6deg);padding:24px;box-shadow:0 20px 50px #01061366}
.paper small{color:#385780}.paper b{font-size:21px}.paper hr{border:0;border-top:1px solid #a6c4df;margin:16px 0}
.star{position:absolute;top:3%;right:5%;color:#96ffe5;font-size:80px;text-shadow:0 0 28px #76e3f090;line-height:1}
.mini{position:absolute;left:2%;bottom:6%;border-radius:17px;background:#2254a1;padding:13px 18px;box-shadow:0 12px 28px #0816326b;font-weight:650}
#schedule{scroll-margin:20px;border-radius:30px;padding:30px;background:linear-gradient(135deg,#142c4c,#0d213d);border:1px solid #8bb9f33b}
h2{font-size:clamp(24px,3vw,34px);letter-spacing:-.035em;margin:4px 0 10px}
select{appearance:none;line-height:normal;font:600 16px Arial,sans-serif;background-image:none;height:52px;padding-block:0!important;min-width:0;max-width:100%;width:100%;background:#081b35 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Cpath d='M3 5l5 5 5-5' fill='none' stroke='white' stroke-width='2'/%3E%3C/svg%3E") no-repeat right 12px center;padding-right:34px!important;margin:14px 0 6px}
#choose{display:grid;grid-template-columns:140px minmax(0,1fr);gap:10px}
#week{margin-top:22px}#week strong{font-size:15px;text-align:center}button:disabled{opacity:.35}
details{border-top:1px solid #87b4e533;padding:14px 0}summary{cursor:pointer;font-weight:650}summary small{display:block;color:#a8d7fd;font-weight:500;margin-top:3px}
.lesson{padding:11px 14px;background:#0b1c34;border-radius:14px;margin-top:10px;overflow-wrap:anywhere}
.lesson small{display:block;margin:3px 0}.lesson b{color:#a7f4e3}
[hidden]{display:none!important}#days{margin-top:14px}#meta{font-size:13px;color:#abc1dd}
.bottom{display:flex;align-items:center;justify-content:space-between;gap:32px;padding:56px 10px}.bottom p{max-width:510px;margin-bottom:20px}
footer{padding-top:18px;border-top:1px solid #5a73974a;font-size:13px;flex-wrap:wrap}
@media(max-width:720px){main{padding:0 18px 36px}header{display:block;padding:18px 0 36px}.art{display:none}header p{font-size:16px}nav b{font-size:16px}
#schedule{padding:20px 15px;border-radius:22px}.actions{gap:8px}.btn{padding:12px 13px;font-size:15px}.bottom{padding:36px 0}.bottom img{display:none}#choose{grid-template-columns:1fr;gap:0}select{font-size:16px;padding:13px 8px}#group{margin-top:5px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
</style></head>
<body><main><nav><b>✦ ISTIS</b><a href="${bot}">Открыть в Telegram →</a></nav>
<header><div><div class="tag">МпК ИСТиС · Челябинск</div>
<h1>Когда пара?<br><em>И где?</em></h1>
<p>Выбери группу и узнай время занятий и аудитории. Для расписания не нужен пароль от дневника.</p>
<div class="actions"><a class="btn primary" href="#schedule">Смотреть расписание ↓</a><a class="btn" href="${bot}">В бот →</a></div></div>
<div class="art" aria-hidden="true"><div class="paper"><div class="row"><small>ПРИМЕР</small><b>10:25</b></div><hr><b>Туроператорские услуги</b><br><small>Пара до 12:00</small></div><div class="star">✦</div><div class="mini">Аудитория 219</div></div></header>
<section id="schedule"><div class="tag">Ближайшие 3 недели</div><h2>Расписание группы</h2>
<div id="choose"><select aria-label="Курс" id="course"><option value="">Все курсы</option></select><select id="group" aria-label="Группа"></select></div>
<div class="row" id="week" hidden><button id="prev" aria-label="Раньше">←</button><strong id="dates"></strong><button id="next" aria-label="Позже">→</button></div>
<div id="days"></div><div id="meta" role="status">Время челябинское</div>
<button id="retry" hidden>Обновить</button></section>
<div class="bottom"><div><h2>Оценки приходят в Telegram</h2><p>Подключи NetCity в боте, чтобы получать уведомления об оценках, точках и пропусках, читать почту и следить за заданиями.</p>
<a class="btn primary" href="${bot}">Запустить ISTIS →</a></div>
<img width="150" height="150" style="border:10px solid white;border-radius:20px;background:white" alt="QR-код бота" src="/invite/qr.svg${bot===BOT?"":"?ref="+bot.split("r_").pop()}"></div>
<footer>Независимый студенческий проект <a href="https://t.me/ISTISUpdates">Новости проекта →</a><a href="https://t.me/kodirovchhik">Поддержка →</a></footer>
</main><script>
const groups=${JSON.stringify(GROUPS).replaceAll("<","\\u003c")};
const $=id=>document.getElementById(id);
const label=(d,full=false)=>new Date(d+"T00:00:00Z").toLocaleDateString("ru-RU",{timeZone:"UTC",weekday:full?"long":undefined,day:"numeric",month:"long"});
const status={unknown:"Данные пока не опубликованы",study:"Занятия",holiday:"Каникулы",cancelled:"Пары отменены",shortened:"Сокращённые пары",free:"Пар нет"};
let week=0,days=[],request=0;
function node(name,content){const e=document.createElement(name);e.textContent=content;return e}
function draw(){
 const section=days.slice(week*7,week*7+7);
 $("dates").textContent=label(section[0].date)+" — "+label(section.at(-1).date);
 $("prev").disabled=!week;$("next").disabled=week>=2;
 $("days").replaceChildren(...section.map(day=>{
   const el=node("details",""),head=node("summary",label(day.date,true));
   head.append(node("small",status[day.status]||status.unknown));el.append(head);
   el.open=day.lessons.length>0;
   for(const l of day.lessons){
     const card=node("div","");card.className="lesson";
     card.append(node("b",[l.startTime,l.endTime].filter(Boolean).join(" – ")),node("div",l.subject),node("small",[l.room?"Ауд. "+l.room:"",l.teacher].filter(Boolean).join(" · ")));
     el.append(card);
   }
   if(!day.lessons.length){const line=node("div",label(day.date,true));line.append(node("small",status[day.status]||status.unknown));line.className="row";line.style.cssText="padding:12px 0;border-top:1px solid #84bcff26;gap:12px";return line}
   return el;
 }));
}
async function load(){
 const seq=++request,code=$("group").value;
 $("days").replaceChildren();$("week").hidden=$("retry").hidden=true;
 $("meta").textContent=code?"Загружаем расписание…":"Время челябинское";
 const u=new URL(location);if(code)u.searchParams.set("group",code);else u.searchParams.delete("group");history.replaceState(null,"",u);
 if(!code)return;
 try{
  const res=await fetch("/public/schedule?group="+code);
  if(!res.ok)throw Error();
  const data=await res.json();if(seq!==request)return;
  days=data.days;week=0;draw();$("week").hidden=false;
  $("meta").textContent=data.available?"Время челябинское"+(data.updated?" · Данные от "+new Date(data.updated).toLocaleDateString("ru-RU",{timeZone:"Asia/Yekaterinburg"}):""):"Источник временно недоступен. Известные каникулы показаны по объявлению колледжа.";
  $("retry").hidden=data.available;
 }catch{if(seq===request){$("meta").textContent="Не удалось загрузить расписание.";$("retry").hidden=false}}
}
for(const c of new Set(groups.map(g=>g.course)))$("course").add(new Option(c+" курс",c));
function fill(){
 $("group").replaceChildren(new Option("Выбери группу",""),...groups.filter(g=>!$("course").value||String(g.course)===$("course").value).map(g=>new Option(g.code+" · "+g.specialty,g.code)));
}
$("course").onchange=()=>{fill();load()};$("group").onchange=load;$("retry").onclick=load;
$("prev").onclick=()=>{week--;draw()};$("next").onclick=()=>{week++;draw()};
fill();const initial=new URLSearchParams(location.search).get("group");
if(groups.some(g=>g.code===initial)){$("group").value=initial;load()}
</script></body></html>`;
}
