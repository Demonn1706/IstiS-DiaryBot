import { HORIZON_CSS } from "./design-system.js";
import { createDayTools } from "./day-overview.js";

export const MINI_APP_HTML = String.raw`<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0a1422"><title>ISTIS</title>
<style>
:root{color-scheme:dark;--bg:#090d16;--panel:#111827;--panel2:#151e2e;--line:#253247;--text:#f4f7fc;--muted:#8795aa;--blue:#79a9ff;--blue2:#3e78d8;--green:#69d6a5;--red:#ff7f8e;--gold:#e5bd75}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{margin:0;min-height:100%;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",sans-serif}body{padding:env(safe-area-inset-top) 0 calc(82px + env(safe-area-inset-bottom));background:radial-gradient(ellipse at 85% -8%,#203b66 0,transparent 36%),var(--bg)}
button{font:inherit;color:inherit;border:0;cursor:pointer}.app{max-width:760px;margin:0 auto;padding:18px 17px 24px}.top{display:flex;justify-content:space-between;align-items:center;margin:3px 1px 24px}.brand{display:flex;align-items:center;gap:11px}.logo{width:42px;height:42px;border-radius:14px;background:linear-gradient(145deg,#294b7b,#111d31);border:1px solid #8db7ff55;display:grid;place-items:center;box-shadow:inset 0 1px #ffffff25}.logo svg{width:25px}.wordmark{font-size:15px;font-weight:850;letter-spacing:.2em}.sub{font-size:10px;color:var(--muted);letter-spacing:.14em;text-transform:uppercase;margin-top:3px}.avatar{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#1a2b44;border:1px solid #38577f;color:#cfe0ff;font-weight:750}
.greeting{font-size:13px;color:var(--muted);margin:0 0 5px}.heading{font-size:29px;font-weight:780;letter-spacing:-.045em;margin:0 0 19px}.hero{position:relative;overflow:hidden;padding:21px;border-radius:23px;background:linear-gradient(125deg,#1d3558,#14243b 60%,#111b2b);border:1px solid #759bd52c;box-shadow:0 18px 50px #0005;margin-bottom:17px}.hero:after{content:"";position:absolute;width:170px;height:170px;border-radius:50%;right:-65px;top:-75px;border:1px solid #a9c8ff20;box-shadow:0 0 0 18px #a9c8ff08,0 0 0 38px #a9c8ff05}.hero-label{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#b6cbed}.hero-main{font-size:23px;font-weight:760;letter-spacing:-.03em;margin:10px 0 6px;max-width:82%}.hero-meta{font-size:13px;color:#b2c3dc}.hero-foot{display:flex;gap:7px;flex-wrap:wrap;margin-top:17px}.pill{font-size:11px;padding:7px 10px;border-radius:999px;background:#ffffff12;border:1px solid #ffffff16;color:#d9e6f8}
.section-head{display:flex;justify-content:space-between;align-items:center;margin:23px 2px 12px}.section-title{font-size:16px;font-weight:740}.section-link{font-size:12px;color:var(--blue);background:none;padding:6px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.stat{padding:14px 12px;border-radius:17px;background:linear-gradient(145deg,#151f30,#101724);border:1px solid #ffffff0d;min-width:0}.stat-label{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.stat-value{font-size:24px;font-weight:780;letter-spacing:-.04em;margin-top:8px}.stat-note{font-size:10px;color:var(--muted);margin-top:3px}
.quick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.quick-card{display:flex;align-items:center;gap:12px;text-align:left;padding:14px;border-radius:17px;background:#121b2a;border:1px solid #ffffff0e;min-width:0}.quick-icon{width:39px;height:39px;border-radius:13px;display:grid;place-items:center;background:#243957;color:#a9c9ff;font-size:18px;flex:0 0 39px}.quick-title{font-size:13px;font-weight:700}.quick-sub{font-size:10px;color:var(--muted);margin-top:4px}
.panel{padding:15px;border-radius:18px;background:#111a28;border:1px solid #ffffff0d;margin-bottom:10px}.row{display:flex;align-items:center;justify-content:space-between;gap:12px}.row-title{font-size:13px;font-weight:680}.muted{color:var(--muted);font-size:11px}.lesson{padding:14px 0;border-bottom:1px solid #ffffff0c}.lesson:last-child{border-bottom:0;padding-bottom:0}.time{font-size:12px;color:var(--blue);font-weight:720;min-width:90px}.subject{font-size:13px;font-weight:680;line-height:1.35}.room{font-size:11px;color:var(--muted);margin-top:4px}
.item{display:flex;align-items:center;gap:12px;padding:13px 0;border-bottom:1px solid #ffffff0c}.item:last-child{border-bottom:0}.grade{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:16px;font-weight:800;background:#203d34;color:#83e0b5;flex:0 0 38px}.grade.low{background:#45272f;color:#ff9daa}.item-main{min-width:0;flex:1}.item-subject{font-size:13px;font-weight:680;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.item-date{font-size:11px;color:var(--muted);margin-top:4px}
.tabs{position:fixed;z-index:10;bottom:0;left:0;right:0;padding:9px 10px calc(9px + env(safe-area-inset-bottom));background:#0d1421ed;border-top:1px solid #ffffff12;backdrop-filter:blur(22px);display:flex;justify-content:center}.tabbar{width:100%;max-width:620px;display:grid;grid-template-columns:repeat(7,1fr);gap:2px}.tab{background:transparent;color:#77869c;border-radius:13px;padding:7px 2px 5px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:9px;font-weight:650}.tab .ico{font-size:18px;line-height:20px}.tab.active{color:#a9c9ff;background:#1c2b43}
.screen{display:none}.screen.active{display:block}.back{background:none;color:var(--blue);font-size:13px;padding:8px 0 14px}.empty{padding:24px 16px;text-align:center;color:var(--muted);font-size:13px;line-height:1.55}.error{padding:14px;border-radius:14px;background:#46252c;color:#ffc2c9;font-size:12px;margin:12px 0}.chat-log{display:flex;flex-direction:column;gap:10px;min-height:180px;max-height:48vh;overflow:auto;padding:2px 0 12px}.bubble{max-width:88%;padding:12px 14px;border-radius:16px;font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}.bubble.user{align-self:flex-end;background:linear-gradient(135deg,#315f9f,#244879);border:1px solid #8dbaff35;border-bottom-right-radius:5px}.bubble.assistant{align-self:flex-start;background:#1a2638;border:1px solid #ffffff10;border-bottom-left-radius:5px}.chat-form{display:flex;gap:8px;align-items:flex-end;margin-top:10px}.chat-input{flex:1;min-width:0;resize:none;min-height:44px;max-height:110px;border:1px solid #30435f;border-radius:14px;background:#0b1422;color:var(--text);padding:12px;font:inherit;font-size:13px;outline:none}.chat-send{width:46px;height:44px;flex:0 0 46px;border-radius:14px;background:linear-gradient(145deg,#477fe0,#2858ad);font-size:19px}.chat-tools{display:flex;justify-content:space-between;align-items:center;margin-top:10px}.tool-btn{background:transparent;color:var(--blue);font-size:11px;padding:7px}.refresh-btn{width:36px;height:36px;border-radius:12px;background:#17263a;border:1px solid #ffffff16;color:#b8d2ff;font-size:17px}.chat-hint{font-size:10px;color:var(--muted);line-height:1.4;margin-top:8px}.mail-folders{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px}.mail-folder{padding:10px 4px;border-radius:12px;background:#172235;color:#9eacc1;font-size:10px;border:1px solid #ffffff0a}.mail-folder.active{background:#243d61;color:#c5dcff;border-color:#5d8ed155}.mail-row{padding:13px 2px;border-bottom:1px solid #ffffff0d;display:flex;gap:10px;align-items:flex-start;text-align:left;width:100%;background:transparent}.mail-row:last-child{border:0}.mail-dot{width:8px;height:8px;border-radius:50%;background:#6ea5ff;margin-top:6px;flex:0 0 8px}.mail-row-title{font-size:13px;font-weight:700;line-height:1.35}.mail-row-meta{font-size:10px;color:var(--muted);margin-top:5px}.mail-text{font-size:13px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;color:#d9e3f2;margin-top:16px}.mail-attachment{display:flex;flex-direction:column;align-items:stretch;gap:10px;overflow-wrap:anywhere;padding:12px;border-radius:13px;background:#172438;margin-top:8px;font-size:11px}.mail-action{background:#244779;color:#d8e7ff;padding:11px 14px;border-radius:12px;font-size:12px;font-weight:700}.mail-action.secondary{background:#1b2739;color:#b8c8dd}.mail-form{display:grid;gap:10px}.mail-field{width:100%;background:#0b1422;color:var(--text);border:1px solid #2b3c55;border-radius:13px;padding:12px;font:inherit;font-size:13px;outline:none}.mail-field.textarea{min-height:130px;resize:vertical;line-height:1.5}.mail-toolbar{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.mail-toolbar button{flex:1;min-width:0}.mail-count{font-size:10px;color:var(--muted);text-align:center;padding:10px}
.calendar-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}.calendar-month{font-size:16px;font-weight:750}.calendar-nav{width:34px;height:34px;border-radius:11px;background:#1a2a40;color:#bcd3f8;padding:0;margin:0;font-size:20px}.calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.calendar-weekday{text-align:center;color:var(--muted);font-size:10px;padding:5px 0}.calendar-day{min-height:43px;border-radius:11px;background:#151f2f;color:#dce7f7;font-size:12px;position:relative;padding:7px 2px}.calendar-day.muted-day{opacity:.28}.calendar-day.today{border:1px solid #6f9fe9}.calendar-day.selected{background:#315c96;color:#fff}.calendar-day.has-event:after{content:"";position:absolute;bottom:5px;left:50%;width:4px;height:4px;border-radius:50%;background:#83b5ff;transform:translateX(-50%)}.calendar-detail{margin-top:13px;border-top:1px solid #ffffff12;padding-top:12px}.notice-row{padding:12px 0;border-bottom:1px solid #ffffff0d;display:flex;gap:11px}.notice-icon{width:34px;height:34px;border-radius:11px;background:#223a5b;color:#b8d3ff;display:grid;place-items:center;flex:0 0 34px}.notice-copy{min-width:0;flex:1}.notice-title{font-size:12px;font-weight:700;line-height:1.4}.notice-meta{font-size:10px;color:var(--muted);margin-top:4px}.notice-new{width:7px;height:7px;border-radius:50%;background:#76a9ff;margin-top:5px}.settings-list{display:grid;gap:0}.setting-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 0;border-bottom:1px solid #ffffff0d;font-size:12px}.setting-row:last-child{border:0}.switch{appearance:none;width:42px;height:25px;border-radius:20px;background:#344256;position:relative;flex:0 0 42px;padding:0;margin:0;transition:.18s}.switch:after{content:"";position:absolute;width:19px;height:19px;left:3px;top:3px;border-radius:50%;background:#fff;transition:.18s}.switch:checked{background:#3978cf}.switch:checked:after{left:20px}.file-pick{display:block;border:1px dashed #45658f;border-radius:13px;padding:12px;color:#b9d2f7;background:#111f32;font-size:12px;text-align:center}.file-pick input{display:none}.file-list{font-size:11px;color:var(--muted);line-height:1.6;margin:4px 0 0}.profile-value{font-size:12px;color:#e4edfa;font-weight:650;text-align:right;max-width:60%;overflow-wrap:anywhere}.save-status{font-size:11px;color:var(--green);min-height:16px}
.loader{height:3px;background:#1a2940;border-radius:5px;overflow:hidden;margin:5px 0 18px}.loader:after{content:"";display:block;width:35%;height:100%;background:var(--blue);animation:load 1s infinite ease-in-out}@keyframes load{from{transform:translateX(-110%)}to{transform:translateX(310%)}}

/* Refined motion system */
:root{--ease-out:cubic-bezier(.22,1,.36,1);--ease-spring:cubic-bezier(.2,.8,.2,1)}
html{scroll-behavior:smooth;scroll-padding-top:18px}
body{background-image:radial-gradient(ellipse at 86% -8%,#294b7b55 0,transparent 36%),radial-gradient(ellipse at -20% 42%,#1a31501c 0,transparent 45%),linear-gradient(180deg,#0b1220 0%,var(--bg) 42%)}
button{transition:transform .18s var(--ease-out),background-color .2s ease,border-color .2s ease,box-shadow .2s ease,opacity .2s ease}
button:active{transform:scale(.965)}
button:focus-visible,.mail-field:focus-visible,.chat-input:focus-visible{outline:2px solid #78aaff;outline-offset:2px}
.logo{position:relative;overflow:hidden;transition:transform .35s var(--ease-out),box-shadow .35s ease}
.logo:after{content:"";position:absolute;inset:-60% auto -60% -55%;width:35%;transform:rotate(25deg);background:linear-gradient(90deg,transparent,#ffffff32,transparent);animation:logoShine 7s ease-in-out infinite}
.logo:active{transform:rotate(-7deg) scale(.96)}
.avatar{transition:transform .25s var(--ease-out),box-shadow .25s ease}
.avatar:active{transform:scale(.92);box-shadow:0 0 0 5px #78aaff1b}
.hero{isolation:isolate;box-shadow:0 18px 50px #0005,inset 0 1px #ffffff12;transition:transform .3s var(--ease-out),box-shadow .3s ease}
.hero:before{content:"";position:absolute;z-index:-1;width:220px;height:220px;right:-110px;bottom:-155px;border-radius:50%;background:#6098f32b;filter:blur(24px);animation:heroGlow 8s ease-in-out infinite alternate}
.hero:after{animation:orbit 24s linear infinite}
.stat,.panel,.quick-card,.mail-folder,.calendar-day,.mail-attachment{transition:transform .24s var(--ease-out),border-color .24s ease,background-color .24s ease,box-shadow .24s ease}
.stat{box-shadow:inset 0 1px #ffffff08}
.quick-card{position:relative;overflow:hidden}
.quick-card:after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 20%,#ffffff0b 48%,transparent 72%);transform:translateX(-130%);transition:transform .65s var(--ease-out)}
.quick-card:active:after{transform:translateX(130%)}
.quick-icon{transition:transform .25s var(--ease-out),background .25s ease}
.quick-card:active .quick-icon{transform:scale(.9) rotate(-5deg)}
.refresh-btn{transition:transform .35s var(--ease-out),background .2s ease}
.refresh-btn:active{transform:rotate(80deg) scale(.94)}
.refresh-btn.loading{animation:spin .85s linear infinite}
.tabs{box-shadow:0 -10px 35px #0002}
.tab{position:relative;transition:color .22s ease,background .22s ease,transform .22s var(--ease-out)}
.tab .ico{transition:transform .25s var(--ease-spring)}
.tab.active .ico{transform:translateY(-2px) scale(1.09)}
.tab.active:after{content:"";position:absolute;top:3px;width:17px;height:2px;border-radius:4px;background:#86b4ff;box-shadow:0 0 10px #6ca3ff99;animation:tabLine .25s var(--ease-out) both}
.screen.active{animation:screenIn .36s var(--ease-out) both}
.screen.active .hero{animation:cardIn .5s .04s var(--ease-out) both}
.screen.active .section-head{animation:fadeUp .42s .07s var(--ease-out) both}
.screen.active .panel,.screen.active .stat,.screen.active .quick-card,.screen.active .item,.screen.active .lesson{animation:fadeUp .42s var(--ease-out) both}
.screen.active .panel:nth-of-type(2),.screen.active .stat:nth-child(2),.screen.active .quick-card:nth-child(2){animation-delay:.045s}
.screen.active .panel:nth-of-type(3),.screen.active .stat:nth-child(3),.screen.active .quick-card:nth-child(3){animation-delay:.09s}
.screen.active .panel:nth-of-type(4),.screen.active .quick-card:nth-child(4){animation-delay:.13s}
.mail-action,.chat-send{box-shadow:0 5px 16px #163c722e;transition:transform .18s var(--ease-out),filter .2s ease,box-shadow .2s ease}
.mail-action:active,.chat-send:active{transform:translateY(1px) scale(.97);box-shadow:0 2px 8px #163c722e}
.mail-field,.chat-input{transition:border-color .2s ease,box-shadow .2s ease,background .2s ease}
.mail-field:focus,.chat-input:focus{border-color:#6b9ee8;box-shadow:0 0 0 3px #6598e51c;background:#0d192a}
.bubble{animation:bubbleIn .3s var(--ease-out) both}
.grade{transition:transform .2s var(--ease-out)}
.item:active .grade{transform:scale(1.08)}
.calendar-day{transition:transform .16s var(--ease-out),background .2s ease,border-color .2s ease}
.calendar-day.selected{box-shadow:0 5px 16px #315c9655}
.calendar-day.has-event:after{box-shadow:0 0 8px #83b5ff99}
.loader:after{background:linear-gradient(90deg,#477fe0,#a8cbff,#477fe0);background-size:200% 100%;animation:load 1s infinite ease-in-out,shimmer 1.8s linear infinite}
.error{border:1px solid #ff879333;animation:fadeUp .3s var(--ease-out) both}
.empty{animation:fadeUp .35s var(--ease-out) both}
@keyframes screenIn{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}
@keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@keyframes cardIn{from{opacity:0;transform:translateY(13px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes bubbleIn{from{opacity:0;transform:translateY(6px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
@keyframes tabLine{from{opacity:0;transform:scaleX(.4)}to{opacity:1;transform:scaleX(1)}}
@keyframes heroGlow{from{transform:translate(-8px,4px) scale(.9);opacity:.55}to{transform:translate(5px,-8px) scale(1.15);opacity:1}}
@keyframes orbit{to{transform:rotate(360deg)}}
@keyframes logoShine{0%,72%,100%{transform:translateX(0) rotate(25deg)}85%{transform:translateX(470%) rotate(25deg)}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes shimmer{to{background-position:200% 0}}
@media(hover:hover){.stat:hover,.panel:hover{border-color:#8db7ff20;box-shadow:0 10px 28px #0002}.quick-card:hover{transform:translateY(-2px);border-color:#8db7ff38}.quick-card:hover .quick-icon{transform:translateY(-2px)}.tab:hover{color:#d2e3ff}.mail-folder:hover,.calendar-day:not(.muted-day):hover{background:#203653}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}


/* ISTIS visual refinement — consistent surfaces, spacing and controls */
:root{--surface:rgba(18,28,44,.88);--surface-raised:#172438;--stroke:rgba(151,180,224,.13);--stroke-strong:rgba(135,174,235,.28);--radius-card:20px;--radius-control:14px;--shadow-soft:0 12px 34px rgba(0,0,0,.2)}
body{background-color:var(--bg);background-image:radial-gradient(ellipse at 92% 0%,rgba(54,91,148,.22),transparent 34%),radial-gradient(ellipse at 0% 58%,rgba(37,66,111,.11),transparent 42%),linear-gradient(180deg,#0b1220 0%,#090d16 68%)}
.app{padding-top:max(20px,env(safe-area-inset-top));padding-bottom:30px}
.top{margin-bottom:26px}
.wordmark{letter-spacing:.24em;font-size:14px}
.sub{font-size:9px;letter-spacing:.18em;color:#93a5bf}
.logo{width:44px;height:44px;border-radius:15px;background:linear-gradient(145deg,#34598d 0%,#172943 72%);border-color:#9bbfff44;box-shadow:0 8px 24px #081326,inset 0 1px #ffffff30}
.heading{line-height:1.12;letter-spacing:-.055em;font-size:clamp(27px,7vw,34px);margin-bottom:20px}
.greeting{letter-spacing:.12em;font-size:10px;font-weight:700}
.hero{border-radius:25px;padding:22px;background:linear-gradient(132deg,rgba(38,68,110,.98),rgba(22,39,64,.98) 62%,rgba(16,28,46,.98));border:1px solid rgba(151,190,255,.2);box-shadow:0 18px 42px rgba(0,0,0,.26),inset 0 1px rgba(255,255,255,.12)}
.hero-label{font-size:10px;font-weight:750;letter-spacing:.16em}
.hero-main{font-size:clamp(21px,5.6vw,25px);line-height:1.18;letter-spacing:-.045em}
.hero-meta{line-height:1.45}
.pill{background:rgba(5,13,25,.22);border-color:rgba(213,229,255,.13);padding:7px 11px;font-weight:650}
.section-head{margin:25px 2px 12px;min-height:24px}
.section-title{font-size:15px;font-weight:760;letter-spacing:-.015em}
.section-link{font-weight:650}
.grid{gap:9px}
.stat{position:relative;overflow:hidden;padding:14px 12px;border-radius:18px;background:linear-gradient(150deg,#182438,#111a29 78%);border:1px solid var(--stroke);box-shadow:var(--shadow-soft),inset 0 1px rgba(255,255,255,.045)}
.stat:before{content:"";position:absolute;left:12px;right:12px;top:0;height:1px;background:linear-gradient(90deg,transparent,rgba(151,190,255,.32),transparent)}
.stat-label{font-size:10px;font-weight:650;letter-spacing:.015em}
.stat-value{font-size:25px;line-height:1.05;margin-top:10px;font-variant-numeric:tabular-nums}
.stat-note{font-size:10px;margin-top:5px}
.panel{padding:16px;border-radius:var(--radius-card);background:linear-gradient(155deg,rgba(23,35,54,.96),rgba(15,24,38,.96));border:1px solid var(--stroke);box-shadow:0 8px 24px rgba(0,0,0,.13),inset 0 1px rgba(255,255,255,.035);margin-bottom:11px}
.quick{gap:9px}
.quick-card{min-height:70px;padding:13px;border-radius:18px;background:linear-gradient(145deg,#18263b,#111b2b);border:1px solid var(--stroke);box-shadow:0 8px 22px rgba(0,0,0,.13)}
.quick-icon{width:40px;height:40px;border-radius:14px;background:linear-gradient(145deg,#29466d,#1b2e49);border:1px solid rgba(149,190,255,.1);font-size:17px}
.quick-title{font-size:12px;letter-spacing:-.01em}
.quick-sub{font-size:10px;line-height:1.35}
.lesson{padding:15px 0}
.time{font-size:11px;letter-spacing:.015em}
.subject{font-size:13px;letter-spacing:-.01em}
.item{padding:14px 0}
.grade{border:1px solid rgba(132,224,184,.12);box-shadow:inset 0 1px rgba(255,255,255,.06)}
.tabs{padding:8px 8px calc(8px + env(safe-area-inset-bottom));background:rgba(10,16,27,.88);border-top:1px solid rgba(166,193,235,.14);box-shadow:0 -12px 36px rgba(0,0,0,.28);backdrop-filter:blur(26px) saturate(145%);-webkit-backdrop-filter:blur(26px) saturate(145%)}
.tabbar{max-width:760px;gap:3px}
.tab{min-width:0;padding:8px 1px 5px;border-radius:14px;font-size:9px;letter-spacing:-.015em}
.tab .ico{font-size:18px;line-height:21px}
.tab.active{background:linear-gradient(180deg,rgba(53,85,130,.48),rgba(30,48,74,.72));color:#c5dcff;box-shadow:inset 0 1px rgba(190,216,255,.12)}
.back{font-weight:650}
.empty{padding:28px 17px;border:1px dashed rgba(139,171,220,.15);border-radius:16px;background:rgba(17,27,42,.35)}
.error{border-radius:15px}
.mail-folders{gap:7px}
.mail-folder{border-radius:13px;padding:11px 4px;font-weight:650}
.mail-folder.active{box-shadow:inset 0 1px rgba(255,255,255,.12),0 5px 16px rgba(31,74,130,.18)}
.mail-row{padding:15px 4px}
.mail-row-title{letter-spacing:-.01em}
.mail-attachment{border:1px solid var(--stroke);border-radius:15px;background:linear-gradient(145deg,#1a2a41,#142033)}
.mail-action{border:1px solid rgba(158,194,255,.16);background:linear-gradient(145deg,#376bb0,#244b82);border-radius:13px;min-height:42px}
.mail-action.secondary{border:1px solid var(--stroke);background:#1b293d}
.mail-field,.chat-input{border-radius:14px;border-color:rgba(130,163,211,.25);background:#0d1726;min-height:44px}
.mail-field.textarea{min-height:140px}
.chat-log{padding:5px 1px 14px}
.bubble{border-radius:17px;padding:12px 14px}
.bubble.assistant{background:linear-gradient(145deg,#1b2a40,#172337);border-color:var(--stroke)}
.bubble.user{background:linear-gradient(145deg,#376daf,#244b80)}
.chat-send{border-radius:14px;background:linear-gradient(145deg,#568de9,#2e62b7)}
.calendar-day{min-height:45px;border:1px solid rgba(151,180,224,.055);background:linear-gradient(145deg,#182438,#131e2e);font-weight:650}
.calendar-day.today{border-color:#77a9f0;box-shadow:inset 0 0 0 1px rgba(119,169,240,.12)}
.calendar-day.selected{background:linear-gradient(145deg,#477fc8,#2c5a99);border-color:#8bbaff}
.notice-row{padding:14px 0}
.notice-icon{border:1px solid rgba(151,190,255,.12);background:linear-gradient(145deg,#2b496f,#1d304b)}
.setting-row{padding:15px 0}
.switch{box-shadow:inset 0 1px 2px rgba(0,0,0,.18)}
.profile-value{font-variant-numeric:tabular-nums}
button:disabled{opacity:.48;cursor:default}

/* Final polish: consistent feedback, readable controls and safe-area spacing */
:focus-visible{outline:2px solid #8bb8ff;outline-offset:3px}
button:disabled{transform:none!important;filter:saturate(.55)}
input,select,textarea{accent-color:#78aaff}
.toast{position:fixed;z-index:30;left:16px;right:16px;bottom:calc(88px + env(safe-area-inset-bottom));max-width:520px;margin:0 auto;padding:13px 15px;border:1px solid rgba(151,190,255,.2);border-radius:15px;background:rgba(22,34,52,.97);color:#eaf2ff;font-size:12px;line-height:1.45;box-shadow:0 12px 34px rgba(0,0,0,.38);opacity:0;transform:translateY(10px);pointer-events:none;transition:opacity .18s ease,transform .18s ease}
.toast.show{opacity:1;transform:translateY(0)}
.toast.success{border-color:rgba(105,214,165,.35);background:rgba(20,54,47,.97)}
.toast.error{border-color:rgba(255,127,142,.35);background:rgba(66,35,43,.97)}
.toast.info{border-color:rgba(121,169,255,.3)}
@media(max-width:370px){.toast{left:10px;right:10px;bottom:calc(84px + env(safe-area-inset-bottom));font-size:11px}}

@media(min-width:600px){.app{padding-left:28px;padding-right:28px}.hero{padding:26px}.panel{padding:19px}.quick-card{min-height:78px}}
@media(max-width:370px){.app{padding-left:13px;padding-right:13px}.tab{font-size:8px}.tab .ico{font-size:17px}.grid{gap:6px}.stat{padding:12px 9px}.stat-value{font-size:22px}}

@media(min-width:600px){.app{padding:28px 25px}.heading{font-size:34px}.hero{padding:25px}.grid{gap:13px}.stat{padding:17px}.quick{grid-template-columns:repeat(4,minmax(0,1fr))}}

/* Performance mode: keep the interface responsive on mobile Telegram WebView. */
@media (max-width: 900px) {
  .tabs { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; background: #0d1421 !important; }
  .hero:before, .hero:after, .logo:after { animation: none !important; }
  .hero:before { filter: none !important; }
  .screen.active, .screen.active .hero, .screen.active .section-head,
  .screen.active .panel, .screen.active .stat, .screen.active .quick-card,
  .screen.active .item, .screen.active .lesson, .bubble, .empty, .error {
    animation: none !important;
  }
  .stat, .panel, .quick-card, .mail-folder, .calendar-day, .mail-attachment,
  button, .tab, .quick-icon, .avatar, .logo {
    transition-duration: .12s !important;
  }
  .hero { box-shadow: 0 8px 22px rgba(0,0,0,.2), inset 0 1px rgba(255,255,255,.1) !important; }
  .stat, .panel { box-shadow: none !important; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
}

/* Polished weekly timetable */
.schedule-screen .heading{margin:4px 0 0;font-size:32px}
.schedule-heading{display:flex;align-items:center;justify-content:space-between;margin:2px 2px 18px}
.schedule-eyebrow{font-size:9px;letter-spacing:.18em;font-weight:800;color:#8daedb}
.schedule-heading-icon{width:44px;height:44px;border-radius:16px;display:grid;place-items:center;font-size:22px;color:#d4e5ff;background:linear-gradient(145deg,#294b79,#172943);border:1px solid #8db7ff35;box-shadow:0 8px 24px #071326}
.schedule-group-card,.schedule-week-card{position:relative;overflow:hidden;padding:16px;border-radius:21px;background:linear-gradient(145deg,#15243a,#101a2a);border:1px solid #ffffff12;box-shadow:0 12px 30px #0002;margin-bottom:12px}
.schedule-group-card:after{content:"";position:absolute;width:120px;height:120px;border:1px solid #9fc2ff12;border-radius:50%;right:-54px;top:-67px;box-shadow:0 0 0 14px #9fc2ff06,0 0 0 29px #9fc2ff04;pointer-events:none}
.schedule-group-top{display:flex;align-items:center;gap:11px;margin-bottom:13px}
.schedule-group-icon{width:39px;height:39px;display:grid;place-items:center;border-radius:13px;background:#29466c;font-size:19px}
.schedule-group-label{font-size:11px;font-weight:800;letter-spacing:.12em;color:#dce9ff}
.schedule-group-caption{font-size:10px;color:#8fa3bf;margin-top:4px;max-width:245px;line-height:1.35}
.schedule-group-select{position:relative;z-index:1;background:#0c1727;border-color:#344b6b;border-radius:14px;padding:13px 14px;font-weight:700}
.schedule-week-card{padding:16px 13px 13px}
.schedule-week-top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:1px 3px 13px}
.schedule-week-title{font-size:17px;font-weight:800;letter-spacing:-.025em;margin-top:5px}
.schedule-week-count{font-size:11px;color:#9aabc2;margin-top:5px}
.schedule-week-arrows{display:flex;gap:7px}
.schedule-week-arrows .calendar-nav{width:37px;height:37px;border:1px solid #ffffff12;background:#203653;border-radius:13px}
.schedule-week-divider{height:1px;background:linear-gradient(90deg,transparent,#ffffff18,transparent);margin-bottom:12px}
.schedule-day-card{position:relative;padding:13px 11px 12px;margin:10px 0;border-radius:17px;background:linear-gradient(145deg,#17263b,#121e30);border:1px solid #ffffff0d;animation:scheduleRise .38s var(--ease-out) both}
.schedule-day-card.is-today{border-color:#6599e54d;background:linear-gradient(145deg,#1b3150,#14243a);box-shadow:inset 0 1px #b5d1ff0b,0 7px 22px #07132655}
.schedule-day-head{display:flex;align-items:center;gap:11px;min-width:0}
.schedule-date-tile{width:48px;height:54px;flex:0 0 48px;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:13px;background:#233b5b;color:#bcd5fb;line-height:1}
.schedule-date-tile span{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.08em}
.schedule-date-tile strong{font-size:20px;margin:4px 0 3px;color:#fff}
.schedule-date-tile small{font-size:9px;color:#9fb6d8;text-transform:uppercase}
.is-today .schedule-date-tile{background:linear-gradient(145deg,#477bc1,#2d5791);box-shadow:0 5px 15px #1a4d8b55}
.schedule-day-info{min-width:0;flex:1}
.schedule-day-info strong{display:block;font-size:14px;font-weight:780}
.schedule-day-info span{display:block;font-size:10px;color:#91a2ba;margin-top:5px}
.schedule-day-total{font-size:10px;color:#b8c9e2;background:#ffffff0a;border:1px solid #ffffff0c;padding:6px 8px;border-radius:999px;white-space:nowrap}
.schedule-day-status{display:inline-flex;align-items:center;gap:5px;width:max-content;max-width:100%;margin:8px 0 0 59px;padding:5px 8px;border-radius:999px;font-size:9px;font-weight:800;letter-spacing:.02em;border:1px solid #ffffff12;background:#ffffff09;color:#c5d5eb}
.schedule-day-status.is-study{color:#8ee0b6;background:#28564035;border-color:#70d5a044}
.schedule-day-status.is-short{color:#f0ca82;background:#6a4b2038;border-color:#e5bd7555}
.schedule-day-status.is-cancelled{color:#ff9daa;background:#642d3738;border-color:#ff879355}
.schedule-day-status.is-free{color:#aab8ca;background:#ffffff08;border-color:#ffffff12}
.schedule-day-status.is-unknown{color:#b4bfd0;background:#ffffff06;border-color:#ffffff0b}
.schedule-lesson-short{font-size:9px;color:#f0ca82;background:#6a4b2038;border:1px solid #e5bd7555;border-radius:7px;padding:4px 6px}

.schedule-today-label{display:flex;align-items:center;gap:6px;margin:11px 0 0 59px;font-size:9px;font-weight:850;letter-spacing:.13em;color:#9fc4ff}
.schedule-today-label span{width:6px;height:6px;border-radius:50%;background:#79b2ff;box-shadow:0 0 9px #79b2ff}
.schedule-lessons{margin-top:11px}
.schedule-lesson{display:grid;grid-template-columns:63px 9px minmax(0,1fr);gap:9px;align-items:stretch;padding:10px 0;border-top:1px solid #ffffff0b}
.schedule-lesson-time{display:flex;flex-direction:column;gap:5px;padding-top:1px}
.schedule-lesson-time strong{font-size:12px;font-weight:800;color:#a9cbff;font-variant-numeric:tabular-nums}
.schedule-lesson-time span{font-size:10px;color:#8294ae;font-variant-numeric:tabular-nums}
.schedule-lesson-marker{display:flex;justify-content:center;position:relative}
.schedule-lesson-marker:before{content:"";position:absolute;top:3px;bottom:3px;width:2px;border-radius:3px;background:linear-gradient(#6d9fe7,#345780)}
.schedule-lesson-marker span{position:relative;z-index:1;width:7px;height:7px;margin-top:4px;border-radius:50%;background:#8ebaff;box-shadow:0 0 0 3px #8ebaff20}
.schedule-lesson-main{min-width:0}
.schedule-lesson-title{font-size:12px;font-weight:700;line-height:1.4;color:#edf4ff;overflow-wrap:anywhere}
.schedule-lesson-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:7px}
.schedule-room,.schedule-lesson-number{font-size:9px;color:#9fb3d0;background:#ffffff09;border:1px solid #ffffff0b;border-radius:7px;padding:4px 6px}
.schedule-lesson-number{color:#a8c9f8}
.schedule-no-lessons{margin-top:11px;padding:12px;border-radius:12px;background:#ffffff06;color:#9cacc1;font-size:11px;text-align:center}
.schedule-empty{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:30px 16px;color:#9aabc2}
.schedule-empty-icon{font-size:30px;margin-bottom:2px}
.schedule-empty strong{font-size:13px;color:#e3edfc}
.schedule-empty span{font-size:11px;line-height:1.5;max-width:235px}
.schedule-source-note{display:flex;align-items:center;justify-content:center;gap:7px;padding:5px 8px 12px;color:#71849f;font-size:10px}
.schedule-source-note span{color:#8fb9f4}
@keyframes scheduleRise{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}
@media(max-width:370px){.schedule-week-card{padding:13px 10px}.schedule-day-card{padding:11px 9px}.schedule-lesson{grid-template-columns:58px 8px minmax(0,1fr);gap:7px}.schedule-day-total{font-size:9px;padding:5px 6px}}
@media(prefers-reduced-motion:reduce){.schedule-day-card{animation:none}}

/* Premium Blue design system — visual-only refresh across every Mini App screen */
:root{
 --bg:#070d19;--panel:#101b2d;--panel2:#14233a;--line:#263c5c;
 --text:#f4f8ff;--muted:#91a4c0;--blue:#8bbcff;--blue2:#397fe0;
 --surface:rgba(17,29,48,.94);--surface-raised:#192b45;
 --stroke:rgba(145,184,239,.16);--stroke-strong:rgba(132,181,249,.34);
 --radius-card:22px;--radius-control:15px;--shadow-soft:0 16px 38px rgba(0,0,0,.26);
}
html,body{background-color:var(--bg);color:var(--text)}
body{
 background-image:
 radial-gradient(ellipse at 92% -8%,rgba(55,117,205,.27),transparent 36%),
 radial-gradient(ellipse at -12% 48%,rgba(37,82,151,.17),transparent 42%),
 linear-gradient(180deg,#0b1527 0%,#070d19 62%,#080f1c 100%);
}
.app{max-width:780px;padding-top:max(22px,env(safe-area-inset-top));padding-bottom:34px}
.top{margin-bottom:28px}
.logo{width:46px;height:46px;border-radius:16px;background:linear-gradient(145deg,#4b8ee9,#18345c 76%);border:1px solid rgba(174,209,255,.42);box-shadow:0 9px 28px rgba(19,68,135,.35),inset 0 1px rgba(255,255,255,.3)}
.wordmark{font-size:15px;letter-spacing:.25em}
.sub{color:#91acd1;font-weight:700;letter-spacing:.19em}
.avatar{background:linear-gradient(145deg,#284a78,#14243b);border:1px solid rgba(143,190,255,.34);color:#e2efff;box-shadow:inset 0 1px rgba(255,255,255,.12)}
.heading{font-size:clamp(28px,7vw,35px);line-height:1.1;letter-spacing:-.055em}
.greeting,.schedule-eyebrow{color:#8fbaff;font-weight:800;letter-spacing:.16em}
.hero{
 border-radius:27px;padding:24px;
 background:linear-gradient(132deg,rgba(42,91,157,.98),rgba(24,52,91,.98) 56%,rgba(15,31,54,.99));
 border:1px solid rgba(155,198,255,.3);
 box-shadow:0 20px 48px rgba(0,0,0,.3),inset 0 1px rgba(255,255,255,.17);
}
.hero-label{color:#c9e0ff;font-weight:800;letter-spacing:.17em}
.hero-main{font-size:clamp(22px,5.7vw,27px);line-height:1.18}
.hero-meta{color:#c0d5f1;line-height:1.5}
.pill{background:rgba(7,20,39,.32);border-color:rgba(204,226,255,.2);color:#e4f0ff;font-weight:700}
.section-head{margin:27px 2px 13px}
.section-title{font-size:16px;font-weight:780;letter-spacing:-.02em}
.section-link,.back,.tool-btn{color:#91bdff;font-weight:700}
.grid{gap:10px}
.stat,.panel,.quick-card,.schedule-group-card,.schedule-week-card,.schedule-day-card{
 border:1px solid var(--stroke);
 box-shadow:0 12px 30px rgba(0,0,0,.18),inset 0 1px rgba(255,255,255,.035);
}
.stat{border-radius:19px;background:linear-gradient(155deg,#192b45,#101b2d);padding:15px 13px}
.stat:before{background:linear-gradient(90deg,transparent,rgba(145,191,255,.5),transparent)}
.stat-label{color:#a5b8d2;font-weight:700}
.stat-value{color:#f4f8ff;font-size:26px}
.stat-note{color:#8299b8}
.panel{padding:17px;border-radius:22px;background:linear-gradient(155deg,rgba(21,37,60,.97),rgba(13,24,41,.98))}
.quick{gap:10px}
.quick-card{border-radius:19px;min-height:74px;padding:14px;background:linear-gradient(145deg,#1a2e4b,#111f34);text-align:left}
.quick-icon{background:linear-gradient(145deg,#356db2,#1b3559);border:1px solid rgba(157,198,255,.2);color:#d8eaff}
.quick-title{font-size:13px;font-weight:750}
.quick-sub{color:#91a7c5}
.lesson,.item,.notice-row,.setting-row{border-color:rgba(157,187,229,.11)}
.time{color:#9bc5ff}
.subject,.item-subject,.notice-title,.row-title{color:#f0f6ff}
.muted,.item-date,.room{color:#91a4c0}
.grade{background:linear-gradient(145deg,#1d5848,#16392f);color:#9af0c8;border:1px solid rgba(131,232,189,.2)}
.grade.low{background:linear-gradient(145deg,#633542,#3b202b);color:#ffb5c0}
.tabs{background:rgba(7,14,26,.96);border-top:1px solid rgba(143,184,241,.19);box-shadow:0 -14px 40px rgba(0,0,0,.38);backdrop-filter:blur(22px) saturate(140%);-webkit-backdrop-filter:blur(22px) saturate(140%)}
.tab{color:#7186a4;border-radius:14px}
.tab.active{color:#d5e8ff;background:linear-gradient(180deg,rgba(62,117,188,.32),rgba(30,58,94,.48));box-shadow:inset 0 1px rgba(190,218,255,.16)}
.tab.active:after{background:#91c0ff;box-shadow:0 0 12px rgba(105,169,255,.8)}
.refresh-btn,.calendar-nav{background:linear-gradient(145deg,#203b60,#142842);border:1px solid rgba(146,190,249,.2);color:#c5ddff}
.screen.active{animation:premiumScreenIn .24s ease-out both}
@keyframes premiumScreenIn{from{opacity:.7;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
.empty{border:1px dashed rgba(139,181,240,.2);border-radius:17px;background:rgba(13,25,43,.48);color:#9aadc7}
.error{background:rgba(91,39,52,.52);border:1px solid rgba(255,135,157,.28);color:#ffd2da;border-radius:16px}
.loader{background:#1b2e49}
.loader:after{background:linear-gradient(90deg,#397fe0,#a8d0ff,#397fe0)}
.mail-folders{gap:7px}
.mail-folder{border:1px solid var(--stroke);border-radius:14px;background:#172942;color:#9eb4d2;font-weight:700}
.mail-folder.active{background:linear-gradient(145deg,#315f9b,#1d3b64);border-color:rgba(155,198,255,.38);color:#f0f7ff}
.mail-row{border-color:rgba(157,187,229,.11)}
.mail-dot,.notice-new{background:#78b2ff;box-shadow:0 0 10px rgba(105,169,255,.45)}
.mail-attachment{background:linear-gradient(145deg,#1b304d,#13243b);border:1px solid var(--stroke);border-radius:16px}
.mail-action,.chat-send{background:linear-gradient(145deg,#5595ee,#2866bb);border:1px solid rgba(180,213,255,.28);color:#fff;border-radius:14px;min-height:43px;box-shadow:0 7px 18px rgba(28,85,157,.22)}
.mail-action.secondary{background:linear-gradient(145deg,#203a5d,#172a44);border:1px solid var(--stroke);color:#c7ddfa}
.mail-field,.chat-input{background:#0b1729;border:1px solid rgba(135,174,230,.25);border-radius:15px;color:#f4f8ff}
.mail-field:focus,.chat-input:focus{border-color:#79adf3;box-shadow:0 0 0 3px rgba(95,154,231,.18)}
.mail-field::placeholder,.chat-input::placeholder{color:#7187a6}
.bubble.assistant{background:linear-gradient(145deg,#1b304d,#15263e);border:1px solid var(--stroke)}
.bubble.user{background:linear-gradient(145deg,#397bc6,#24548e);border:1px solid rgba(171,209,255,.24)}
.calendar-day{background:linear-gradient(145deg,#1a2d49,#13233a);border:1px solid rgba(145,184,239,.1);color:#e4efff;border-radius:13px}
.calendar-day.today{border-color:#8bbcff;box-shadow:inset 0 0 0 1px rgba(139,188,255,.2)}
.calendar-day.selected{background:linear-gradient(145deg,#4a8cdd,#2b5f9e);border-color:#a6ceff;color:white}
.calendar-detail{border-color:rgba(157,187,229,.14)}
.notice-icon{background:linear-gradient(145deg,#315f99,#1c3556);border:1px solid rgba(157,198,255,.18);color:#d7eaff}
.switch{background:#354a66}
.switch:checked{background:#397fe0}
.file-pick{background:#132640;border-color:#527fb6;color:#c5ddff;border-radius:15px}
.profile-value{color:#e5f0ff}
.save-status{color:#83e5b7}
.toast{background:rgba(17,32,53,.98);border-color:rgba(145,184,239,.26);box-shadow:0 16px 40px rgba(0,0,0,.42)}
.schedule-heading-icon{background:linear-gradient(145deg,#397bc7,#1b3558);border:1px solid rgba(164,205,255,.32);box-shadow:0 10px 26px rgba(15,60,117,.32)}
.schedule-group-card,.schedule-week-card{background:linear-gradient(145deg,#182c48,#101d31);border-color:var(--stroke);border-radius:22px}
.schedule-group-icon{background:linear-gradient(145deg,#356cae,#1b3559);border:1px solid rgba(160,199,255,.18)}
.schedule-group-select{background:#0c192c;border-color:#3a5a83;color:#edf5ff}
.schedule-week-arrows .calendar-nav{background:linear-gradient(145deg,#284d7a,#183250);border-color:rgba(151,192,249,.2)}
.schedule-day-card{background:linear-gradient(145deg,#192e4b,#122139);border-color:rgba(145,184,239,.14);border-radius:19px}
.schedule-day-card.is-today{background:linear-gradient(145deg,#203e65,#152b49);border-color:rgba(119,176,248,.55);box-shadow:0 10px 26px rgba(9,30,57,.3),inset 0 1px rgba(190,219,255,.08)}
.schedule-date-tile{background:linear-gradient(145deg,#294b75,#1b3454);color:#d2e5ff}
.is-today .schedule-date-tile{background:linear-gradient(145deg,#5798e9,#2f68ad)}
.schedule-day-info span,.schedule-week-count{color:#9bb0cd}
.schedule-day-total{background:rgba(112,157,216,.1);border-color:rgba(145,184,239,.16);color:#d0e3ff}
.schedule-lesson{border-color:rgba(157,187,229,.12)}
.schedule-lesson-time strong{color:#a8ceff}
.schedule-lesson-time span{color:#8da3c2}
.schedule-lesson-marker:before{background:linear-gradient(#8bbcff,#376ca9)}
.schedule-lesson-marker span{background:#a4ceff;box-shadow:0 0 0 3px rgba(164,206,255,.17)}
.schedule-lesson-title{color:#f1f7ff}
.schedule-room,.schedule-lesson-number{background:rgba(125,166,220,.1);border-color:rgba(145,184,239,.14);color:#b9d1f2}
.schedule-lesson-number{color:#a9ceff}
.schedule-no-lessons{background:rgba(126,161,207,.08);color:#a4b7d1}
.schedule-empty{color:#9aafcc}
.schedule-empty strong{color:#edf5ff}
.schedule-source-note{color:#8198b8}
.schedule-source-note span{color:#9cc6ff}
.schedule-day-status.is-study{color:#9be9c2;background:rgba(42,132,91,.2);border-color:rgba(105,214,165,.35)}
.schedule-day-status.is-short{color:#f4d18e;background:rgba(155,111,43,.2);border-color:rgba(229,189,117,.35)}
.schedule-day-status.is-cancelled{color:#ffb0bd;background:rgba(151,54,73,.2);border-color:rgba(255,127,142,.35)}
.schedule-day-status.is-free{color:#c0cde0;background:rgba(130,153,184,.1)}
.schedule-day-status.is-unknown{color:#bdcbe0;background:rgba(130,153,184,.08)}
button{transition:transform .16s ease,background-color .18s ease,border-color .18s ease,box-shadow .18s ease}
button:active{transform:scale(.975)}
button:disabled{opacity:.48;transform:none!important}
:focus-visible{outline:2px solid #9bc5ff;outline-offset:3px}
@media(hover:hover){
 .panel:hover,.stat:hover,.schedule-day-card:hover{border-color:rgba(145,190,250,.28)}
 .quick-card:hover{transform:translateY(-2px);border-color:rgba(145,190,250,.34)}
 .mail-folder:hover,.calendar-day:not(.muted-day):hover{background:#24446c}
}
@media(max-width:370px){
 .app{padding-left:12px;padding-right:12px}
 .tab{font-size:8px}
 .tab .ico{font-size:16px}
 .panel{padding:14px}
 .hero{padding:20px}
}
@media(min-width:600px){
 .app{padding-left:28px;padding-right:28px}
 .quick{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media(max-width:900px){
 .tabs{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:#0b1423!important}
 .hero{box-shadow:0 10px 26px rgba(0,0,0,.24),inset 0 1px rgba(255,255,255,.12)!important}
}
@media(prefers-reduced-motion:reduce){
 *,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
}

/* IstiS 3: release candidate palette and readable calendar states */
:root{--bg:#071323;--panel:#102139;--panel2:#142a45;--text:#edf5ff;--muted:#a9bdd7;--blue:#8ebeff}
body{background:radial-gradient(ellipse at 80% 0%,#193b66 0%,transparent 42%),#071323}
.hero{background:linear-gradient(125deg,#203f68,#10263f 70%,#102139);border-color:#5b85bb65}
.panel,.stat,.quick-card{border:1px solid #6b93c32b;box-shadow:0 6px 24px #02091632}
.schedule-day-status.is-holiday{color:#c3e3ff;background:#235c8c55;border-color:#80c8ff60}
.schedule-day-status{font-size:11px}.schedule-no-lessons{font-size:12px;line-height:1.45}
button:focus-visible,select:focus-visible{outline:2px solid #9cc9ff;outline-offset:3px}

/* IstiS 3.0.1 UI Polish — scoped, responsive navigation and access tiles. */
:root{--ui-bottom-safe:max(env(safe-area-inset-bottom,0px),var(--tg-safe-area-inset-bottom,0px),var(--tg-content-safe-area-inset-bottom,0px));--ui-icon:#b8d7ff}
body{padding-top:0;padding-bottom:calc(78px + var(--ui-bottom-safe));-webkit-text-size-adjust:100%;text-size-adjust:100%}
.app{padding-top:max(18px,env(safe-area-inset-top,0px),var(--tg-content-safe-area-inset-top,0px));padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
.ui-icon{display:block;width:22px;height:22px;flex:none;color:inherit}
.quick{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:1fr;gap:12px}
.quick-card{display:flex;flex-direction:column;justify-content:flex-start;align-items:flex-start;gap:12px;padding:14px;min-height:120px;min-width:0;width:100%;max-width:100%;border-radius:18px;background:linear-gradient(150deg,#18304d,#112139 80%);border:1px solid #6b93c33d;box-shadow:0 6px 18px #02091633;text-align:left}
.quick-card .quick-icon{display:grid;place-items:center;flex:0 0 38px;width:38px;height:38px;border-radius:12px;color:var(--ui-icon);background:linear-gradient(145deg,#2c5687,#1a3456);border:1px solid #9ac8ff30;box-shadow:inset 0 1px #b4d2ff12}
.quick-card .quick-icon .ui-icon{width:21px;height:21px}
.quick-copy{display:flex;flex-direction:column;align-items:flex-start;gap:4px;width:100%;min-width:0}
.quick-title,.quick-sub{display:block;max-width:100%;min-width:0;white-space:normal;overflow-wrap:break-word;word-break:normal;overflow:visible;text-overflow:clip}
.quick-title{font-size:14px;line-height:1.28;letter-spacing:-.02em;color:#ecf4ff;font-weight:720}
.quick-sub{margin:0;font-size:12px;line-height:1.35;color:#a6bad5;font-weight:400}
.quick-card:active{transform:scale(.975);border-color:#9dccff70}
.quick-card:active .quick-icon{transform:none}
.quick-card:after{display:none}
.stat-label,.item-subject{white-space:normal;overflow-wrap:anywhere;overflow:visible;text-overflow:clip}
.stat-label{line-height:1.3}
.tabs{padding:7px max(5px,env(safe-area-inset-right,0px)) calc(7px + var(--ui-bottom-safe)) max(5px,env(safe-area-inset-left,0px));background:#0b1729!important;border-top:1px solid #77a5e02f;box-shadow:0 -8px 26px #02091640}
.tabbar{grid-template-columns:repeat(7,minmax(0,1fr));gap:0;align-items:stretch;width:100%;max-width:740px}
.tab{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-width:0;min-height:56px;padding:7px 1px 5px;border-radius:11px;color:#a0b6d2;font-size:10px;font-weight:600;letter-spacing:-.025em;line-height:1.15;box-shadow:none}
.tab .ico{display:grid;place-items:center;width:25px;height:25px;line-height:1;color:inherit}
.tab .ui-icon{width:21px;height:21px}
.tab-label{display:block;max-width:100%;white-space:nowrap;line-height:1.15;text-align:center}
.tab-label-compact{display:none}
.tab.active{color:#d7eaff;background:#1a3557;box-shadow:inset 0 0 0 1px #8dbaff24}
.tab.active:after{display:none}
.tab.active .ico{transform:none;color:#b8d9ff}
.tab:active{transform:scale(.94)}
.schedule-heading-icon .ui-icon,.schedule-group-icon .ui-icon{width:22px;height:22px}
@media(max-width:374px){
 .app{padding-left:max(12px,env(safe-area-inset-left,0px));padding-right:max(12px,env(safe-area-inset-right,0px))}
 .quick{gap:9px}.quick-card{padding:12px;gap:10px;min-height:114px}.quick-title{font-size:13px}.quick-sub{font-size:11px}
 .tabs{padding-left: max(4px,env(safe-area-inset-left,0px));padding-right:max(4px,env(safe-area-inset-right,0px))}
 .tab{font-size:9px;min-height:54px}.tab .ui-icon{width:20px;height:20px}
 .tab-label-full{display:none}.tab-label-compact{display:block}
}
@media(min-width:680px){
 .quick{grid-template-columns:repeat(4,minmax(0,1fr))}
 .app{padding-left:28px;padding-right:28px}
 .tab{font-size:11px;gap:4px}
}
@media(prefers-reduced-motion:reduce){.quick-card:active,.tab:active{transform:none}}

/* ISTIS Motion — lightweight, one-shot animations, including Telegram mobile. */
#launchIntro[hidden]{display:none!important}
#launchIntro{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;overflow:hidden;padding:max(24px,env(safe-area-inset-top,0px)) 24px max(24px,var(--ui-bottom-safe,0px));background:radial-gradient(ellipse at 50% 33%,#244b7e 0%,#102743 32%,#071323 70%);opacity:1;transition:opacity .28s cubic-bezier(.2,.8,.2,1);touch-action:manipulation}
#launchIntro.is-leaving{opacity:0;pointer-events:none}
body.intro-active{overflow:hidden}
.intro-content{display:flex;flex-direction:column;align-items:center;width:min(100%,290px);text-align:center;gap:0}
.intro-emblem{position:relative;width:104px;height:104px;display:grid;place-items:center;margin-bottom:26px}
.intro-ring{position:absolute;inset:0;border:1px solid #8ebeff42;border-top:2px solid #b9dfff;border-right-color:#8ebeff8a;border-radius:32px;animation:introOrbit 2.4s linear infinite}
.intro-ring:after{content:"";position:absolute;inset:8px;border:1px solid #9ed1ff26;border-radius:26px}
.intro-logo{display:grid;place-items:center;width:78px;height:78px;border:1px solid #b3d9ff55;border-radius:24px;background:linear-gradient(145deg,#345f96,#172f50);box-shadow:0 12px 35px #06142688,inset 0 1px #ffffff38}
.intro-logo svg{width:46px;height:46px}
.intro-wordmark{font-size:30px;font-weight:850;letter-spacing:.23em;line-height:1.2;margin-left:.23em}
.intro-subtitle{font-size:13px;font-weight:500;letter-spacing:.02em;color:#a8c1df;margin:7px 0 32px}
.intro-track{height:4px;width:144px;border-radius:999px;background:#a2c6ec22;overflow:hidden}
.intro-track:after{content:"";display:block;width:45%;height:100%;border-radius:inherit;background:linear-gradient(90deg,#4c89e1,#b6e5ff);animation:introProgress 1.15s ease-in-out infinite}
.intro-status{font-size:12px;color:#c0d3eb;margin:16px 0 6px;min-height:17px}
.intro-skip{background:transparent;color:#a7c3e3;font-size:12px;padding:12px 16px;min-height:44px;border-radius:12px}
.intro-skip:active{background:#a3caff16}
#refreshBtn.loading{animation:none}
.refresh-glyph{display:inline-block}
#refreshBtn.loading .refresh-glyph{animation:spin .85s linear infinite}
@keyframes introOrbit{to{transform:rotate(360deg)}}
@keyframes introProgress{from{transform:translateX(-110%)}to{transform:translateX(325%)}}
@keyframes introAppear{from{opacity:0;transform:translateY(12px) scale(.96)}to{opacity:1;transform:none}}
@keyframes motionScreen{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes motionItem{from{opacity:.55;transform:translateY(5px)}to{opacity:1;transform:none}}
@keyframes motionBarX{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes motionBarY{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes motionTab{from{transform:scale(.88)}to{transform:scale(1)}}
@media(prefers-reduced-motion:no-preference){
 .intro-content{animation:introAppear .4s cubic-bezier(.2,.8,.2,1) both}
 body.intro-active .screen.active{animation:none!important}
 body:not(.intro-active) .screen.active{animation:motionScreen .23s cubic-bezier(.2,.8,.2,1) backwards!important}
 body:not(.intro-active) .screen.active .quick-card,body:not(.intro-active) .screen.active .stat,body:not(.intro-active) .screen.active .hero{animation:motionItem .24s cubic-bezier(.2,.8,.2,1) backwards!important}
 body:not(.intro-active) .screen.active .quick-card:nth-child(2n),body:not(.intro-active) .screen.active .stat:nth-child(2){animation-delay:.045s!important}
 body:not(.intro-active) .screen.active .quick-card:nth-child(n+5){animation-delay:.09s!important}
 body:not(.intro-active) .screen.active .item:nth-child(-n+5),body:not(.intro-active) .screen.active .lesson:nth-child(-n+5),body:not(.intro-active) .screen.active .mail-row:nth-child(-n+5),body:not(.intro-active) .screen.active .notice-row:nth-child(-n+5),body:not(.intro-active) .screen.active .bubble:last-child,body:not(.intro-active) .screen.active .panel:not([hidden]),body:not(.intro-active) .screen.active .schedule-day-card:nth-child(-n+5),body:not(.intro-active) .screen.active .empty,body:not(.intro-active) .screen.active .error{animation:motionItem .2s ease-out backwards!important}
 .tab.active .ico{animation:motionTab .2s ease-out}
 .screen.active #subjectStats [style*="width:"][style*="linear-gradient"],.screen.active #gradeDistribution [style*="width:"][style*="background:"]{transform-origin:left center;animation:motionBarX .52s cubic-bezier(.2,.8,.2,1) both}
 .screen.active #gradeTrend [style*="height:"][style*="linear-gradient"]{transform-origin:center bottom;animation:motionBarY .52s cubic-bezier(.2,.8,.2,1) both}
 .ed[open],#edHome:not([hidden]),#mailDetail:not([hidden]),#mailCompose:not([hidden]){animation:motionItem .22s ease-out backwards}
}
@media(prefers-reduced-motion:reduce){#launchIntro,#launchIntro *{animation:none!important;transition:none!important}.intro-track:after{width:100%;animation:none!important;opacity:.65}}
${HORIZON_CSS}
</style><noscript><style>#launchIntro{display:none!important}</style></noscript></head>
<body><div id="launchIntro" aria-label="Запуск ISTIS">
 <div class="intro-content">
  <div class="intro-emblem" aria-hidden="true"><div class="intro-ring"></div><div class="intro-logo"><svg viewBox="0 0 32 32" fill="none"><path d="M7 8.5 16 4l9 4.5v15L16 28l-9-4.5v-15Z" stroke="#b9d2ff" stroke-width="1.5"/><path d="M12 11h8M16 11v11M12 22h8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg></div></div>
  <div class="intro-wordmark">ISTIS</div><div class="intro-subtitle">Твой учебный помощник</div>
  <div class="intro-track" aria-hidden="true"></div><p class="intro-status" id="introStatus" role="status" aria-live="polite">Запускаем приложение…</p>
  <button class="intro-skip" id="introSkip" type="button">Продолжить</button>
 </div>
</div>
<main class="app">
<header class="top"><div class="brand"><div class="logo"><svg viewBox="0 0 32 32" fill="none"><path d="M7 8.5 16 4l9 4.5v15L16 28l-9-4.5v-15Z" stroke="#b9d2ff" stroke-width="1.5"/><path d="M12 11h8M16 11v11M12 22h8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg></div><div><div class="wordmark">ISTIS</div><div class="sub">Учебный помощник</div></div></div><div style="display:flex;align-items:center;gap:9px"><button class="refresh-btn" id="refreshBtn" aria-label="Обновить дневник"><span class="refresh-glyph" aria-hidden="true">↻</span></button><button type="button" class="avatar" id="avatar" data-go="profile" aria-label="Открыть профиль">I</button></div></header>
<section id="home" class="screen active"><p class="greeting" id="greeting">ТВОЁ УЧЕБНОЕ ПРОСТРАНСТВО</p><h1 class="heading" id="welcome">Добро пожаловать</h1>
<div class="hero"><div class="hero-label" id="heroLabel">БЛИЖАЙШАЯ ПАРА</div><div class="hero-main" id="nextTitle">Загружаем расписание</div><div class="hero-meta" id="nextMeta">Секунду, получаем данные дневника</div><div id="heroCountdown" class="hero-countdown" hidden><span class="countdown-dot" aria-hidden="true"></span><span id="countdownText"></span></div><div class="lesson-progress" id="lessonProgress" role="progressbar" aria-label="Время занятия по расписанию" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" hidden><span id="lessonProgressFill"></span></div><div class="hero-foot"><button type="button" class="pill" id="scheduleCount" data-go="schedule" aria-label="Открыть расписание">Расписание</button><button type="button" class="pill" id="taskCount" data-go="tasks" aria-label="Открыть задания">Задания</button><button type="button" class="pill" id="guestSchedule" data-go="schedule" hidden>Расписание</button><button type="button" class="pill" id="guestConnect" hidden>Подключить дневник</button></div></div>
<div class="day-overview" id="dayOverview" hidden>
 <div class="day-top"><div><div class="day-title">Мой день</div><div class="day-source" id="daySource">По расписанию</div></div><span class="day-clock" id="dayClock">— ЕКБ</span></div>
 <div class="day-summary"><div><strong id="todaySchedule">—</strong><span id="dayProgressText"></span></div><button type="button" class="day-task-action" id="dayTaskAction" aria-label="Задания на сегодня" hidden>Сегодня <strong id="dayTaskCount">—</strong><span>без оценки</span></button></div>
 <div class="day-progress" id="dayProgress" role="progressbar" aria-label="Пары, завершившиеся по расписанию" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" hidden><span id="dayProgressFill"></span></div>
 <div class="day-week-title">Ближайшие 7 дней</div><div id="dayWeek" class="day-week" aria-label="Дни расписания"></div><p class="day-legend">— нет подтверждённых данных</p>
</div>
<div class="section-head"><div class="section-title">Успеваемость</div><button class="section-link" data-go="grades">Все оценки →</button></div>
<div class="grid"><div class="stat"><div class="stat-label">Обычный средний</div><div class="stat-value" id="average">—</div><div class="stat-note">без весов и точек</div></div><div class="stat"><div class="stat-label">Точки</div><div class="stat-value" id="dots">—</div><div class="stat-note">в дневнике</div></div><div class="stat"><div class="stat-label">Пропуски</div><div class="stat-value" id="absences">—</div><div class="stat-note">записей</div></div></div>
<div class="section-head"><div class="section-title">Быстрый доступ</div></div>
<div class="quick">
<button type="button" class="quick-card" data-go="schedule"><span class="quick-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M7 2v4m10-4v4M3 9h18M7 13h3m4 0h3m-10 4h3m4 0h3"/></svg></span><span class="quick-copy"><span class="quick-title">Расписание</span><span class="quick-sub">Занятия и аудитории</span></span></button>
<button type="button" class="quick-card" data-go="grades"><span class="quick-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 19V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z"/><path d="m8 13 3-3 3 2 3-4M8 17h8"/></svg></span><span class="quick-copy"><span class="quick-title">Оценки</span><span class="quick-sub">История результатов</span></span></button>
<button type="button" class="quick-card" data-go="tasks"><span class="quick-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m8.5 13 2 2L15.5 10m-7 8h7"/></svg></span><span class="quick-copy"><span class="quick-title">Задания</span><span class="quick-sub">Список дел</span></span></button>
<button type="button" class="quick-card" data-go="ai"><span class="quick-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3Z"/><path d="M19 3v4m-2-2h4M5 18v4m-2-2h4"/></svg></span><span class="quick-copy"><span class="quick-title">ИИ-помощник</span><span class="quick-sub">Задать вопрос</span></span></button>
<button type="button" class="quick-card" data-go="mail"><span class="quick-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg></span><span class="quick-copy"><span class="quick-title">Почта</span><span class="quick-sub">Письма NetCity</span></span></button>
<button type="button" class="quick-card" data-go="calendar"><span class="quick-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M7 2v4m10-4v4M3 9h18"/><circle cx="12" cy="15" r="2.5"/></svg></span><span class="quick-copy"><span class="quick-title">Календарь</span><span class="quick-sub">Пары по датам</span></span></button>
<button type="button" class="quick-card" data-go="notifications"><span class="quick-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 8a6 6 0 0 0-12 0c0 5-2 6-2 8h16c0-2-2-3-2-8M10 19a2 2 0 0 0 4 0"/></svg></span><span class="quick-copy"><span class="quick-title">Уведомления</span><span class="quick-sub">Новые события</span></span></button>
<button type="button" class="quick-card" data-go="profile"><span class="quick-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20v-1.5a6.5 6.5 0 0 1 6.5-6.5h2a6.5 6.5 0 0 1 6.5 6.5V20"/></svg></span><span class="quick-copy"><span class="quick-title">Профиль</span><span class="quick-sub">Аккаунт и настройки</span></span></button>
</div>
<div class="section-head"><div class="section-title">Ближайшие занятия</div><button class="section-link" data-go="schedule">Все →</button></div><div class="panel" id="homeLessons"><div class="loader"></div></div>
<div class="section-head"><div class="section-title">Ближайшие задания</div><button class="section-link" data-go="tasks">Все →</button></div><div class="panel" id="homeTasks"><div class="empty">Загрузка заданий</div></div>
<div class="section-head"><div class="section-title">Баллы по предметам · NetCity</div></div><div class="panel"><div class="muted" style="margin-bottom:8px">Баллы из отчёта NetCity: просроченные обязательные точки учитываются по весу задания, согласно настройкам колледжа.</div><div id="subjectStats"><div class="empty">Статистика появится после загрузки отчёта</div></div></div>
<div class="section-head"><div class="section-title">Динамика оценок</div><span class="muted">по месяцам</span></div><div class="panel" id="gradeTrend"><div class="empty">Динамика появится после накопления оценок</div></div>
<div class="section-head"><div class="section-title">Распределение оценок</div><span class="muted">всего</span></div><div class="panel" id="gradeDistribution"><div class="empty">Распределение появится после загрузки оценок</div></div>
</section>
<section id="calendar" class="screen"><button class="back" data-go="home">← Главная</button><h1 class="heading">Календарь</h1><div class="panel"><div class="calendar-head"><button class="calendar-nav" id="calendarPrev">‹</button><div class="calendar-month" id="calendarMonth">—</div><button class="calendar-nav" id="calendarNext">›</button></div><div class="calendar-tools"><span class="muted" id="calendarSource">Расписание</span><button type="button" class="tool-btn" id="calendarToday">Сегодня</button></div><div class="calendar-grid" id="calendarGrid"></div><div class="calendar-legend"><span>Пары</span><span>Задания без оценки</span></div><div class="calendar-detail" id="calendarDetail"></div></div><div class="panel"><div class="row"><span class="row-title">Расписание</span><button class="section-link" data-go="schedule">Полный список →</button></div><div class="muted" style="margin-top:7px">Выбери день в календаре, чтобы посмотреть пары и задания.</div></div></section>
<section id="notifications" class="screen"><button class="back" data-go="home">← Главная</button><div class="row"><h1 class="heading" style="margin-bottom:10px">Уведомления</h1><button class="tool-btn" id="markNotificationsRead">Прочитать всё</button></div><div class="panel"><div class="row"><span class="row-title">История событий</span><span class="muted" id="notificationCount">Загрузка…</span></div><div id="notificationList"><div class="loader"></div></div></div></section>
<section id="schedule" class="screen schedule-screen">
<button class="back" data-go="home">← Главная</button>
<div class="schedule-heading"><div><div class="schedule-eyebrow">ТВОЙ УЧЕБНЫЙ ПЛАН</div><h1 class="heading">Расписание</h1></div><div class="schedule-heading-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M7 2v4m10-4v4M3 9h18M7 13h3m4 0h3m-10 4h3m4 0h3"/></svg></div></div>
<div class="schedule-group-card">
<div class="schedule-group-top"><span class="schedule-group-icon"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m2 9 10-5 10 5-10 5-10-5Zm4 2v5c3 3 9 3 12 0v-5m4-2v7"/></svg></span><div><div class="schedule-group-label">МОЯ ГРУППА</div><div class="schedule-group-caption" id="groupScheduleMeta">Официальное расписание колледжа</div></div></div>
<select id="groupScheduleSelect" class="mail-field schedule-group-select" aria-label="Выбрать учебную группу"><option value="">Загрузка списка групп…</option></select>
</div>
<div class="schedule-week-card">
<div class="schedule-week-top"><div><div class="schedule-eyebrow">НЕДЕЛЯ</div><div class="schedule-week-title" id="scheduleWeekLabel">Текущая неделя</div><div class="schedule-week-count" id="scheduleWeekCount">Загрузка…</div></div><div class="schedule-week-arrows"><button class="calendar-nav" id="schedulePrev" aria-label="Предыдущая неделя">‹</button><button class="calendar-nav" id="scheduleNext" aria-label="Следующая неделя">›</button></div></div>
<div class="schedule-week-divider"></div>
<div id="scheduleList"><div class="loader"></div></div>
</div>
<div class="schedule-source-note" id="scheduleSourceNote">Источник расписания</div>
</section>
<section id="grades" class="screen"><button class="back" data-go="home">← Главная</button><h1 class="heading">Оценки</h1><div class="panel"><div class="row"><span class="row-title">Последние оценки</span><span class="muted" id="gradeTotal"></span></div><div id="gradeList"><div class="loader"></div></div></div><div class="section-head"><div class="section-title">Точки</div></div><div class="panel" id="dotList"></div></section>
<section id="tasks" class="screen"><button class="back" data-go="home">← Главная</button><h1 class="heading">Задания</h1>
<div class="task-controls panel"><label class="task-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><input id="taskSearch" type="search" placeholder="Поиск по предмету или заданию" aria-label="Поиск по предмету или заданию" autocomplete="off"></label>
<div class="task-filters" aria-label="Фильтры заданий"><button type="button" data-task-filter="all" aria-pressed="true">Все</button><button type="button" data-task-filter="unmarked" aria-pressed="false">Без оценки</button><button type="button" data-task-filter="today" aria-pressed="false">Сегодня без оценки</button><button type="button" data-task-filter="week" aria-pressed="false">7 дней</button><button type="button" data-task-filter="past" aria-pressed="false">Срок прошёл</button><button type="button" data-task-filter="undated" aria-pressed="false">Без срока</button></div>
<div class="muted task-result" id="taskResult" role="status">Загрузка…</div></div><div class="panel task-list" id="taskList"><div class="loader"></div></div></section>
<section id="mail" class="screen"><button class="back" data-go="home">← Главная</button><div class="row"><h1 class="heading" style="margin-bottom:10px">Почта</h1><button class="refresh-btn" id="mailRefresh" aria-label="Обновить почту">↻</button></div><div class="panel"><div class="mail-folders"><button class="mail-folder active" data-folder="Inbox">Входящие</button><button class="mail-folder" data-folder="Sent" aria-label="Отправленные"><span class="folder-full">Отправленные</span><span class="folder-compact" aria-hidden="true">Отправл.</span></button><button class="mail-folder" data-folder="Draft">Черновики</button><button class="mail-folder" data-folder="Deleted">Удалённые</button></div><div id="mailList"><div class="loader"></div></div><div class="row"><button class="section-link" id="mailPrev">← Новее</button><span class="muted" id="mailPage">Страница 1</span><button class="section-link" id="mailNext">Старее →</button></div></div><div id="mailDetail" class="panel" hidden></div><div id="mailCompose" class="panel" hidden><div class="row"><div class="row-title">Новое письмо</div><button class="tool-btn" id="closeCompose">Закрыть</button></div><form id="mailForm" class="mail-form"><label class="muted">Группа получателей</label><select class="mail-field" id="mailGroup"><option value="4">Преподаватели</option><option value="1">Администрация</option><option value="2">Завучи</option><option value="3">Классные руководители</option><option value="7">Одногруппники</option></select><label class="muted">Получатель</label><select class="mail-field" id="mailRecipient"><option value="">Выбери получателя</option></select><label class="muted">Тема письма</label><input class="mail-field" id="mailSubject" maxlength="200" placeholder="Тема"><label class="muted">Текст сообщения</label><textarea class="mail-field textarea" id="mailBody" maxlength="12000" placeholder="Напиши сообщение…"></textarea><label class="file-pick">＋ Прикрепить фото или документ<input id="mailFiles" type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip"></label><div class="file-list" id="mailFileList">До 5 файлов, не более 5 МБ каждый</div><button class="mail-action" id="mailSend" type="submit">Отправить письмо</button></form></div><div class="mail-toolbar"><button class="mail-action" id="newMail">＋ Новое письмо</button></div></section><section id="ai" class="screen"><button class="back" data-go="home">← Главная</button><h1 class="heading">ИИ-помощник</h1><div class="panel"><div class="muted">ИИ-ПОМОЩНИК ISTIS</div><p style="font-size:14px;line-height:1.5;margin:9px 0 0;color:#dce7f7">Спроси об оценках, расписании, пропусках или любой учебной теме. ИИ учитывает сохранённые данные твоего дневника.</p><div class="mail-toolbar"><button class="mail-action secondary ai-prompt" data-prompt="Проанализируй мою успеваемость по предметам.">Анализ оценок</button><button class="mail-action secondary ai-prompt" data-prompt="Какие задания мне нужно выполнить в первую очередь?">Мои задания</button><button class="mail-action secondary ai-prompt" data-prompt="Составь план подготовки к учёбе на неделю по моему расписанию.">План на неделю</button></div></div><div class="panel"><div id="chatLog" class="chat-log"><div class="empty">Загружаем историю диалога…</div></div><form id="chatForm" class="chat-form"><textarea id="chatInput" class="chat-input" rows="1" maxlength="2500" placeholder="Напиши сообщение…"></textarea><button class="chat-send" id="chatSend" type="submit" aria-label="Отправить">↑</button></form><div class="chat-tools"><span class="chat-hint">Ответы ИИ могут содержать ошибки</span><button class="tool-btn" id="clearChat">Очистить диалог</button></div></div></section>
<section id="profile" class="screen"><button class="back" data-go="home">← Главная</button><h1 class="heading">Профиль</h1><div class="panel"><div class="row"><span class="muted">Аккаунт Telegram</span><strong class="profile-value" id="profileName">—</strong></div><div class="row" style="margin-top:15px"><span class="muted">ID аккаунта</span><strong class="profile-value" id="profileId">—</strong></div><div class="row" style="margin-top:15px"><span class="muted">Школа / организация</span><strong class="profile-value" id="profileSchool">—</strong></div><div class="row" style="margin-top:15px"><span class="muted">Мониторинг</span><strong class="profile-value" id="profileStatus" style="color:var(--green)">—</strong></div><div class="row" style="margin-top:15px"><span class="muted">Последняя проверка</span><strong class="profile-value" id="profileLastCheck">—</strong></div></div><div class="panel"><div class="row-title">Настройки уведомлений</div><div class="settings-list"><label class="setting-row">Новые оценки<input class="switch" type="checkbox" id="settingMarks" checked></label><label class="setting-row">Новые точки<input class="switch" type="checkbox" id="settingDots" checked></label><label class="setting-row">Пропуски<input class="switch" type="checkbox" id="settingAbsences" checked></label><label class="setting-row">Утренний обзор<input class="switch" type="checkbox" id="settingMorning" checked></label><label class="setting-row">Вечерний обзор<input class="switch" type="checkbox" id="settingEvening"></label><label class="setting-row">Напоминание о следующей паре<input class="switch" type="checkbox" id="settingNextLesson" checked></label><label class="setting-row">Изменения расписания группы<input class="switch" type="checkbox" id="settingGroup" checked></label><label class="setting-row">Тихие часы<input class="switch" type="checkbox" id="settingQuiet"></label></div><div class="row" style="margin-top:12px"><span class="muted">Начало тихих часов</span><input class="mail-field" style="width:115px" id="quietStart" type="time" value="22:00"></div><div class="row" style="margin-top:8px"><span class="muted">Окончание</span><input class="mail-field" style="width:115px" id="quietEnd" type="time" value="07:00"></div><button class="mail-action" style="width:100%;margin-top:14px" id="saveSettings">Сохранить настройки</button><div class="save-status" id="settingsStatus"></div></div><div class="panel"><div class="row-title">IstiS · Digital student service</div><p class="muted" style="line-height:1.5;margin:7px 0 0">Твой учебный кабинет в Telegram.</p></div></section>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
</main>
<nav class="tabs" aria-label="Основная навигация"><div class="tabbar">
<button type="button" class="tab active" data-tab="home" aria-label="Главная" aria-current="page"><span class="ico"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg></span><span class="tab-label">Главная</span></button>
<button type="button" class="tab" data-tab="calendar" aria-label="Календарь"><span class="ico"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M7 2v4m10-4v4M3 9h18"/><circle cx="12" cy="15" r="2.5"/></svg></span><span class="tab-label tab-label-full">Календарь</span><span class="tab-label tab-label-compact" aria-hidden="true">Даты</span></button>
<button type="button" class="tab" data-tab="grades" aria-label="Оценки"><span class="ico"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 19V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Z"/><path d="m8 13 3-3 3 2 3-4M8 17h8"/></svg></span><span class="tab-label">Оценки</span></button>
<button type="button" class="tab" data-tab="tasks" aria-label="Задания"><span class="ico"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m8.5 13 2 2L15.5 10m-7 8h7"/></svg></span><span class="tab-label">Задания</span></button>
<button type="button" class="tab" data-tab="mail" aria-label="Почта"><span class="ico"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg></span><span class="tab-label">Почта</span></button>
<button type="button" class="tab" data-tab="notifications" aria-label="Уведомления"><span class="ico"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 8a6 6 0 0 0-12 0c0 5-2 6-2 8h16c0-2-2-3-2-8M10 19a2 2 0 0 0 4 0"/></svg></span><span class="tab-label">События</span></button>
<button type="button" class="tab" data-tab="profile" aria-label="Профиль"><span class="ico"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20v-1.5a6.5 6.5 0 0 1 6.5-6.5h2a6.5 6.5 0 0 1 6.5 6.5V20"/></svg></span><span class="tab-label">Профиль</span></button>
</div></nav>
<script>
(()=>{
 const intro=document.getElementById("launchIntro"), status=document.getElementById("introStatus");
 const roots=[...document.querySelectorAll("main.app,nav.tabs")];
 const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const started=Date.now();let closed=false,finishTimer=0;
 document.body.classList.add("intro-active");roots.forEach(el=>el.inert=true);
 function close(){
  if(closed)return;closed=true;clearTimeout(watchdog);clearTimeout(finishTimer);
  document.body.classList.remove("intro-active");roots.forEach(el=>el.inert=false);
  intro.classList.add("is-leaving");intro.inert=true;
  if(reduce)intro.hidden=true;else setTimeout(()=>intro.hidden=true,300);
 }
 const watchdog=setTimeout(close,5000);
 document.getElementById("introSkip").addEventListener("click",close);
 window.addEventListener("istis-launch-stage",event=>{if(!closed)status.textContent=event.detail});
 window.addEventListener("istis-launch-finished",()=>{
  if(closed)return;finishTimer=setTimeout(close,reduce?0:Math.max(0,420-(Date.now()-started)));
 },{once:true});
})();
</script>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<script>
(function(){
const tg=window.Telegram&&window.Telegram.WebApp?window.Telegram.WebApp:null;
if(tg){tg.ready();tg.expand();try{tg.setHeaderColor("#0a1422");tg.setBackgroundColor("#0a1422")}catch(e){}}
const dayTools=(${createDayTools.toString()})();
const data={marks:[],dots:[],absences:[],assignments:[],schedule:[]};
let dashboardMode="none",groupScheduleError=false,groupLoadInFlight=null;
let lastDashboardDate="",weekSignature="",dailyListSignature="",taskFilter="all",taskQuery="";
let scheduleWeekIndex=0;
let groupScheduleDays=[];
let scheduleGroups=[];
let selectedScheduleGroup=null;
const viewLoadedAt={ai:0,mail:0,notifications:0,profile:0};
const VIEW_CACHE_MS={ai:60000,mail:60000,notifications:30000,profile:30000};
function viewNeedsRefresh(name){return Date.now()-(viewLoadedAt[name]||0)>VIEW_CACHE_MS[name]}
const $=id=>document.getElementById(id);
let toastTimer=null;
function showToast(message,type="info"){
 const el=$("toast");if(!el)return;
 el.textContent=String(message??"");el.className="toast "+(type==="success"?"success":type==="error"?"error":"info")+" show";
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),3200);
}

function dateLabel(value){if(!value)return "";const p=String(value).split("-");return p.length===3?p[2]+"."+p[1]+"."+p[0]:String(value)}
function localDateKey(value=new Date()){return dayTools.dateKey(value)}
function esc(value){return String(value==null?"":value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function go(name){document.querySelectorAll(".screen").forEach(x=>x.classList.toggle("active",x.id===name));document.querySelectorAll(".tab").forEach(x=>{const active=x.dataset.tab===name;x.classList.toggle("active",active);if(active)x.setAttribute("aria-current","page");else x.removeAttribute("aria-current")});window.scrollTo(0,0);if(name==="ai"&&viewNeedsRefresh("ai"))loadAIHistory();if(name==="mail"&&viewNeedsRefresh("mail"))loadMail();if(name==="calendar")renderCalendar();if(name==="home")renderDayOverview();if(name==="tasks")renderTasks();if(name==="notifications"&&viewNeedsRefresh("notifications"))loadNotifications();if(name==="profile"&&viewNeedsRefresh("profile"))loadSettings();if(tg&&tg.HapticFeedback)tg.HapticFeedback.selectionChanged()}
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.tab)));
function renderSchedule(){
const days=dayTools.normalizeSchedule(effectiveSchedule());
const weekMap=new Map();
days.forEach(day=>{const date=new Date(day.date+"T00:00:00Z");const monday=new Date(date);monday.setUTCDate(monday.getUTCDate()-((monday.getUTCDay()+6)%7));const key=monday.toISOString().slice(0,10);if(!weekMap.has(key))weekMap.set(key,[]);weekMap.get(key).push(day)});
const weeks=[...weekMap.entries()].sort((a,b)=>a[0].localeCompare(b[0]));
const list=$("scheduleList"),label=$("scheduleWeekLabel"),count=$("scheduleWeekCount"),prev=$("schedulePrev"),next=$("scheduleNext");
if(!weeks.length){label.textContent="Пока пусто";count.textContent="";list.innerHTML=selectedScheduleGroup?'<div class="schedule-empty"><div class="schedule-empty-icon">☁️</div><strong>Расписание пока не опубликовано</strong><span>Как только колледж опубликует расписание, оно появится здесь.</span></div>':'<div class="schedule-empty"><div class="schedule-empty-icon">🎒</div><strong>Сначала выбери свою группу</strong><span>Подберём расписание именно для тебя.</span></div>';prev.disabled=true;next.disabled=true;return}
const today=localDateKey();let current=weeks.findIndex(([start,items])=>items.some(day=>day.date===today));if(current<0)current=weeks.findIndex(([start])=>start>=today);if(current<0)current=0;
scheduleWeekIndex=Math.max(0,Math.min(weeks.length-1,scheduleWeekIndex));if(!renderSchedule.initialized){scheduleWeekIndex=current;renderSchedule.initialized=true}
const [weekStart,weekDays]=weeks[scheduleWeekIndex];const startDate=new Date(weekStart+"T00:00:00Z"),endDate=new Date(startDate);endDate.setUTCDate(endDate.getUTCDate()+6);
const fmt=d=>new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"long",timeZone:"UTC"}).format(d);label.textContent=fmt(startDate)+" — "+fmt(endDate);
const total=weekDays.reduce((sum,day)=>sum+(day.lessons||[]).length,0);const studyDays=weekDays.filter(day=>(day.lessons||[]).length>0).length;const allHoliday=weekDays.every(day=>day.status==="holiday");count.textContent=allHoliday?"❄️ Зимние каникулы":total+" "+(total===1?"пара":total>=2&&total<=4?"пары":"пар")+" · "+studyDays+" "+(studyDays===1?"учебный день":studyDays>=2&&studyDays<=4?"учебных дня":"учебных дней")+(weekDays.some(day=>day.status==="unknown"||day.status==="empty")?" · есть непроверенные дни":"");
prev.disabled=scheduleWeekIndex===0;next.disabled=scheduleWeekIndex===weeks.length-1;prev.style.opacity=prev.disabled?".35":"1";next.style.opacity=next.disabled?".35":"1";
const weekdays=["Воскресенье","Понедельник","Вторник","Среда","Четверг","Пятница","Суббота"];
const shortDays=["Вс","Пн","Вт","Ср","Чт","Пт","Сб"];
const truthyFlag=value=>value===true||value===1||/^(true|yes|1|да)$/i.test(String(value??"").trim());
const lessonDurationMinutes=lesson=>{const parse=value=>{const parts=String(value||"").split(":").map(Number);return parts.length===2&&parts.every(Number.isFinite)?parts[0]*60+parts[1]:NaN};const start=parse(lesson.startTime),end=parse(lesson.endTime);return Number.isFinite(start)&&Number.isFinite(end)&&end>start?end-start:null};
const statusForDay=(day,lessons)=>{
 const source=String(day.status||"").toLowerCase();
 if(source==="holiday")return {label:"❄️ Зимние каникулы",kind:"is-holiday"};
 if(source==="empty")return {label:"⚪ В дневнике нет пар",kind:"is-unknown"};
 if(source==="unknown")return {label:"⚪ Нет подтверждённых данных",kind:"is-unknown"};
 if(source==="cancelled")return {label:"🔴 Пары отменены",kind:"is-cancelled"};
 if(source==="shortened")return {label:"🟡 Сокращённые пары",kind:"is-short"};
 if(source==="free")return {label:"☕ Занятий нет",kind:"is-free"};
 if(source==="study")return {label:"🟢 Учимся",kind:"is-study"};
 const dayText=[day.note,day.comment,day.description,day.statusReason].filter(Boolean).join(" ");
 const lessonText=lessons.map(x=>[x.status,x.note,x.comment,x.subject].filter(Boolean).join(" ")).join(" ");
 const cancelled=truthyFlag(day.cancelled??day.isCancelled??day.lessonsCancelled??day.classesCancelled)||/пары\s+(отменены|не состоятся)|занятия\s+отменены|учебный день отменён/i.test(dayText);
 if(cancelled)return {label:"🔴 Пары отменены",kind:"is-cancelled"};
 const shortened=truthyFlag(day.shortened??day.isShortened??day.shortDay??day.reducedLessons)||lessons.some(x=>truthyFlag(x.shortened??x.isShortened??x.reduced))||/сокращ[её]нн(ые|ый)\s+(пары|занятия)|укороченн(ые|ый)\s+(пары|занятия)/i.test(dayText+" "+lessonText);
 if(shortened)return {label:"🟡 Сокращённые пары",kind:"is-short"};
 if(lessons.length)return {label:"🟢 Учимся",kind:"is-study"};
 if(day.hasOfficialGroupEntry===true)return {label:"☕ Занятий нет",kind:"is-free"};
 return {label:"⚪ Нет подтверждённых данных",kind:"is-unknown"};
};
list.innerHTML=weekDays.map(day=>{
const date=new Date(day.date+"T00:00:00Z"),lessons=(day.lessons||[]).slice().sort((a,b)=>String(a.startTime||"").localeCompare(String(b.startTime||"")));
const isToday=day.date===today,dayName=weekdays[date.getUTCDay()],dateNum=date.getUTCDate(),month=new Intl.DateTimeFormat("ru-RU",{month:"short",timeZone:"UTC"}).format(date).replace(".",""),status=statusForDay(day,lessons);
return '<article class="schedule-day-card'+(isToday?' is-today':'')+'"><div class="schedule-day-head"><div class="schedule-date-tile"><span>'+shortDays[date.getUTCDay()]+'</span><strong>'+dateNum+'</strong><small>'+month+'</small></div><div class="schedule-day-info"><strong>'+dayName+'</strong><span>'+dateLabel(day.date)+'</span></div><div class="schedule-day-total">'+lessons.length+' '+(lessons.length===1?'пара':lessons.length>=2&&lessons.length<=4?'пары':'пар')+'</div></div><div class="schedule-day-status '+status.kind+'">'+status.label+'</div>'+(isToday?'<div class="schedule-today-label"><span></span> СЕГОДНЯ</div>':'')+(lessons.length?'<div class="schedule-lessons">'+lessons.map((lesson,index)=>'<div class="schedule-lesson"><div class="schedule-lesson-time"><strong>'+esc(lesson.startTime||"—")+'</strong><span>'+(lesson.endTime?esc(lesson.endTime):"до конца")+'</span></div><div class="schedule-lesson-marker"><span></span></div><div class="schedule-lesson-main"><div class="schedule-lesson-title">'+esc(lesson.subject||"Занятие")+'</div><div class="schedule-lesson-meta"><span class="schedule-room">⌖ '+(lesson.room?'Ауд. '+esc(lesson.room):'Аудитория не указана')+'</span>'+(lesson.number?'<span class="schedule-lesson-number">'+esc(lesson.number)+' пара</span>':'')+(lessonDurationMinutes(lesson)!==null&&lessonDurationMinutes(lesson)<45?'<span class="schedule-lesson-short">Сокращённая</span>':'')+'</div></div></div>').join("")+'</div>':'<div class="schedule-no-lessons">'+(status.kind==='is-holiday'?'❄️ Учёба возобновится 11 января.':status.kind==='is-unknown'?'Расписание ещё не подтверждено. Это не означает, что пар нет.':status.kind==='is-cancelled'?'Занятия официально отменены.':status.kind==='is-free'?'☕ Свободный день. Можно выдохнуть!':'В расписании нет списка занятий.')+'</div>')+'</article>';
}).join("")||'<div class="schedule-empty">На эту неделю занятий нет</div>';
}

renderSchedule.initialized=false;
$("schedulePrev").addEventListener("click",()=>{scheduleWeekIndex=Math.max(0,scheduleWeekIndex-1);renderSchedule()});
$("scheduleNext").addEventListener("click",()=>{const weeks=new Set(dayTools.normalizeSchedule(effectiveSchedule()).map(day=>{const d=new Date(day.date+"T00:00:00Z");d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)}));scheduleWeekIndex=Math.min(scheduleWeekIndex+1,Math.max(0,weeks.size-1));renderSchedule()});
function render(){
const marks=data.marks||[],dots=data.dots||[],abs=data.absences||[];
const avg=marks.map(x=>Number(String(x.mark??"").trim().replace(",","."))).filter(x=>Number.isFinite(x)&&x>=1&&x<=5);$("average").textContent=data.analytics?.average!=null?data.analytics.average.toFixed(2).replace(".",","):avg.length?(avg.reduce((a,b)=>a+b,0)/avg.length).toFixed(2).replace(".",","):"—";
$("dots").textContent=data.analytics?.dotCount??dots.length;$("absences").textContent=abs.length;$("gradeTotal").textContent=marks.length+" записей";
const groups=Object.create(null);marks.forEach(x=>{const k=x.subject||"Без предмета";(groups[k]??={subject:k,count:0,dots:0,portalAverages:[]}).count++});dots.forEach(x=>{const k=x.subject||"Без предмета";(groups[k]??={subject:k,count:0,dots:0,portalAverages:[]}).dots++});
const subjects=data.analytics?.subjects||Object.values(groups);
$("subjectStats").innerHTML=subjects.length?subjects.map(x=>{
const values=x.portalAverages||[];
const scores=values.length?values.map(v=>'<div class="row" style="gap:8px;margin-top:5px"><span class="muted" style="overflow-wrap:anywhere">'+esc(v.label||"Балл из NetCity")+'</span><span class="row-title">'+v.value.toFixed(2).replace(".",",")+'</span></div><div style="height:5px;border-radius:8px;background:#253349;margin-top:6px;overflow:hidden"><div style="height:100%;width:'+Math.min(100,v.value/5*100)+'%;background:linear-gradient(90deg,#429e9c,#9beddf);border-radius:8px"></div></div>').join(""):'<div class="muted" style="margin-top:5px">Балл NetCity пока недоступен</div>';
return '<div style="padding:10px 0;border-bottom:1px solid #ffffff0d"><div class="subject" style="overflow-wrap:anywhere">'+esc(x.subject)+'</div>'+scores+'<div class="muted" style="margin-top:6px">'+x.count+' оценок · '+(x.dots??0)+' точек</div></div>';
}).join(""):'<div class="empty">Данных по предметам пока нет</div>';
const monthly={};
marks.forEach(x=>{
const value=Number(x.mark);if(!Number.isFinite(value)||value<1||value>5)return;
const raw=String(x.date||"");
let match=raw.match(/^(\d{4})-(\d{2})/);
if(!match){const d=raw.match(/^(\d{2})\.(\d{2})\.(\d{4})/);if(d)match=[null,d[3],d[2]]}
if(!match)return;
const key=match[1]+"-"+match[2];(monthly[key]??=[]).push(value);
});
const trend=data.analytics?.monthly?.map(x=>[x.month,{length:x.count,average:x.average}])||Object.entries(monthly).sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);
$("gradeTrend").innerHTML=trend.length?'<div style="display:grid;grid-template-columns:repeat('+trend.length+',minmax(0,1fr));gap:9px;align-items:end;min-height:112px">'+trend.map(([month,values])=>{
const value=values.average??values.reduce((a,b)=>a+b,0)/values.length;
const label=new Intl.DateTimeFormat("ru-RU",{month:"short"}).format(new Date(Number(month.slice(0,4)),Number(month.slice(5,7))-1,1));
return '<div style="text-align:center;min-width:0"><div class="row-title" style="font-size:12px;margin-bottom:7px">'+value.toFixed(2).replace(".",",")+'</div><div style="height:66px;display:flex;align-items:end;background:#253349;border-radius:9px;overflow:hidden"><div style="width:100%;height:'+Math.max(4,Math.min(100,value/5*100))+'%;background:linear-gradient(180deg,#9beddf,#389c9d);border-radius:8px 8px 0 0"></div></div><div class="muted" style="margin-top:7px;text-transform:capitalize">'+label+'</div><div class="muted">'+values.length+' шт.</div></div>'
}).join("")+'</div><div class="muted" style="margin-top:12px">Обычный средний без весов и точек · последние '+trend.length+' месяцев с оценками</div>':'<div class="empty">Пока недостаточно датированных оценок для графика</div>';

const gradeCounts={2:0,3:0,4:0,5:0};
marks.forEach(x=>{const value=Number(x.mark);if(Number.isInteger(value)&&Object.prototype.hasOwnProperty.call(gradeCounts,value))gradeCounts[value]++});
if(data.analytics?.distribution)for(const g of [2,3,4,5])gradeCounts[g]=data.analytics.distribution[g]||0;
const gradeCountTotal=Object.values(gradeCounts).reduce((a,b)=>a+b,0);
$("gradeDistribution").innerHTML=gradeCountTotal?'<div style="display:flex;height:13px;border-radius:9px;overflow:hidden;background:#253349;margin-bottom:15px">'+[2,3,4,5].map(g=>'<div style="width:'+(gradeCounts[g]/gradeCountTotal*100)+'%;background:'+({2:"#d66d7c",3:"#d6a35d",4:"#6598dc",5:"#65c99b"}[g])+'"></div>').join("")+'</div>'+[5,4,3,2].map(g=>'<div style="display:flex;align-items:center;gap:10px;padding:7px 0"><span style="width:22px;font-size:13px;font-weight:800;color:'+({2:"#ff9daa",3:"#e5bd75",4:"#8bbaff",5:"#79ddb0"}[g])+'">'+g+'</span><div style="height:7px;flex:1;background:#253349;border-radius:8px;overflow:hidden"><div style="height:100%;width:'+(gradeCounts[g]/gradeCountTotal*100)+'%;background:'+({2:"#d66d7c",3:"#d6a35d",4:"#6598dc",5:"#65c99b"}[g])+';border-radius:8px"></div></div><span class="muted" style="width:74px;text-align:right">'+gradeCounts[g]+' · '+Math.round(gradeCounts[g]/gradeCountTotal*100)+'%</span></div>').join("")+'<div class="muted" style="margin-top:9px">Учтено оценок: '+gradeCountTotal+' · без учёта точек и других отметок</div>':'<div class="empty">Пока нет обычных оценок от 2 до 5</div>';
renderDayOverview();
if(!groupScheduleError||selectedScheduleGroup||effectiveSchedule().length)renderSchedule();
$("gradeList").innerHTML=marks.slice().reverse().slice(0,40).map(x=>'<div class="item"><div class="grade '+(Number(x.mark)<=2?"low":"")+'">'+esc(x.mark??"—")+'</div><div class="item-main"><div class="item-subject">'+esc(x.subject||"Предмет")+'</div><div class="item-date">'+esc(dateLabel(x.date))+'</div></div></div>').join("")||'<div class="empty">Оценок пока нет</div>';
$("dotList").innerHTML=dots.slice().reverse().slice(0,25).map(x=>'<div class="item"><div class="grade">'+esc(x.value??"•")+'</div><div class="item-main"><div class="item-subject">'+esc(x.subject||x.title||"Точка")+'</div><div class="item-date">'+esc(dateLabel(x.date))+'</div></div></div>').join("")||'<div class="empty">Точек пока нет</div>';
renderTasks();renderCalendar();renderNotifications();
}
function effectiveSchedule(){
 if(selectedScheduleGroup)return groupScheduleDays;
 if(dashboardMode==="guest")return [];
 const hero=document.querySelector("#home .hero"),source=data.schedule||[];
 return dayTools.applyHoliday(source,hero?.dataset.holidayStart,hero?.dataset.holidayEnd);
}
function personalTasks(){return dashboardMode==="member"?data.assignments||[]:[]}
function scheduleSourceLabel(){
 if(selectedScheduleGroup)return (groupScheduleError?"Последние данные · ":"")+"МпК-"+selectedScheduleGroup.code+" · колледж";
 return (groupScheduleError?"Расписание группы недоступно · ":"")+(dashboardMode==="guest"?"Выбери группу":"NetCity");
}
function setText(id,value){const el=$(id);if(el&&el.textContent!==String(value))el.textContent=String(value)}
function setProgress(id,fill,percent,visible){
 const el=$(id);el.hidden=!visible;if(!visible)return;
 const n=Math.max(0,Math.min(100,Number(percent)||0));el.setAttribute("aria-valuenow",String(Math.round(n)));$(fill).style.width=n+"%";
}
function taskDueText(task){
 if(task.dueStatus==="today")return "Сегодня";
 if(task.dueStatus==="tomorrow")return "Завтра";
 if(task.dueStatus==="past")return "Срок был "+dateLabel(task.due);
 return task.due?"До "+dateLabel(task.due):"Без срока";
}
function renderDayOverview(){
 if(dashboardMode==="none")return;
 const now=Date.now(),model=dayTools.overview(effectiveSchedule(),personalTasks(),now),today=model.today;
 const guest=dashboardMode==="guest",hasGroup=Boolean(selectedScheduleGroup);
 const hero=document.querySelector("#home .hero"),seasonal=hero?.dataset.resume&&hero?.dataset.holidayEnd&&today>=hero.dataset.holidayStart&&today<=hero.dataset.holidayEnd&&!hasGroup;
 setText("greeting",new Intl.DateTimeFormat("ru-RU",{weekday:"long",day:"numeric",month:"long",timeZone:"Asia/Yekaterinburg"}).format(now).toUpperCase());
 setText("welcome",guest&&!hasGroup?"Добро пожаловать":"Твой учебный день");
 $("dayOverview").hidden=guest&&!hasGroup;
 if(guest&&!hasGroup){setText("heroLabel","РАСПИСАНИЕ БЕЗ ВХОДА");setText("nextTitle","Выбери группу");setText("nextMeta","Для просмотра расписания подключать NetCity не нужно.");$("heroCountdown").hidden=true;setProgress("lessonProgress","lessonProgressFill",0,false);lastDashboardDate=today;return}
 const next=model.next;
 setText("heroLabel",model.active?"СЕЙЧАС · ИДЁТ ПАРА":next?"БЛИЖАЙШАЯ ПАРА":"СЕГОДНЯ");
 if(next){
  setText("nextTitle",next.subject||"Занятие");
  setText("nextMeta",(next.date===today?"Сегодня":dateLabel(next.date))+" · "+next.startTime+(next.endTime&&next.end!==null?"–"+next.endTime:"")+" · ауд. "+(next.room||"—"));
  setText("countdownText",(model.active?"До конца пары: ":"До начала: ")+model.countdown);$("heroCountdown").hidden=false;
 }else{
  const status=seasonal?"holiday":model.day.status;
  const allEnded=model.day.lessons.length>0&&model.ended===model.day.lessons.length;
  const titles={holiday:seasonal?"Зимние каникулы":"Каникулы",cancelled:"Пары отменены",free:"Сегодня занятий нет",empty:"В дневнике нет пар",unknown:"Расписание не подтверждено"};
  setText("nextTitle",allEnded?"Учебный день завершён":titles[status]||"Время ближайшей пары не указано");
  setText("nextMeta",seasonal?"Возвращаемся к учёбе "+hero.dataset.resume:allEnded?"Все сегодняшние пары закончились по расписанию.":status==="unknown"?"Проверь официальный источник или обнови расписание.":status==="empty"?"В сохранённой копии дневника пары отсутствуют.":status==="holiday"?"По официальному расписанию.":status==="cancelled"||status==="free"?"По расписанию выбранной группы.":"Открой расписание, чтобы проверить занятия.");
  $("heroCountdown").hidden=true;
 }
 setProgress("lessonProgress","lessonProgressFill",model.activeProgress,Boolean(model.active));
 setText("scheduleCount","Пар: "+model.lessonsTotal);setText("taskCount","Заданий: "+model.tasks.length);
 setText("daySource",scheduleSourceLabel());setText("scheduleSourceNote",scheduleSourceLabel());
 setText("dayClock",new Intl.DateTimeFormat("ru-RU",{hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"Asia/Yekaterinburg"}).format(now)+" ЕКБ");
 setText("todaySchedule",seasonal&&!model.day.lessons.length?"Каникулы":dayTools.statusLabel(model.day));
 const total=model.day.lessons.length;
 setText("dayProgressText",total?"По времени: завершено "+model.ended+" из "+total+(model.knownTimes<total?" · есть пары без времени":""):model.day.status==="unknown"&&!seasonal?"Не означает, что пар нет":"");
 setProgress("dayProgress","dayProgressFill",total?100*model.ended/total:0,total>0&&model.knownTimes>0);
 $("dayTaskAction").hidden=guest;setText("dayTaskCount",model.unmarkedToday);
 const shortStatus={holiday:"кан.",cancelled:"отм.",free:"нет",empty:"—",unknown:"—"};
 const sig=JSON.stringify(model.week.map(d=>[d.date,d.status,d.lessons.length]));
 if(sig!==weekSignature){
  weekSignature=sig;
  $("dayWeek").innerHTML=model.week.map(d=>{
   const dt=new Date(d.date+"T00:00:00Z"),weekday=new Intl.DateTimeFormat("ru-RU",{weekday:"short",timeZone:"UTC"}).format(dt),label=new Intl.DateTimeFormat("ru-RU",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"}).format(dt)+" · "+dayTools.statusLabel(d);
   return '<button type="button" class="day-cell '+(d.date===today?'is-today ':'')+'day-'+esc(d.status)+'" data-day="'+esc(d.date)+'" aria-label="'+esc(label)+'"><span>'+esc(weekday)+'</span><strong>'+dt.getUTCDate()+'</strong><small>'+(d.lessons.length?d.lessons.length:shortStatus[d.status]||"—")+'</small></button>';
  }).join("");
  $("dayWeek").querySelectorAll("[data-day]").forEach(button=>button.onclick=()=>openCalendarDate(button.dataset.day));
 }
 const listSignature=JSON.stringify([model.upcoming,model.upcomingTasks,guest,groupScheduleError]);
 if(listSignature!==dailyListSignature){
  dailyListSignature=listSignature;
  $("homeLessons").innerHTML=model.upcoming.map(x=>'<div class="lesson"><div class="row"><span class="time">'+esc(dateLabel(x.date))+' · '+esc(x.startTime||"Время не указано")+'</span><span class="muted">ауд. '+esc(x.room||"—")+'</span></div><div class="subject">'+esc(x.subject||"Занятие")+'</div></div>').join("")||'<div class="empty">Нет подтверждённых ближайших занятий</div>';
  $("homeTasks").innerHTML=model.upcomingTasks.map(x=>'<div class="item"><div class="notice-icon">✓</div><div class="item-main"><div class="item-subject">'+esc(x.title||"Задание")+'</div><div class="item-date">'+esc(x.subject||"Предмет")+' · '+esc(taskDueText(x))+' · без оценки</div></div></div>').join("")||'<div class="empty">Нет ближайших заданий без оценки</div>';
 }
 lastDashboardDate=today;
}
function renderTasks(){
 if(dashboardMode==="none")return;
 if(dashboardMode==="guest"){$("taskList").innerHTML='<div class="empty">Подключи дневник, чтобы увидеть свои задания.</div>';setText("taskResult","Дневник не подключён");return}
 const now=Date.now(),all=dayTools.taskList(personalTasks(),now),filtered=dayTools.filterTasks(all,taskFilter,taskQuery,now);
 setText("taskResult","Показано "+filtered.length+" из "+all.length);
 document.querySelectorAll("[data-task-filter]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.taskFilter===taskFilter)));
 $("taskList").innerHTML=filtered.map(x=>{
  const title='<div class="task-main"><div class="task-title">'+esc(x.title||"Задание")+'</div><div class="task-subject">'+esc(x.subject||"Предмет")+'</div><div class="task-tags"><span class="task-due due-'+esc(x.dueStatus)+'">'+esc(taskDueText(x))+'</span><span class="task-mark">'+(x.hasMark?'Отметка: '+esc(x.mark):'Без оценки')+'</span></div></div>';
  const files=(Array.isArray(x.attachments)?x.attachments:[]).filter(f=>typeof f==="string"&&f.trim());
  const detail=(x.description?'<div class="task-description">'+esc(x.description)+'</div>':'')+(x.teacher?'<div class="muted">Преподаватель: '+esc(x.teacher)+'</div>':'')+(files.length?'<div class="muted">Вложения в NetCity: '+files.map(esc).join(", ")+'</div>':'');
  return detail?'<details class="task-entry"><summary>'+title+'<span class="task-chevron" aria-hidden="true">›</span></summary><div class="task-detail">'+detail+'</div></details>':'<div class="task-entry task-static">'+title+'</div>';
 }).join("")||'<div class="empty">'+(all.length?'Нет заданий по выбранному фильтру.':'Нет сохранённых заданий.')+'</div>';
}
document.querySelectorAll("[data-task-filter]").forEach(btn=>btn.onclick=()=>{taskFilter=btn.dataset.taskFilter;renderTasks()});
$("taskSearch").addEventListener("input",event=>{taskQuery=event.target.value;renderTasks()});
$("dayTaskAction").onclick=()=>{taskFilter="today";taskQuery="";$("taskSearch").value="";go("tasks")};
function updateLiveDay(){
 if(document.hidden||dashboardMode==="none")return;
 const today=localDateKey(),changed=today!==lastDashboardDate;
 if(changed||document.querySelector("#home.active"))renderDayOverview();
 if(changed){renderTasks();renderCalendar()}
}
setInterval(updateLiveDay,15000);
document.addEventListener("visibilitychange",updateLiveDay);
let mailFolder="Inbox",mailPage=1,mailBusy=false,mailRecipients=[],mailCurrentId=null,mailSelectedFiles=[],mailActivity=[];
let notificationEvents=[],notificationsBusy=false,quietUtcOffset=5;
let selectedCalendarDate=localDateKey();
let calendarCursor=new Date(selectedCalendarDate.slice(0,7)+"-01T00:00:00Z");
function openCalendarDate(date){
 if(!dayTools.validDate(date))return;
 selectedCalendarDate=date;calendarCursor=new Date(date.slice(0,7)+"-01T00:00:00Z");go("calendar");
}
function renderCalendar(){
 const y=calendarCursor.getUTCFullYear(),m=calendarCursor.getUTCMonth(),first=new Date(Date.UTC(y,m,1)),offset=(first.getUTCDay()+6)%7,daysInMonth=new Date(Date.UTC(y,m+1,0)).getUTCDate(),today=localDateKey();
 setText("calendarMonth",new Intl.DateTimeFormat("ru-RU",{month:"long",year:"numeric",timeZone:"UTC"}).format(first));setText("calendarSource",scheduleSourceLabel());
 const weekdays=["Пн","Вт","Ср","Чт","Пт","Сб","Вс"];let html=weekdays.map(x=>'<div class="calendar-weekday">'+x+'</div>').join("");
 const days=dayTools.normalizeSchedule(effectiveSchedule()),tasks=dayTools.taskList(personalTasks());
 const lessonDates=new Set(days.filter(d=>d.lessons.length).map(d=>d.date)),taskDates=new Set(tasks.filter(t=>t.due&&!t.hasMark).map(t=>t.due));
 for(let i=0;i<Math.ceil((offset+daysInMonth)/7)*7;i++){
  const day=i-offset+1;if(day<1||day>daysInMonth){html+='<div class="calendar-day muted-day"></div>';continue}
  const date=y+"-"+String(m+1).padStart(2,"0")+"-"+String(day).padStart(2,"0"),lessons=lessonDates.has(date),task=taskDates.has(date),selected=date===selectedCalendarDate;
  html+='<button type="button" class="calendar-day '+(date===today?"today ":"")+(selected?"selected ":"")+(lessons?"has-event ":"")+(task?"has-task":"")+'" data-date="'+date+'" aria-pressed="'+selected+'" aria-label="'+esc(dateLabel(date)+(lessons?' · занятия':'')+(task?' · задания без оценки':''))+'">'+day+'</button>';
 }
 $("calendarGrid").innerHTML=html;$("calendarGrid").querySelectorAll("[data-date]").forEach(b=>b.onclick=()=>{selectedCalendarDate=b.dataset.date;renderCalendar()});
 const day=dayTools.dayFor(days,selectedCalendarDate),dayTasks=tasks.filter(x=>x.due===selectedCalendarDate);
 const lessons=day.lessons.map(x=>'<div class="lesson"><div class="row"><span class="time">'+esc(x.startTime||"Время не указано")+(x.endTime?'–'+esc(x.endTime):'')+'</span><span class="muted">ауд. '+esc(x.room||"—")+'</span></div><div class="subject">'+esc(x.subject||"Занятие")+'</div></div>').join("");
 const taskHtml=dayTasks.map(x=>'<div class="notice-row"><div class="notice-icon">✓</div><div class="notice-copy"><div class="notice-title">'+esc(x.title||"Задание")+'</div><div class="notice-meta">'+esc(x.subject||"Домашнее задание")+(x.hasMark?' · Отметка: '+esc(x.mark):' · без оценки')+'</div></div></div>').join("");
 $("calendarDetail").innerHTML='<div class="calendar-detail-head"><div class="row-title">'+esc(dateLabel(selectedCalendarDate))+'</div><span class="calendar-status status-'+esc(day.status)+'">'+esc(dayTools.statusLabel(day))+'</span></div>'+(lessons||'<div class="empty">'+(day.status==="unknown"?'Расписание на эту дату не подтверждено. Это не означает, что занятий нет.':esc(dayTools.statusLabel(day)))+'</div>')+(taskHtml?'<div class="calendar-tasks-title">Задания на эту дату</div>'+taskHtml:'');
}
function shiftCalendar(amount){
 calendarCursor.setUTCMonth(calendarCursor.getUTCMonth()+amount);const month=calendarCursor.toISOString().slice(0,7),today=localDateKey();selectedCalendarDate=today.startsWith(month)?today:month+"-01";renderCalendar();
}
$("calendarPrev").onclick=()=>shiftCalendar(-1);$("calendarNext").onclick=()=>shiftCalendar(1);$("calendarToday").onclick=()=>openCalendarDate(localDateKey());
async function notificationsRequest(action="list"){
const response=await fetch("/api/miniapp/notifications",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData:tg?.initData||"",action})});
const result=await response.json();if(!response.ok||!result.ok)throw new Error(result.error||"Не удалось загрузить уведомления");return result;
}
async function loadNotifications(){
if(notificationsBusy||!tg?.initData)return;
notificationsBusy=true;$("notificationList").innerHTML='<div class="loader"></div>';$("notificationCount").textContent="Загрузка…";
try{const result=await notificationsRequest("list");notificationEvents=Array.isArray(result.notifications)?result.notifications:[];viewLoadedAt.notifications=Date.now();renderNotifications()}
catch(e){$("notificationCount").textContent="Ошибка";$("notificationList").innerHTML='<div class="error">'+esc(e.message)+'</div>'}
finally{notificationsBusy=false}
}
function renderNotifications(){
const items=notificationEvents.slice().sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));
const unread=items.filter(x=>!x.readAt).length;
$("notificationCount").textContent=unread?unread+" непрочитанных":items.length?"Все прочитаны":"Пока нет событий";
$("markNotificationsRead").disabled=!unread;$("markNotificationsRead").style.opacity=unread?"1":".45";
$("notificationList").innerHTML=items.length?items.map(x=>'<div class="notice-row"><div class="notice-icon">'+esc(x.icon||"•")+'</div><div class="notice-copy"><div class="notice-title">'+esc(x.title||"Новое событие")+'</div><div class="notice-meta">'+esc(x.detail||"")+' · '+esc(dateLabel(x.date||""))+'</div></div>'+(x.readAt?'':'<span class="notice-new"></span>')+'</div>').join(""):'<div class="empty">Новые события появятся здесь после обновления дневника</div>';
}
$("markNotificationsRead").onclick=async()=>{
const button=$("markNotificationsRead");button.disabled=true;button.textContent="Сохраняем…";
try{await notificationsRequest("read-all");notificationEvents=notificationEvents.map(item=>({...item,readAt:item.readAt||Date.now()}));renderNotifications()}
catch(e){$("notificationCount").textContent=e.message}
finally{button.textContent="Прочитать всё";button.disabled=!notificationEvents.some(item=>!item.readAt)}
};
async function settingsRequest(action,preferences){
const response=await fetch("/api/miniapp/settings",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData:tg.initData,action,preferences})});
const result=await response.json();if(!response.ok||!result.ok)throw new Error(result.error||"Не удалось выполнить запрос");return result;
}
async function loadSettings(){
if(!tg?.initData)return;
try{const result=await settingsRequest("get"),p=result.preferences||{};quietUtcOffset=Math.max(-12,Math.min(14,Number(p.quietHours?.utcOffset??5)));viewLoadedAt.profile=Date.now();$("settingMarks").checked=p.notifications?.mark!==false;$("settingDots").checked=p.notifications?.dot!==false;$("settingAbsences").checked=p.notifications?.absence!==false;$("settingMorning").checked=p.extras?.morningSummary!==false;$("settingEvening").checked=Boolean(p.extras?.eveningSummary);$("settingGroup").checked=p.extras?.groupChanges!==false;$("settingNextLesson").checked=p.extras?.nextLesson!==false;$("settingQuiet").checked=Boolean(p.quietHours?.enabled);$("quietStart").value=p.quietHours?.start||"22:00";$("quietEnd").value=p.quietHours?.end||"07:00"}catch(e){$("settingsStatus").textContent=e.message}
}
$("saveSettings").onclick=async()=>{
const b=$("saveSettings");b.disabled=true;b.textContent="Сохраняем…";$("settingsStatus").textContent="";
try{await settingsRequest("save",{notifications:{mark:$("settingMarks").checked,dot:$("settingDots").checked,absence:$("settingAbsences").checked},quietHours:{enabled:$("settingQuiet").checked,start:$("quietStart").value,end:$("quietEnd").value,utcOffset:quietUtcOffset},extras:{morningSummary:$("settingMorning").checked,eveningSummary:$("settingEvening").checked,groupChanges:$("settingGroup").checked,nextLesson:$("settingNextLesson").checked}});viewLoadedAt.profile=Date.now();$("settingsStatus").textContent="Настройки сохранены"}
catch(e){$("settingsStatus").textContent=e.message}
finally{b.disabled=false;b.textContent="Сохранить настройки"}
};
const folderNames={Inbox:"Входящие",Sent:"Отправленные",Draft:"Черновики",Deleted:"Удалённые"};
async function mailRequest(payload,raw=false){
const response=await fetch("/api/miniapp/mail",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({initData:tg.initData,...payload})});
if(raw){if(!response.ok){let e={};try{e=await response.json()}catch{}throw new Error(e.error||"Не удалось скачать вложение")}return response.blob()}
const result=await response.json();if(!response.ok||!result.ok)throw new Error(result.error||"Ошибка почты");return result;
}
function mailError(message){$("mailList").innerHTML='<div class="error">'+esc(message)+'</div>'}
async function loadMail(){
if(!tg||!tg.initData)return;
if(mailBusy)return;mailBusy=true;$("mailList").innerHTML='<div class="loader"></div>';
document.querySelectorAll("[data-folder]").forEach(b=>b.classList.toggle("active",b.dataset.folder===mailFolder));
try{
const result=await mailRequest({action:"list",folder:mailFolder,page:mailPage});
viewLoadedAt.mail=Date.now();const rows=result.rows||[],total=Number(result.totalItems||0),pages=Math.max(1,Math.ceil(total/15));
$("mailPage").textContent="Страница "+mailPage+" из "+pages;
$("mailPrev").disabled=mailPage<=1;$("mailNext").disabled=mailPage>=pages;
$("mailList").innerHTML=rows.length?rows.map(row=>{
const id=row.id??row.messageId,unread=(result.unreadIds||[]).includes(String(id));
return '<button class="mail-row" data-message="'+esc(id)+'"><span class="mail-dot" style="'+(unread?"":"opacity:.15")+'"></span><span style="min-width:0;flex:1"><span class="mail-row-title">'+esc(row.subject||"Без темы")+'</span><span class="mail-row-meta">'+esc(row.author||row.toNames||"Без имени")+' · '+esc(String(row.sent||"").replace("T"," ").slice(0,16))+'</span></span><span class="muted">›</span></button>'
}).join(""):'<div class="empty">В этой папке пока нет писем.</div>';
$("mailList").querySelectorAll("[data-message]").forEach(b=>b.addEventListener("click",()=>openMail(b.dataset.message)));
}catch(e){mailError(e.message)}finally{mailBusy=false}
}
async function openMail(id){
mailCurrentId=id;$("mailDetail").hidden=false;$("mailDetail").innerHTML='<div class="loader"></div>'; $("mailCompose").hidden=true;
try{
const result=await mailRequest({action:"open",messageId:id}),m=result.message||{};
$("mailDetail").innerHTML='<div class="row"><div class="row-title">Письмо</div><button class="tool-btn" id="closeMailDetail">Закрыть</button></div><h3 style="font-size:17px;line-height:1.35;margin:14px 0">'+esc(m.subject)+'</h3><div class="muted">От: '+esc(m.author)+'<br>Кому: '+esc(m.toNames)+'<br>'+esc(String(m.sent||"").replace("T"," ").slice(0,16))+'</div><div class="mail-text">'+esc(m.text||"Текст письма пуст.")+'</div><div id="mailAttachments"></div><div class="mail-toolbar"><button class="mail-action" id="replyMail">↩ Ответить</button><button class="mail-action secondary" id="backMail">← К списку</button></div>';
$("closeMailDetail").onclick=()=>{$("mailDetail").hidden=true};
$("backMail").onclick=()=>{$("mailDetail").hidden=true};
const at=$("mailAttachments");(m.attachments||[]).forEach(file=>{
const row=document.createElement("div");row.className="mail-attachment";
const label=document.createElement("span");label.textContent="📎 "+file.name+(file.size?" · "+Math.round(file.size/1024)+" КБ":"");
const actions=document.createElement("div");actions.className="mail-toolbar";actions.style.margin="0";
const open=document.createElement("button");open.className="mail-action";open.textContent="В Telegram";open.onclick=()=>transferMailAttachment(m.id,file.index,file.name,open,"chat");
const download=document.createElement("button");download.className="mail-action secondary";download.textContent="Скачать";download.onclick=()=>transferMailAttachment(m.id,file.index,file.name,download,"download");
actions.append(open,download);row.append(label,actions);at.appendChild(row);
});
$("replyMail").onclick=()=>prepareReply(id);
}catch(e){$("mailDetail").innerHTML='<div class="error">'+esc(e.message)+'</div>'}
}
async function transferMailAttachment(messageId,index,name,button,mode){
const original=button.textContent;button.disabled=true;button.textContent="Загрузка…";
try{
if(mode==="chat"){
await mailRequest({action:"attachment-send",messageId,index});showToast("Файл отправлен в личный чат с ботом.","success");
button.textContent="Отправлено";return;
}
const result=await mailRequest({action:"attachment-ticket",messageId,index,name});
if(typeof tg?.downloadFile==="function"&&tg.isVersionAtLeast?.("8.0")){
try{tg.downloadFile({url:result.url,file_name:result.filename},accepted=>{if(accepted)showToast("Загрузка запущена.","success");else showToast("Загрузка отменена. Можно получить файл в Telegram.","error")});button.textContent=original;return}catch(e){/* older client: show a normal HTTPS link instead */}
}
const link=document.createElement("a");link.href=result.url;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Открыть ссылку на файл (3 мин.)";link.className="mail-action secondary";link.style.display="block";link.style.marginTop="8px";
const card=button.closest(".mail-attachment");card.querySelector("a")?.remove();card.appendChild(link);button.textContent=original;showToast("Нажми ссылку или выбери «В Telegram».","success");
}catch(e){button.textContent="Повторить";showToast(e.message,"error")}finally{button.disabled=false}
}
async function loadRecipients(){
$("mailRecipient").innerHTML='<option value="">Загружаем список…</option>';
try{const result=await mailRequest({action:"recipients",group:Number($("mailGroup").value)});mailRecipients=result.recipients||[];$("mailRecipient").innerHTML='<option value="">Выбери получателя</option>'+mailRecipients.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("");}
catch(e){$("mailRecipient").innerHTML='<option value="">Не удалось загрузить список</option>';showToast(e.message,"error")}
}
function showComposer(loadDefaultRecipients=true){ $("mailDetail").hidden=true;$("mailCompose").hidden=false;$("mailSubject").value="";$("mailBody").value="";mailSelectedFiles=[];$("mailFiles").value="";renderMailFiles();$("mailCompose").scrollIntoView({behavior:"smooth",block:"start"});if(loadDefaultRecipients)loadRecipients();}
function renderMailFiles(){$("mailFileList").textContent=mailSelectedFiles.length?mailSelectedFiles.map(f=>f.name+" · "+(f.size/1024).toFixed(0)+" КБ").join("\n"):"До 5 файлов, не более 5 МБ каждый"}
$("mailFiles").addEventListener("change",()=>{const files=Array.from($("mailFiles").files||[]);if(files.length>5||files.some(f=>f.size>5*1024*1024)){showToast("Можно прикрепить до 5 файлов, каждый размером не более 5 МБ.","error");$("mailFiles").value="";mailSelectedFiles=[]}else mailSelectedFiles=files;renderMailFiles()});
async function prepareReply(id){
try{const result=await mailRequest({action:"reply",messageId:id});showComposer(false);mailRecipients=result.to||[];$("mailRecipient").innerHTML=mailRecipients.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("");$("mailSubject").value=result.subject||"Re: ";$("mailBody").value=result.text||"";}
catch(e){showToast(e.message,"error")}
}
$("newMail").onclick=showComposer;
$("closeCompose").onclick=()=>{$("mailCompose").hidden=true};
$("mailGroup").addEventListener("change",loadRecipients);
$("mailForm").addEventListener("submit",async e=>{
e.preventDefault();const recipient=$("mailRecipient").value,subject=$("mailSubject").value.trim(),text=$("mailBody").value.trim();
if(!recipient||!subject||!text){showToast("Заполни получателя, тему и текст письма.","error");return}
const btn=$("mailSend");btn.disabled=true;btn.textContent="Подготавливаем…";
try{
const attachments=[];
for(const file of mailSelectedFiles){const buffer=await file.arrayBuffer(),bytes=new Uint8Array(buffer);let binary="";for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));attachments.push({name:file.name,type:file.type||"application/octet-stream",data:btoa(binary)})}
btn.textContent="Отправляем…";
await mailRequest({action:"send",to:[recipient],subject,text,attachments});showToast("Письмо успешно отправлено.","success");$("mailCompose").hidden=true;mailSelectedFiles=[];mailFolder="Sent";mailPage=1;await loadMail()}
catch(err){showToast(err.message,"error")}finally{btn.disabled=false;btn.textContent="Отправить письмо"}
});
document.querySelectorAll("[data-folder]").forEach(b=>b.addEventListener("click",()=>{mailFolder=b.dataset.folder;mailPage=1;$("mailDetail").hidden=true;loadMail()}));
$("mailPrev").onclick=()=>{if(mailPage>1){mailPage--;loadMail()}};
$("mailNext").onclick=()=>{mailPage++;loadMail()};
$("mailRefresh").onclick=()=>loadMail();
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
try{const result=await aiRequest({action:"history"});aiMessages=result.messages||[];viewLoadedAt.ai=Date.now();renderAI()}catch(e){$("chatLog").innerHTML='<div class="error">'+esc(e.message)+'</div>'}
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
document.querySelectorAll(".ai-prompt").forEach(b=>b.onclick=()=>{$("chatInput").value=b.dataset.prompt;$("chatInput").focus()});
$("clearChat").addEventListener("click",async()=>{
if(aiBusy)return;
try{const result=await aiRequest({action:"clear"});aiMessages=result.messages||[];renderAI()}
catch(e){const err=document.createElement("div");err.className="error";err.textContent=e.message;$("chatLog").appendChild(err)}
});
$("refreshBtn").addEventListener("click",async()=>{
 const btn=$("refreshBtn");btn.disabled=true;btn.classList.add("loading");btn.setAttribute("aria-busy","true");
 try{const ok=await load();tg?.HapticFeedback?.notificationOccurred?.(ok?"success":"error")}
 finally{btn.disabled=false;btn.classList.remove("loading");btn.removeAttribute("aria-busy")}
});
// Bound startup requests so a stalled connection cannot leave loading indefinitely.
async function launchRequest(url,body){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
 try{const response=await fetch(url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),signal:controller.signal});return {response,result:await response.json()}}
 catch(error){if(controller.signal.aborted)throw new Error("Сервер долго не отвечает. Попробуй обновить данные.");throw error}
 finally{clearTimeout(timer)}
}
async function groupScheduleRequest(action="get",group=""){
 const {response,result}=await launchRequest("/api/miniapp/group-schedule",{initData:tg?.initData||"",action,group});
 if(!response.ok||!result.ok)throw new Error(result.error||"Не удалось загрузить расписание группы");return result;
}
function loadGroupSchedule(action="get",group=""){
 if(!groupLoadInFlight)groupLoadInFlight=loadGroupScheduleData(action,group).finally(()=>{groupLoadInFlight=null});
 return groupLoadInFlight;
}
async function loadGroupScheduleData(action,group){
 const select=$("groupScheduleSelect"),meta=$("groupScheduleMeta");if(select)select.disabled=true;
 try{
  const result=await groupScheduleRequest(action,group);
  groupScheduleError=false;scheduleGroups=result.groups||[];selectedScheduleGroup=result.selectedGroup||null;groupScheduleDays=result.schedule||[];
  if(select){select.innerHTML='<option value="" disabled>Выбери группу</option>'+scheduleGroups.map(g=>'<option value="'+esc(g.code)+'">МпК-'+esc(g.code)+' · '+g.course+' курс</option>').join("");select.value=selectedScheduleGroup?.code||""}
  if(meta)meta.textContent=selectedScheduleGroup?("МпК-"+selectedScheduleGroup.code+" · "+selectedScheduleGroup.specialty+" · "+(result.generatedAt?("Обновлено "+new Date(result.generatedAt).toLocaleString("ru-RU",{timeZone:"Asia/Yekaterinburg"})):"Дата обновления неизвестна")):"Выбери свою группу, чтобы увидеть пары и аудитории.";
  scheduleWeekIndex=0;renderSchedule.initialized=false;renderSchedule();renderDayOverview();renderCalendar();
 }catch(error){
  groupScheduleError=true;if(select)select.value=selectedScheduleGroup?.code||"";
  if(meta)meta.textContent=(selectedScheduleGroup?"Последние данные МпК-"+selectedScheduleGroup.code+" · ":"")+error.message;
  if(selectedScheduleGroup&&groupScheduleDays.length)renderSchedule();else if($("scheduleList"))$("scheduleList").innerHTML='<div class="error">'+esc(error.message)+'</div>';
  renderDayOverview();renderCalendar();
 }finally{if(select)select.disabled=false}
}
$("groupScheduleSelect")?.addEventListener("change",event=>{const code=event.target.value;if(code)loadGroupSchedule("save",code)});
function launchStage(message){window.dispatchEvent(new CustomEvent("istis-launch-stage",{detail:message}))}
function setGuestLayout(guest){
 dashboardMode=guest?"guest":"member";weekSignature="";dailyListSignature="";
 for(const id of ["scheduleCount","taskCount"])$(id).hidden=guest;
 for(const id of ["guestSchedule","guestConnect"])$(id).hidden=!guest;
 document.querySelectorAll("#home > .section-head,#home > .panel,#home > .grid,#home > .quick").forEach(el=>el.hidden=guest);
 if(guest&&$("edHome"))$("edHome").hidden=true;
 if(guest)renderTasks();
}
$("guestConnect").onclick=()=>tg?.openTelegramLink?.("https://t.me/IstiS_DiaryBot?start=connect");
let loadInFlight=null;
function load(initial=false){
 if(!loadInFlight)loadInFlight=loadData(initial).finally(()=>{loadInFlight=null});
 return loadInFlight;
}
async function loadData(initial){
if(initial)launchStage("Получаем данные дневника…");
if(!tg||!tg.initData){$("nextTitle").textContent="Открой ISTIS в Telegram";$("nextMeta").textContent="Так мы сможем загрузить твой дневник.";$("homeLessons").innerHTML='<div class="error">Открой приложение через кнопку ISTIS в Telegram, чтобы загрузить личный дневник.</div>';return false}
try{const {response:r,result:j}=await launchRequest("/api/miniapp/data",{initData:tg.initData});if(r.status===404){
  $("heroLabel").textContent="РАСПИСАНИЕ БЕЗ ВХОДА";
  $("nextTitle").textContent="Выбери группу";
  $("nextMeta").textContent="Для просмотра расписания подключать NetCity не нужно.";
  $("welcome").textContent="Добро пожаловать";
  setGuestLayout(true);
  if(initial)launchStage("Загружаем расписание…");await loadGroupSchedule();return true;
}if(!r.ok||!j.ok)throw new Error(j.error||"Не удалось загрузить дневник");setGuestLayout(false);Object.assign(data,j.snapshot||{});if(initial)launchStage("Загружаем расписание…");await loadGroupSchedule();const u=j.user||{};$("avatar").textContent=(u.firstName||"I").slice(0,1).toUpperCase();$("profileName").textContent=[u.firstName,u.lastName].filter(Boolean).join(" ")||u.username||"Пользователь";$("profileId").textContent=u.id||"—";$("profileSchool").textContent=u.schoolId?"ID "+u.schoolId:"—";$("profileStatus").textContent=u.monitoringActive?"Активен":(u.hasCredentials?"Приостановлен":"Не подключён");$("profileStatus").style.color=u.monitoringActive?"var(--green)":"var(--gold)";$("profileLastCheck").textContent=u.lastCheckedAt?new Date(u.lastCheckedAt).toLocaleString("ru-RU"):"Пока нет данных";render();window.dispatchEvent(new CustomEvent("istis-ready",{detail:j}));return true}catch(e){if(initial){$("nextTitle").textContent="Не удалось загрузить данные";$("nextMeta").textContent="Проверь подключение и нажми кнопку обновления."}$("homeLessons").innerHTML='<div class="error">'+esc(e.message)+'</div>';return false}
}
load(true).finally(()=>window.dispatchEvent(new Event("istis-launch-finished")));
})();
</script></body></html>`;
