import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import worker from '../src/index.js';
import {downloadMailAttachmentWithSession} from '../src/netcity.js';
import {readAttachmentBytes,contentDisposition,createDownloadTicket,verifyDownloadTicket,MAX_MAIL_FILE_BYTES} from '../src/mail-files.js';
const secret='test-secret', token='test-token';
const pdf=new TextEncoder().encode('%PDF-1.7\nFake test PDF\n%%EOF');
const fileResponse=()=>new Response(pdf,{headers:{'content-type':'application/octet-stream','content-disposition':"attachment; filename*=UTF-8''%D0%A2%D0%B5%D1%81%D1%82.pdf"}});
const session=()=>({accessToken:'portal-test-token',cookies:new Map([['session','before']])});
function signed(id){const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id})});const data=[...p].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n');p.set('hash',createHmac('sha256',createHmac('sha256','WebAppData').update(token).digest()).update(data).digest('hex'));return p.toString();}
async function credentials(){const key=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode('IstiS credentials encryption v1:'+secret)),'AES-GCM',false,['encrypt']);const iv=new Uint8Array(12);const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify({login:'fake',password:'fake'})));return {iv:Buffer.from(iv).toString('base64url'),data:Buffer.from(data).toString('base64url')};}

test('same origin redirect retains auth and refreshed cookies, original PDF bytes and Cyrillic filename',async t=>{
 let calls=0;t.mock.method(globalThis,'fetch',async(url,opts)=>{calls++;assert.equal(opts.redirect,'manual');assert.equal(opts.headers.get('at'),'portal-test-token');if(calls===1){assert.match(String(url),/attachments\/42$/);return new Response(null,{status:301,headers:{location:'http://poo.susu.ru/files/example','set-cookie':'session=after; Path=/'}});}assert.equal(String(url),'https://poo.susu.ru/files/example');assert.match(opts.headers.get('cookie'),/session=after/);return fileResponse();});
 const file=await downloadMailAttachmentWithSession(session(),'42');assert.equal(file.filename,'Тест.pdf');assert.equal(file.contentType,'application/pdf');assert.deepEqual(file.bytes,pdf);assert.equal(calls,2);
});
test('rejects cross-origin redirects without forwarding access token or cookies',async t=>{let calls=0;t.mock.method(globalThis,'fetch',async()=>{calls++;return new Response(null,{status:302,headers:{location:'https://example.net/file'}})});await assert.rejects(downloadMailAttachmentWithSession(session(),'42'),/другой сервер/);assert.equal(calls,1);});
test('rejects login pages, fake PDFs, empty and oversized files even with HTTP 200',async()=>{
 await assert.rejects(readAttachmentBytes(new Response('<html>login</html>',{headers:{'content-type':'text/html'}}),'a.pdf'),/страницу входа/);
 await assert.rejects(readAttachmentBytes(new Response('not pdf'),'a.pdf'),/повреждённый/);
 await assert.rejects(readAttachmentBytes(new Response(''),'a.pdf'),/пустой/);
 await assert.rejects(readAttachmentBytes(new Response('x',{headers:{'content-length':String(MAX_MAIL_FILE_BYTES+1)}}),'a.pdf'),/лимит/);
 assert.match(contentDisposition('Отчёт.pdf'),/filename="_____.pdf"; filename\*=UTF-8''/);
});
test('native download ticket is encrypted, bound to user and attachment, expires, rejects tampering',async()=>{
 const now=1000000,ticket=await createDownloadTicket(secret,{userId:'123',messageId:'456',index:0,name:'Тест.pdf'},now);
 assert.ok(!ticket.includes('456'));assert.equal((await verifyDownloadTicket(secret,ticket,now)).userId,'123');assert.equal(await verifyDownloadTicket(secret,ticket,now+180000),null);assert.equal(await verifyDownloadTicket('wrong',ticket,now),null);const changed=(ticket[0]==='A'?'B':'A')+ticket.slice(1);assert.equal(await verifyDownloadTicket(secret,changed,now),null);
});
test('signed Mini App and Telegram webhook retrieve only selected user attachment, preserve original bytes, reject anonymous downloads',async t=>{
 const encryptedCredentials=await credentials();let documents=0,reads=0,actualDownloads=0;
 const env={TELEGRAM_BOT_TOKEN:token,WEBHOOK_SECRET:secret,DIARY_STATE:{idFromName:()=>1,get:()=>({fetch:async(url)=>{assert.match(url,/\/user\?id=123$/);return Response.json({user:{active:true,encryptedCredentials,schoolId:2}})}})}};
 t.mock.method(globalThis,'fetch',async(url,opts)=>{const u=new URL(String(url));if(u.hostname==='api.telegram.org'){if(u.pathname.endsWith('/sendDocument')){documents++;assert.equal(opts.body.get('chat_id'),'123');const f=opts.body.get('document');assert.equal(f.name,'Тест.pdf');assert.deepEqual(new Uint8Array(await f.arrayBuffer()),pdf);}return Response.json({ok:true,result:{document:{file_id:'test'}}});}assert.equal(u.hostname,'poo.susu.ru');switch(u.pathname){case '/webapi/logindata':return Response.json({version:'test'});case '/webapi/auth/getData':return Response.json({ver:'test',lt:'test',salt:'test'});case '/webapi/schools/search':return Response.json([{id:2,provinceId:1,cityId:1}]);case '/webapi/prepareloginform':return Response.json({cid:1,sid:1});case '/webapi/login':return Response.json({at:'portal-test-token'});case '/webapi/reports/studentGrades':return Response.json({filterSources:[{filterId:'SID',defaultValue:1}]});case '/webapi/student/diary/init':return Response.json({students:[{studentId:1}]});case '/webapi/mail/messages/456/read':reads++;assert.equal(u.searchParams.get('userId'),'1');return Response.json({id:456,fileAttachments:[{id:42,originalFileName:'Тест.pdf'}]});case '/webapi/attachments/42':actualDownloads++;return fileResponse();case '/asp/logout.asp':return new Response('ok');default:throw new Error('Unexpected mocked endpoint '+u.pathname);}});
 const req=(action,initData=signed(123))=>new Request('https://worker.test/api/miniapp/mail',{method:'POST',body:JSON.stringify({initData,action,messageId:'456',index:0,name:'Тест.pdf'})});
 assert.equal((await worker.fetch(req('attachment-send','bad'),env)).status,401);assert.equal(documents,0);
 const direct=await worker.fetch(req('attachment'),env);assert.equal(direct.status,200);assert.deepEqual(new Uint8Array(await direct.arrayBuffer()),pdf);assert.match(direct.headers.get('content-disposition'),/filename\*=/);
 const ticket=await (await worker.fetch(req('attachment-ticket'),env)).json();assert.ok(ticket.ok);assert.equal(reads,1);assert.equal((await worker.fetch(new Request('https://worker.test/api/miniapp/mail-download/invalid'),env)).status,401);
 const result=await worker.fetch(new Request(ticket.url),env);assert.equal(result.status,200);assert.equal(result.headers.get('cache-control'),'private, no-store');assert.equal(result.headers.get('access-control-allow-origin'),'https://web.telegram.org');assert.deepEqual(new Uint8Array(await result.arrayBuffer()),pdf);
 const sent=await worker.fetch(req('attachment-send'),env);assert.equal(sent.status,200);assert.equal(documents,1);
 const webhook=new Request('https://worker.test/telegram',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':secret},body:JSON.stringify({callback_query:{id:'cb',from:{id:123},message:{chat:{id:123,type:'private'},message_id:1},data:'e|attachment|456|0'}})});
 assert.equal((await worker.fetch(webhook,env,{})).status,200);assert.equal(documents,2);assert.equal(actualDownloads,4);assert.equal(reads,4);
});

test('recognized image, Office and archive formats keep original bytes and correct download MIME types',async()=>{
 const samples=[['png',[137,80,78,71,13,10,26,10],'image/png'],['jpg',[255,216,255,1],'image/jpeg'],['docx',[80,75,3,4,0],'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],['xlsx',[80,75,3,4,0],'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],['pptx',[80,75,3,4,0],'application/vnd.openxmlformats-officedocument.presentationml.presentation'],['doc',[208,207,17,224,161,177,26,225],'application/msword'],['ppt',[208,207,17,224,161,177,26,225],'application/vnd.ms-powerpoint'],['xls',[208,207,17,224,161,177,26,225],'application/vnd.ms-excel']];
 for(const [ext,values,type] of samples){const b=new Uint8Array(values);const f=await readAttachmentBytes(new Response(b),`test.${ext}`);assert.deepEqual(f.bytes,b);assert.equal(f.contentType,type);}
});

test('Mini App uses native HTTPS download and a separate Telegram chat delivery; older clients receive real link',async()=>{
 const {MINI_APP_HTML}=await import('../src/miniapp.js');const {runInNewContext}=await import('node:vm');
 const source=MINI_APP_HTML.slice(MINI_APP_HTML.indexOf('async function transferMailAttachment('),MINI_APP_HTML.indexOf('async function loadRecipients()'));
 assert.match(MINI_APP_HTML,/В Telegram/);assert.match(MINI_APP_HTML,/Скачать/);assert.ok(!source.includes('createObjectURL'));
 const calls=[],links=[],toasts=[];let native=true,params;
 const run=runInNewContext(source+'\ntransferMailAttachment',{tg:{isVersionAtLeast:()=>native,downloadFile:(p,cb)=>{params=p;cb(true)}},mailRequest:async p=>{calls.push(p.action);return {ok:true,url:'https://test.invalid/download',filename:'Тест.pdf'}},showToast:(...x)=>toasts.push(x),document:{createElement:()=>({style:{}})}});
 const button={textContent:'Скачать',closest:()=>({querySelector:()=>null,appendChild:x=>links.push(x)})};
 await run('456',0,'Тест.pdf',button,'download');assert.equal(params.file_name,'Тест.pdf');assert.equal(params.url,'https://test.invalid/download');assert.equal(button.disabled,false);
 native=false;await run('456',0,'Тест.pdf',button,'download');assert.equal(links[0].href,'https://test.invalid/download');assert.equal(links[0].rel,'noopener noreferrer');
 await run('456',0,'Тест.pdf',button,'chat');assert.deepEqual(calls,['attachment-ticket','attachment-ticket','attachment-send']);assert.equal(button.textContent,'Отправлено');
});
