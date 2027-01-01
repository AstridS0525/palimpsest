export const SCHEMA = 1;
export const str = (v) => typeof v === 'string' ? v : v == null ? '' : typeof v === 'number' ? String(v) : '';
export const norm = (v) => str(v).normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
export const clean = (v) => str(v).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
export const fileId = (v) => str(v).replace(/\.jsonl$/i, '');
export const storyKey = (avatar,file) => JSON.stringify([avatar,fileId(file)]);
export const cardKey = avatar => 'card:' + avatar;
export const pairKey = (a,b) => JSON.stringify([a,b].sort());
export const escape = (v) => str(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const stamp = (v) => {
  if (typeof v==='number') return Number.isFinite(v) ? v : 0;
  const n=Date.parse(str(v)); if(Number.isFinite(n)) return n;
  const m=str(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ @T]+(\d{1,2})[h:](\d{1,2})/);
  return m ? new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]).getTime() : 0;
};
export const dateText = v => { const n=stamp(v);return n?new Date(n).toLocaleDateString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'}):'日期未知'; };
// Only shorten filenames that match the stock SillyTavern timestamp suffix.
export function displayStoryTitle(file){
  const original=str(file);
  const m=original.match(/^(.*?)\s+-\s+(\d{4})-(\d{2})-(\d{2})@(\d{2})h(\d{2})m(?:\d{2}s)?(?:\d+ms)?$/i);
  return m?m[1]+' · '+m[2]+'/'+m[3]+'/'+m[4]+' '+m[5]+':'+m[6]:original;
}
// Display-only formatting. Do not use this to change saved documents or exact-comparison keys.
export function chatText(v){
  let t=str(v).replace(/\r\n?/g,'\n')
    .replace(/\\r\\n|\\n|\\r/g,'\n').replace(/\\t/g,'  ')
    .replace(/\\(["'])/g,'$1')
    .replace(/<!--[^]*?-->/g,'')
    .replace(/<(script|style)\b[^>]*>[^]*?<\/\1\s*>/gi,'')
    .replace(/<br\s*\/?\s*>/gi,'\n')
    .replace(/<\/(?:p|div|li|blockquote|h[1-6]|tr|section|details|summary)\s*>/gi,'\n')
    .replace(/<\/?[A-Za-z][A-Za-z0-9_:-]*(?:\s[^>]*|\/?)>/g,'')
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39|#x[0-9a-f]+|#\d+);/gi,(_,x)=>{
      const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ','#39':"'"}[x.toLowerCase()];
      if(named!==undefined)return named;
      const n=x.toLowerCase().startsWith('#x')?parseInt(x.slice(2),16):parseInt(x.slice(1),10);
      return Number.isInteger(n)&&n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):'';
    });
  // Remove Markdown syntax while keeping its words, ordinary punctuation and template variables.
  t=t.replace(/^\s{0,3}(`{3,}|~{3,})[^\n]*$/gm,'')
    .replace(/^[ \t]{0,3}#{1,6}[ \t]*(?=\S)/gm,'')
    .replace(/^[ \t]{0,3}(?:>[ \t]?)+/gm,'')
    .replace(/^[ \t]*(?:[-+*][ \t]+)\s*(?:\[[ xX]\][ \t]*)?/gm,'• ')
    .replace(/^[ \t]*(?:[-*_][ \t]*){3,}$/gm,'')
    .replace(/!?\[([^\]\n]+)\]\([^\n)]*\)/g,'$1')
    .replace(/\*\*([^*\n]+)\*\*|__([^_\n]+)__/g,(_,a,b)=>a??b)
    .replace(/~~([^~\n]+)~~/g,'$1')
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g,'$1')
    .replace(/(?<![\w_])_([^_\n]+)_(?![\w_])/g,'$1')
    .replace(/`([^`\n]+)`/g,'$1')
    .replace(/[ \t]+$/gm,'').replace(/\n{3,}/g,'\n\n').trim();
  return t;
}
export function normalizeMessages(raw,characterName=''){
  if(!Array.isArray(raw))return [];
  const header=raw.find(x=>x&&typeof x==='object'&&typeof x.mes!=='string')||{};
  return raw.filter(x=>x&&typeof x.mes==='string').map((x,i)=>{
    const user=x.is_user===true||x.is_user==='true';
    const system=x.is_system===true||x.is_system==='true';
    return {index:i,role:system?'system':user?'user':'character',name:clean(x.name)||(system?'系统':user?clean(header.user_name)||'你':clean(header.character_name)||characterName||'角色'),text:chatText(x.mes),date:stamp(x.send_date)};
  });
}
const obj=v=>v && typeof v==='object' && !Array.isArray(v)?v:{};
const validId=v=>typeof v==='string'&&v.length>0&&v.length<=1000&&!/[\x00\r\n]/.test(v);
const safeText=(v,n=1200)=>str(v).slice(0,n);
const uniq=a=>[...new Set(a)];
const limitArray=(a,n=50000)=>Array.isArray(a)?a.slice(0,n):[];
const meta=(v,kind)=> {
  v=obj(v); const out={label:safeText(v.label,150),note:safeText(v.note,3000),favorite:v.favorite===true,tags:uniq(limitArray(v.tags,30).filter(x=>typeof x==='string').map(x=>x.trim().slice(0,50)).filter(Boolean))};
  if(kind==='story') {out.status=['ongoing','finished','paused'].includes(v.status)?v.status:'ongoing';out.greeting=safeText(v.greeting,150);}
  return out;
};
export function defaults(){return {schema:SCHEMA,groups:[],cards:{},stories:{},ignored:[],settings:{theme:'paper',font:14,density:'cozy',home:'people',sort:'recent'}};}
export function validateState(input,{strict=false}={}){
  if(!input||typeof input!=='object'||Array.isArray(input)||input.schema!==SCHEMA){if(strict)throw Error('不是重写本 v1 归档文件');return defaults();}
  const out=defaults(),used=new Set(),gids=new Set();
  for(const raw of limitArray(input.groups,20000)){
    if(!raw||!validId(raw.id)||gids.has(raw.id))continue;
    const members=uniq(limitArray(raw.members,20000).filter(validId)).filter(x=>!used.has(x));
    if(!members.length)continue;members.forEach(x=>used.add(x));gids.add(raw.id);
    out.groups.push({id:raw.id,members,primary:members.includes(raw.primary)?raw.primary:members[0],...meta(raw,'group')});
  }
  for(const [k,v] of Object.entries(obj(input.cards)).slice(0,50000))if(k.startsWith('card:')&&validId(k.slice(5)))out.cards[k]=meta(v,'card');
  for(const [k,v] of Object.entries(obj(input.stories)).slice(0,50000)){try{const a=JSON.parse(k);if(Array.isArray(a)&&a.length===2&&a.every(validId))out.stories[storyKey(...a)]=meta(v,'story');}catch{}}
  for(const p of limitArray(input.ignored)){try{const a=JSON.parse(p);if(Array.isArray(a)&&a.length===2&&a.every(validId)&&a[0]!==a[1])out.ignored.push(pairKey(...a));}catch{}}
  out.ignored=uniq(out.ignored);
  const s=obj(input.settings);
  out.settings={theme:['paper','dark','sage'].includes(s.theme)?s.theme:'paper',font:Math.min(20,Math.max(12,Number(s.font)||14)),density:['cozy','compact','list'].includes(s.density)?s.density:'cozy',home:s.home==='stories'?'stories':'people',sort:['recent','name','versions'].includes(s.sort)?s.sort:'recent'};
  return out;
}
export function normalizeCard(raw){
  const d=obj(raw.data), legacy=obj(raw);
  const field=k=>d[k]??legacy[k]??'';
  const greetingSource={main:field('first_mes'),alternatives:d.alternate_greetings??legacy.alternate_greetings??[]};
  const greetings=[greetingSource.main,...limitArray(greetingSource.alternatives,500)].map(str).filter(x=>x.trim());
  const fields={name:field('name'),description:field('description'),personality:field('personality'),scenario:field('scenario'),mes_example:field('mes_example'),system_prompt:field('system_prompt'),post_history_instructions:field('post_history_instructions'),creator_notes:field('creator_notes'),creator:field('creator'),character_version:field('character_version'),tags:field('tags'),character_book:d.character_book??legacy.character_book??'',world:d.extensions?.world??legacy.extensions?.world??''};
  // Compare all card data fields exposed by the API, including extension settings.
  // Do not confuse profile/runtime metadata (avatar file, favorite, dates) with card content.
  const extensions=obj(d.extensions??legacy.extensions);
  fields.card_extensions=Object.fromEntries(Object.entries(extensions).filter(([k])=>!['world','fav'].includes(k)));
  fields.other_fields=Object.fromEntries(Object.entries(d).filter(([k])=>!Object.prototype.hasOwnProperty.call(fields,k)&&!['first_mes','alternate_greetings','extensions','fav','card_extensions','other_fields'].includes(k)));
  for(const k of ['talkativeness','depth_prompt','group_only_greetings','nickname'])if(!Object.prototype.hasOwnProperty.call(fields.other_fields,k)&&legacy[k]!==undefined)fields.other_fields[k]=legacy[k];
  return {id:str(raw.avatar),name:clean(field('name'))||str(raw.avatar),creator:str(field('creator')),authorVersion:str(field('character_version')),tags:limitArray(field('tags'),100).map(str),date:stamp(raw.date_added)||stamp(raw.create_date),recent:stamp(raw.date_last_chat),chatSize:raw.chat_size,favorite:raw.fav===true||raw.fav==='true'||d.extensions?.fav===true,shallow:raw.shallow===true,fields,greetings,greetingSource};
}
export function normalizeStory(raw,avatar){
  const file=fileId(raw.file_id??raw.file_name);if(!file)return null;
  const count=Number(raw.chat_items??raw.message_count);
  return {id:storyKey(avatar,file),avatar,file,count:Number.isFinite(count)&&count>=0?count:null,date:stamp(raw.last_mes),preview:chatText(raw.mes??raw.preview_message??raw.match_message).replace(/\s+/g,' ').slice(0,700),size:str(raw.file_size)};
}
export function getGroups(cards,state){
  const map=new Map(cards.map(c=>[c.id,c])),seen=new Set(),groups=[];
  for(const g of state.groups){
    const members=g.members.map(id=>map.get(id)).filter(Boolean);if(!members.length)continue;
    members.forEach(c=>seen.add(c.id));
    const primary=map.get(g.primary)||members[0];
    groups.push({...g,members,primary,missing:g.members.length-members.length,name:g.label||primary.name,virtual:true});
  }
  for(const c of cards)if(!seen.has(c.id)){
    const m=state.cards[cardKey(c.id)]||{};
    groups.push({id:'single:'+c.id,members:[c],primary:c,name:m.label||c.name,note:m.note||'',tags:m.tags||c.tags,favorite:m.favorite??c.favorite,missing:0,virtual:false});
  }
  return groups;
}
export function groupOf(state,id){return state.groups.find(g=>g.members.includes(id));}
export function join(state,ids,name=''){
  ids=uniq(ids);if(ids.length<2)throw Error('至少选择两张角色卡');
  const involved=state.groups.filter(g=>g.members.some(id=>ids.includes(id)));
  const first=involved[0];
  const members=uniq([...involved.flatMap(g=>g.members),...ids]);
  const g={id:first?.id||'archive-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),members,primary:first?.primary||ids[0],label:name.trim()||first?.label||'',note:involved.map(x=>x.note).filter(Boolean).join('\n\n').slice(0,3000),favorite:involved.some(x=>x.favorite),tags:uniq(involved.flatMap(x=>x.tags||[])).slice(0,30)};
  state.groups=state.groups.filter(x=>!involved.includes(x));state.groups.push(g);return g;
}
export function detach(state,id){
  const g=groupOf(state,id);if(!g)return;
  g.members=g.members.filter(x=>x!==id);
  if(g.primary===id)g.primary=g.members[0];
  if(!g.members.length)state.groups=state.groups.filter(x=>x!==g);
}
function canonical(v){
  if(Array.isArray(v))return JSON.stringify(['array',v.map(canonical)]);
  if(v&&typeof v==='object')return JSON.stringify(['object',Object.keys(v).sort().map(k=>[k,canonical(v[k])])]);
  return JSON.stringify([typeof v,typeof v==='string'?v.replace(/\r\n/g,'\n'):v]);
}
const greetingSig=c=>canonical(c.greetingSource??c.greetings);
const CORE=['description','personality','scenario','mes_example','system_prompt','post_history_instructions'];
export const coreText=c=>CORE.map(k=>norm(c.fields[k])).join('\n').trim();
export const normalizedName=c=>norm(c.name).replace(/\s*(?:[（(]\d+[)）]|[_-]\d+|\bv(?:er(?:sion)?)?\.?\s*\d+(?:\.\d+)*)$/i,'').replace(/[\s\p{P}]+/gu,'');
export function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
function grams(s){ const a=new Set();s=s.slice(0,14000);for(let i=0;i<s.length-1;i++)a.add(s.slice(i,i+2));return a; }
function dice(a,b){if(!a.size||!b.size)return 0;let n=0;for(const g of a)if(b.has(g))n++;return 2*n/(a.size+b.size);}
export function diff(a,b){
 const labels={name:'角色名称',description:'人物描述',personality:'性格',scenario:'场景',mes_example:'对话示例',system_prompt:'系统提示词',post_history_instructions:'历史后指令',creator_notes:'作者备注',creator:'作者',character_version:'作者版本号',tags:'标签',character_book:'内嵌世界书',world:'关联世界书名称',card_extensions:'角色扩展设置',other_fields:'其他卡片字段'};
 const fields=Object.keys(labels).map(k=>({key:k,label:labels[k],changed:canonical(a.fields[k])!==canonical(b.fields[k]),before:a.fields[k],after:b.fields[k]}));
 const exactText=v=>str(v).replace(/\r\n/g,'\n');const left=new Set(a.greetings.map(exactText)),right=new Set(b.greetings.map(exactText));
 const added=uniq(b.greetings.filter(x=>!left.has(exactText(x)))),removed=uniq(a.greetings.filter(x=>!right.has(exactText(x))));
 const orderChanged=greetingSig(a)!==greetingSig(b);
 return {fields,added,removed,orderChanged,unknown:a.shallow||b.shallow};
}
export function findCandidates(cards,state){
 const prepared=cards.map(c=>{const core=coreText(c);return {c,core,name:normalizedName(c),g:grams(core),sig:canonical(c.fields),greeting:greetingSig(c)};});
 const byName=new Map(),byCore=new Map(),pairs=new Set(),out=[],ignored=new Set(state.ignored),membership=new Map(state.groups.flatMap(g=>g.members.map(id=>[id,g.id])));
 for(const p of prepared){
   for(const [m,key] of [[byName,p.name],[byCore,!p.c.shallow&&p.core.length>=24?hash(p.core):'']]) {
     if(!key)continue; const prior=m.get(key)||[];for(const q of prior){const pk=pairKey(p.c.id,q.c.id);if(pairs.has(pk)||ignored.has(pk)||(membership.has(p.c.id)&&membership.get(p.c.id)===membership.get(q.c.id)))continue;pairs.add(pk);
      const a=q.c,b=p.c,known=!a.shallow&&!b.shallow,exact=known&&p.core.length>=24&&p.core===q.core;
      const sameName=p.name===q.name;const sim=known?dice(p.g,q.g):0;
      let kind,reason,score;
      if(known&&sameName&&p.sig===q.sig&&p.greeting===q.greeting){kind='duplicate';reason='已读取的卡片字段及开场白一致';score=100;}
      else if(known&&sameName&&p.sig===q.sig){kind='greetings';reason='仅开场白不同，其余已读取字段一致';score=96;}
      else if(exact){kind='similar';reason='核心人设一致，但其他字段有变化';score=94;}
      else if(sameName&&sim>=.65){kind='similar';reason='同名，核心人设文本高度相似';score=Math.round(60+sim*30);}
      else if(sameName){kind='name';reason=known?'同名，但人设可能不同':'同名，详细字段尚未读取';score=40;}
      else continue;
      out.push({key:pk,a,b,kind,reason,score});
     }prior.push(p);m.set(key,prior);
   }
 }
 return out.sort((a,b)=>b.score-a.score||a.a.name.localeCompare(b.a.name,'zh-CN'));
}
export const candidateLabels={duplicate:'内容一致',greetings:'开场差异',similar:'高度相似',name:'同名待核对'};
export const candidateMatches=(r,condition)=>condition==='all'||condition==='safe'&&['duplicate','greetings'].includes(r.kind)||r.kind===condition;
// Selected pairs form connected components, not one mega archive. Existing archive members
// are indivisible until explicitly detached. Strict batches skip incompatible components.
export function planBatch(pairs,cards,state,condition='all'){
 const byId=new Map(cards.map(c=>[c.id,c])),parent=new Map(),membership=new Map();
 for(const g of state.groups)for(const id of g.members)membership.set(id,g);
 const root=id=>{if(!parent.has(id))parent.set(id,id);let r=id;while(parent.get(r)!==r)r=parent.get(r);while(parent.get(id)!==id){const n=parent.get(id);parent.set(id,r);id=n;}return r;};
 const link=(a,b)=>{const x=root(a),y=root(b);if(x!==y)parent.set(y,x);};
 const selected=new Set(),valid=pairs.filter(r=>candidateMatches(r,condition)&&byId.has(r.a.id)&&byId.has(r.b.id));
 for(const r of valid){const a=r.a.id,b=r.b.id;selected.add(a);selected.add(b);link(a,b);for(const id of [a,b])for(const member of membership.get(id)?.members||[])link(id,member);}
 const components=new Map();
 for(const id of parent.keys()){const r=root(id);if(!components.has(r))components.set(r,{ids:[],pairs:[]});components.get(r).ids.push(id);}
 for(const p of valid)components.get(root(p.a.id)).pairs.push(p);
 const ready=[],skipped=[];
 for(const c of components.values()){
   const members=c.ids.map(id=>byId.get(id));const groups=[...new Set(c.ids.map(id=>membership.get(id)).filter(Boolean))];
   const known=members.every(x=>x&&!x.shallow);
   const sig=known?canonical(members[0].fields):'',gsig=known?greetingSig(members[0]):'';
   const sameFields=known&&members.every(x=>canonical(x.fields)===sig);
   const sameGreetings=known&&members.every(x=>greetingSig(x)===gsig);
   const strict=['safe','duplicate','greetings'].includes(condition);
   const reason=!known?'含未读取或缺失的旧版本':!sameFields?'存在开场白以外的字段差异':condition==='duplicate'&&!sameGreetings?'已有版本的开场白不一致':'';
   const entry={...c,groups:groups.map(g=>g.id),extra:c.ids.filter(id=>!selected.has(id)).length,review:!known||!sameFields,reason,kind:!known?'name':sameFields?(sameGreetings?'duplicate':'greetings'):'similar',name:groups[0]?.label||members.find(Boolean)?.name||c.ids[0]};
   if(strict&&reason)skipped.push(entry);else ready.push(entry);
 }
 return {ready,skipped,pairs:valid.length,cardCount:ready.reduce((n,c)=>n+c.ids.length,0)};
}
export function greetingsFor(cards){
 const map=new Map();
 for(const c of cards)for(const [i,g] of c.greetings.entries()){
   const key=norm(g);let entry=map.get(key);if(!entry){entry={id:'g:'+hash(key)+':'+key.length,text:g,sources:[]};map.set(key,entry);}
   entry.sources.push({avatar:c.id,index:i});
 }
 return [...map.values()];
}
export function matchGreeting(first,greetings,charName,userName){
 const t=norm(first);if(!t)return null;
 const hits=greetings.filter(g=>norm(g.text)===t||norm(g.text.replace(/\{\{char\}\}/gi,()=>charName).replace(/\{\{user\}\}/gi,()=>userName))===t);
 return hits.length===1?hits[0].id:null;
}
