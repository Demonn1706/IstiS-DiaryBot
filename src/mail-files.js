// File metadata, bounded reads, and download tickets are shared by both mail UIs.
export const MAX_MAIL_FILE_BYTES = 20 * 1024 * 1024;
const TYPES = {pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',zip:'application/zip',txt:'text/plain',csv:'text/csv',rtf:'application/rtf'};
export function safeAttachmentFilename(value) {
  const name = String(value || 'attachment.bin').split(/[\\/]/).pop().replace(/[\x00-\x1f\x7f:*?"<>|]/g,'_').trim();
  if (!name || name === '.' || name === '..') return 'attachment.bin';
  if (name.length <= 160) return name;
  const ext = name.match(/\.[a-z0-9]{1,10}$/i)?.[0] || '';
  return name.slice(0,160-ext.length)+ext;
}
export function attachmentName(item, fallback) {
  const name = item?.originalFileName || item?.fileName || item?.name;
  return safeAttachmentFilename(name && (/\.[a-z0-9]{1,10}$/i.test(name) || !fallback) ? name : fallback);
}
export function attachmentId(item) {
  return [item?.id,item?.attachmentId,item?.fileId,item?.guid,item?.fileAttachmentGuid].map(x=>String(x??'').trim()).find(x=>/^\d{1,24}$|^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(x)) || null;
}
export function dispositionFilename(header) {
  const encoded = String(header||'').match(/filename\*\s*=\s*UTF-8'[^']*'([^;]+)/i)?.[1];
  if (encoded) { try { return decodeURIComponent(encoded.trim().replace(/^"|"$/g,'')); } catch {} }
  return String(header||'').match(/filename\s*=\s*(?:"([^"]*)"|([^;]*))/i)?.slice(1).find(x=>x!==undefined)?.trim() || '';
}
export function contentDisposition(name) {
  const safe = safeAttachmentFilename(name);
  const ascii = safe.replace(/[^\x20-\x7e]|["\\]/g,'_');
  const encoded = encodeURIComponent(safe.toWellFormed ? safe.toWellFormed() : safe).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}
export async function readAttachmentBytes(response, expectedName = '') {
  const announced = Number(response.headers.get('content-length')||0);
  if (announced > MAX_MAIL_FILE_BYTES) { await response.body?.cancel().catch(()=>{}); throw new Error('Вложение превышает лимит 20 МБ.'); }
  const reader = response.body?.getReader();
  if (!reader) throw new Error('NetCity вернул пустой файл.');
  const chunks=[]; let length=0;
  try { for (;;) { const {done,value}=await reader.read(); if(done)break; length+=value.byteLength; if(length>MAX_MAIL_FILE_BYTES){await reader.cancel();throw new Error('Вложение превышает лимит 20 МБ.');} chunks.push(value); } } finally { reader.releaseLock(); }
  if (!length) throw new Error('NetCity вернул пустой файл.');
  if (announced && !response.headers.get('content-encoding') && announced!==length) throw new Error('NetCity вернул неполный файл.');
  const bytes=new Uint8Array(length); let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
  const disposition=response.headers.get('content-disposition')||'';
  const filename=safeAttachmentFilename(dispositionFilename(disposition)||expectedName);
  const ext=filename.split('.').pop().toLowerCase();
  const type=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
  const prefix=new TextDecoder().decode(bytes.subarray(0,1024)).trimStart();
  const actualHtml=/^(?:<!doctype\s+html|<html\b|<head\b|<body\b|<title\b)/i.test(prefix)||type==='text/html';
  if ((actualHtml && !( /^attachment\b/i.test(disposition) && /^(html?|xhtml)$/.test(ext))) || ((type==='application/json'||type.endsWith('+json')) && !(ext==='json'&&/^attachment\b/i.test(disposition)))) throw new Error('NetCity вместо файла вернул страницу входа или сообщение об ошибке. Попробуй ещё раз.');
  const starts=(...signature)=>signature.every((v,i)=>bytes[i]===v);
  const zip=starts(0x50,0x4b,0x03,0x04)||starts(0x50,0x4b,0x05,0x06)||starts(0x50,0x4b,0x07,0x08);
  const ole=starts(0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1);
  const checks={pdf:()=>prefix.startsWith('%PDF-'),png:()=>starts(137,80,78,71,13,10,26,10),jpg:()=>starts(255,216,255),jpeg:()=>starts(255,216,255),docx:()=>zip,pptx:()=>zip,xlsx:()=>zip,zip:()=>zip,doc:()=>ole||prefix.startsWith('{\\rtf'),ppt:()=>ole,xls:()=>ole};
  if(checks[ext]&&!checks[ext]())throw new Error('NetCity вернул повреждённый файл или ответ не соответствует формату '+ext.toUpperCase()+'.');
  return {bytes,filename,contentType:TYPES[ext]||'application/octet-stream'};
}
const encoder=new TextEncoder();
const b64=bytes=>btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const unb64=value=>Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function ticketKey(secret){if(!secret)throw new Error('Загрузка временно недоступна.');return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',encoder.encode('IstiS mail download v1:'+secret)),'AES-GCM',false,['encrypt','decrypt']);}
export async function createDownloadTicket(secret,{userId,messageId,index,name},now=Date.now()){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await ticketKey(secret),encoder.encode(JSON.stringify({userId,messageId,index,name:safeAttachmentFilename(name),expires:now+180000})));
  return b64(iv)+'.'+b64(new Uint8Array(data));
}
export async function verifyDownloadTicket(secret,token,now=Date.now()){
  try { if(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token)||token.length>1600)return null;const [iv,data]=token.split('.').map(unb64);if(iv.length!==12)return null;const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv},await ticketKey(secret),data);const ticket=JSON.parse(new TextDecoder().decode(decoded));if(!/^\d+$/.test(ticket.userId)||typeof ticket.messageId!=='string'||!ticket.messageId||ticket.messageId.length>100||!Number.isInteger(ticket.index)||ticket.index<0||ticket.index>19||!Number.isFinite(ticket.expires)||ticket.expires<=now||ticket.expires>now+180000)return null;return ticket;}catch{return null;}
}
