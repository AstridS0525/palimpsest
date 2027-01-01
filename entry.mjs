// Standalone extension. No modifications to the core character list.
import {liveAdapter} from './adapter.mjs';
import {mountArchive} from './app.mjs';

let current=null,opening=false;
async function openArchive(){
 if(current||opening)return;
 opening=true;
 try{
   if(!window.SillyTavern?.getContext)throw Error('酒馆接口未准备好，请刷新后重试');
   current=mountArchive({adapter:liveAdapter(),css,onClose:()=>current=null});
 }catch(e){if(window.toastr?.error)window.toastr.error(e.message,'重写本');else alert('重写本：'+e.message);}
 finally{opening=false;}
}
function install(){
 const menu=document.querySelector('#extensionsMenu');
 if(menu&&!document.getElementById('palimpsest-wand-entry')){
   const item=document.createElement('div');item.id='palimpsest-wand-entry';item.className='list-group-item flex-container flexGap5 interactable';item.tabIndex=0;item.role='button';item.innerHTML='<i class="fa-solid fa-book-open"></i><span>重写本 · 人物与故事</span>';
   item.addEventListener('click',openArchive);item.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openArchive();}});menu.append(item);
 }
 const panel=document.querySelector('#extensions_settings2')||document.querySelector('#extensions_settings');
 if(panel&&!document.getElementById('palimpsest-settings-entry')){
   const wrap=document.createElement('div');wrap.id='palimpsest-settings-entry';wrap.className='inline-drawer';
   const title=document.createElement('div');title.className='inline-drawer-toggle inline-drawer-header';title.innerHTML='<b>Palimpsest · 重写本</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>';
   const body=document.createElement('div');body.className='inline-drawer-content';body.style.display='none';
   body.style.setProperty('width','100%','important');body.style.setProperty('min-width','0','important');
   const launcher=document.createElement('div');launcher.id='palimpsest-settings-launcher';
   for(const [k,v] of Object.entries({display:'block',width:'100%','min-width':'0','max-width':'100%','box-sizing':'border-box',margin:'6px 0',padding:'0',float:'none'}))launcher.style.setProperty(k,v,'important');
   const isolated=launcher.attachShadow({mode:'open'});
   isolated.innerHTML=`<style>:host{display:block;width:100%;box-sizing:border-box}button{box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:9px;min-width:0;width:100%;max-width:100%;padding:11px 12px;border:1px solid var(--SmartThemeBorderColor,#8886);border-radius:7px;background:var(--SmartThemeBlurTintColor,#8881);color:var(--SmartThemeBodyColor,inherit);font:inherit;font-size:.95em;line-height:1.4;writing-mode:horizontal-tb;white-space:normal;word-break:normal;overflow-wrap:normal;cursor:pointer;text-align:center}button:hover{filter:brightness(1.1);box-shadow:inset 0 0 0 1px currentColor}button:focus-visible{outline:2px solid currentColor;outline-offset:2px}svg{width:18px;height:18px;flex:none}span{min-width:0}</style><button type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14"/></svg><span>打开重写本</span></button>`;
   isolated.querySelector('button').addEventListener('click',openArchive);body.append(launcher);wrap.append(title,body);panel.append(wrap);
 }
}
function start(){
 install();let count=0;const timer=setInterval(()=>{install();if(++count>=40||document.getElementById('palimpsest-wand-entry')&&document.getElementById('palimpsest-settings-entry'))clearInterval(timer);},500);
 try{const c=window.SillyTavern?.getContext?.();const event=c?.eventTypes?.APP_READY||c?.event_types?.APP_READY;if(event)c.eventSource?.on(event,install);}catch{}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
