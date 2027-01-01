// Standalone extension. No modifications to the core character list.
import {liveAdapter,ensureArchiveContext} from './adapter.mjs';
import {mountArchive} from './app.mjs';

const launchVersion='v0.1.7';
const tauriClient=!!(window.__TAURI__||window.__TAURI_INTERNALS__);
const modeLabels={native:'原生弹层',body:'兼容浮层',root:'普通浮层'};
let current=null,opening=false,lastTap=0,latestStatus='等待打开',latestError=false;
const boundLaunchers=new WeakSet();
function launchStatus(message,error=false){
 latestStatus=message;latestError=error;
 const status=document.getElementById('palimpsest-launch-status');
 if(status){status.textContent=launchVersion+' · '+message;status.style.setProperty('color',error?'#b95e56':'inherit','important');}
 const wand=document.getElementById('palimpsest-wand-entry');
 if(wand){wand.title=launchVersion+' · '+message;wand.setAttribute('aria-label','重写本 · '+message);}
}
function cleanupSurface(){
 document.getElementById('palimpsest-archive-host')?.remove();
 const s=document.getElementById('palimpsest-modal-surface');
 if(s){try{if(s.open)s.close();}catch{}s.remove();}
}
function reportLaunchError(e){
 const message='启动失败：'+(e?.message||String(e)||'未知错误');
 launchStatus(message,true);
 console.warn('[Palimpsest] '+message);
 try{window.toastr?.error?.(message,'重写本');}catch{}
}
function surfaceVisible(view){
 if(!view?.host?.isConnected||view.surface&&!view.surface.open)return false;
 const shell=view.root.querySelector('.p-shell');if(!shell)return false;
 for(const e of [view.host,view.surface,shell].filter(Boolean)){
   const s=getComputedStyle(e),r=e.getBoundingClientRect();
   if(s.visibility==='hidden'||s.display==='none'||Number(s.opacity)===0||r.width<20||r.height<20||r.right<0||r.bottom<0||r.left>innerWidth||r.top>innerHeight)return false;
 }
 // A modal can exist in DOM but sit behind another extension's window.
 const r=shell.getBoundingClientRect();
 const x=Math.max(1,Math.min(innerWidth-1,r.left+r.width/2)),y=Math.max(1,Math.min(innerHeight-1,r.top+r.height/2));
 const hit=document.elementFromPoint(x,y);
 return !!hit&&(hit===view.host||hit===view.surface||view.host.contains(hit));
}
// Prefer native browser modals on all browsers, including cloud-hosted ST and iOS.
// Keep Tauri's previously working root portal first. The explicit backup starts
// with the opposite kind of surface, but both buttons can fall back automatically.
function launchOrder(backup){
 return tauriClient?(backup?['native','body','root']:['root','native','body']):(backup?['body','root','native']:['native','body','root']);
}
async function openArchive(backup=false){
 if(opening)return;
 if(current&&surfaceVisible(current))return;
 if(current){try{current.close();}catch{}current=null;}
 cleanupSurface();opening=true;launchStatus('已收到点击，正在创建窗口…');
 try{
   let ready=false;try{ready=!!window.SillyTavern?.getContext?.();}catch{}
   if(!ready){launchStatus('正在连接酒馆接口…');await Promise.race([ensureArchiveContext(),new Promise(resolve=>setTimeout(resolve,1200))]);}
   const tried=new Set(),errors=[];
   for(const mode of launchOrder(backup)){
     if(tried.has(mode))continue;tried.add(mode);
     launchStatus((errors.length?'自动切换至':'正在打开')+' · '+modeLabels[mode]+'…');
     let view=null;
     try{
       view=mountArchive({adapter:liveAdapter(),css,surfaceMode:mode,deferStart:true,onClose:()=>{if(view&&current===view){current=null;launchStatus('已关闭，可以重新打开');}}});
       current=view;tried.add(view.mode);
       // Check the rendered surface before starting role or story requests.
       await new Promise(resolve=>setTimeout(resolve,80));
       if(current!==view)return; // The user already closed it: do not reopen.
       if(surfaceVisible(view)){
         launchStatus('已打开 · '+modeLabels[view.mode]+(errors.length?'（自动兼容）':''));
         view.start();return;
       }
       errors.push(modeLabels[view.mode]+'不可见');
     }catch(e){errors.push(modeLabels[view?.mode||mode]+'：'+(e?.message||String(e)));}
     try{view?.close();}catch{}
     current=null;cleanupSurface();
   }
   reportLaunchError(new Error('所有打开方式均失败（'+errors.join('；')+'）'));
 }catch(e){cleanupSurface();current=null;reportLaunchError(e);}
 finally{opening=false;}
}
function launchMode(el){return el?.id==='palimpsest-safe-launch';}
function activate(el,e){
 if(e?.type==='keydown'&&!['Enter',' '].includes(e.key))return;
 if(e?.type==='click'&&Date.now()-lastTap<650){if(e.cancelable)e.preventDefault();e.stopPropagation();return;}
 if(e?.type==='touchend')lastTap=Date.now();
 if(e?.cancelable)e.preventDefault();e?.stopPropagation();
 openArchive(launchMode(el));
}
function bindLaunch(el){
 if(!el||boundLaunchers.has(el))return;
 boundLaunchers.add(el);
 el.addEventListener('click',e=>activate(el,e),true);
 el.addEventListener('keydown',e=>activate(el,e),true);
}
function eventLauncher(e){
 const path=e.composedPath?e.composedPath():[e.target];
 return path.find(n=>['palimpsest-primary-launch','palimpsest-safe-launch','palimpsest-wand-entry'].includes(n?.id));
}
// On Android, intercept our own launcher taps at window capture level, before
// document-level touch/click interception. Never intercept other controls or scrolling.
function bindCapture(){
 window.addEventListener('click',e=>{const el=eventLauncher(e);if(el)activate(el,e);},true);
 let touch=null;
 window.addEventListener('touchstart',e=>{
   const el=eventLauncher(e);if(!el||e.touches.length!==1){touch=null;return;}
   const t=e.touches[0];touch={el,id:t.identifier,x:t.clientX,y:t.clientY,time:Date.now()};
 },{capture:true,passive:true});
 window.addEventListener('touchmove',e=>{
   if(!touch)return;const t=Array.from(e.touches).find(t=>t.identifier===touch.id);
   if(!t||e.touches.length!==1||Math.hypot(t.clientX-touch.x,t.clientY-touch.y)>12)touch=null;
 },{capture:true,passive:true});
 window.addEventListener('touchcancel',()=>touch=null,{capture:true,passive:true});
 window.addEventListener('touchend',e=>{
   const start=touch;touch=null;if(!start||!start.el.isConnected||e.touches.length||Date.now()-start.time>800)return;
   const t=Array.from(e.changedTouches).find(t=>t.identifier===start.id);
   if(t&&Math.hypot(t.clientX-start.x,t.clientY-start.y)<=12)activate(start.el,e);
 },{capture:true,passive:false});
}
function inlineStyle(el,styles){for(const [k,v] of Object.entries(styles))el.style.setProperty(k,v,'important');}
function makeButton(id,label,primary){
 const b=document.createElement('button');b.id=id;b.type='button';b.textContent=label;
 inlineStyle(b,{display:'flex','align-items':'center','justify-content':'center',width:'100%','max-width':'100%','min-width':'0','min-height':primary?'44px':'34px',padding:primary?'11px 12px':'6px 10px',margin:'0',border:'1px solid var(--SmartThemeBorderColor,#8886)','border-radius':'7px',background:'var(--SmartThemeBlurTintColor,#8881)',color:'var(--SmartThemeBodyColor,inherit)',font:'inherit','font-size':primary?'.95em':'.8em','line-height':'1.4','writing-mode':'horizontal-tb','white-space':'normal','word-break':'normal','overflow-wrap':'normal',cursor:'pointer','text-align':'center','pointer-events':'auto','touch-action':'manipulation','box-sizing':'border-box',float:'none'});
 bindLaunch(b);return b;
}
function install(){
 const menu=document.querySelector('#extensionsMenu');
 let item=document.getElementById('palimpsest-wand-entry');
 if(menu&&!item){
   item=document.createElement('div');item.id='palimpsest-wand-entry';item.className='list-group-item flex-container flexGap5 interactable';item.tabIndex=0;item.role='button';item.innerHTML='<i class="fa-solid fa-book-open" aria-hidden="true"></i><span>重写本 · 人物与故事</span>';
   menu.append(item);
 }
 if(item){inlineStyle(item,{'pointer-events':'auto','touch-action':'manipulation'});bindLaunch(item);}
 const panel=document.querySelector('#extensions_settings2')||document.querySelector('#extensions_settings');
 let launcher=document.getElementById('palimpsest-settings-launcher');
 // Replace a stale pre-0.1.6 launcher or an incomplete cloned drawer.
 if(launcher&&!launcher.querySelector('#palimpsest-primary-launch')){document.getElementById('palimpsest-settings-entry')?.remove();launcher=null;}
 if(panel&&!document.getElementById('palimpsest-settings-entry')){
   const wrap=document.createElement('div');wrap.id='palimpsest-settings-entry';wrap.className='inline-drawer';
   const title=document.createElement('div');title.className='inline-drawer-toggle inline-drawer-header';title.innerHTML='<b>Palimpsest · 重写本</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>';
   const body=document.createElement('div');body.className='inline-drawer-content';body.style.display='none';
   inlineStyle(body,{width:'100%','min-width':'0'});
   launcher=document.createElement('div');launcher.id='palimpsest-settings-launcher';
   inlineStyle(launcher,{display:'flex','flex-direction':'column',gap:'6px',width:'100%','min-width':'0','max-width':'100%','box-sizing':'border-box',margin:'6px 0',padding:'0',float:'none','pointer-events':'auto'});
   // Light DOM instead of Shadow DOM for launch controls; archive itself remains isolated.
   launcher.append(makeButton('palimpsest-primary-launch','打开重写本',true),makeButton('palimpsest-safe-launch','备用打开方式',false));
   const status=document.createElement('div');status.id='palimpsest-launch-status';status.role='status';
   inlineStyle(status,{display:'block',width:'100%','font-size':'.75em','line-height':'1.5','overflow-wrap':'anywhere','white-space':'normal','writing-mode':'horizontal-tb',padding:'2px 4px','box-sizing':'border-box'});
   launcher.append(status);body.append(launcher);wrap.append(title,body);panel.append(wrap);
 }
 if(launcher){bindLaunch(launcher.querySelector('#palimpsest-primary-launch'));bindLaunch(launcher.querySelector('#palimpsest-safe-launch'));}
 launchStatus(latestStatus,latestError);
}
function start(){
 bindCapture();install();let pending=null;
 const observer=new MutationObserver(()=>{
   const wand=document.getElementById('palimpsest-wand-entry'),primary=document.getElementById('palimpsest-primary-launch'),safe=document.getElementById('palimpsest-safe-launch');
   if(wand&&primary&&safe&&boundLaunchers.has(wand)&&boundLaunchers.has(primary)&&boundLaunchers.has(safe))return;
   if(pending===null)pending=setTimeout(()=>{pending=null;install();},100);
 });
 if(document.body)observer.observe(document.body,{childList:true,subtree:true});
 let count=0;const timer=setInterval(()=>{install();if(++count>=40||document.getElementById('palimpsest-wand-entry')&&document.getElementById('palimpsest-settings-entry'))clearInterval(timer);},500);
 try{const c=window.SillyTavern?.getContext?.();const event=c?.eventTypes?.APP_READY||c?.event_types?.APP_READY;if(event)c.eventSource?.on(event,install);}catch{}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
