import {growthStats} from "./growth.js";
import {getSubjectGradeStats} from "./grade-stats.js";
import {chelyabinskDateKey, buildGroupCalendar} from "./group-schedule.js";

export function studentReport(snapshot, today=chelyabinskDateKey()) {
  const events = list => (list || []).filter(x => /^\d{4}-\d\d-\d\d$/.test(x.date) && x.date <= today);
  const marks = events(snapshot.marks).map(m => ({...m,mark:Number(String(m.mark).replace(",","."))}))
    .filter(x=>x.mark>=1 && x.mark<=5).sort((a,b)=>a.date.localeCompare(b.date));
  const yearly = list => list.filter(x=>x.date.startsWith("2026-"));
  const year = yearly(marks);
  const months = new Map();
  for(const row of marks){
    const key=row.date.slice(0,7);
    const m=months.get(key) || {month:key,sum:0,count:0};
    m.sum+=row.mark; m.count++; months.set(key,m);
  }
  // NetCity supplies the report period. Avoid guessing semester boundaries.
  const start=String(snapshot.range?.start||"").slice(0,10);
  const since=/^\d{4}-\d{2}-\d{2}$/.test(start) && start<=today ? start : marks[0]?.date||today;
  const recent=marks.filter(x=>x.date>=since);
  const subjects=getSubjectGradeStats(recent).map(s=>{
    const values=recent.filter(x=>(String(x.subject||"").trim()||"Без предмета")===s.subject);
    return {...s,sum:values.reduce((sum,x)=>sum+x.mark,0),last:values.slice(-5).map(x=>x.mark)};
  });
  const task=(snapshot.assignments||[]).filter(x=>!x.mark && x.dueDate>=today && /^\d{4}-\d\d-\d\d$/.test(x.dueDate))
    .sort((a,b)=>a.dueDate.localeCompare(b.dueDate))[0];
  return {since,subjects,months:[...months.values()].slice(-12),
    deadline:task?{title:task.title,subject:task.subject,dueDate:task.dueDate}:null,
    year:{count:year.length,fives:year.filter(x=>x.mark===5).length,absences:yearly(events(snapshot.absences)).length,
      best:getSubjectGradeStats(year)[0]||null,first:year[0]?.date,last:year.at(-1)?.date}};
}

// Compare only published dates. A missing PDF is not a cancellation.
export function timetableDelta(data, group, baseline, today=chelyabinskDateKey()){
  const days={},changes=[];
  for(const day of buildGroupCalendar(data,group,today)){
    const old=baseline?.group===group ? baseline.days?.[day.date] : null;
    if(day.status==="unknown"){if(old)days[day.date]=old;continue}
    const rows=day.lessons.map(l=>[l.startTime,l.endTime,l.subject,l.room,l.teacher].map(v=>String(v??"").trim()).join(" ")).sort();
    const current=JSON.stringify([day.status,rows]);
    days[day.date]=current;
    if(old && current!==old)changes.push(day.date.slice(5).split("-").reverse().join("."));
  }
  return {changes,baseline:{group,days}};
}

export async function editionState(storage,request){
  const body=await request.json();
  const {action,id}=body;
  const now=Date.now();
  if(action==="theme"){
    if(typeof body.enabled==="boolean")await storage.put("winterEnabled",body.enabled);
    return Response.json({enabled:(await storage.get("winterEnabled"))!==false});
  }
  if(action==="visit" || action==="overview"){
    const online=Object.fromEntries(Object.entries(await storage.get("appActivity")||{}).filter(([,at])=>now-at<300000));
    if(id) online[id]=now;
    await storage.put("appActivity",online);
    if(action==="visit")return Response.json({ok:true});
    const users=Object.values(await storage.get("users")||{}).filter(u=>u.encryptedCredentials);
    return Response.json({growth:await growthStats(storage),online:Object.keys(online).length,total:users.length,active:users.filter(u=>u.active).length,
      errors:await storage.get("monitorHistory")||[],enabled:(await storage.get("winterEnabled"))!==false});
  }
  if(action==="watch"){
    const group=(await storage.get("groupSelections")||{})[id];
    return Response.json({group,baseline:group?await storage.get("watch:"+id):null});
  }
  if(action==="baseline"){
    await storage.put("watch:"+id,body.baseline);
    return Response.json({ok:true});
  }
  return Response.json({ok:false},{status:400});
}

export async function recordError(storage,reason){
  const code=String(reason).match(/\b[45]\d{2}\b/)?.[0];
  const label=code?"HTTP "+code:/timeout|тайм|время ожидания/i.test(reason)?"Тайм-аут":/парол|логин|вход/i.test(reason)?"Вход в дневник":"Проверка дневника";
  const history=await storage.get("monitorHistory")||[];
  await storage.put("monitorHistory",[{at:Date.now(),label},...history].slice(0,40));
}

export async function draftState(storage, request){
  if(request.method==="POST"){
    const draft=await request.json();
    if(!draft.id || draft.target!=="broadcast" || !draft.message || draft.message.length>3000)
      return Response.json({ok:false},{status:400});
    await storage.put("pendingBroadcast",{...draft,expires:Date.now()+900000});
    return Response.json({ok:true});
  }
  if(request.method==="DELETE"){
    const id=new URL(request.url).searchParams.get("id");
    const message=await storage.transaction(async tx=>{
      const draft=await tx.get("pendingBroadcast");
      if(!id || draft?.id!==id || draft.target!=="broadcast" || !(draft.expires>Date.now()))return null;
      await tx.delete("pendingBroadcast");
      return draft;
    });
    return Response.json({message});
  }
  return Response.json({message:null});
}
