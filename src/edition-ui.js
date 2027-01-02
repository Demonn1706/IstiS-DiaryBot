export function editionPage(html){
  return html.replace("</head>",css+"</head>").replace("</body>",markup+script+"</body>");
}

const css=String.raw`<style>
#home > [hidden],.ed [hidden],.ed[hidden]{display:none!important}
.ed{--ice:var(--accent,#8debd9);--sky:#9cc8ff;color:var(--text,#edf6ff);font:inherit;line-height:1.42;overflow-wrap:anywhere}
.ed button,.ed input,.ed select,.ed textarea{font:inherit;color:inherit;border:1px solid var(--stroke,#7695b629);border-radius:13px;background:var(--panel2,#182b40);min-height:44px;padding:10px 13px;max-width:100%;min-width:0}
.ed button{font-size:14px;font-weight:650;touch-action:manipulation}
.ed button:active{transform:scale(.98)}
.ed button:disabled{opacity:.5}
.ed .primary{background:var(--ice);color:#072d30;border-color:transparent}
.ed .wide,.ed input,.ed select,.ed textarea{width:100%}
.ed input,.ed select,.ed textarea{font-size:16px;margin-top:5px;background:#0c1928}
.ed label,.ed small,.ed .hint{display:block;font-size:13px;color:#b9cde7;margin:12px 0 6px}
.ed .tag{font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--ice)}
.ed .line{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ed .line>*{min-width:0}
.ed .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}
.ed .box{padding:14px;border:1px solid #79aee733;border-radius:18px;background:var(--panel,#122134);margin:12px 0}
.ed .big{font-size:29px;font-weight:750;letter-spacing:-.04em;margin:4px 0}
.ed .hint,#edForecast{white-space:pre-line}
#edHome{margin:12px 0}
#edHome #yearBtn{background:radial-gradient(ellipse at 92% -30%,#387778,transparent 58%),linear-gradient(112deg,#244957,#142d41);text-align:left;padding:13px 15px;border-radius:20px;position:relative;overflow:hidden}
#yearBtn strong{font-size:19px;letter-spacing:-.03em}
#yearBtn .orb{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:50%;border:1px solid #bcf6ec69;background:#6cfff216;font-size:21px}
#clock{display:block;font-size:12px;font-variant-numeric:tabular-nums;color:#d6e5ff;margin-top:3px}
#edDeadline{margin:10px 0;padding:12px 14px;border-radius:16px;background:#1a3043;font-size:14px}
#edDeadline span{display:block;margin-bottom:3px;color:#ffd69e}
#edDeadline b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#inviteQR{width:156px;max-width:90%;display:block;margin:10px auto;background:#fff;border-radius:20px}
#inviteLink{font-size:13px;font-weight:600;user-select:all;line-height:1.55}
#edInvite .pair button[aria-pressed=true]{border:2px solid #8af6d6}
#edInvite .pair img{width:100%;border-radius:8px;display:block;margin-bottom:4px}
#edInvite .pair button{padding:7px}
#growthBars{display:flex;align-items:end;gap:4px;margin:12px 0}
#growthBars div{text-align:center;flex:1;min-width:0;font-size:11px;color:#c0ddff}
#growthBars i{display:block;background:#7de8d1;border-radius:6px;margin:5px auto;width:65%}
#edProfile{margin:12px 0;display:grid;gap:8px}
#edModal{color:#eef6ff;background:var(--bg,#0a1422);border:1px solid #8debd940;border-radius:26px;margin:auto;width:min(94vw,480px);max-height:88vh;max-height:88dvh;overflow:auto;overscroll-behavior:contain;padding:17px;box-shadow:0 22px 80px #020d20cc}
#edModal::backdrop{background:#020a19cf}
#edModal h2{margin:0;letter-spacing:-.035em;font-size:21px}
#edModal h3{margin:19px 0 6px;font-size:16px}
#edModal .close{border-radius:50%;font-size:20px;padding:0;width:44px;flex-shrink:0}
#edStory{background:radial-gradient(circle at 110% 0%,#51d4ca88,transparent 55%),linear-gradient(150deg,#214d90,#142f59 65%,#102647);border:1px solid #9ed8ff4a;border-radius:22px;position:relative;overflow:hidden;padding:18px;margin:12px 0;min-height:302px;display:flex;flex-direction:column;justify-content:space-between;gap:14px;touch-action:pan-y}
#edStory:before{content:"";position:absolute;right:-76px;bottom:-90px;width:210px;height:210px;border-radius:50%;border:1px solid #ffffff30;box-shadow:0 0 0 18px #bdefff0a,0 0 0 42px #bdefff08;pointer-events:none}
#edStory[data-slide="1"]{background:linear-gradient(135deg,#145168,#13514d)}
#edStory[data-slide="2"]{background:linear-gradient(135deg,#483d86,#132855)}
#edStory[data-slide="3"]{background:linear-gradient(135deg,#7c405f,#3c3068)}
#edStory[data-slide="4"]{background:radial-gradient(ellipse at top right,#855f33,transparent 60%),#193b60}
.ed .storyTitle{font-size:clamp(23px,6.6vw,32px);line-height:1.13;font-weight:800;letter-spacing:-.035em;margin:8px 0}
.ed .storyText{white-space:pre-line;font-size:15px;line-height:1.55}
.ed .meter{display:flex;gap:5px}
.ed .meter i{height:3px;background:#ffffff42;flex:1;border-radius:5px}
.ed .meter .lit{background:#b4ffeb}
.ed .bars{height:6px;border-radius:10px;background:#2c4664;margin:5px 0 14px}
.ed .bars i{display:block;height:100%;background:linear-gradient(90deg,#699eff,#89f5dc);border-radius:inherit}
#edLights{position:relative;height:14px;display:flex;justify-content:space-around;pointer-events:none;margin:-21px 0 14px;border-bottom:1px solid #a1eaff50;border-radius:0 0 50% 50%}
#edLights i{align-self:flex-end;background:currentColor;border-radius:50%;width:5px;height:7px;box-shadow:0 0 9px currentColor;animation:twinkle 2.7s ease-in-out infinite alternate}
#edHat{position:absolute;width:34px;left:-7px;top:-11px;transform:rotate(-16deg);pointer-events:none}
body.ice .brand{position:relative}
body.ice:before{content:"";position:fixed;inset:0 0 auto;height:290px;pointer-events:none;background:radial-gradient(ellipse 75% 40% at 70% 20%,#31e3af21,transparent),radial-gradient(ellipse 56% 44% at 20% 5%,#9a82ff26,transparent);animation:aurora 9s ease-in-out infinite alternate}
body.plain #snowfall,body.plain #snowToggle,body.plain .winter-scene,body.plain #edHat,body.plain #edLights,body.plain #clock{display:none!important}
.edFire{position:fixed;pointer-events:none;border-radius:50%;z-index:99;width:5px;height:5px;background:currentColor;box-shadow:0 0 8px currentColor;animation:burst 1.4s ease-out both}
@keyframes burst{0%{opacity:0}10%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}
@keyframes twinkle{to{opacity:.4}}
@keyframes aurora{to{transform:translateY(38px) scale(1.25);opacity:.55}}
@keyframes storyIn{from{transform:translateX(12px);opacity:.4}}
@media(prefers-reduced-motion:reduce){.edFire{display:none}}
</style>`;

