// A shared pure model for the browser and tests. Chelyabinsk uses UTC+05:00.
// This factory is embedded unchanged into the Mini App, so no additional network request is needed.
export function createDayTools() {
  const DAY=86400000, OFFSET=5*3600000;
  function validDate(value) {
    if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
    const t=Date.parse(value+"T00:00:00Z");
    return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===value;
  }
  function dateKey(now=Date.now()){return new Date(Number(now)+OFFSET).toISOString().slice(0,10)}
  function addDays(date,n){return new Date(Date.parse(date+"T00:00:00Z")+n*DAY).toISOString().slice(0,10)}
  function lessonTime(date,time){
    const m=/^(\d{1,2}):(\d{2})$/.exec(String(time??"").trim());
    if(!validDate(date)||!m||Number(m[1])>23||Number(m[2])>59)return null;
    return Date.parse(date+"T00:00:00Z")-OFFSET+(Number(m[1])*60+Number(m[2]))*60000;
  }
  const closed=new Set(["free","holiday","cancelled","unknown"]);
  function normalizeSchedule(source){
    const days=new Map();
    for(const entry of Array.isArray(source)?source:[]){
      if(!entry||!validDate(entry.date))continue;
      if(!days.has(entry.date))days.set(entry.date,{date:entry.date,status:"unconfirmed",lessons:[],keys:new Set()});
      const day=days.get(entry.date);
      const flag=value=>value===true||value===1||/^(true|yes|1|да)$/i.test(String(value??"").trim());
      const notes=[entry.note,entry.comment,entry.description,entry.statusReason].filter(Boolean).join(" ");
      if(["study","shortened",...closed].includes(entry.status))day.status=entry.status;
      else if(flag(entry.cancelled??entry.isCancelled??entry.lessonsCancelled??entry.classesCancelled)||/пары\s+(отменены|не состоятся)|занятия\s+отменены|учебный день отменён/i.test(notes))day.status="cancelled";
      else if(flag(entry.shortened??entry.isShortened??entry.shortDay??entry.reducedLessons)||/сокращ[её]нн(ые|ый)\s+(пары|занятия)|укороченн(ые|ый)\s+(пары|занятия)/i.test(notes)||(entry.lessons||[]).some?.(row=>flag(row?.shortened??row?.isShortened??row?.reduced)))day.status="shortened";
      else if(entry.hasOfficialGroupEntry===true&&!(entry.lessons||[]).length)day.status="free";
      for(const row of Array.isArray(entry.lessons)?entry.lessons:[]){
        if(!row||typeof row!=="object")continue;
        const lesson={...row,date:entry.date};
        const key=JSON.stringify([lesson.number,lesson.subject,lesson.startTime,lesson.endTime,lesson.room]);
        if(day.keys.has(key))continue;day.keys.add(key);
        const start=lessonTime(entry.date,lesson.startTime),rawEnd=lessonTime(entry.date,lesson.endTime);
        day.lessons.push({...lesson,start,end:start!==null&&rawEnd!==null&&rawEnd>start?rawEnd:null});
      }
    }
    return [...days.values()].sort((a,b)=>a.date.localeCompare(b.date)).map(({keys,...day})=>{
      if(closed.has(day.status))day.lessons=[];
      if(day.status==="unconfirmed")day.status=day.lessons.length?"study":"empty";
      // A malformed study record with no lessons is not proof of a free day.
      if((day.status==="study"||day.status==="shortened")&&!day.lessons.length)day.status="unknown";
      day.lessons.sort((a,b)=>(a.start??Infinity)-(b.start??Infinity));
      return day;
    });
  }
  // The server adds a date-bounded official holiday notice to the page. It
  // overrides a stale personal diary on those dates, not the rest of the term.
  function applyHoliday(source,start,end){
    const days=Array.isArray(source)?source:[];
    if(!validDate(start)||!validDate(end)||start>end||Date.parse(end)-Date.parse(start)>31*DAY)return days;
    const result=days.filter(day=>day?.date<start||day?.date>end);
    for(let date=start;date<=end;date=addDays(date,1))result.push({date,status:"holiday",lessons:[]});
    return result.sort((a,b)=>a.date.localeCompare(b.date));
  }
  function dayFor(days,date){return days.find(d=>d.date===date)??{date,status:"unknown",lessons:[]}}
  function statusLabel(day){
    if(day.lessons.length)return day.lessons.length+" "+(day.lessons.length===1?"пара":day.lessons.length>=2&&day.lessons.length<=4?"пары":"пар");
    return ({holiday:"Каникулы",cancelled:"Пары отменены",free:"Занятий нет",empty:"В дневнике нет пар",unknown:"Нет подтверждённых данных"})[day.status]??"Нет подтверждённых данных";
  }
  function durationLabel(ms){
    const minutes=Math.max(1,Math.ceil(ms/60000)),days=Math.floor(minutes/1440),hours=Math.floor(minutes%1440/60),mins=minutes%60;
    if(days)return days+" д"+(hours?" "+hours+" ч":"");
    if(hours)return hours+" ч"+(mins?" "+mins+" мин":"");
    return mins+" мин";
  }
  // Mark information is not equivalent to completion. Only classify the available mark/date.
  function taskList(assignments,now=Date.now()){
    const today=dateKey(now),tomorrow=addDays(today,1),seen=new Set();
    return (Array.isArray(assignments)?assignments:[]).filter(row=>row&&typeof row==="object").filter(row=>{
      if(row.id===null||row.id===undefined||row.id==="")return true;
      const id=String(row.id);if(seen.has(id))return false;seen.add(id);return true;
    }).map(task=>{
      const due=validDate(task.dueDate)?task.dueDate:null;
      const dueStatus=!due?"undated":due<today?"past":due===today?"today":due===tomorrow?"tomorrow":"future";
      const hasMark=task.mark!==null&&task.mark!==undefined&&String(task.mark).trim()!=="";
      return {...task,due,dueStatus,hasMark};
    }).sort((a,b)=>{
      const order=t=>t.dueStatus==="today"?0:t.dueStatus==="tomorrow"||t.dueStatus==="future"?1:t.dueStatus==="past"?2:3;
      return order(a)-order(b)||(a.dueStatus==="past"?String(b.due).localeCompare(String(a.due)):String(a.due??"").localeCompare(String(b.due??"")));
    });
  }
  function filterTasks(tasks,filter="all",query="",now=Date.now()){
    const today=dateKey(now),limit=addDays(today,6),needle=String(query??"").trim().toLocaleLowerCase("ru-RU");
    return tasks.filter(t=>{
      const match=filter==="all"||filter==="unmarked"&&!t.hasMark||filter==="today"&&t.dueStatus==="today"&&!t.hasMark||filter==="week"&&t.due&&t.due>=today&&t.due<=limit||filter==="past"&&t.dueStatus==="past"||filter==="undated"&&t.dueStatus==="undated";
      return match&&(!needle||[t.subject,t.title,t.description,t.teacher].some(v=>String(v??"").toLocaleLowerCase("ru-RU").includes(needle)));
    });
  }
  function overview(schedule,assignments,now=Date.now()){
    now=Number(now);const today=dateKey(now),days=normalizeSchedule(schedule),day=dayFor(days,today);
    const lessons=days.flatMap(d=>d.lessons),active=day.lessons.find(l=>l.start!==null&&l.end!==null&&l.start<=now&&now<l.end)??null;
    const future=lessons.filter(l=>l.start!==null&&l.start>now).sort((a,b)=>a.start-b.start);
    const next=active??future[0]??null;
    const ended=day.lessons.filter(l=>l.end!==null&&l.end<=now).length;
    const knownTimes=day.lessons.filter(l=>l.end!==null).length;
    const upcoming=lessons.filter(l=>l.date>=today&&(l.start===null||l.start>now||l.end!==null&&l.end>now)).slice(0,4);
    const tasks=taskList(assignments,now);
    return {today,day,days,active,next,ended,knownTimes,upcoming,lessonsTotal:lessons.length,
      week:Array.from({length:7},(_,i)=>dayFor(days,addDays(today,i))),
      countdown:next?durationLabel((active?next.end:next.start)-now):null,
      activeProgress:active?Math.min(100,Math.max(0,100*(now-active.start)/(active.end-active.start))):null,
      tasks,unmarkedToday:tasks.filter(t=>!t.hasMark&&t.dueStatus==="today").length,
      upcomingTasks:tasks.filter(t=>!t.hasMark&&t.due&&t.due>=today).slice(0,3)};
  }
  return {validDate,dateKey,addDays,lessonTime,normalizeSchedule,applyHoliday,dayFor,statusLabel,durationLabel,taskList,filterTasks,overview};
}
