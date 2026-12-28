// Access to the bot only. The owner is provisioned in the Worker environment.
export function validId(id) {
  return typeof id === "string" && /^[1-9]\d{0,15}$/.test(id) && Number.isSafeInteger(Number(id));
}
export function isOwner(env,id) {
  return validId(id) && id === String(env?.TELEGRAM_USER_ID ?? "");
}

export async function teamRequest(env,actor,action,options={}) {
  const state=env.DIARY_STATE.get(env.DIARY_STATE.idFromName("multiuser-state"));
  const res=await state.fetch("https://diary-state/team",{
    method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({...options,actor,action})
  });
  if(!res.ok)throw new Error("Не удалось проверить полномочия");
  return res.json();
}
export async function access(env,id) {
  if(isOwner(env,id))return {owner:true,admin:true};
  if(!validId(id))return {owner:false,admin:false};
  const result=await teamRequest(env,id,"check").catch(()=>null);
  return {owner:false,admin:result?.admin===true};
}

export const replyKey = id => "support:reply:"+id;
export async function canManage(storage,env,actor) {
  if(isOwner(env,actor))return true;
  if(!validId(actor) || !validId(String(env?.TELEGRAM_USER_ID??"")))return false;
  return !!(await storage.get("botAdmins"))?.[actor];
}

// Internal Durable Object endpoint. Only the authenticated private Telegram
// handler can supply an actor for a role change. Never expose this as a route.
export async function teamState(storage,env,request) {
  const {actor,action,target,op,nonce,label}=await request.json();
  if(action==="check")return Response.json({admin:await canManage(storage,env,actor)});
  if(action==="protected" && await canManage(storage,env,actor))
    return Response.json({ids:Object.keys(await storage.get("botAdmins")??{})});
  if(!isOwner(env,actor))return Response.json({ok:false},{status:403});
  if(action==="list")return Response.json({admins:await storage.get("botAdmins")??{}});
  const result=await storage.transaction(async tx=>{
    const admins=await tx.get("botAdmins")??{};
    if(action==="prepare"){
      if(!validId(target)||target===actor||!["add","remove"].includes(op))
        return {error:"Укажи ID другого пользователя. Владелец не меняется."};
      if(!!admins[target]===(op==="add"))return {error:op==="add"?"Этот пользователь уже администратор.":"У пользователя нет прав администратора."};
      const pending={actor,target,op,label:String(label||"").slice(0,64),nonce:crypto.randomUUID(),expires:Date.now()+300000};
      await tx.put("teamPending",pending);
      return pending;
    }
    const p=await tx.get("teamPending");
    if(!p||p.actor!==actor||p.nonce!==nonce||p.expires<=Date.now()||p.target===actor||!["confirm","cancel"].includes(action))
      return {error:"Подтверждение устарело. Открой /admins."};
    await tx.delete("teamPending");
    if(action==="cancel")return {error:"Изменение прав отменено."};
    if(p.op==="add")admins[p.target]={since:Date.now(),label:p.label};
    else delete admins[p.target];
    await tx.delete(replyKey(p.target));
    await tx.put("botAdmins",admins);
    return {op:p.op,target:p.target};
  });
  return Response.json(result);
}

export async function teamScreen(env,actor,telegram,op,target,page=0) {
  if(!isOwner(env,actor))return {text:"Управление администраторами доступно только владельцу."};
  if(op==="list"){
    const {admins}=await teamRequest(env,actor,"list");
    const rows=Object.entries(admins).filter(([id])=>id!==actor);
    const pages=Math.max(1,Math.ceil(rows.length/8));
    page=Math.max(0,Math.min(pages-1,Number.parseInt(page,10)||0));
    const lines=["👑 Ты — единственный владелец","Администраторов · "+rows.length,"",
      "Назначить — /addadmin ID","Снять права — /deladmin ID","Узнать свой Telegram ID — /myid","",
      "Администраторам доступны обращения, статистика и пауза мониторинга обычных пользователей."];
    const keys=[];
    for(const [id,item] of rows.slice(page*8,page*8+8)){
      lines.push((item.label||"Администратор")+" · "+id);
      keys.push([{text:"Снять права · "+id,callback_data:"team|remove|"+id}]);
    }
    const nav=[];
    if(page>0)nav.push({text:"←",callback_data:"team|list|"+(page-1)});
    if(page+1<pages)nav.push({text:"→",callback_data:"team|list|"+(page+1)});
    if(nav.length)keys.push(nav);
    keys.push([{text:"← Панель",callback_data:"a|refresh"}]);
    return {text:lines.join("\n"),reply_markup:{inline_keyboard:keys}};
  }
  if(op==="add"||op==="remove"){
    if(!validId(target)||target===actor)return {text:"Нужен числовой Telegram ID другого человека. Пусть он отправит боту /myid."};
    let label="";
    if(op==="add"){
      try{
        const {result:chat}=await telegram(env,"getChat",{chat_id:target});
        if(chat?.type==="private" && String(chat.id)===target)
          label=chat.username?"@"+chat.username:[chat.first_name,chat.last_name].filter(Boolean).join(" ");
      }catch{}
    }
    const p=await teamRequest(env,actor,"prepare",{op,target,label});
    if(p.error)return {text:p.error};
    const name=p.label?p.label+" · ":"";
    return {text:(op==="add"?"Назначить администратором?":"Снять права администратора?")+"\n"+name+target+
      (op==="add"?"\n\n"+(!name?"Имя не подтверждено. Сверь ID с ответом /myid.\n":"")+"Доступ к тикетам, статистике и мониторингу пользователей. Управление ролями, рассылками и общими настройками остаётся у тебя.":"")+
      "\n\nПодтверждение действует 5 минут. Новый запрос заменяет предыдущий.",
      reply_markup:{inline_keyboard:[[{text:op==="add"?"Назначить":"Снять права",callback_data:"team|confirm|"+p.nonce},
        {text:"Отмена",callback_data:"team|cancel|"+p.nonce}]]}};
  }
  const done=await teamRequest(env,actor,op,{nonce:target});
  return {change:done.target?done:null,text:done.error || ((done.op==="add"?"✅ Назначен администратор · ":"Права сняты · ")+done.target+"\nСписок — /admins")};
}
