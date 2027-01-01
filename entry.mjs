// Standalone extension. No modifications to the core character list.
import {liveAdapter,ensureArchiveContext} from './adapter.mjs';
import {mountArchive} from './app.mjs';

let current=null,opening=false,lastTap=0;
const boundLaunchers=new WeakSet();
function launchStatus(message,error=false){
 const host=document.getElementById('palimpsest-settings-launcher');
 const status=host?.shadowRoot?.querySelector('.launch-status')||host?.querySelector('.launch-status');
 if(status){status.textContent=message;status.hidden=!message;status.style.color=error?'#b95e56':'inherit';}
 const wand=document.getElementById('palimpsest-wand-entry');
 if(wand){wand.title=message||'打开重写本';wand.setAttribute('aria-label',message?'重写本 · '+message:'重写本 · 人物与故事');}
}
function reportLaunchError(e){
 const message='启动失败：'+(e?.message||String(e)||'未知错误');
 launchStatus(message,true);
 console.warn('[Palimpsest] '+message);
 // A theme may hide toast notifications, especially on Android. Provide a native error alert too.
 try{window.toastr?.error?.(message,'重写本');}catch{}
 try{window.alert('Palimpsest · 重写本\n'+message+'\n请截图给开发者。归档和聊天文件未被修改。');}catch{}
}
async function openArchive(){
 if(opening)return;
 if(current?.host?.isConnected)return;
 if(current){try{current.close();}catch{}current=null;}
 // Clean up an orphaned host left by an interrupted mount, never any native ST UI.
 document.getElementById('palimpsest-archive-host')?.remove();
 opening=true;launchStatus('正在打开…');
 try{
   // Mount even if the context is temporarily missing; the archive itself can display retry/error state.
   // Standard context path returns synchronously, legacy import fallback runs only if unavailable.
   let ready=false;try{ready=!!window.SillyTavern?.getContext?.();}catch{}
   if(!ready)await Promise.race([ensureArchiveContext(),new Promise(resolve=>setTimeout(resolve,1200))]);
   current=mountArchive({adapter:liveAdapter(),css,onClose:()=>{current=null;launchStatus('');}});
   launchStatus('');
 }catch(e){
   document.getElementById('palimpsest-archive-host')?.remove();current=null;reportLaunchError(e);
 }finally{opening=false;}
}
function bindLaunch(el){
 if(!el||boundLaunchers.has(el))return;
 boundLaunchers.add(el);
 const activate=e=>{
   if(e?.type==='click'&&Date.now()-lastTap<700)return;
   if(e?.type==='keydown'&&!['Enter',' '].includes(e.key))return;
   e?.preventDefault();e?.stopPropagation();openArchive();
 };
 el.addEventListener('click',activate,true);
 el.addEventListener('keydown',activate,true);
 // Some Android ST themes/menu scripts suppress the synthesized click after touchend.
 // Only treat a short, stationary single-finger touch as a launch. Scrolling must never open it.
 let touch=null;
 el.addEventListener('touchstart',e=>{
   if(e.touches.length!==1){touch=null;return;}
   const t=e.touches[0];touch={id:t.identifier,x:t.clientX,y:t.clientY,time:Date.now()};
 },{capture:true,passive:true});
 el.addEventListener('touchmove',e=>{
   if(!touch)return;const t=Array.from(e.touches).find(t=>t.identifier===touch.id);
   if(!t||e.touches.length!==1||Math.hypot(t.clientX-touch.x,t.clientY-touch.y)>12)touch=null;
 },{capture:true,passive:true});
 el.addEventListener('touchcancel',()=>touch=null,{capture:true,passive:true});
 el.addEventListener('touchend',e=>{
   const start=touch;touch=null;if(!start||e.touches.length||Date.now()-start.time>800)return;
   const t=Array.from(e.changedTouches).find(t=>t.identifier===start.id);
   if(!t||Math.hypot(t.clientX-start.x,t.clientY-start.y)>12)return;
   lastTap=Date.now();if(e.cancelable)e.preventDefault();e.stopPropagation();openArchive();
 },{capture:true,passive:false});
}
function install(){
 const menu=document.querySelector('#extensionsMenu');
 let item=document.getElementById('palimpsest-wand-entry');
 if(menu&&!item){
   item=document.createElement('div');item.id='palimpsest-wand-entry';item.className='list-group-item flex-container flexGap5 interactable';item.tabIndex=0;item.role='button';item.innerHTML='<i class="fa-solid fa-book-open" aria-hidden="true"></i><span>重写本 · 人物与故事</span>';
   menu.append(item);
 }
 if(item){item.style.setProperty('pointer-events','auto','important');item.style.setProperty('touch-action','manipulation','important');bindLaunch(item);}
 const panel=document.querySelector('#extensions_settings2')||document.querySelector('#extensions_settings');
 let launcher=document.getElementById('palimpsest-settings-launcher');
 // Cloning a shadow host does not clone its shadow tree; replace only our own stale drawer.
 if(launcher&&!launcher.shadowRoot){document.getElementById('palimpsest-settings-entry')?.remove();launcher=null;}
 if(panel&&!document.getElementById('palimpsest-settings-entry')){
   const wrap=document.createElement('div');wrap.id='palimpsest-settings-entry';wrap.className='inline-drawer';
   const title=document.createElement('div');title.className='inline-drawer-toggle inline-drawer-header';title.innerHTML='<b>Palimpsest · 重写本</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>';
   const body=document.createElement('div');body.className='inline-drawer-content';body.style.display='none';
   body.style.setProperty('width','100%','important');body.style.setProperty('min-width','0','important');
   launcher=document.createElement('div');launcher.id='palimpsest-settings-launcher';
   for(const [k,v] of Object.entries({display:'block',width:'100%','min-width':'0','max-width':'100%','box-sizing':'border-box',margin:'6px 0',padding:'0',float:'none','pointer-events':'auto','touch-action':'manipulation'}))launcher.style.setProperty(k,v,'important');
   const isolated=launcher.attachShadow({mode:'open'});
   isolated.innerHTML=`<style>:host{display:block;width:100%;box-sizing:border-box}button{box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:9px;min-width:0;width:100%;max-width:100%;min-height:44px;padding:11px 12px;border:1px solid var(--SmartThemeBorderColor,#8886);border-radius:7px;background:var(--SmartThemeBlurTintColor,#8881);color:var(--SmartThemeBodyColor,inherit);font:inherit;font-size:.95em;line-height:1.4;writing-mode:horizontal-tb;white-space:normal;word-break:normal;overflow-wrap:normal;cursor:pointer;text-align:center;pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent}button:hover{filter:brightness(1.1);box-shadow:inset 0 0 0 1px currentColor}button:focus-visible{outline:2px solid currentColor;outline-offset:2px}svg{width:18px;height:18px;flex:none}span{min-width:0}.launch-status{font:inherit;font-size:.8em;padding:7px 2px;overflow-wrap:anywhere}.launch-status[hidden]{display:none!important}</style><button type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14"/></svg><span>打开重写本</span></button><div class="launch-status" role="status" hidden></div>`;
   body.append(launcher);wrap.append(title,body);panel.append(wrap);
 }
 // Bind the actual button in the shadow root (not the status area).
 if(launcher)bindLaunch(launcher.shadowRoot?.querySelector('button')||launcher);
}
function start(){
 install();let pending=null;
 const observer=new MutationObserver(()=>{
   const wand=document.getElementById('palimpsest-wand-entry'),launcher=document.getElementById('palimpsest-settings-launcher');
   if(wand&&launcher&&boundLaunchers.has(wand)&&boundLaunchers.has(launcher.shadowRoot?.querySelector('button')||launcher))return;
   if(pending===null)pending=setTimeout(()=>{pending=null;install();},100);
 });
 if(document.body)observer.observe(document.body,{childList:true,subtree:true});
 let count=0;const timer=setInterval(()=>{install();if(++count>=40||document.getElementById('palimpsest-wand-entry')&&document.getElementById('palimpsest-settings-entry'))clearInterval(timer);},500);
 try{const c=window.SillyTavern?.getContext?.();const event=c?.eventTypes?.APP_READY||c?.event_types?.APP_READY;if(event)c.eventSource?.on(event,install);}catch{}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
