import {normalizeCard,normalizeStory,fileId,validateState,defaults,storyKey} from './core.mjs';
import {accountCacheScope,browserCache} from './cache.mjs';
const NS='palimpsest_archive';
// The standard global context may not yet be ready when the extension menu is rendered.
let fallbackContext=null;
const ctx=()=>{try{const c=window.SillyTavern?.getContext?.();if(c)return c;}catch{}try{return fallbackContext?.();}catch{return null;}};
export async function ensureArchiveContext(){
 if(ctx())return true;
 try{const mod=await import('/scripts/st-context.js');if(typeof mod.getContext==='function')fallbackContext=mod.getContext;}catch{}
 if(ctx())return true;
 try{const mod=await import('/scripts/extensions.js');if(typeof mod.getContext==='function')fallbackContext=mod.getContext;}catch{}
 return !!ctx();
}
export function liveAdapter(){
 const context=()=>{const c=ctx();if(!c)throw Error('酒馆接口尚未就绪，请稍后再试');return c;};
 async function post(path,body,signal){
   const c=context();if(typeof c.getRequestHeaders!=='function')throw Error('此客户端未公开请求接口');
   const r=await fetch(path,{method:'POST',headers:c.getRequestHeaders(),body:JSON.stringify(body),cache:'no-store',credentials:'same-origin',signal});
   if(!r.ok)throw Error('接口返回 HTTP '+r.status+'：'+path);return r.json();
 }
 // Cache failures must not prevent the archive from opening.
 let cache;
 try{const c=ctx(),settings=c?.extensionSettings;cache=browserCache(accountCacheScope(settings,!!(settings&&typeof c?.saveSettingsDebounced==='function'),()=>c.saveSettingsDebounced()));}
 catch{cache=browserCache({key:'temporary-'+Math.random().toString(36).slice(2),persistent:false});}
 return {
  demo:false,cache,
  load(){const settings=context().extensionSettings;if(!settings||typeof settings!=='object')throw Error('酒馆扩展设置尚未就绪');return validateState(settings[NS]);},
  save(state){const c=context();if(!c.extensionSettings||typeof c.saveSettingsDebounced!=='function')throw Error('此客户端无法保存扩展设置，请先导出备份');c.extensionSettings[NS]=JSON.parse(JSON.stringify(state));c.saveSettingsDebounced();},
  canSave(){const c=ctx();return !!(c?.extensionSettings&&typeof c.saveSettingsDebounced==='function');},
  async cards(signal){const r=await post('/api/characters/all',{},signal);if(!Array.isArray(r))throw Error('角色接口返回异常');return r.filter(x=>x?.avatar&&x?.name).map(normalizeCard);},
  async detail(card,signal){const r=await post('/api/characters/get',{avatar_url:card.id},signal);if(!r?.avatar||r.avatar!==card.id)throw Error('角色文件可能已改名或不存在');return normalizeCard(r);},
  avatar(card){return '/thumbnail?type=avatar&file='+encodeURIComponent(card.id);},
  async stories(card,signal){
   const r=await post('/api/characters/chats',{avatar_url:card.id},signal);
   if(r?.error===true){if(card.chatSize===0||card.chatSize==='0')return [];throw Error('未找到聊天目录，或接口读取失败');}
   if(!r||typeof r!=='object')throw Error('聊天列表格式异常');
   return Object.values(r).filter(x=>x?.file_name||x?.file_id).map(x=>normalizeStory(x,card.id)).filter(Boolean);
  },
  async search(card,query,signal){
   const r=await post('/api/chats/search',{avatar_url:card.id,query},signal);if(!Array.isArray(r))throw Error('搜索接口返回异常');
   return r.map(x=>normalizeStory(x,card.id)).filter(Boolean);
  },
  async messages(story,signal){const r=await post('/api/chats/get',{avatar_url:story.avatar,file_name:fileId(story.file)},signal);if(!Array.isArray(r))throw Error('聊天内容无法读取');return r;},
  async open(card,story){
   let c=context();
   // Refuse switching if generating, including the older 1.19.1 context where isGenerating isn't exposed.
   let busy=c.isGenerating;
   if(typeof busy!=='function'){try{busy=(await import('/script.js')).isGenerating;}catch{}}
   if(typeof busy==='function'&&busy())throw Error('酒馆正在生成，请等当前回复结束');
   if(typeof busy!=='function'&&document.querySelector('#mes_stop')?.getClientRects().length)throw Error('请先等待当前回复结束');
   if(typeof c.selectCharacterById!=='function')throw Error('这个客户端没有公开选择角色接口，请在酒馆原列表打开');
   if(story){
     if(typeof c.openCharacterChat!=='function')throw Error('这个客户端没有公开打开指定聊天接口');
     const rows=await post('/api/characters/chats',{avatar_url:card.id,simple:true});
     if(!rows||rows.error||!Object.values(rows).some(x=>fileId(x?.file_id??x?.file_name)===story.file))throw Error('聊天已不存在或已改名；请重新索引');
   }
   c=context();let id=c.characters?.findIndex(x=>x?.avatar===card.id)??-1;
   if(id<0)throw Error('酒馆原列表还未加载该卡，请刷新酒馆后再打开');
   if(typeof busy==='function'&&busy())throw Error('酒馆正在生成，请稍后');
   if(c.groupId!=null&&c.groupId!==''||String(c.characterId)!==String(id))await c.selectCharacterById(id,{switchMenu:false});
   c=context();
   if(c.characters?.[c.characterId]?.avatar!==card.id||c.groupId!=null&&c.groupId!=='')throw Error('未能切换角色，请检查当前聊天是否正在保存');
   if(story&&fileId(c.chatId)!==story.file){if(typeof busy==='function'&&busy())throw Error('酒馆正在生成，请稍后');await c.openCharacterChat(story.file);}
   c=context();if(c.characters?.[c.characterId]?.avatar!==card.id||(story&&fileId(c.chatId)!==story.file))throw Error('未能打开目标聊天，请在酒馆中确认');
  }
 };
}
const demoBook={name:'北方公路',entries:[
 {id:0,comment:'旧书店店主',keys:['旧书店','Noah'],content:'#### 人物资料\\n**身高**：172cm\\n身份：镇上旧书店的管理员。\\n- 性格：安静，谨慎，熟悉许多旧书。\\n'+'他记得每一位读者借过的书，也喜欢在雨天独自整理书架。'.repeat(12)+'\\n关门时间：午夜。',enabled:true,constant:false,insertion_order:150,extensions:{position:4,probability:100}},
 {id:1,comment:'车站',keys:['车站'],content:'#### 车站\\n小镇的车站每天只有一班夜车。',enabled:true,constant:true,insertion_order:120}
]};
const demoBookB={...demoBook,entries:[
 {...demoBook.entries[0],content:demoBook.entries[0].content.replace('172','178').replace('午夜','凌晨'),insertion_order:160},
 demoBook.entries[1],
 {id:2,comment:'公路旅馆',keys:['旅馆'],content:'#### 公路旅馆\\n一间临近国道的小旅馆，窗台摆着一盆绿植。',enabled:true,constant:false,insertion_order:100}
]};
const base={character_book:demoBook,creator:'Luna',description:'他是一位寡言的旅行者，黑色外套，习惯在日出之前离开，记得每一条经过的公路。',personality:'克制，可靠，偶尔冷幽默。',scenario:'冬夜沿着公路向北。',first_mes:'车窗外的雪越来越大，他没有问你要去哪里。',alternate_greetings:['凌晨两点，有人敲响了你的房门。','他将车钥匙放在你面前。']};
const rawDemo=[
 {avatar:'Felix_copy.png',name:'Felix Vale',date_added:1766500000000,data:{...base,name:'Felix Vale',character_version:'1.0',tags:['现代','公路']}},
 {avatar:'Felix_greetings.png',name:'Felix Vale',date_added:1767000000000,data:{...base,name:'Felix Vale',character_version:'1.0',tags:['现代','公路'],alternate_greetings:[...base.alternate_greetings,'清晨，他在车站等你。','他递来那封没有署名的信。']}},
 {avatar:'Nagi_copy.png',name:'Nagi',date_added:1798500000001,data:{name:'Nagi',description:'安静的毕业生，喜欢写信。',first_mes:'毕业那天，抽屉里多了一封没有署名的信。',tags:['日系','校园']}},
 {avatar:'Felix.png',name:'Felix Vale',date_added:1766000000000,date_last_chat:1798800000000,data:{...base,name:'Felix Vale',character_version:'1.0',tags:['现代','公路']}},
 {avatar:'Felix_1.png',name:'Felix Vale',date_added:1769000000000,date_last_chat:1798805000000,data:{...base,name:'Felix Vale',character_version:'1.1',character_book:demoBookB,tags:['现代','公路'],alternate_greetings:[...base.alternate_greetings,'那封信没有署名，也没有寄件地址。','雪停了，他在车站等你。']}},
 {avatar:'Felix_2.png',name:'Felix Vale',date_added:1798500000000,date_last_chat:1798810000000,data:{...base,name:'Felix Vale',character_version:'1.2',scenario:'费城郊外的一栋旧宅，冬夜下着雪。',tags:['现代','公路']}},
 {avatar:'Nagi.png',name:'Nagi',date_added:1798500000000,date_last_chat:1798700000000,data:{name:'Nagi',description:'安静的毕业生，喜欢写信。',first_mes:'毕业那天，抽屉里多了一封没有署名的信。',tags:['日系','校园']}},
 {avatar:'Adrian.png',name:'Adrian',date_added:1798400000000,date_last_chat:1798600000000,data:{name:'Adrian',description:'神秘的邻居。',first_mes:'门铃在午夜响起。',tags:['都市','悬疑']}},
 {avatar:'Noah.png',name:'Noah',date_added:1798700000000,data:{name:'Noah',description:'旧书店店主。',first_mes:'他合上手里的书，抬头看你。',tags:['日常','奇遇']}}
];
const demoCards=rawDemo.map(normalizeCard);
const demoRows=[
 ['Felix_2.png','在天亮之前离开',326,1798810000000,'车窗外的雪越来越大，他没有问你要去哪里。'],
 ['Felix_1.png','旧日来信',86,1798805000000,'那封信没有署名，也没有寄件地址。'],
 ['Felix.png','公路尽头',512,1798800000000,'他将车钥匙放在你面前。'],
 ['Felix.png','雨夜重逢',128,1798600200000,'凌晨两点，有人敲响了你的房门。'],
 ['Nagi.png','未寄出的情书',86,1798700000000,'毕业那天，抽屉里多了一封没有署名的信。'],
 ['Adrian.png','午夜来客',128,1798600000000,'门铃在午夜响起。']
].map(([avatar,file,count,date,first])=>({...normalizeStory({file_name:file,chat_items:count,last_mes:date,mes:first},avatar),first}));
export function demoAdapter(){
 let initial=defaults();try{const raw=localStorage.getItem('palimpsest-demo-v1');if(raw)initial=validateState(JSON.parse(raw));}catch{}
 return {demo:true,cache:browserCache({key:'offline-demo',persistent:true}),load:()=>initial,save:s=>{initial=s;try{localStorage.setItem('palimpsest-demo-v1',JSON.stringify(s));}catch{}},canSave:()=>true,cards:async()=>demoCards.slice(),detail:async c=>c,avatar:()=>'',stories:async c=>demoRows.filter(s=>s.avatar===c.id),search:async(c,q)=>demoRows.filter(s=>s.avatar===c.id&&(s.file+s.preview).includes(q)),messages:async s=>{const name=demoCards.find(c=>c.id===s.avatar)?.name||'角色';return [{user_name:'Luna',character_name:name},{name,is_user:false,mes:s.first||s.preview},{name:'Luna',is_user:true,mes:'我们还要走多久？'},{name,is_user:false,mes:'他望向远处，停了一会儿。\n\n“只要你还想继续。”'},...Array.from({length:18},(_,i)=>({name:i%2===0?'Luna':name,is_user:i%2===0,mes:i%2===0?'我看着路旁昏黄的灯光，想起了之前的那个约定。':'他没有立刻回答，窗外的夜色安静得像一页尚未写完的故事。'})),{name:'Luna',is_user:true,mes:'那么，明天见。'},{name,is_user:false,mes:'“明天见。”他微微一笑。'}]},open:async()=>{throw Error('这是离线演示；安装插件后才会打开真实聊天。');}};
}
