import {chelyabinskDateKey} from "./group-schedule.js";

export const BOT = "https://t.me/IstiS_DiaryBot";
export const SITE = "https://istis-diary-monitor.demoonaqw.workers.dev";
export const isInvite = code => typeof code === "string" && /^[a-f0-9]{24}$/.test(code);
export const inviteUrl = code => isInvite(code) ? BOT+"?start=r_"+code : BOT;
export function shareUrl(link){
  return "https://t.me/share/url?url="+encodeURIComponent(link)+"&text="+encodeURIComponent("В ISTIS можно смотреть расписание нашей группы без входа в дневник. Попробуй!");
}

// Internal Durable Object calls only. A referral credits one new private /start,
// never a link preview, group change, diary reconnection or a repeated webhook.
export async function growthState(storage,request){
  const {id,action,code}=await request.json();
  if(!/^\d{1,20}$/.test(id)||!["start","invite","remove"].includes(action))return Response.json({ok:false},{status:400});
  const day=chelyabinskDateKey();
  const result=await storage.transaction(async tx=>{
    const key="reach:user:"+id;
    const profile=await tx.get(key);
    if(action==="remove"){
      if(profile?.code)await tx.delete("reach:code:"+profile.code);
      if(profile)await tx.put(key,{seen:true});
      return {ok:true};
    }
    const current=profile||{count:0};
    if(!current.code){
      do {current.code=crypto.randomUUID().replaceAll("-","").slice(0,24)}
      while(await tx.get("reach:code:"+current.code));
      await tx.put("reach:code:"+current.code,id);
    }
    if(!profile){
      const known=Object.hasOwn(await tx.get("users")||{},id)||Object.hasOwn(await tx.get("groupSelections")||{},id);
      if(!known && action==="start"){
        const stats=await tx.get("reach:days")||{};
        const today=stats[day]??={starts:0,invites:0};
        today.starts++;
        if(isInvite(code)){
          const inviter=await tx.get("reach:code:"+code);
          if(inviter && inviter!==id){
            const parent=await tx.get("reach:user:"+inviter);
            if(parent?.code===code){
              parent.count=(parent.count||0)+1;
              await tx.put("reach:user:"+inviter,parent);
              today.invites++;
            }
          }
        }
        const cutoff=chelyabinskDateKey(Date.now()-90*86400000);
        for(const k of Object.keys(stats))if(k<cutoff)delete stats[k];
        await tx.put("reach:days",stats);
      }
    }
    if(!profile?.code)await tx.put(key,current);
    return {ok:true,count:current.count||0,code:current.code,link:inviteUrl(current.code)};
  });
  return Response.json(result);
}

export async function growthStats(storage,now=Date.now()){
  const days=await storage.get("reach:days")||{};
  const last=Array.from({length:30},(_,i)=>{
    const date=chelyabinskDateKey(now-i*86400000);
    return {date,starts:days[date]?.starts||0,invites:days[date]?.invites||0};
  });
  const sum=(n,k)=>last.slice(0,n).reduce((a,d)=>a+d[k],0);
  return {today:last[0].starts,week:sum(7,"starts"),month:sum(30,"starts"),referred:sum(30,"invites"),days:last.slice(0,7).reverse()};
}
