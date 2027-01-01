// Disposable browser-local index/navigation cache. Durable archives stay in extensionSettings.
// A random, user-specific cache locator prevents multiple ST accounts on one origin sharing indexes.
const CACHE_VERSION=1;
const cacheMemory=new Map();
const transientScopes=new WeakMap();
export function accountCacheScope(settings,canSave,saveSettings){
 const prop='palimpsest_archive_cache_id';
 if(settings&&typeof settings==='object'){
   if(typeof settings[prop]==='string'&&/^[a-z0-9-]{12,100}$/i.test(settings[prop]))return {key:settings[prop],persistent:true};
   if(transientScopes.has(settings))return {key:transientScopes.get(settings),persistent:false};
   const bytes=new Uint8Array(16);try{crypto.getRandomValues(bytes);}catch{for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);}
   const id=Array.from(bytes,n=>('0'+n.toString(16)).slice(-2)).join('');
   if(canSave){try{settings[prop]=id;saveSettings();return {key:id,persistent:true};}catch{try{delete settings[prop];}catch{}}}
   transientScopes.set(settings,id);return {key:id,persistent:false};
 }
 return {key:'isolated-'+Math.random().toString(36).slice(2),persistent:false};
}
export function browserCache(scope){
 const prefix='palimpsest-cache-v'+CACHE_VERSION+':'+scope.key+':';
 const blocked=new Set();
 return {
  load(part){
   const key=prefix+part;
   if(cacheMemory.has(key))return cacheMemory.get(key);
   if(scope.persistent)try{const raw=localStorage.getItem(key);if(raw){const value=JSON.parse(raw);cacheMemory.set(key,value);return value;}}catch{blocked.add(part);}
   return null;
  },
  save(part,value){
   const key=prefix+part;cacheMemory.set(key,value);
   if(!scope.persistent)return false;
   try{localStorage.setItem(key,JSON.stringify(value));blocked.delete(part);return true;}catch{blocked.add(part);return false;}
  },
  clear(part){
   const key=prefix+part;cacheMemory.delete(key);
   if(scope.persistent)try{localStorage.removeItem(key);blocked.delete(part);}catch{blocked.add(part);}
  },
  status:()=>scope.persistent&&!blocked.size?'local':'memory'
 };
}
export function cardIndexStamp(c){return JSON.stringify([c.date||0,c.recent||0,c.chatSize??null]);}
export function restoreIndex(raw){
 const map=new Map(),info=new Map();
 if(!raw||typeof raw!=='object'||!Array.isArray(raw.entries))return {map,info,auto:false};
 for(const entry of raw.entries.slice(0,20000)){
   if(!Array.isArray(entry)||typeof entry[0]!=='string'||!entry[0]||!Array.isArray(entry[1]))continue;
   const id=entry[0],rows=[];const used=new Set();
   for(const s of entry[1].slice(0,20000)){
     if(!s||typeof s.file!=='string'||!s.file||s.avatar!==id||used.has(s.file))continue;
     used.add(s.file);
     rows.push({id:JSON.stringify([id,s.file]),avatar:id,file:s.file,count:typeof s.count==='number'&&Number.isFinite(s.count)&&s.count>=0?s.count:null,date:typeof s.date==='number'&&Number.isFinite(s.date)?s.date:0,preview:typeof s.preview==='string'?s.preview.slice(0,700):'',size:typeof s.size==='string'?s.size.slice(0,100):'',opening:typeof s.opening==='string'?s.opening.slice(0,700):''});
   }
   map.set(id,rows);info.set(id,typeof entry[2]==='string'?entry[2]:'');
 }
 return {map,info,auto:raw.auto===true};
}
export function indexSnapshot(map,info,auto){return {entries:[...map].map(([id,rows])=>[id,rows,info.get(id)||'']),auto:!!auto};}
export function restoreNavigation(raw,home='people'){
 const validTabs=['people','stories','scan','settings'];
 const validFilters={people:['all','multi','fav'],stories:['all','fav','ongoing','finished','paused'],scan:['all'],settings:['all']};
 const out={active:validTabs.includes(raw?.active)?raw.active:validTabs.includes(home)?home:'people',views:{},positions:Object.create(null),scanRequested:raw?.scanRequested===true,scanCondition:['all','safe','duplicate','greetings','similar','name'].includes(raw?.scanCondition)?raw.scanCondition:'all',scanMode:raw?.scanMode==='manual'?'manual':'suggestions',pairSelection:[],selected:[],storySort:raw?.storySort==='longest'?'longest':'recent',storyMin:[0,5,20,100].includes(raw?.storyMin)?raw.storyMin:0};
 for(const tab of validTabs){const v=raw?.views?.[tab];out.views[tab]={query:typeof v?.query==='string'?v.query.slice(0,1000):'',filter:validFilters[tab].includes(v?.filter)?v.filter:'all'};}
 if(raw?.positions&&typeof raw.positions==='object')for(const [k,v] of Object.entries(raw.positions).slice(-500)){
   if(typeof k!=='string'||k.length>3000||!v||typeof v!=='object')continue;
   out.positions[k]={page:Math.min(1250,Math.max(1,Math.floor(Number(v.page)||1))),scroll:Math.min(100000000,Math.max(0,Number(v.scroll)||0))};
 }
 for(const k of ['pairSelection','selected'])if(Array.isArray(raw?.[k]))out[k]=raw[k].filter(x=>typeof x==='string'&&x.length<=3000).slice(0,50000);
 return out;
}