const markup=String.raw`
<dialog id="edModal" class="ed" aria-labelledby="edTitle">
<div class="line"><h2 id="edTitle"></h2><button class="close" aria-label="Закрыть" id="edClose">×</button></div>
<section id="edYear">
<div id="edStory"><div class="meter" id="edMeter"></div><div id="edContent"><div id="edKicker" class="tag"></div><div id="edHeadline" class="storyTitle"></div><div id="edCopy" class="storyText"></div></div><div class="line"><b>ISTIS ✦</b><span id="edPage"></span></div></div>
<div class="pair"><button id="edPrev">← Назад</button><button id="edNext" class="primary">Дальше →</button></div>
<button id="edShare" class="wide">Поделиться в Telegram</button>
<small id="edNotice">В Telegram откроется выбор чата с текстом этой карточки.</small>
</section>
<section id="edCalc">
<label>Предмет<select id="edSubject"></select></label>
<div id="edNumbers">
<div class="box"><div class="tag">Обычный средний</div><div class="big" id="edAvg"></div><div id="edPeriod" class="hint"></div></div>
<div class="pair"><label>Ещё оценок<input type="number" min="0" max="100" step="1" value="3" id="edCount"></label>
<label>Ожидаемый балл<select id="edExpected"><option value="auto">Авто</option><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label></div>
<div id="edForecast" class="box" aria-live="polite"></div>
<label>Целевой средний балл<input type="text" inputmode="decimal" id="edGoal" value="4,5" maxlength="5"></label>
<div class="box" id="edNeed" aria-live="polite"></div>
<small>Ориентир на конец семестра по обычным оценкам. У всех оценок одинаковый вес. Точки, веса работ и правила выставления итоговой оценки NetCity здесь не учитываются.</small>
</div>
<h3>Сравнение по месяцам</h3><div id="edMonths"></div>
</section>
<section id="edInvite">
<div class="box"><div class="tag" id="inviteCount">Готовим ссылку…</div>
<img id="inviteQR" hidden alt="Мой QR-код для запуска бота"><div id="inviteLink"></div></div>
<button class="primary wide" disabled id="inviteShare">Пригласить в Telegram</button>
<button class="wide" disabled id="inviteCopy" style="margin-top:8px">Скопировать ссылку</button>
<small role="status" id="inviteHint">Друг засчитывается при первом запуске по твоей ссылке или личному QR-коду. Дневник подключать не нужно.</small>
<h3>Истории Telegram</h3>
<div class="pair"><button data-card="campus" aria-pressed="true"><img src="/invite/campus.jpg" loading="lazy" alt="">Расписание</button>
<button data-card="diary" aria-pressed="false"><img src="/invite/diary.jpg" loading="lazy" alt="">Дневник</button></div>
<button class="wide" id="edStorySend" disabled>Открыть редактор истории</button>
<small>Твоя ссылка добавится в подпись. QR-код на самой картинке общий и не учитывает приглашения.</small>
<a id="storyOriginal" target="_blank" rel="noopener" style="color:#a6f6e2" href="/invite/campus.jpg">Открыть картинку</a>
</section>
<section id="edAdmin">
<div id="edStats" class="box"></div>
<div class="box"><div class="tag">Новые пользователи</div><div id="growthText" class="hint"></div><div id="growthBars"></div><small>Первые запуски с версии 3.2.0 по времени Челябинска. График за 7 дней.</small></div>
<button id="edRefresh" class="wide">Обновить статистику</button>
<div id="edOwnerTheme" hidden><h3>Оформление для всех</h3><button class="wide" id="edGlobal" disabled></button><small>Действует в период каникул при следующем открытии меню или приложения.</small></div>
<details><summary>История ошибок мониторинга</summary><div id="edErrors" class="hint"></div></details>
<div id="edOwnerDraft" hidden><h3>Новое объявление</h3>
<label>Текст<textarea id="edMessage" rows="4" maxlength="3000"></textarea></label>
<label>Подпись кнопки, если нужна<input id="edLabel" maxlength="50"></label>
<label>Ссылка для кнопки<input id="edUrl" type="url" maxlength="500" placeholder="https://"></label>
<div class="box"><div class="tag">Предпросмотр</div><div class="hint" id="edPreview"></div></div>
<button id="edDraft" class="wide primary">Получить черновик в Telegram</button><small>Бот пришлёт его только тебе. Для рассылки активным пользователям потребуется подтверждение в личном чате в течение 15 минут. Новый черновик заменяет старый.</small>
<div id="edResult" role="status"></div></div>
</section>
</dialog>`;
const script=String.raw`<script>
(()=>{
const $=id=>document.getElementById(id);
const tg=window.Telegram?.WebApp;
const text=(id,value)=>$(id).textContent=value;
const read=key=>{try{return localStorage.getItem("istis."+key)}catch{return null}};
const save=(key,value)=>{try{localStorage.setItem("istis."+key,value)}catch{}};
const localDay=()=>new Date(Date.now()+18000000).toISOString().slice(0,10);
const fmt=x=>x.toFixed(2).replace(".",",");
const date=x=>x.split("-").reverse().join(".");
const modal=$("edModal");
let report,user,slides=[],page=0,opened=false,admin=false;
document.querySelector("#home .hero").insertAdjacentHTML("afterend",'<div class="ed" id="edHome" hidden><button class="wide line" id="yearBtn"><span><span class="tag">ISTIS ✦ 2026</span><br><strong>Твои итоги года</strong><span id="clock"></span></span><span class="orb"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 16L16 4M5 4H16V15"/></svg></span></button><div id="edDeadline" hidden><span class="tag" id="edDue"></span><b id="edTask"></b></div><button id="edTools" class="wide">Прогноз и калькулятор оценок →</button></div>');
$("yearBtn").style.marginBottom="9px";
document.querySelector("#profile h1").insertAdjacentHTML("afterend",'<div id="edProfile" class="ed"><button id="edTheme" hidden></button><button id="inviteOpen">Пригласить друзей · QR и истории</button><button id="edManage" hidden>Панель администратора</button></div>');
function openPanel(id,title){
  for(const name of ["edYear","edCalc","edAdmin","edInvite"])$(name).hidden=name!==id;
  text("edTitle",title);
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
$("edClose").onclick=()=>modal.close();
const winter=$("winterStyle");
if(winter){
  const brand=document.querySelector(".brand");
  brand.insertAdjacentHTML("beforeend",'<svg id="edHat" aria-hidden="true" viewBox="0 0 42 32"><path fill="#ed5368" d="M4 23Q12-7 32 7L38 15L28 12L34 23Z"/><g fill="#f3fbff"><rect x="1" y="21" rx="4" width="36" height="8"/><circle cx="37" cy="16" r="5"/></g></svg>');
  document.querySelector(".top").insertAdjacentHTML("afterend",'<div id="edLights" aria-hidden="true"></div>');
  for(let i=0;i<15;i++){
    const bulb=document.createElement("i");
    bulb.style.cssText="color:"+["#acf6ea","#ffd896","#9ebdff","#ffa5ab"][i%4]+";animation-delay:-"+(i%5)*.51+"s;transform:translateY("+(4-Math.pow(i-7,2)*.12)+"px)";
    $("edLights").append(bulb);
  }
  function theme(on){
    document.body.classList.toggle("plain",!on);
    document.body.classList.toggle("ice",on);
    winter.media=on?"all":"not all";
    $("edTheme").hidden=false;
    text("edTheme",on?"Тема · Новогодняя   →   Обычная":"Тема · Обычная   →   Новогодняя");
    tick();
  }
  function tick(){
    if(document.hidden)return;
    const day=localDay();
    if(day>"2027-01-10" || day<"2026-12-28"){
      document.body.classList.remove("ice");document.body.classList.add("plain");
      winter.media="not all";$("edTheme").hidden=true;
      document.querySelector(".brand .sub").textContent="STUDENT SPACE";return;
    }
    const before=day<"2027-01-01";
    const on=document.body.classList.contains("ice");
    document.querySelector(".brand .sub").textContent=on?(before?"С наступающим!":"С Новым годом!"):"STUDENT SPACE";
    const until=iso=>{
      const n=Math.max(0,Math.floor((Date.parse(iso+"T00:00:00+05:00")-Date.now())/1000));
      return Math.floor(n/86400)+" д "+[Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,"0")).join(":");
    };
    text("clock",before?"До Нового года · "+until("2027-01-01"):"До конца каникул · "+until("2027-01-11"));
    if(before)$("clock").append(document.createElement("br"),"До конца каникул · "+until("2027-01-11"));
    if(!on || day!=="2027-01-01" || read("spark27") || matchMedia("(prefers-reduced-motion: reduce)").matches || tick.fired)return;
    tick.fired=true;save("spark27","1");
    ["#ffe4a0","#82ffeb","#a3c6ff"].forEach((color,k)=>{
      for(let i=0;i<18;i++){
        const dot=document.createElement("i"),a=i*Math.PI/9,r=i%2?70:108;
        dot.className="edFire";
        dot.style.cssText="left:"+(21+k*28)+"%;top:"+(k===1?20:34)+"%;color:"+color+";--dx:"+Math.cos(a)*r+"px;--dy:"+(Math.sin(a)*r+33)+"px;animation-delay:"+k*.37+"s";
        document.body.append(dot);setTimeout(()=>dot.remove(),2800);
      }
    });
  }
  $("edTheme").onclick=()=>{
    const on=document.body.classList.contains("plain");
    save("theme",on?"winter":"plain");theme(on);
  };
  theme(read("theme")!=="plain");setInterval(tick,1000);
}
function showSlide(index){
  page=(index+slides.length)%slides.length;
  const [kicker,title,copy]=slides[page];
  $("edStory").dataset.slide=page;
  text("edKicker",kicker);text("edHeadline",title);text("edCopy",copy);
  text("edPage",(page+1)+" / "+slides.length);
  $("edMeter").replaceChildren(...slides.map((_,i)=>{const dot=document.createElement("i");if(i<=page)dot.className="lit";return dot}));
  $("edContent").style.animation="none";void $("edContent").offsetWidth;
  $("edContent").style.animation="storyIn .28s ease-out";
  text("edNext",page===slides.length-1?"С начала ↺":"Дальше →");
  text("edNotice","В Telegram откроется выбор чата с текстом этой карточки.");
}
function openYear(){
  if(!report)return;
  const y=report.year,name=user.firstName||"Студент";
  const wishes=["В 2027 году ты найдёшь занятие, ради которого захочется вставать даже на первую пару.","В 2027 году случайная встреча в коридоре положит начало большому проекту.","В 2027 году ты удивишь себя на самом сложном экзамене.","В 2027 году ты побываешь в месте, которое давно хотел увидеть."];
  const badges=[];
  if(y.fives)badges.push("★ Первая пятёрка");
  if(y.fives>=10)badges.push("✦ Десяток пятёрок");
  if(y.count>=100)badges.push("◆ Сотня оценок");
  if(y.best?.average>=4.5 && y.best.count>=5)badges.push("✧ Знаток предмета");
  slides=[
    ["Твой 2026",name+", вот твой год",y.count?"Оценок — "+y.count+"\nПятёрок — "+y.fives+"\nПропусков — "+y.absences+"\n\nПо сохранённым данным. Оценки с "+date(y.first)+" по "+date(y.last)+".":"За 2026 год нет сохранённых оценок. Пропусков в записях — "+y.absences+"."],
    ["Лучший средний балл",y.best?.subject||"Всё впереди",y.best?fmt(y.best.average)+" из 5 · оценок "+y.best.count+"\nПо обычному среднему без весов.":"Пока недостаточно данных для сравнения."],
    ["Достижения",badges.length?"Твои награды":"Новый старт",badges.join("\n")||"Первая пятёрка откроет первую награду."],
    ["Шуточное предсказание","Привет, 2027!",wishes[Number(String(user.id||0).slice(-3))%wishes.length]],
    ["Открытка · 2027",name+", с Новым годом!","Пусть в расписании найдётся место для путешествий, в зачётке — для пятёрок, а рядом — для тех, с кем хорошо.\n\nС теплом, ISTIS ❄"]
  ];
  openPanel("edYear","Итоги 2026");showSlide(0);
}
$("yearBtn").onclick=openYear;
$("edNext").onclick=()=>showSlide(page+1);
$("edPrev").onclick=()=>showSlide(page-1);
let startX;
$("edStory").ontouchstart=e=>startX=e.touches[0].clientX;
$("edStory").ontouchend=e=>{const delta=startX-e.changedTouches[0].clientX;if(Math.abs(delta)>45)showSlide(page+Math.sign(delta))};
$("edShare").onclick=async()=>{
  const content=slides[page].join("\n\n");
  const url="https://t.me/share/url?url="+encodeURIComponent("https://t.me/IstiS_DiaryBot")+"&text="+encodeURIComponent(content);
  try{
    if(tg?.openTelegramLink)tg.openTelegramLink(url);
    else if(navigator.share)await navigator.share({text:content});
    else {await navigator.clipboard.writeText(content);text("edNotice","Текст скопирован.")}
  }catch{ text("edNotice","Отправка отменена или недоступна.") }
};
function calculate(){
  const s=report.subjects[$("edSubject").selectedIndex];
  if(!s)return;
  text("edAvg",fmt(s.average));
  text("edPeriod","Данные с "+date(report.since)+" · оценок "+s.count);
  const n=$("edCount").valueAsNumber,auto=$("edExpected").value==="auto";
  const expected=auto?s.last.reduce((a,b)=>a+b,0)/s.last.length:Number($("edExpected").value);
  text("edForecast",Number.isInteger(n)&&n>=0&&n<=100?"Прогноз на семестр · "+fmt((s.sum+n*expected)/(s.count+n))+(auto?"\nОриентир по последним оценкам ("+s.last.length+") — "+fmt(expected):""):"Введи от 0 до 100 оценок.");
  const raw=$("edGoal").value.trim().replace(",","."),goal=Number(raw);
  const gap=goal*s.count-s.sum;
  text("edNeed",!/^\d(\.\d{1,2})?$/.test(raw)||goal<1||goal>5?"Введи цель от 1 до 5.":gap<1e-8?"Цель уже достигнута.":goal===5?"Ровно 5 при имеющихся оценках недостижимо.":"Нужно пятёрок подряд · "+Math.ceil(gap/(5-goal)-1e-9));
}
$("edTools").onclick=()=>{
  openPanel("edCalc","Прогноз и цели");
  const subjects=report.subjects;
  $("edNumbers").hidden=!subjects.length;
  $("edSubject").replaceChildren(...(subjects.length?subjects.map(x=>new Option(x.subject)): [new Option("Нет оценок за период")]));
  calculate();
  $("edMonths").replaceChildren();
  if(!report.months.length)text("edMonths","Нет оценок с известной датой.");
  report.months.forEach((m,i)=>{
    const val=m.sum/m.count,prev=report.months[i-1];
    const label=document.createElement("small"),bar=document.createElement("div"),fill=document.createElement("i");
    const diff=prev?val-prev.sum/prev.count:0;
    label.textContent=m.month.split("-").reverse().join(".")+" · "+fmt(val)+" · оценок "+m.count+(prev?" · "+(diff>0?"+":"")+fmt(diff):"");
    bar.className="bars";fill.style.width=val*20+"%";bar.append(fill);$("edMonths").append(label,bar);
  });
  const note=document.createElement("small");note.textContent="Все предметы без весов. Изменение к предыдущему месяцу с оценками."; $("edMonths").append(note);
};
for(const id of ["edSubject","edExpected","edGoal","edCount"])$(id).oninput=calculate;
async function api(action,fields={}){
  const res=await fetch("/api/miniapp/edition",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({initData:tg?.initData,action,...fields})});
  const data=await res.json();
  if([401,403].includes(res.status)&&action==="overview")applyAccess({});
  if(!res.ok || !data.ok)throw Error(data.error||"Действие недоступно. Открой приложение заново.");
  return data;
}
let enabled;
async function overview(){
  if(!admin || !modal.open || $("edAdmin").hidden || document.hidden)return;
  try{
    const info=await api("overview");
    applyAccess(info);
    enabled=info.enabled;
    const g=info.growth;
    if(g){
      text("growthText","Сегодня · "+g.today+"\nЗа 7 дней · "+g.week+"\nЗа 30 дней · "+g.month+"\nИз них по приглашениям · "+g.referred);
      const maximum=Math.max(1,...g.days.map(x=>x.starts));
      $("growthBars").replaceChildren(...g.days.map(day=>{
        const bar=document.createElement("div"),fill=document.createElement("i");
        fill.style.height=(day.starts?Math.max(3,day.starts*48/maximum):1)+"px";
        bar.append(String(day.starts),fill,day.date.slice(-2));return bar;
      }));
    }
    text("edStats","В Mini App за 5 минут · "+info.online+"\nПодключено · "+info.total+"\nМониторинг активен · "+info.active);
    $("edStats").style.whiteSpace="pre-line";
    text("edErrors",info.errors.map(e=>new Date(e.at).toLocaleString("ru-RU",{timeZone:"Asia/Yekaterinburg"})+" · "+e.label).join("\n")||"С момента обновления ошибок нет.");
    text("edGlobal",enabled?"Отключить зимнюю тему":"Включить зимнюю тему");
    $("edGlobal").disabled=!info.owner;
  }catch(e){text("edStats",e.message)}
}
$("edManage").onclick=()=>{openPanel("edAdmin","Управление ISTIS");overview()};
$("edRefresh").onclick=overview;
$("edGlobal").onclick=async()=>{
  $("edGlobal").disabled=true;
  try{await api("theme",{enabled:!enabled});await overview()}catch(e){text("edStats",e.message)}
  finally{$("edGlobal").disabled=false}
};
const fields=()=>({message:$("edMessage").value.trim(),label:$("edLabel").value.trim(),url:$("edUrl").value.trim()});
function preview(){
  const {message,label,url}=fields();
  text("edPreview","📢 Объявление IstiS\n\n"+message+(label||url?"\n\n🔗 "+label+" · "+url:""));
  $("edDraft").disabled=!message || !!url!==!!label || !!url&&(!/^https:\/\//i.test(url)||!$("edUrl").validity.valid);
  text("edResult","");
}
for(const id of ["edMessage","edLabel","edUrl"])$(id).oninput=preview;
preview();
$("edDraft").onclick=async()=>{
  $("edDraft").disabled=true;
  try{await api("draft",fields());text("edResult","Черновик в личном чате с ботом. Рассылка ещё не отправлена.")}
  catch(e){text("edResult",e.message);$("edDraft").disabled=false}
};
let invite,storyName="campus";
async function openInvite(){
  openPanel("edInvite","Пригласить друзей");
  try{
    invite=await api("invite");
    text("inviteCount","Друзей приглашено · "+invite.count);
    text("inviteLink",invite.link);
    $("inviteQR").src="/invite/qr.svg?ref="+invite.code;
    $("inviteQR").hidden=false;
    for(const id of ["inviteShare","inviteCopy","edStorySend"])$(id).disabled=false;
    if(!tg?.isVersionAtLeast?.("7.8")||!tg.shareToStory)text("edStorySend","Открыть картинку для истории");
  }catch{ text("inviteCount","Открой ISTIS через Telegram, чтобы получить ссылку.") }
}
$("inviteOpen").onclick=openInvite;
$("inviteShare").onclick=()=>{
  const link="https://t.me/share/url?url="+encodeURIComponent(invite.link)+"&text="+encodeURIComponent("Расписание ИСТиС в Telegram. Для просмотра пар не нужен пароль от дневника.");
  if(tg?.openTelegramLink)tg.openTelegramLink(link);else window.open(link,"_blank","noopener");
};
$("inviteCopy").onclick=async()=>{
  try{await navigator.clipboard.writeText(invite.link);text("inviteHint","Ссылка скопирована.")}
  catch{ text("inviteHint","Нажми и удерживай ссылку над кнопкой, чтобы скопировать.") }
};
document.querySelectorAll("[data-card]").forEach(button=>button.onclick=()=>{
  storyName=button.dataset.card;
  document.querySelectorAll("[data-card]").forEach(el=>el.setAttribute("aria-pressed",String(el===button)));
  $("storyOriginal").href="/invite/"+storyName+".jpg";
});
$("edStorySend").onclick=()=>{
  const url=$("storyOriginal").href;
  if(tg?.isVersionAtLeast?.("7.8")&&tg.shareToStory){
    try{tg.shareToStory(url,{text:"ISTIS · Расписание и дневник "+invite.link});return}catch{}
  }
  if(tg?.openLink)tg.openLink(url);else $("storyOriginal").click();
};
if(new URLSearchParams(location.search).get("open")==="invite"){opened=true;openInvite()}
function applyAccess(data){
  $("edOwnerTheme").hidden=$("edOwnerDraft").hidden=!data.owner;
  if(!data.admin){
    admin=false;
    $("edManage").hidden=true;
    if(modal.open&&!$("edAdmin").hidden)modal.close();
    for(const id of ["edStats","edErrors","growthText","growthBars"])text(id,"");
    return;
  }
  enableAdmin();
}
function enableAdmin(){
  admin=true;
  $("edManage").hidden=false;
  if(!opened && new URLSearchParams(location.search).get("open")==="admin"){
    opened=true;
    $("edManage").click();
  }
}
function visit(){
  if(tg?.initData&&!document.hidden)api("visit").then(data=>{applyAccess(data)}).catch(()=>{});
}
visit();setInterval(visit,120000);document.addEventListener("visibilitychange",visit);
setInterval(overview,30000);
window.addEventListener("istis-ready",event=>{
  user=event.detail.user;
  report=event.detail.snapshot?.report;
  if(user)applyAccess(user);
  $("edHome").hidden=!report;
  $("yearBtn").hidden=localDay()>"2027-01-31";
  const task=report?.deadline;
  $("edDeadline").hidden=!task;
  if(task){
    text("edDue","Сдать "+(task.dueDate===localDay()?"сегодня":date(task.dueDate)));
    text("edTask",[task.subject,task.title].filter(Boolean).join(" · "));
  }
  if(opened)return;
  if(new URLSearchParams(location.search).get("open")==="year"){opened=true;openYear()}
});
})();
</script>`;
