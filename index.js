// Generated bundle; development sources included.
const SCHEMA = 1;
const str = (v) => typeof v === 'string' ? v : v == null ? '' : typeof v === 'number' ? String(v) : '';
const norm = (v) => str(v).normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const clean = (v) => str(v).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const fileId = (v) => str(v).replace(/\.jsonl$/i, '');
const storyKey = (avatar,file) => JSON.stringify([avatar,fileId(file)]);
const cardKey = avatar => 'card:' + avatar;
const pairKey = (a,b) => JSON.stringify([a,b].sort());
const escape = (v) => str(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp = (v) => {
  if (typeof v==='number') return Number.isFinite(v) ? v : 0;
  const n=Date.parse(str(v)); if(Number.isFinite(n)) return n;
  const m=str(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ @T]+(\d{1,2})[h:](\d{1,2})/);
  return m ? new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]).getTime() : 0;
};
const dateText = v => { const n=stamp(v);return n?new Date(n).toLocaleDateString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'}):'日期未知'; };
// Only shorten filenames that match the stock SillyTavern timestamp suffix.
function displayStoryTitle(file){
  const original=str(file);
  const m=original.match(/^(.*?)\s+-\s+(\d{4})-(\d{2})-(\d{2})@(\d{2})h(\d{2})m(?:\d{2}s)?(?:\d+ms)?$/i);
  return m?m[1]+' · '+m[2]+'/'+m[3]+'/'+m[4]+' '+m[5]+':'+m[6]:original;
}
// Display-only formatting. Do not use this to change saved documents or exact-comparison keys.
function chatText(v){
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
function normalizeMessages(raw,characterName=''){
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
function defaults(){return {schema:SCHEMA,groups:[],cards:{},stories:{},ignored:[],settings:{theme:'paper',font:14,density:'cozy',home:'people',sort:'recent'}};}
function validateState(input,{strict=false}={}){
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
function normalizeCard(raw){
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
function normalizeStory(raw,avatar){
  const file=fileId(raw.file_id??raw.file_name);if(!file)return null;
  const count=Number(raw.chat_items??raw.message_count);
  return {id:storyKey(avatar,file),avatar,file,count:Number.isFinite(count)&&count>=0?count:null,date:stamp(raw.last_mes),preview:chatText(raw.mes??raw.preview_message??raw.match_message).replace(/\s+/g,' ').slice(0,700),size:str(raw.file_size)};
}
function getGroups(cards,state){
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
function groupOf(state,id){return state.groups.find(g=>g.members.includes(id));}
function join(state,ids,name=''){
  ids=uniq(ids);if(ids.length<2)throw Error('至少选择两张角色卡');
  const involved=state.groups.filter(g=>g.members.some(id=>ids.includes(id)));
  const first=involved[0];
  const members=uniq([...involved.flatMap(g=>g.members),...ids]);
  const g={id:first?.id||'archive-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),members,primary:first?.primary||ids[0],label:name.trim()||first?.label||'',note:involved.map(x=>x.note).filter(Boolean).join('\n\n').slice(0,3000),favorite:involved.some(x=>x.favorite),tags:uniq(involved.flatMap(x=>x.tags||[])).slice(0,30)};
  state.groups=state.groups.filter(x=>!involved.includes(x));state.groups.push(g);return g;
}
function detach(state,id){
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
const coreText=c=>CORE.map(k=>norm(c.fields[k])).join('\n').trim();
const normalizedName=c=>norm(c.name).replace(/\s*(?:[（(]\d+[)）]|[_-]\d+|\bv(?:er(?:sion)?)?\.?\s*\d+(?:\.\d+)*)$/i,'').replace(/[\s\p{P}]+/gu,'');
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
function grams(s){ const a=new Set();s=s.slice(0,14000);for(let i=0;i<s.length-1;i++)a.add(s.slice(i,i+2));return a; }
function dice(a,b){if(!a.size||!b.size)return 0;let n=0;for(const g of a)if(b.has(g))n++;return 2*n/(a.size+b.size);}
function diff(a,b){
 const labels={name:'角色名称',description:'人物描述',personality:'性格',scenario:'场景',mes_example:'对话示例',system_prompt:'系统提示词',post_history_instructions:'历史后指令',creator_notes:'作者备注',creator:'作者',character_version:'作者版本号',tags:'标签',character_book:'内嵌世界书',world:'关联世界书名称',card_extensions:'角色扩展设置',other_fields:'其他卡片字段'};
 const fields=Object.keys(labels).map(k=>({key:k,label:labels[k],changed:canonical(a.fields[k])!==canonical(b.fields[k]),before:a.fields[k],after:b.fields[k]}));
 const exactText=v=>str(v).replace(/\r\n/g,'\n');const left=new Set(a.greetings.map(exactText)),right=new Set(b.greetings.map(exactText));
 const added=uniq(b.greetings.filter(x=>!left.has(exactText(x)))),removed=uniq(a.greetings.filter(x=>!right.has(exactText(x))));
 const orderChanged=greetingSig(a)!==greetingSig(b);
 return {fields,added,removed,orderChanged,unknown:a.shallow||b.shallow};
}
function findCandidates(cards,state){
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
const candidateLabels={duplicate:'内容一致',greetings:'开场差异',similar:'高度相似',name:'同名待核对'};
const candidateMatches=(r,condition)=>condition==='all'||condition==='safe'&&['duplicate','greetings'].includes(r.kind)||r.kind===condition;
// Selected pairs form connected components, not one mega archive. Existing archive members
// are indivisible until explicitly detached. Strict batches skip incompatible components.
function planBatch(pairs,cards,state,condition='all'){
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
function greetingsFor(cards){
 const map=new Map();
 for(const c of cards)for(const [i,g] of c.greetings.entries()){
   const key=norm(g);let entry=map.get(key);if(!entry){entry={id:'g:'+hash(key)+':'+key.length,text:g,sources:[]};map.set(key,entry);}
   entry.sources.push({avatar:c.id,index:i});
 }
 return [...map.values()];
}
function matchGreeting(first,greetings,charName,userName){
 const t=norm(first);if(!t)return null;
 const hits=greetings.filter(g=>norm(g.text)===t||norm(g.text.replace(/\{\{char\}\}/gi,()=>charName).replace(/\{\{user\}\}/gi,()=>userName))===t);
 return hits.length===1?hits[0].id:null;
}
// Display-only structured comparison and bounded text diff. No card writes.
const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function rawEqual(a,b){
  if(a===b)return true;
  if(typeof a==='string'&&typeof b==='string')return a.replace(/\r\n/g,'\n')===b.replace(/\r\n/g,'\n');
  if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>rawEqual(v,b[i]));
  if(isRecord(a)&&isRecord(b)){const ak=Object.keys(a),bk=Object.keys(b);return ak.length===bk.length&&ak.every(k=>own(b,k)&&rawEqual(a[k],b[k]));}
  return false;
}
function rawDisplay(v){
  return v===undefined?'':typeof v==='string'?v:JSON.stringify(v,null,2)??'';
}
const propLabels={id:'条目标识',uid:'条目标识',name:'名称',comment:'条目标题',title:'标题',description:'描述',content:'正文',keys:'主要触发词',key:'主要触发词',secondary_keys:'次要触发词',keysecondary:'次要触发词',key_secondary:'次要触发词',enabled:'启用',disable:'禁用',constant:'常驻激活',selective:'选择性触发',insertion_order:'插入顺序',order:'顺序',position:'插入位置',use_regex:'正则匹配',extensions:'扩展设置',exclude_recursion:'排除递归',prevent_recursion:'阻止递归',display_index:'显示顺序',probability:'触发概率',useProbability:'启用概率',depth:'插入深度',scan_depth:'扫描深度',token_budget:'Token 预算',recursive_scanning:'递归扫描',case_sensitive:'区分大小写',match_whole_words:'全词匹配',group:'分组',group_weight:'分组权重',role:'消息角色',sticky:'粘滞',cooldown:'冷却',delay:'延迟',automation_id:'自动化 ID',vectorized:'向量化',ignore_budget:'忽略预算'};
function propName(k){return propLabels[k]||k.replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2');}
function valueRead(v,key=''){
  if(v===undefined||v===null)return '';
  if(typeof v==='boolean')return v?'是':'否';
  if(typeof v==='number')return String(v);
  if(typeof v==='string')return chatText(v);
  if(Array.isArray(v)){
    if(v.every(x=>typeof x==='string'))return v.map(chatText).filter(Boolean).join('、');
    return v.map(x=>valueRead(x,key)).filter(Boolean).join('\n');
  }
  if(isRecord(v))return Object.entries(v).map(([k,x])=>propName(k)+'：'+valueRead(x,k)).join('\n');
  return str(v);
}
function pushDiff(out,op,text){if(!text)return;const prev=out[out.length-1];if(prev?.op===op)prev.text+=text;else out.push({op,text});}
// Myers shortest edit path, bounded to avoid freezing a huge changed field.
function myers(a,b,maxD=420){
  const n=a.length,m=b.length;
  if(!n)return b.length?[{op:'add',text:b.join('')}]:[];
  if(!m)return [{op:'remove',text:a.join('')}];
  let v=new Map([[1,0]]),trace=[],steps=0;
  const max=Math.min(maxD,n+m);
  for(let d=0;d<=max;d++){
    const curr=new Map();
    for(let k=-d;k<=d;k+=2){
      let x=(k===-d||(k!==d&&(v.get(k-1)??-1)<(v.get(k+1)??-1)))?(v.get(k+1)??0):(v.get(k-1)??0)+1;
      let y=x-k;
      while(x<n&&y<m&&a[x]===b[y]){x++;y++;if(++steps>1800000)return null;}
      curr.set(k,x);
      if(++steps>1800000)return null;
      if(x>=n&&y>=m){
        trace.push(curr);
        const rev=[];let px=n,py=m;
        for(let dd=d;dd>0;dd--){
          const prev=trace[dd-1],kk=px-py;
          const pk=(kk===-dd||(kk!==dd&&(prev.get(kk-1)??-1)<(prev.get(kk+1)??-1)))?kk+1:kk-1;
          const xx=prev.get(pk),yy=xx-pk;
          while(px>xx&&py>yy){rev.push(['equal',a[px-1]]);px--;py--;}
          if(px===xx){rev.push(['add',b[py-1]]);py--;}
          else{rev.push(['remove',a[px-1]]);px--;}
        }
        while(px>0&&py>0){rev.push(['equal',a[--px]]);py--;}
        const final=[];for(let i=rev.length-1;i>=0;i--)pushDiff(final,rev[i][0],rev[i][1]);
        return final;
      }
    }
    trace.push(curr);v=curr;
  }
  return null;
}
function tokenDiff(a,b,maxD){
  let start=0,end=0;
  while(start<a.length&&start<b.length&&a[start]===b[start])start++;
  while(end<a.length-start&&end<b.length-start&&a[a.length-end-1]===b[b.length-end-1])end++;
  const out=[];
  pushDiff(out,'equal',a.slice(0,start).join(''));
  const x=a.slice(start,a.length-end),y=b.slice(start,b.length-end);
  const middle=myers(x,y,maxD);
  if(middle){for(const p of middle)pushDiff(out,p.op,p.text);}
  else{pushDiff(out,'remove',x.join(''));pushDiff(out,'add',y.join(''));}
  if(end)pushDiff(out,'equal',a.slice(a.length-end).join(''));
  return out;
}
const toLines=s=>s.match(/[^\n]*\n|[^\n]+$/g)||[];
// First align lines, then refine modified blocks to exact characters.
// All input is preserved in the two projections, including added/deleted spaces.
function textDiff(left,right){
  left=str(left);right=str(right);if(left===right)return left?[{op:'equal',text:left}]:[];
  const coarse=tokenDiff(toLines(left),toLines(right),260),out=[];
  let a='',b='';
  const flush=()=>{if(a||b){for(const p of tokenDiff(Array.from(a),Array.from(b),500))pushDiff(out,p.op,p.text);a='';b='';}};
  for(const p of coarse){if(p.op==='equal'){flush();pushDiff(out,'equal',p.text);}else if(p.op==='remove')a+=p.text;else b+=p.text;}
  flush();return out;
}
function diffHunks(ops,full=false,context=88){
  if(!ops.some(p=>p.op!=='equal'))return [];
  if(full)return [ops];
  const result=[];let current=[],hasChange=false;
  const flush=()=>{if(hasChange)result.push(current);current=[];hasChange=false;};
  for(const p of ops){
    if(p.op!=='equal'){current.push({...p});hasChange=true;continue;}
    if(p.text.length>context*2){
      if(hasChange){current.push({op:'equal',text:p.text.slice(0,context)});flush();}
      current=[{op:'equal',text:p.text.slice(-context)}];
    }else if(!hasChange&&current.length===0){current=[{op:'equal',text:p.text.slice(-context)}];}
    else current.push({...p});
  }
  if(hasChange){const last=current[current.length-1];if(last?.op==='equal'&&last.text.length>context)last.text=last.text.slice(0,context);flush();}
  return result;
}
function bookObject(v){
  if(typeof v==='string'&&v.trim()){try{const parsed=JSON.parse(v);if(isRecord(parsed)||Array.isArray(parsed))return parsed;}catch{}}
  return v;
}
function entryRows(v){
  v=bookObject(v);
  const raw=Array.isArray(v)?v:isRecord(v)?v.entries:undefined;
  if(Array.isArray(raw))return raw.map((e,i)=>({raw:e,index:i,implicit:''}));
  if(isRecord(raw))return Object.entries(raw).map(([k,e],i)=>({raw:e,index:i,implicit:k}));
  return [];
}
function entryInfo(row){
  const e=isRecord(row.raw)?row.raw:{content:row.raw};
  const title=str(e.comment||e.title||e.name).trim();
  const id=e.id??e.uid??(row.implicit||undefined);
  const keys=e.keys??e.key??[];
  return {...row,e,title,id:id===undefined?'':String(id),keys:valueRead(keys),text:e.content??e.text??e.entry??''};
}
const normKey=v=>str(v).toLowerCase().replace(/\s+/g,' ').trim();
function flattenSettings(value,prefix='',out=new Map()){
  if(isRecord(value)&&Object.keys(value).length){
    for(const [k,v] of Object.entries(value))flattenSettings(v,prefix?prefix+'.'+k:k,out);
  }else if(prefix||value!==undefined&&value!==''&&value!==null&&!(isRecord(value)&&!Object.keys(value).length))out.set(prefix||'值',value);
  return out;
}
function settingDiff(a,b,omit=[]){
  const aa=isRecord(a)?Object.fromEntries(Object.entries(a).filter(([k])=>!omit.includes(k))):a;
  const bb=isRecord(b)?Object.fromEntries(Object.entries(b).filter(([k])=>!omit.includes(k))):b;
  const x=flattenSettings(aa),y=flattenSettings(bb);
  return [...new Set([...x.keys(),...y.keys()])].filter(k=>!rawEqual(x.get(k),y.get(k))).map(k=>({key:k,label:k.split('.').map(propName).join(' / '),before:x.get(k),after:y.get(k)}));
}
function compareBook(left,right){
  const a=bookObject(left),b=bookObject(right),aa=entryRows(a).map(entryInfo),bb=entryRows(b).map(entryInfo);
  const leftSet=new Set(aa.map((_,i)=>i)),rightSet=new Set(bb.map((_,i)=>i)),pairs=[];
  const link=(i,j)=>{pairs.push([aa[i],bb[j]]);leftSet.delete(i);rightSet.delete(j);};
  // Match only unique identifiers. Titles first, then explicit entry IDs and trigger words.
  // Identical ambiguous entries are matched by structure; otherwise keep them separate.
  for(const key of [x=>normKey(x.title),x=>x.id,x=>normKey(x.keys)]){
    const l=new Map(),r=new Map();
    for(const i of leftSet){const k=key(aa[i]);if(k)l.set(k,[...(l.get(k)||[]),i]);}
    for(const j of rightSet){const k=key(bb[j]);if(k)r.set(k,[...(r.get(k)||[]),j]);}
    for(const [k,li] of l){const ri=r.get(k);if(li.length===1&&ri?.length===1)link(li[0],ri[0]);}
  }
  for(const i of [...leftSet]){const j=[...rightSet].find(j=>rawEqual(aa[i].raw,bb[j].raw));if(j!==undefined)link(i,j);}
  const moved=pairs.slice().sort((x,y)=>x[0].index-y[0].index).some((p,i,arr)=>i>0&&p[1].index<arr[i-1][1].index);
  const omit=['content','text','entry'];
  const entries=pairs.map(([l,r])=>({left:l,right:r,kind:rawEqual(l.raw,r.raw)?'same':'changed',title:r.title||l.title||r.keys||l.keys||'条目 '+(r.index+1),settings:settingDiff(l.e,r.e,omit)}));
  for(const i of leftSet){const l=aa[i];entries.push({left:l,right:null,kind:'remove',title:l.title||l.keys||'条目 '+(l.index+1),settings:settingDiff(l.e,{},omit)});}
  for(const j of rightSet){const r=bb[j];entries.push({left:null,right:r,kind:'add',title:r.title||r.keys||'条目 '+(r.index+1),settings:settingDiff({},r.e,omit)});}
  entries.sort((x,y)=>(x.right?.index??x.left?.index??0)-(y.right?.index??y.left?.index??0));
  const strip=x=>isRecord(x)?Object.fromEntries(Object.entries(x).filter(([k])=>k!=='entries')):Array.isArray(x)?{}:x;
  return {entries,settings:settingDiff(strip(a),strip(b)),moved,leftCount:aa.length,rightCount:bb.length,structured:aa.length>0||bb.length>0||(isRecord(a)&&own(a,'entries'))||(isRecord(b)&&own(b,'entries'))};
}
function greetingSim(a,b){
  a=chatText(a);b=chatText(b);if(a===b)return 1;
  const grams=s=>{const set=new Set();for(let i=0;i<s.length-1&&i<12000;i++)set.add(s.slice(i,i+2));return set;};
  const x=grams(a),y=grams(b);if(!x.size||!y.size)return 0;
  let n=0;for(const k of x)if(y.has(k))n++;return 2*n/(x.size+y.size);
}
function compareGreetings(a,b){
  const used=new Set(),rows=[];
  const exact=(x,y)=>rawEqual(x,y);
  const left=[];
  a.forEach((t,i)=>{const j=b.findIndex((v,j)=>!used.has(j)&&exact(t,v));if(j>=0){used.add(j);rows.push({left:t,right:b[j],i,j,kind:'same'});}else left.push(i);});
  // A greedy similarity match is only a suggestion and is labeled as such in the UI.
  for(const i of left){let best=-1,score=.60;
    const choices=b.length>100?[i]:b.map((_,j)=>j);
    for(const j of choices){if(j<0||j>=b.length||used.has(j))continue;const s=greetingSim(a[i],b[j]);if(s>score){score=s;best=j;}}
    if(best>=0){used.add(best);rows.push({left:a[i],right:b[best],i,j:best,kind:'changed'});}
    else rows.push({left:a[i],right:undefined,i,j:-1,kind:'remove'});
  }
  b.forEach((t,j)=>{if(!used.has(j))rows.push({left:undefined,right:t,i:-1,j,kind:'add'});});
  rows.sort((x,y)=>(x.j<0?x.i:x.j)-(y.j<0?y.i:y.j));
  return {rows,moved:rows.filter(x=>x.kind==='same').some(x=>x.i!==x.j)};
}
// Disposable browser-local index/navigation cache. Durable archives stay in extensionSettings.
// A random, user-specific cache locator prevents multiple ST accounts on one origin sharing indexes.
const CACHE_VERSION=1;
const cacheMemory=new Map();
const transientScopes=new WeakMap();
function accountCacheScope(settings,canSave,saveSettings){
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
function browserCache(scope){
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
function cardIndexStamp(c){return JSON.stringify([c.date||0,c.recent||0,c.chatSize??null]);}
function restoreIndex(raw){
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
function indexSnapshot(map,info,auto){return {entries:[...map].map(([id,rows])=>[id,rows,info.get(id)||'']),auto:!!auto};}
function restoreNavigation(raw,home='people'){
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
const NS='palimpsest_archive';
// The standard global context may not yet be ready when the extension menu is rendered.
let fallbackContext=null;
const ctx=()=>{try{const c=window.SillyTavern?.getContext?.();if(c)return c;}catch{}try{return fallbackContext?.();}catch{return null;}};
async function ensureArchiveContext(){
 if(ctx())return true;
 try{const mod=await import('/scripts/st-context.js');if(typeof mod.getContext==='function')fallbackContext=mod.getContext;}catch{}
 if(ctx())return true;
 try{const mod=await import('/scripts/extensions.js');if(typeof mod.getContext==='function')fallbackContext=mod.getContext;}catch{}
 return !!ctx();
}
function liveAdapter(){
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
function demoAdapter(){
 let initial=defaults();try{const raw=localStorage.getItem('palimpsest-demo-v1');if(raw)initial=validateState(JSON.parse(raw));}catch{}
 return {demo:true,cache:browserCache({key:'offline-demo',persistent:true}),load:()=>initial,save:s=>{initial=s;try{localStorage.setItem('palimpsest-demo-v1',JSON.stringify(s));}catch{}},canSave:()=>true,cards:async()=>demoCards.slice(),detail:async c=>c,avatar:()=>'',stories:async c=>demoRows.filter(s=>s.avatar===c.id),search:async(c,q)=>demoRows.filter(s=>s.avatar===c.id&&(s.file+s.preview).includes(q)),messages:async s=>{const name=demoCards.find(c=>c.id===s.avatar)?.name||'角色';return [{user_name:'Luna',character_name:name},{name,is_user:false,mes:s.first||s.preview},{name:'Luna',is_user:true,mes:'我们还要走多久？'},{name,is_user:false,mes:'他望向远处，停了一会儿。\n\n“只要你还想继续。”'},...Array.from({length:18},(_,i)=>({name:i%2===0?'Luna':name,is_user:i%2===0,mes:i%2===0?'我看着路旁昏黄的灯光，想起了之前的那个约定。':'他没有立刻回答，窗外的夜色安静得像一页尚未写完的故事。'})),{name:'Luna',is_user:true,mes:'那么，明天见。'},{name,is_user:false,mes:'“明天见。”他微微一笑。'}]},open:async()=>{throw Error('这是离线演示；安装插件后才会打开真实聊天。');}};
}
const E=escape;
const icon=(name)=>{const paths={close:'m6 6 12 12M18 6 6 18',people:'M4 5h16v14H4z M8 9h8m-8 4h8',stories:'M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z M12 6v14',scan:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5m5-3a3 3 0 1 0 6 0 3 3 0 1 0-6 0',settings:'M4 7h16M4 12h16M4 17h16M8 5v4m8 1v4m-6 1v4',search:'M16 16l5 5M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0',refresh:'M20 7v5h-5M4 17v-5h5M6 8a7 7 0 0 1 12-2l2 6M4 12l2 6a7 7 0 0 0 12-2',arrow:'m9 18 6-6-6-6',back:'m15 18-6-6 6-6',star:'m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z',layers:'m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5',check:'m5 12 4 4L19 6',download:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',edit:'M4 20h4L20 8l-4-4L4 16zM14 6l4 4',grid:'M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z'};return '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[name]||paths.arrow)+'"/></svg>';};
const enc=E;
const btn=(action,label,id='',cls='',extra='')=>'<button type="button" class="p-btn '+cls+'" data-action="'+action+'" data-id="'+enc(id)+'" '+extra+'>'+label+'</button>';
const tag=t=>'<span class="p-tag">'+E(t)+'</span>';
const empty=(title,sub='',action='')=>'<div class="p-empty"><div class="p-empty-icon">'+icon('stories')+'</div><h3>'+E(title)+'</h3>'+(sub?'<p>'+E(sub)+'</p>':'')+action+'</div>';
const excerpt=(v,n=140)=>{v=chatText(v).replace(/\s+/g,' ').trim();return v.length>n?v.slice(0,n)+'…':v;};
const option=(v,label,selected)=>'<option value="'+E(v)+'"'+(v===selected?' selected':'')+'>'+E(label)+'</option>';
const cardDate=c=>c.recent||c.date;
const idOwn=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const clone=x=>JSON.parse(JSON.stringify(x));
function mountArchive({adapter,css,onClose=()=>{},surfaceMode="root",deferStart=false}){
 const previousFocus=document.activeElement;
 let state,stateLoaded=false;
 try{state=validateState(adapter.load());stateLoaded=true;}catch{state=defaults();}
 const host=document.createElement('div');host.id='palimpsest-archive-host';
 // Mount above body so a theme's body transform/zoom cannot resize the archive.
 for(const [k,v] of Object.entries({position:'fixed',inset:'0',display:'block',visibility:'visible',opacity:'1','pointer-events':'auto','touch-action':'auto',width:'100%',height:'100%',top:'0',left:'0',right:'0',bottom:'0',zoom:'1','clip-path':'none',filter:'none','min-width':'0','min-height':'0','max-width':'none','max-height':'none',margin:'0',padding:'0',border:'0',transform:'none','box-sizing':'border-box','z-index':'2147483000',overflow:'hidden'}))host.style.setProperty(k,v,'important');
 // Browser dialogs can use the native top layer above ordinary document stacking.
 // Use our own dialog on demand; the archive still uses the same isolated shadow UI.
 const root=host.attachShadow({mode:'open'});
 let surface=null,mode=surfaceMode;
 if(mode==='native'){
   try{
     surface=document.createElement('dialog');surface.id='palimpsest-modal-surface';
     if(typeof surface.showModal!=='function')throw new Error('浏览器不支持原生弹层');
     for(const [k,v] of Object.entries({position:'fixed',inset:'0',display:'block',visibility:'visible',opacity:'1','pointer-events':'auto',width:'100%',height:'100%','min-width':'0','min-height':'0','max-width':'none','max-height':'none',margin:'0',padding:'0',border:'0',background:'transparent',transform:'none',filter:'none','clip-path':'none','box-sizing':'border-box',overflow:'hidden','z-index':'2147483000'}))surface.style.setProperty(k,v,'important');
     surface.setAttribute('aria-label','Palimpsest · 重写本');
     document.body.append(surface);surface.append(host);
     surface.showModal();
   }catch(e){
     surface?.remove();surface=null;mode='body';
     console.warn('[Palimpsest] 原生弹层不可用，使用普通浮层',e);
   }
 }
 if(!surface)(mode==='body'?document.body:document.documentElement).append(host);
 root.innerHTML='<style>'+css+'</style><div class="p-overlay"><section class="p-shell" role="dialog" aria-modal="true" aria-label="重写本"><header class="p-header"><div class="p-brand"><span class="p-mark">P<span>.</span></span><div><div class="p-wordmark">Palimpsest</div><div class="p-subtitle">重写本 · 私人档案馆</div></div></div><div class="p-head-actions">'+btn('refresh',icon('refresh')+'<span>刷新</span>','','p-icon','title="刷新角色列表" aria-label="刷新角色列表"')+btn('close',icon('close'),'','p-icon','title="关闭" aria-label="关闭"')+'</div></header><div class="p-layout"><nav class="p-nav" aria-label="档案导航"></nav><main class="p-main"><div class="p-toolbar"></div><div class="p-content" tabindex="-1"></div></main></div><div class="p-status" role="status" aria-live="polite"></div><div class="p-toast" role="status" aria-live="polite"></div><input type="file" class="p-import" accept=".json,application/json" hidden></section></div>';
 const $=sel=>root.querySelector(sel),content=$('.p-content'),toolbar=$('.p-toolbar'),nav=$('.p-nav');
 let cached,navState;
 try{cached=restoreIndex(adapter.cache?.load('index'));}catch{cached=restoreIndex(null);}
 try{navState=restoreNavigation(adapter.cache?.load('nav'),state.settings.home);}catch{navState=restoreNavigation(null,state.settings.home);}
 let cards=[],storyMap=cached.map,indexInfo=cached.info,autoIndex=cached.auto,storyErrors=new Map(),firstMap=new Map(),fullHits=null,scanResults=[],scanned=false,scanRequested=navState.scanRequested,detailErrors=0;
 let reader=null,readerMode='opening',readerPage=0,storySort=navState.storySort,storyMin=navState.storyMin,readerController=null;
 let pairSelection=new Set(navState.pairSelection),scanCondition=navState.scanCondition,batchPreview=null,batchReceipt=null;
 let openingTarget=false,active=navState.active,detail=null,detailTab='versions',versionFilter='',compare=null,edit=null,query=navState.views[active].query,filter=navState.views[active].filter,selected=new Set(navState.selected),scanMode=navState.scanMode,job=null,jobStatus='',toastTimer,page=1,undo=[],closing=false,focusBefore=previousFocus;
 let started=false,roleReady=false,renderedReady=false,renderedKey='',renderedPage=1,navTimer,indexTimer,indexDirty=false;
 const views=navState.views,positions=Object.assign(Object.create(null),navState.positions);
 function routeKey(){
   if(batchPreview)return 'batch:'+active;
   if(edit)return 'edit:'+JSON.stringify([edit.type,edit.id]);
   if(compare)return 'compare:'+JSON.stringify([active,compare.pair||compare.ids]);
   if(detail?.type==='story')return 'story:'+detail.id;
   if(detail?.type==='group')return 'group:'+JSON.stringify([detail.id,detailTab,versionFilter]);
   return 'tab:'+active;
 }
 function capturePosition(){if(renderedReady&&renderedKey)positions[renderedKey]={page:renderedPage,scroll:content.scrollTop};}
 function rememberTab(){views[active]={query,filter};}
 function flushNav(){
   clearTimeout(navTimer);capturePosition();rememberTab();
   adapter.cache?.save('nav',{active,views,positions:Object.fromEntries(Object.entries(positions).slice(-500)),scanRequested,scanCondition,scanMode,pairSelection:[...pairSelection],selected:[...selected],storySort,storyMin});
 }
 function scheduleNav(){if(!started)return;clearTimeout(navTimer);navTimer=setTimeout(flushNav,220);}
 function flushIndex(){clearTimeout(indexTimer);if(indexDirty){adapter.cache?.save('index',indexSnapshot(storyMap,indexInfo,autoIndex));indexDirty=false;}}
 function dirtyIndex(){indexDirty=true;clearTimeout(indexTimer);indexTimer=setTimeout(flushIndex,500);}
 function flushCache(){if(started){flushNav();flushIndex();}}
 const labels={people:'人物',stories:'故事',scan:'查重',settings:'设置'};
 function toast(msg){const el=$('.p-toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),4400);}
 function report(msg){$('.p-status').textContent=msg;}
 function save(fn){
   if(!stateLoaded){toast('原归档尚未读取，请刷新后再保存');return false;}
   const before=clone(state);const next=clone(state);
   try{fn(next);const validated=validateState(next);adapter.save(validated);undo.push(before);if(undo.length>20)undo.shift();state=validated;batchReceipt=null;render(true);return true;}catch(e){toast('未保存：'+e.message);return false;}
 }
 function findCard(id){return cards.find(c=>c.id===id);}
 function groups(){return getGroups(cards,state);}
 function group(id){return groups().find(g=>g.id===id);}
 function storyList(ids){return [...storyMap.entries()].filter(([id])=>!ids||ids.includes(id)).flatMap(([,s])=>s).sort((a,b)=>b.date-a.date);}
 function story(id){return storyList().find(s=>s.id===id)||(fullHits?.find(s=>s.id===id));}
 function cardMeta(c){return state.cards[cardKey(c.id)]||{};}
 function sm(s){return state.stories[s.id]||{};}
 function cardLabel(c){return cardMeta(c).label||c.authorVersion&&'v'+c.authorVersion||c.id;}
 function versionLabel(c){const g=groups().find(g=>g.members.some(x=>x.id===c.id));const ordered=g?.members.slice().sort((a,b)=>a.date-b.date||a.id.localeCompare(b.id))||[c];return cardMeta(c).label||('版本 '+(ordered.findIndex(x=>x.id===c.id)+1)+(c.authorVersion?' · '+c.authorVersion:''));}
 function storyTitle(s){return sm(s).label||displayStoryTitle(s.file);}
 function counts(ids){const known=ids.filter(id=>storyMap.has(id));return {n:known.reduce((sum,id)=>sum+storyMap.get(id).length,0),done:known.length,total:ids.length};}
 function countText(ids){const c=counts(ids);return c.done===c.total?c.n+' 段故事':c.done?c.n+'+ 段故事':'故事待索引';}
 function matchQuery(...values){return !query.trim()||values.join(' ').toLowerCase().includes(query.trim().toLowerCase());}
 function portrait(c,cls=''){const src=adapter.avatar(c);const hue=(Array.from(c.id).reduce((s,x)=>s+x.charCodeAt(0),0)%130)+15;return '<div class="p-portrait '+cls+'" style="--cover-hue:'+hue+'"><span>'+E(c.name.slice(0,1).toUpperCase())+'</span>'+(src?'<img loading="lazy" decoding="async" alt="" src="'+E(src)+'">':'')+'</div>';}
 function setPage(n){page=n;render(true);}
 function goto(tab){
   if(!idOwn(views,tab))return;const same=active===tab&&!detail&&!compare&&!edit&&!batchPreview;rememberTab();batchPreview=null;releaseReader();active=tab;detail=null;compare=null;edit=null;
   query=views[tab].query;filter=views[tab].filter;if(!same)fullHits=null;render(same);
   if(tab==='scan'&&roleReady&&scanRequested&&!scanned&&!job)scan(true);
   else if(tab==='stories'&&roleReady&&!job)resumeIndex();
 }
 function showGroup(id,tab='versions'){releaseReader();detail={type:'group',id};detailTab=tab;versionFilter='';compare=null;edit=null;render(false);const g=group(id);if(g&&(tab==='stories'||tab==='greetings'))index(g.members);else if(g&&g.members.some(c=>c.shallow)&&!job)details(g.members);}
 function releaseReader(){readerController?.abort();readerController=null;reader=null;readerMode='opening';readerPage=0;}
 function showStory(id){const s=story(id);if(!s){toast('故事未找到，请重新索引');return;}releaseReader();detail={type:'story',id,back:detail};compare=null;edit=null;readerMode='opening';readerPage=0;render(false);loadReader(s);}
 async function loadReader(s){
   readerController?.abort();const ctrl=new AbortController();readerController=ctrl;
   const r={id:s.id,loading:true,rows:[],error:''};reader=r;render(true);
   try{const raw=await adapter.messages(s,ctrl.signal);if(ctrl.signal.aborted||reader!==r)return;
     r.rows=normalizeMessages(raw,findCard(s.avatar)?.name||'');
     rememberStory(s,raw);
   }catch(e){if(ctrl.signal.aborted||reader!==r)return;r.error=e.message||'无法读取聊天';}
   finally{if(reader===r&&!ctrl.signal.aborted){r.loading=false;readerController=null;if(!closing&&detail?.type==='story'&&detail.id===s.id&&!edit)render(true);}}
 }
 function back(){
   if(batchPreview){batchPreview=null;render(false);return;}
   if(edit){edit=null;render(false);return;}
   if(compare){compare=null;render(false);return;}
   if(detail?.type==='story'){const prev=detail.back;releaseReader();detail=prev||null;render(false);return;}
   detail=null;render(false);
 }
 function setTheme(){host.dataset.theme=state.settings.theme;host.style.setProperty('--p-font',state.settings.font+'px');}
 function paginate(items,html){const visible=items.slice(0,page*40);return visible.map(html).join('')+(items.length>visible.length?'<div class="p-more">'+btn('more','显示更多（'+(items.length-visible.length)+'）')+'</div>':'');}
 function renderToolbar(){
   setTheme();
   nav.innerHTML=Object.entries(labels).map(([k,v])=>'<button class="p-nav-btn '+(active===k?'active':'')+'" data-action="nav" data-id="'+k+'" '+(active===k?'aria-current="page"':'')+'>'+icon(k)+'<span>'+v+'</span></button>').join('')+'<span class="p-nav-end">Luna &amp; Sol<br>v0.1.7</span>';
   const hasSearch=!detail&&!compare&&!edit&&!batchPreview&&(active==='people'||active==='stories'||active==='scan');
   toolbar.innerHTML=(detail||compare||edit||batchPreview?'<div class="p-crumb">'+btn('back',icon('back')+' 返回','','p-quiet')+'<span>'+E(batchPreview?'批量归档确认':compare?'版本对比':edit?'编辑档案':detail?.type==='story'?'故事档案':'人物档案')+'</span></div>':hasSearch?'<div class="p-search">'+icon('search')+'<input class="p-query" aria-label="搜索" placeholder="'+(active==='people'?'搜索人物、版本、标签…':active==='stories'?'搜索标题、人物、备注、最近消息…':'搜索角色或文件名…')+'" value="'+E(query)+'"><button data-action="clear-query" title="清空搜索" aria-label="清空搜索">'+icon('close')+'</button></div>':'')+(adapter.demo?'<span class="p-demo">离线演示</span>':'');
 }
 function render(preserve=true,toolbarToo=true){
   if(closing)return;
   const key=routeKey(),changed=renderedKey!==key,restoring=changed||(!renderedReady&&roleReady);
   capturePosition();
   if(restoring)page=positions[key]?.page||1;
   const scroll=restoring?positions[key]?.scroll||0:preserve?content.scrollTop:0;
   if(toolbarToo)renderToolbar();
   let html='';
   if(!roleReady&&active!=='settings')html=jobStatus.includes('无法读取')?empty('角色库读取失败',jobStatus+'。已有索引仍保留，请刷新重试。',btn('refresh','重新读取','','p-primary')):'<div class="p-loading"><h3>正在读取角色库…</h3><p>已有索引会在角色库读取完成后恢复。</p></div>';
   else if(batchPreview)html=renderBatchPreview();
   else if(edit)html=renderEdit();
   else if(compare)html=renderCompare();
   else if(detail?.type==='group')html=renderGroup(group(detail.id));
   else if(detail?.type==='story')html=renderStory(story(detail.id));
   else if(active==='people')html=renderPeople();
   else if(active==='stories')html=renderStories();
   else if(active==='scan')html=renderScan();
   else html=renderSettings();
   content.innerHTML=html;
   const allPairs=content.querySelector('[data-change="select-all-pairs"]');if(allPairs)allPairs.indeterminate=selectedResults().length>0&&selectedResults().length<scanFiltered().length;
   content.scrollTop=scroll;renderedKey=key;renderedPage=page;
   // If scan restoration is waiting for details, don't overwrite its saved position with the loading view.
   renderedReady=(roleReady||active==='settings')&&!(active==='scan'&&!detail&&!compare&&!edit&&scanRequested&&!scanned&&scanMode==='suggestions');
   report(jobStatus||(!stateLoaded||!adapter.canSave()?'原归档尚未读取或客户端未开放设置写入，暂不能保存归档':cards.length+' 张卡 · '+storyMap.size+'/'+cards.length+' 张已索引'+(storyErrors.size?' · '+storyErrors.size+' 张读取失败':'')));if(job&&jobStatus)$('.p-status').innerHTML=E(jobStatus)+' '+btn('cancel','取消','','p-quiet');
   scheduleNav();
 }
 function top(title,sub,actions=''){return '<div class="p-pagehead"><div><h1>'+E(title)+'</h1>'+(sub?'<p>'+E(sub)+'</p>':'')+'</div><div class="p-actions">'+actions+'</div></div>';}
 function renderPeople(){
   let gs=groups().filter(g=>(filter==='all'||filter==='multi'&&g.members.length>1||filter==='fav'&&g.favorite)&&matchQuery(g.name,g.note,...g.tags,...g.members.flatMap(c=>[c.name,c.id,c.authorVersion,cardMeta(c).label,cardMeta(c).note])));
   if(state.settings.sort==='name')gs.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));else if(state.settings.sort==='versions')gs.sort((a,b)=>b.members.length-a.members.length);else gs.sort((a,b)=>Math.max(...b.members.map(cardDate))-Math.max(...a.members.map(cardDate)));
   const recent=storyList()[0];
   return top('人物收藏馆','在同一个名字下，收藏不同版本。',btn('nav','查找重复','scan','p-secondary'))+
    '<div class="p-metrics"><div><strong>'+groups().length+'</strong><span>人物档案</span></div><div><strong>'+cards.length+'</strong><span>角色卡版本</span></div><div><strong>'+storyList().length+(storyMap.size<cards.length?'+':'')+'</strong><span>已索引故事</span></div></div>'+
    (recent&&!query?'<div class="p-recent"><div><span>最近更新的故事</span><strong>'+E(storyTitle(recent))+'</strong><small>'+E(findCard(recent.avatar)?.name)+' · '+E(dateText(recent.date))+'</small></div>'+btn('open-story','继续阅读 '+icon('arrow'),recent.id,'p-primary')+'</div>':'')+
    '<div class="p-controls"><div class="p-pills">'+[['all','全部'],['multi','多版本'],['fav','收藏']].map(([v,l])=>btn('filter',l,v,filter===v?'selected':'')).join('')+'</div><select class="p-select" data-change="sort" aria-label="排序">'+option('recent','最近游玩',state.settings.sort)+option('name','按名称',state.settings.sort)+option('versions','版本数量',state.settings.sort)+'</select><select class="p-select" data-change="density" aria-label="布局">'+option('cozy','大图',state.settings.density)+option('compact','小图',state.settings.density)+option('list','列表',state.settings.density)+'</select></div>'+
    (gs.length?'<div class="p-people '+state.settings.density+'">'+paginate(gs,g=>'<article class="p-person"><button class="p-person-link" data-action="group" data-id="'+E(g.id)+'">'+portrait(g.primary)+'<div class="p-person-body"><strong>'+E(g.name)+'</strong><span class="p-person-meta" title="'+E(g.members.length===1?g.primary.id:g.members.map(c=>c.id).join(', '))+'">'+E(g.members.length===1?g.primary.id+(g.primary.authorVersion?' · '+g.primary.authorVersion:''):g.tags.slice(0,3).join(' · ')||g.primary.creator||g.primary.id)+'</span><div class="p-person-count"><span>'+icon('layers')+' '+g.members.length+' 版本</span><span>'+E(countText(g.members.map(c=>c.id)))+'</span></div></div></button>'+btn('favorite-group',icon('star'),g.id,'p-fav '+(g.favorite?'filled':''),'aria-label="收藏人物"')+'</article>')+'</div>':empty(cards.length?'没有匹配的人物':'还没有角色卡',cards.length?'试试其他搜索条件。':'点击刷新重新读取酒馆角色列表。'))+
    (cards.length&&storyMap.size<cards.length?'<div class="p-footnote">故事数量仅统计已索引的卡片。'+btn('index-all','索引全部故事','','p-quiet')+'</div>':'');
 }
 function storyRow(s){
   const c=findCard(s.avatar);if(!c)return '';
   const m=sm(s),status={ongoing:'进行中',finished:'已完结',paused:'暂停'}[m.status]||'进行中',f=firstMap.get(s.id);
   const opening=f?.first||s.opening||'';const snippet=opening?excerpt(opening,170):excerpt(s.preview,170);
   return '<article class="p-story"><div class="p-story-cover">'+portrait(c,'p-book')+'</div><div class="p-story-body"><button class="p-story-title" title="'+E(s.file)+'" data-action="story" data-id="'+E(s.id)+'">'+E(storyTitle(s))+'</button><span class="p-byline">'+E(c.name)+' · '+E(versionLabel(c))+' <span class="p-story-status">'+E(status)+'</span></span><div class="p-story-excerpt"><span>'+ (opening?'开场片段':'最近消息') +'</span><p>'+E(snippet||'暂无摘要，点击预览读取聊天。')+'</p></div><span class="p-muted">'+(s.count===null?'消息数未知':s.count+' 条消息')+' · '+E(dateText(s.date))+'</span></div><div class="p-story-actions">'+btn('favorite-story',icon('star'),s.id,'p-icon '+(m.favorite?'filled':''),'aria-label="收藏故事"')+btn('story','预览',s.id,'p-secondary')+btn('open-story','继续',s.id,'p-quiet')+'</div></article>';
 }
 function renderStories(){
   const base=fullHits??storyList();
   let items=base.filter(s=>{const m=sm(s),c=findCard(s.avatar);return c&&(!storyMin||s.count!==null&&s.count>=storyMin)&&(filter==='all'||filter==='fav'&&m.favorite||filter==='finished'&&m.status==='finished'||filter==='ongoing'&&(!m.status||m.status==='ongoing')||filter==='paused'&&m.status==='paused')&&(fullHits!==null||matchQuery(storyTitle(s),s.file,c.name,c.id,s.preview,firstMap.get(s.id)?.first,s.opening,m.note,...(m.tags||[])));});
   items=items.slice().sort((a,b)=>storySort==='longest'?(b.count??-1)-(a.count??-1)||b.date-a.date:b.date-a.date);
   const recent=items[0],showRecent=recent&&!query&&filter==='all'&&!fullHits&&storySort==='recent';
   return top('私人小说馆','预览只读取原聊天；继续才会切换酒馆。',btn('index-all',storyMap.size?(storyMap.size<cards.length?'继续索引 / 刷新':'刷新索引'):'建立故事索引','','p-secondary'))+
   '<div class="p-indexline">'+storyMap.size+'/'+cards.length+' 张卡已索引 · '+storyList().length+' 段故事'+(storyErrors.size?' · '+storyErrors.size+' 张更新失败':'')+(storyMap.size?' · '+(adapter.cache?.status()==='local'?'本机索引':'会话索引'):'')+'</div>'+
   (showRecent?'<div class="p-feature p-feature-compact">'+portrait(findCard(recent.avatar),'p-book')+'<div class="p-feature-info"><span class="p-feature-label">最近更新</span><h2 title="'+E(recent.file)+'">'+E(storyTitle(recent))+'</h2><small>'+E(findCard(recent.avatar)?.name)+' · '+(recent.count??'未知')+' 条消息 · '+E(dateText(recent.date))+'</small></div><div class="p-feature-actions">'+btn('story','预览对话',recent.id,'p-light')+btn('open-story','继续 '+icon('arrow'),recent.id,'p-feature-quiet')+'</div></div>':'')+
   '<div class="p-controls p-story-filters"><div class="p-pills">'+[['all','全部'],['fav','收藏'],['ongoing','进行中'],['finished','完结'],['paused','暂停']].map(([v,l])=>btn('filter',l,v,filter===v?'selected':'')).join('')+'</div>'+btn('full-search',fullHits?'重新搜索正文':'搜索全部正文','','p-secondary',query.trim()?'':'disabled')+'</div>'+
   '<div class="p-story-tools"><span class="p-muted">显示 '+items.length+' 段</span><select class="p-select" data-change="story-min" aria-label="消息数量">'+option('0','全部消息数',String(storyMin))+option('5','至少 5 条',String(storyMin))+option('20','至少 20 条',String(storyMin))+option('100','至少 100 条',String(storyMin))+'</select><select class="p-select" data-change="story-sort" aria-label="故事排序">'+option('recent','最近更新',storySort)+option('longest','消息最多',storySort)+'</select></div>'+
   (fullHits!==null?'<div class="p-indexline">正文搜索结果（'+fullHits.length+'） '+btn('clear-full','返回本地索引','','p-quiet')+'</div>':'')+
   (items.length?'<div class="p-stories">'+paginate(items,storyRow)+'</div>':empty(storyMap.size?'没有匹配的故事':'故事馆等待索引',storyMap.size?'试试其他搜索或消息数条件。':'先读取聊天列表摘要，点击预览才读取具体故事。',storyMap.size?'':btn('index-all','建立故事索引','','p-primary')));
 }
 function versionSummary(g,c){
   if(g.members.length<2)return '';
   if(c.id===g.primary.id)return '<div class="p-version-summary"><span class="p-delta-chip base">对比基准</span><span>其他版本均与此版比较</span></div>';
   const d=diff(g.primary,c);
   if(d.unknown)return '<div class="p-version-summary"><span class="p-delta-chip caution">详情待读取</span>'+btn('version-compare','读取并对比',c.id,'p-quiet')+'</div>';
   const changes=d.fields.filter(f=>f.changed);
   const tags=[];
   if(d.orderChanged){
     const gr=compareGreetings(g.primary.greetings,c.greetings);
     const n=kind=>gr.rows.filter(x=>x.kind===kind).length,parts=[];
     if(n('add'))parts.push('新增 '+n('add'));
     if(n('remove'))parts.push('删除 '+n('remove'));
     if(n('changed'))parts.push('疑似改写 '+n('changed'));
     if(gr.moved)parts.push('位置变化');
     tags.push('开场白'+(parts.length?' · '+parts.join(' / '):' · 原始格式或位置变化'));
   }
   for(const f of changes){
     if(f.key==='character_book'){
       const book=compareBook(f.before,f.after),parts=[];
       for(const [k,l] of [['add','新增'],['remove','删除'],['changed','修改']]){const n=book.entries.filter(x=>x.kind===k).length;if(n)parts.push(l+' '+n);}
       if(book.moved)parts.push('顺序变化');if(book.settings.length)parts.push('全局设置变化');
       tags.push(f.label+(parts.length?' · '+parts.join(' / '):''));
     }else tags.push(f.label);
   }
   const category=!tags.length?'已比对字段一致':!changes.length?'仅开场白不同':'与主版本有差异';
   return '<div class="p-version-summary"><span class="p-delta-chip '+(!tags.length?'base':changes.length?'caution':'greetings')+'">'+category+'</span>'+tags.map(t=>'<span class="p-delta-field">'+E(t)+'</span>').join('')+btn('version-compare','查看具体差异',c.id,'p-quiet')+'</div>';
 }
 function renderGroup(g){
   if(!g)return empty('档案已不存在','请返回人物收藏馆。',btn('back','返回'));
   const ordered=g.members.slice().sort((a,b)=>a.date-b.date||a.id.localeCompare(b.id));const ids=ordered.map(c=>c.id);
   return '<div class="p-profile">'+portrait(g.primary)+'<div><h1>'+E(g.name)+'</h1><p>'+ordered.length+' 个版本 · '+E(countText(ids))+'</p><div class="p-tags">'+g.tags.map(tag).join('')+'</div>'+(g.note?'<p class="p-note">'+E(chatText(g.note))+'</p>':'')+'<div class="p-actions">'+btn('edit-group',icon('edit')+' 编辑',g.id,'p-secondary')+btn('open-card','打开主版本',g.primary.id,'p-primary')+'</div></div></div>'+
   (g.missing?'<div class="p-warning">'+g.missing+' 张原角色卡暂未找到，关联仍保留。</div>':'')+
   '<div class="p-tabs">'+[['versions','版本档案'],['stories','全部故事'],['greetings','开场白图鉴']].map(([v,l])=>btn('detail-tab',l,v,detailTab===v?'selected':'')).join('')+'</div>'+
   (detailTab==='versions'?'<div class="p-section-line"><span>'+ordered.length+' 个版本（按导入时间排序，不代表作者版本顺序）</span>'+ (ordered.length>1?btn('compare-group','版本对比',g.id,'p-secondary'):'')+'</div>'+ordered.map((c,i)=>{const m=cardMeta(c);return '<article class="p-version"><div class="p-version-index">'+String(i+1).padStart(2,'0')+'</div><div class="p-version-body"><strong>'+E(m.label||('版本 '+(i+1)))+(c.id===g.primary.id?' '+tag('主版本'):'')+'</strong><p>'+E(c.id)+' · '+E(dateText(c.date))+(c.authorVersion?' · 作者 '+E(c.authorVersion):'')+'</p><span class="p-muted">'+(c.shallow?'开场白待读取':c.greetings.length+' 个开场白')+' · '+E(countText([c.id]))+'</span>'+versionSummary(g,c)+(m.note?'<p class="p-note">'+E(chatText(m.note))+'</p>':'')+'<div class="p-actions">'+btn('version-stories','查看故事',c.id,'p-secondary')+btn('edit-card','备注',c.id,'p-secondary')+(g.virtual&&c.id!==g.primary.id?btn('primary','设为主版本',c.id,'p-quiet'):'')+(g.virtual&&g.members.length>1?btn('detach','解除归档',c.id,'p-quiet'):'')+'</div></div>'+btn('open-card','打开',c.id,'p-primary')+'</article>';}).join(''):
   detailTab==='stories'?'<div class="p-section-line"><select class="p-select" data-change="version-filter" aria-label="筛选版本">'+option('','全部版本',versionFilter)+ordered.map(c=>option(c.id,versionLabel(c)+' · '+c.id,versionFilter)).join('')+'</select><span>'+E(countText(versionFilter?[versionFilter]:ids))+'</span>'+btn('index-group','更新故事索引',g.id,'p-secondary')+'</div>'+(storyList(versionFilter?[versionFilter]:ids).length?'<div class="p-stories">'+paginate(storyList(versionFilter?[versionFilter]:ids),storyRow)+'</div>':empty('没有已索引的故事','未读取或不存在聊天时不会显示为已确认的零条。')):
   renderGreetings(g));
 }
 function renderGreetings(g){
   const gs=greetingsFor(g.members);const ids=g.members.map(c=>c.id);const all=storyList(ids);
   const checked=all.filter(s=>firstMap.has(s.id)||sm(s).greeting).length;
   const used=gs.filter(gr=>all.some(s=>sm(s).greeting===gr.id||(!sm(s).greeting&&firstMap.get(s.id)?.match===gr.id))).length;
   return '<div class="p-section-line"><span>'+gs.length+' 条不同开场白 · '+used+' 条已匹配 · '+checked+'/'+all.length+' 段故事已检查</span>'+btn('match-group','匹配聊天开场',g.id,'p-primary')+'</div>'+
     '<div class="p-footnote">只按首条消息的文本匹配；修改过的开场白可能无法识别。未匹配不代表没玩过。</div>'+
     (gs.length?gs.map((gr,i)=>{const hits=all.filter(s=>sm(s).greeting===gr.id||(!sm(s).greeting&&firstMap.get(s.id)?.match===gr.id));return '<article class="p-greeting"><div class="p-greeting-no">'+String(i+1).padStart(2,'0')+'</div><div><div class="p-tags">'+tag(hits.length?'已匹配 '+hits.length+' 段':'尚无匹配')+gr.sources.map(src=>tag(versionLabel(findCard(src.avatar))+' · '+(src.index===0?'主开场':'备选 '+src.index))).join('')+'</div><details><summary>'+E(excerpt(gr.text,90)||'展开开场白')+'</summary><pre>'+E(chatText(gr.text))+'</pre></details>'+hits.map(s=>btn('story',E(storyTitle(s)),s.id,'p-quiet')).join('')+'</div></article>';}).join(''):empty('暂无开场白','如果启用了角色延迟加载，请先点击匹配以读取详细数据。'));
 }
 function renderMessage(m){
   return '<article class="p-message '+m.role+'"><div class="p-message-head"><span class="p-message-role">'+E(m.role==='user'?'USER':m.role==='system'?'SYSTEM':'CHAR')+'</span><strong>'+E(m.name)+'</strong><span class="p-message-number">#'+(m.index+1)+'</span></div><div class="p-message-text">'+E(m.text||'（无可显示文字）')+'</div></article>';
 }
 function renderReader(s){
   const r=reader?.id===s.id?reader:null;
   if(!r||r.loading)return '<div class="p-reader-loading"><span class="p-loader"></span>正在读取这段故事的聊天记录…</div>';
   if(r.error)return '<div class="p-warning">读取失败：'+E(r.error)+' '+btn('read-story','重试',s.id,'p-secondary')+'</div>';
   const total=r.rows.length;if(!total)return empty('这段聊天没有可读消息','仅展示含正文的实际消息。',btn('read-story','重新读取',s.id,'p-secondary'));
   const per=12, pages=Math.ceil(total/per);readerPage=Math.max(0,Math.min(readerPage,pages-1));
   const start=readerMode==='recent'?Math.max(0,total-5):readerMode==='all'?readerPage*per:0;
   const end=readerMode==='recent'?total:readerMode==='all'?Math.min(total,start+per):Math.min(5,total);
   const controls='<div class="p-reader-tabs p-pills">'+[['opening','开头'],['recent','最近'],['all','全文']].map(([v,l])=>btn('reader-mode',l,v,readerMode===v?'selected':'')).join('')+'</div>';
   const pagers=readerMode==='all'?'<div class="p-reader-pages">'+btn('reader-page','上一页','prev','p-secondary',readerPage===0?'disabled':'')+'<span>第 '+(readerPage+1)+' / '+pages+' 页</span>'+btn('reader-page','下一页','next','p-secondary',readerPage===pages-1?'disabled':'')+'</div>':'';
   return '<section class="p-reader" aria-label="聊天内容预览"><div class="p-reader-bar">'+controls+'<span class="p-muted">'+(start+1)+'–'+end+' / '+total+' 条</span></div>'+pagers+'<div class="p-reader-messages">'+r.rows.slice(start,end).map(renderMessage).join('')+'</div>'+pagers+'<div class="p-reader-end">'+(readerMode!=='all'&&total>end?btn('reader-mode','查看完整聊天','all','p-secondary'):'')+'<span>只读纯文字预览 · 不切换原聊天</span></div></section>';
 }
 function renderStory(s){
   if(!s)return empty('故事未找到','请重新索引。',btn('back','返回'));
   const c=findCard(s.avatar);if(!c)return empty('原角色卡未找到','请重新索引。',btn('back','返回'));
   const m=sm(s),f=firstMap.get(s.id),g=groups().find(x=>x.members.some(y=>y.id===s.avatar));const greetings=g?greetingsFor(g.members):[];
   return '<div class="p-story-heading">'+portrait(c,'p-book')+'<div><h1>'+E(storyTitle(s))+'</h1><p>'+E(c.name)+' · '+E(versionLabel(c))+' · '+(s.count??'未知')+' 条消息 · '+E(dateText(s.date))+'</p><div class="p-actions">'+btn('edit-story',icon('edit')+' 编辑',s.id,'p-secondary')+btn('favorite-story',icon('star')+(m.favorite?' 已收藏':' 收藏'),s.id,'p-secondary '+(m.favorite?'filled':''))+btn('open-story','在酒馆继续',s.id,'p-primary')+'</div></div></div>'+
     renderReader(s)+
     '<details class="p-paper p-story-info"><summary>档案信息与开场白关联</summary><p class="p-original-file">原角色：'+E(c.id)+'<br>原聊天：'+E(s.file)+'</p><div class="p-tags">'+(m.tags||[]).map(tag).join('')+'</div>'+
     (m.note?'<h3>故事笔记</h3><p class="p-note">'+E(chatText(m.note))+'</p>':'')+
     '<h3>开场白关联</h3><select class="p-select p-full" data-change="greeting" data-id="'+E(s.id)+'">'+option('','自动识别（或尚未匹配）',m.greeting||'')+greetings.map((gr,i)=>option(gr.id,'#'+(i+1)+' '+excerpt(gr.text,60),m.greeting||'')).join('')+(m.greeting&&!greetings.some(x=>x.id===m.greeting)?option(m.greeting,'旧关联（开场已变更）',m.greeting):'')+'</select><p class="p-muted">'+(f?.match?'已自动匹配首条消息。':'尚未自动匹配；可手动关联。')+'</p><div class="p-actions">'+btn('read-story','重新读取聊天',s.id,'p-secondary')+(g?btn('group','查看人物全部版本 '+icon('arrow'),g.id,'p-secondary'):'')+'</div></details>';
 }
 const scanFilters=[['all','全部'],['safe','一致或仅开场白'],['duplicate','内容一致'],['greetings','仅开场白不同'],['similar','高度相似'],['name','同名待核对']];
 function scanQueried(){return scanResults.filter(r=>matchQuery(r.a.name,r.a.id,r.b.name,r.b.id,r.reason));}
 function scanFiltered(){return scanQueried().filter(r=>candidateMatches(r,scanCondition));}
 function selectedResults(){return scanFiltered().filter(r=>pairSelection.has(r.key));}
 function renderScan(){
   const queried=scanQueried(),results=scanFiltered(),chosen=selectedResults(),disabled=job?'disabled':'';
   const controls='<section class="p-batch-tools"><div class="p-batch-filters" role="group" aria-label="归档条件">'+scanFilters.map(([v,l])=>btn('scan-condition',E(l)+' <span>'+queried.filter(r=>candidateMatches(r,v)).length+'</span>',v,'p-condition '+(scanCondition===v?'selected':''),'aria-pressed="'+(scanCondition===v)+'"')).join('')+'</div>'+
   '<p class="p-muted">'+(['safe','duplicate','greetings'].includes(scanCondition)?'严格条件：已读取的其他字段须一致，含不兼容旧归档的组将跳过。':'全选只作用于当前筛选和搜索；归档前可检查人物分组。含同名或相似候选时请核对。')+'</p></section>'+
   '<div class="p-batch-select p-batch-dock"><div class="p-batch-selection"><label class="p-check-line"><input type="checkbox" data-change="select-all-pairs" '+(results.length&&chosen.length===results.length?'checked':'')+' '+(!results.length||job?'disabled':'')+'><span>全选当前结果</span></label><span class="p-muted">已选 '+chosen.length+' / '+results.length+' 对（含未展开页）</span></div><div class="p-actions">'+btn('clear-pairs','取消选择','','p-quiet',chosen.length?'':'disabled')+btn('batch-preview','归档所选 '+chosen.length+' 对','','p-primary',chosen.length&&!job?'':'disabled')+'</div></div>';
   return top('相似角色检查','虚拟归档保留原卡、开场白和所有聊天。',btn('scan','扫描相似角色','','p-primary',disabled))+
    '<div class="p-tabs">'+btn('scan-mode','查重建议','suggestions',scanMode==='suggestions'?'selected':'')+btn('scan-mode','手动归档','manual',scanMode==='manual'?'selected':'')+'</div>'+
    (scanMode==='manual'?'<div class="p-section-line"><span>已选择 '+selected.size+' 张 · 手动归入同一个人物档案</span>'+btn('join-selected','归入同一档案','','p-primary',selected.size<2||job?'disabled':'')+'</div><div class="p-manual">'+paginate(cards.filter(c=>matchQuery(c.name,c.id,cardMeta(c).label)),c=>'<label class="p-manual-row"><input type="checkbox" data-change="select-card" value="'+E(c.id)+'" '+(selected.has(c.id)?'checked':'')+'>'+portrait(c)+'<div><strong>'+E(c.name)+'</strong><span>'+E(c.id)+(groupOf(state,c.id)?' · 已归档':'')+'</span></div></label>')+'</div>':
    (batchReceipt?'<div class="p-batch-receipt"><strong>'+E(batchReceipt.text)+'</strong><div class="p-actions">'+btn('nav','查看人物馆','people','p-secondary')+btn('undo','撤销此次归档','','p-secondary',undo.length?'':'disabled')+btn('dismiss-receipt','关闭','','p-quiet')+'</div></div>':'')+
    (scanned?controls:'')+
    '<div class="p-section-line"><span>'+(scanned?results.length+' 对候选'+(detailErrors?' · '+detailErrors+' 张详细字段读取失败':''):'还未扫描')+'</span>'+btn('clear-ignored','恢复已忽略候选','','p-quiet',disabled)+'</div>'+
    (results.length?'<div class="p-candidates">'+paginate(results,r=>{
      const d=diff(r.a,r.b),fields=d.fields.filter(f=>f.changed).map(f=>f.label),info=d.unknown?['详细字段未确认']:[...(d.orderChanged?['开场白']:[]),...fields];
      return '<article class="p-candidate '+(pairSelection.has(r.key)?'p-chosen':'')+'"><div class="p-candidate-top"><label class="p-candidate-check"><input type="checkbox" data-change="select-pair" aria-label="选择 '+E(r.a.id+' 与 '+r.b.id)+'" value="'+E(r.key)+'" '+(pairSelection.has(r.key)?'checked':'')+' '+disabled+'><div><span class="p-confidence '+r.kind+'">'+E(candidateLabels[r.kind])+'</span><p>'+E(r.reason)+'</p></div></label>'+btn('ignore','忽略',r.key,'p-quiet',disabled)+'</div><div class="p-pair">'+[r.a,r.b].map(c=>'<div>'+portrait(c)+'<strong>'+E(c.name)+'</strong><span>'+E(c.id)+'</span><small>'+(c.shallow?'待读取':c.greetings.length+' 个开场白')+'</small></div>').join('<span class="p-pair-vs">↔</span>')+'</div>'+(info.length?'<div class="p-candidate-fields">'+info.map(x=>'<span class="p-delta-field">'+E(x)+'</span>').join('')+'</div>':'')+'<div class="p-actions">'+btn('compare-pair','查看差异',r.key,'p-secondary',disabled)+btn('join-pair','归档这两个版本',r.key,'p-secondary',disabled)+'</div></article>';
    })+'</div>':empty(scanned?'没有符合条件的候选':'扫描你的角色库',scanned?'可以切换条件或清除搜索，也可以手动归档。':'先读取卡片详细字段，再按同名和文本相似度提出候选。',scanned?'':btn('scan','开始扫描','','p-primary'))));
 }
 function renderBatchPreview(){
   const p=batchPreview;
   const row=(g,skipped=false)=>'<details class="p-batch-group" '+(p.ready.length+p.skipped.length<=5?'open':'')+'><summary><div><strong>'+E(g.name)+'</strong><small>'+g.ids.length+' 个版本 · '+g.pairs.length+' 对选中候选'+(g.extra?' · 含 '+g.extra+' 张旧档案成员':'')+(g.groups.length?' · 涉及 '+g.groups.length+' 个已有档案':'')+'</small></div><span class="p-confidence '+(skipped||g.review?'name':g.kind)+'">'+E(skipped?'跳过':g.review?'需核对':candidateLabels[g.kind])+'</span></summary><div class="p-batch-members">'+(g.reason?'<p class="p-muted">'+E(g.reason)+'</p>':'')+g.ids.map(id=>'<div>'+E(id)+(findCard(id)?.shallow||!findCard(id)?' <small>待读取/缺失</small>':'')+'</div>').join('')+'</div></details>';
   const review=p.ready.filter(x=>x.review).length,extra=p.ready.reduce((n,x)=>n+x.extra,0);
   const actions='<div class="p-actions">'+btn('back','返回调整','','p-secondary')+btn('batch-apply','确认归档 '+p.ready.length+' 组','','p-primary',p.ready.length?'':'disabled')+'</div>';
   return top('确认批量归档','同一组候选有共同角色时，会归入同一个档案。其他人物保持独立。',actions)+
   '<div class="p-metrics"><div><strong>'+p.ready.length+'</strong><span>人物档案</span></div><div><strong>'+p.cardCount+'</strong><span>涉及角色卡</span></div><div><strong>'+p.skipped.length+'</strong><span>跳过的组</span></div></div>'+
   (review?'<div class="p-warning">'+review+' 组存在其他字段差异或未确认内容。请展开检查成员；仅在你确认属于同一人物时继续。</div>':'')+
   (extra?'<div class="p-warning">将同时保留 '+extra+' 张已归档的额外成员。已有档案作为整体关联，不会拆开。</div>':'')+
   '<p class="p-muted">条件：'+E(scanFilters.find(([v])=>v===p.condition)?.[1]||'全部')+' · '+p.pairs+' 对候选。此操作仅保存虚拟关联，可一次撤销，不移动、不删除原始文件。</p>'+
   p.ready.map(g=>row(g)).join('')+(p.skipped.length?'<h3 class="p-batch-skipped">不符合严格条件（不会归档）</h3>'+p.skipped.map(g=>row(g,true)).join(''):'')+actions;
 }
 function diffTextBlock(left,right,{raw=false,full=false,changed=true}={}){
   const x=raw?rawDisplay(left):valueRead(left),y=raw?rawDisplay(right):valueRead(right);
   if(x===y){
     if(changed&&!raw)return '<div class="p-format-change">可读文字相同，但原始格式、结构或类型有变化。'+btn('compare-view','核对原始格式','raw','p-quiet')+'</div>'+(full&&x?'<pre class="p-equal-text">'+E(x)+'</pre>':'');
     return '<pre class="p-equal-text">'+E(x||'（无内容）')+'</pre>';
   }
   const ops=textDiff(x,y),hunks=diffHunks(ops,full);
   const side=(parts,which)=>parts.filter(p=>p.op==='equal'||p.op===which).map(p=>p.op==='equal'?E(p.text):'<mark class="p-diff-mark '+which+'">'+E(p.text)+'</mark>').join('');
   return '<div class="p-diff-hunks">'+hunks.map((h,i)=>'<div class="p-diff-hunk">'+(hunks.length>1?'<div class="p-hunk-title">差异 '+(i+1)+' / '+hunks.length+'</div>':'')+'<div class="p-diff-pair"><div class="p-diff-side"><div class="p-side-title"><span class="p-side-dot remove"></span>左侧版本</div><pre>'+ (side(h,'remove')||'<span class="p-muted">（此处无内容）</span>')+'</pre></div><div class="p-diff-side"><div class="p-side-title"><span class="p-side-dot add"></span>右侧版本</div><pre>'+(side(h,'add')||'<span class="p-muted">（此处无内容）</span>')+'</pre></div></div></div>').join('')+'</div>';
 }
 function renderSettingChanges(settings){
   if(!settings.length)return '';
   return '<div class="p-config-table"><div class="p-config-head"><span>设置项</span><span>左侧版本</span><span>右侧版本</span></div>'+settings.map(f=>{
     const before=f.before===undefined?'（无）':valueRead(f.before)||'（空）',after=f.after===undefined?'（无）':valueRead(f.after)||'（空）';
     return '<div class="p-config-row"><strong>'+E(f.label)+'</strong><div class="p-config-from"><span class="p-config-side">左侧版本</span>'+E(before)+'</div><div class="p-config-to"><span class="p-config-side">右侧版本</span>'+E(after)+(before===after?' <small>原始值不同</small>':'')+'</div></div>';
   }).join('')+'</div>';
 }
 function renderBookField(f,full){
   const book=compareBook(f.before,f.after);
   if(!book.structured)return diffTextBlock(f.before,f.after,{full,changed:f.changed});
   const different=book.entries.filter(e=>e.kind!=='same'),added=different.filter(e=>e.kind==='add').length,removed=different.filter(e=>e.kind==='remove').length,edited=different.filter(e=>e.kind==='changed').length;
   let list=full?[...different,...book.entries.filter(e=>e.kind==='same')]:different;
   const limit=compare.bookLimit||24;
   return '<div class="p-book-summary"><span>'+book.leftCount+' → '+book.rightCount+' 条</span><span class="p-diff-count add">新增 '+added+'</span><span class="p-diff-count remove">删除 '+removed+'</span><span class="p-diff-count">修改 '+edited+'</span></div>'+
     (book.moved?'<p class="p-format-change">匹配的条目有顺序变化。</p>':'')+
     (book.settings.length?'<details class="p-world-config" open><summary>世界书设置变化 · '+book.settings.length+' 项</summary>'+renderSettingChanges(book.settings)+'</details>':'')+
     (!different.length&&!book.settings.length&&!book.moved&&f.changed?'<p class="p-format-change">已识别条目一致，存在原始格式或结构差异。'+btn('compare-view','核对原始格式','raw','p-quiet')+'</p>':'')+
     (!list.length&&!f.changed?'<p class="p-muted">条目内容一致。</p>':'')+
     list.slice(0,limit).map((e,i)=>{
       const bodyChanged=!rawEqual(e.left?.text,e.right?.text),label={same:'相同',changed:'修改',add:'新增',remove:'删除'}[e.kind];
       const status=e.kind==='same'?'':e.kind;
       return '<details class="p-world-entry" '+(e.kind!=='same'?'open':'')+'><summary><div class="p-world-entry-title"><strong>'+E(chatText(e.title)||'未命名条目')+'</strong><small>'+E(e.left?'左 #'+(e.left.index+1):'左 无')+' · '+E(e.right?'右 #'+(e.right.index+1):'右 无')+(e.kind==='changed'?' · '+(bodyChanged?'正文变化':'正文未变')+(e.settings.length?' · '+e.settings.length+' 项属性变化':''):'')+'</small></div><span class="p-change-pill '+status+'">'+label+'</span></summary><div class="p-world-entry-body">'+
         ((bodyChanged||full||e.kind==='add'||e.kind==='remove')?diffTextBlock(e.left?.text,e.right?.text,{full,changed:bodyChanged}):'<p class="p-muted">正文相同。</p>')+
         (e.settings.length?'<details class="p-world-config" '+(!bodyChanged&&e.kind==='changed'?'open':'')+'><summary>属性变化 · '+e.settings.length+' 项</summary>'+renderSettingChanges(e.settings)+'</details>':'')+
         '</div></details>';
     }).join('')+
     (list.length>limit?'<div class="p-more">'+btn('compare-more-book','显示更多条目（'+(list.length-limit)+'）','','p-secondary')+'</div>':'')+
     (different.length&& !full?'<p class="p-muted p-diff-footnote">其余 '+(book.entries.length-different.length)+' 个未变化条目已隐藏。</p>':'');
 }
 function renderGreetingField(a,b,raw,full){
   const g=compareGreetings(a.greetings,b.greetings),changed=g.rows.filter(x=>x.kind!=='same');
   const counts={add:0,remove:0,changed:0};changed.forEach(r=>counts[r.kind]++);
   const rows=full?g.rows:changed;
   return '<div class="p-book-summary"><span>'+a.greetings.length+' → '+b.greetings.length+' 条</span><span class="p-diff-count add">新增 '+counts.add+'</span><span class="p-diff-count remove">删除 '+counts.remove+'</span><span class="p-diff-count">疑似改写 '+counts.changed+'</span></div>'+
     (g.moved?'<p class="p-format-change">原有开场白的位置发生变化。</p>':'')+
     (!rows.length?'<p class="p-muted">'+(g.moved?'文字没有变化，只有位置调整。':diff(a,b).orderChanged?'开场白原始结构或空白位置不同。':'开场白内容一致。')+'</p>':'')+
     rows.map(r=>'<details class="p-world-entry" '+(r.kind!=='same'?'open':'')+'><summary><div class="p-world-entry-title"><strong>'+E({add:'新增开场白',remove:'删除开场白',changed:'疑似改写',same:'开场白相同'}[r.kind])+'</strong><small>左 '+(r.i===-1?'无':(r.i===0?'主开场':'备选 '+r.i))+' · 右 '+(r.j===-1?'无':(r.j===0?'主开场':'备选 '+r.j))+'</small></div><span class="p-change-pill '+r.kind+'">'+E({add:'新增',remove:'删除',changed:'修改?',same:'相同'}[r.kind])+'</span></summary><div class="p-world-entry-body">'+diffTextBlock(r.left,r.right,{raw,full,changed:r.kind!=='same'})+'</div></details>').join('');
 }
 function renderCompare(){
   const a=findCard(compare.a),b=findCard(compare.b);if(!a||!b)return empty('版本已不存在','请刷新角色列表。');
   const available=compare.ids.map(findCard).filter(Boolean);
   const d=diff(a,b),fields=d.fields.map(f=>({...f,changed:!rawEqual(f.before,f.after)})),changed=fields.filter(x=>x.changed);
   const raw=compare.view==='raw',full=compare.view==='full',mode=compare.view||'changes',gchanged=d.orderChanged;
   const chosen=full?fields:changed;
   return top('版本差异','以左侧为基准，红色表示删除，绿色表示新增。')+
     '<div class="p-compare-select"><label>左侧版本<select class="p-select p-full" data-change="compare-a">'+available.map(c=>option(c.id,c.id,a.id)).join('')+'</select></label><label>右侧版本<select class="p-select p-full" data-change="compare-b">'+available.map(c=>option(c.id,c.id,b.id)).join('')+'</select></label></div>'+
     (d.unknown?'<div class="p-warning">部分详细字段尚未读取，比较结果可能不完整。 '+btn('compare-load','读取详细字段','','p-secondary')+'</div>':'')+
     '<div class="p-compare-summary"><div><strong>'+changed.length+'</strong><span>字段不同</span></div><div><strong>'+ (gchanged?'有变化':'相同') +'</strong><span>开场白</span></div><div class="p-compare-legend"><span><mark class="p-diff-mark remove">左侧删除</mark></span><span><mark class="p-diff-mark add">右侧新增</mark></span></div></div>'+
     '<div class="p-compare-toolbar"><div class="p-pills">'+[['changes','仅看差异'],['full','完整阅读'],['raw','原始格式']].map(([v,l])=>btn('compare-view',l,v,mode===v?'selected':'')).join('')+'</div><span class="p-muted">'+(raw?'核对源字段、格式及结构，可能含 JSON。':full?'显示完整文本，未变化字段默认折叠。':'隐藏相同字段，只显示变化附近的文字。')+'</span></div>'+
     '<div class="p-compare-jumps">'+(gchanged?btn('compare-jump','开场白','greetings','p-secondary'):'')+changed.map(f=>btn('compare-jump',E(f.label),f.key,'p-secondary')).join('')+'</div>'+
     (gchanged||full?'<details class="p-diff p-diff-section" data-diff-key="greetings" '+(gchanged?'open':'')+'><summary>开场白 <span class="p-change-pill '+(gchanged?'changed':'')+'">'+(gchanged?'有变化':'相同')+'</span></summary>'+renderGreetingField(a,b,raw,full)+'</details>':'')+
     chosen.map(f=>'<details class="p-diff p-diff-section" data-diff-key="'+E(f.key)+'" '+(f.changed?'open':'')+'><summary>'+E(f.label)+'<span class="p-change-pill '+(f.changed?'changed':'')+'">'+(f.changed?'有变化':'相同')+'</span></summary><div class="p-diff-content">'+(f.key==='character_book'&&!raw?renderBookField(f,full):diffTextBlock(f.before,f.after,{raw,full,changed:f.changed}))+'</div></details>').join('')+
     (!changed.length&&!gchanged?empty('没有检测到字段差异','这两个版本在已读取的字段中相同。'):'')+
     (compare.pair?btn('join-pair','保留原卡，归档这两个版本',compare.pair,'p-primary'):'');
 }
 function renderEdit(){
   let m={},placeholder='',title='';
   if(edit.type==='group'){const g=group(edit.id);if(!g)return empty('档案未找到');m=g.virtual?state.groups.find(x=>x.id===g.id):cardMeta(g.primary);placeholder=g.name;title='编辑人物档案';}
   else if(edit.type==='card'){const c=findCard(edit.id);if(!c)return empty('卡片未找到');m=cardMeta(c);placeholder=versionLabel(c);title='编辑版本备注';}
   else {const s=story(edit.id);if(!s)return empty('故事未找到');m=sm(s);placeholder=displayStoryTitle(s.file);title='编辑故事档案';}
   return top(title,'这些备注仅存在重写本内，不会修改原文件。')+'<form class="p-form" data-form="meta"><label>显示名称<input name="label" maxlength="150" placeholder="'+E(placeholder)+'" value="'+E(m.label||'')+'"></label><label>标签（逗号分隔）<input name="tags" value="'+E((m.tags||[]).join(', '))+'" placeholder="例如：公路，想重温"></label><label>笔记<textarea name="note" rows="6" maxlength="3000">'+E(m.note||'')+'</textarea></label>'+
    (edit.type==='story'?'<label>状态<select name="status" class="p-select">'+option('ongoing','进行中',m.status||'ongoing')+option('finished','已完结',m.status)+option('paused','暂停',m.status)+'</select></label>':'')+
    '<label class="p-check"><input name="favorite" type="checkbox" '+(m.favorite?'checked':'')+'> 加入收藏</label><div class="p-actions"><button class="p-btn p-primary" type="submit">保存档案</button>'+btn('back','取消','','p-secondary')+'</div></form>';
 }
 function renderSettings(){
   return top('设置','你的归档方式，由你决定。')+
   '<section class="p-paper"><h3>外观与阅读</h3><div class="p-setting"><div><strong>主题</strong><p>独立于酒馆美化，切换不影响原生界面。</p></div><select class="p-select" data-change="theme">'+option('paper','暖纸',state.settings.theme)+option('sage','灰绿',state.settings.theme)+option('dark','夜读',state.settings.theme)+'</select></div>'+
   '<div class="p-setting"><div><strong>字体大小</strong><p>'+state.settings.font+' px · 手机与电脑可调。</p></div><select class="p-select" data-change="font">'+[12,13,14,15,16,17,18,19,20].map(n=>option(String(n),n+' px',String(state.settings.font))).join('')+'</select></div>'+
   '<div class="p-setting"><div><strong>首次打开首页</strong><p>之后记住上次浏览的栏目及位置。</p></div><select class="p-select" data-change="home">'+option('people','人物收藏馆',state.settings.home)+option('stories','私人小说馆',state.settings.home)+'</select></div></section>'+
   '<section class="p-paper"><h3>归档备份</h3><p>仅导出档案关联、备注、收藏、忽略列表及偏好设置。不会导出原始角色卡和聊天正文。</p><div class="p-actions">'+btn('export',icon('download')+' 导出归档','','p-primary')+btn('import','导入归档','','p-secondary')+btn('undo','撤销上次归档编辑','','p-secondary',undo.length?'':'disabled')+'</div><p class="p-muted">导入替换当前插件归档，原卡与聊天不受影响。建议先导出。撤销仅保留本次打开期间最近 20 次修改。</p></section>'+
   '<section class="p-paper"><h3>连接与数据</h3><p>'+ (adapter.demo?'当前连接：离线示例数据。':'当前连接：酒馆本地接口。不会调用 AI 或第三方服务。') +'</p><p>角色 '+cards.length+' 张 · 已索引 '+storyMap.size+' 张 · 失败 '+storyErrors.size+' 张</p><p>文件改名后旧关联不会自动迁移；可手动重新归档。当前只管理单角色聊天，不含群聊。</p><p>索引与导航只缓存在当前浏览器（'+(adapter.cache?.status()==='local'?'持久缓存':'仅本次网页会话')+'），包含聊天列表摘要，不保存完整聊天正文。清空索引不影响归档、备注和原文件。</p><div class="p-actions">'+btn('refresh','刷新角色库','','p-secondary')+btn('index-all','更新故事索引','','p-secondary')+btn('clear-cache','清空本机索引','','p-secondary')+'</div></section>';
 }
 async function runJob(label,items,worker,after){
   if(job){toast('已有任务在进行，可先取消');return;}
   const controller=new AbortController();job=controller;let done=0,failed=0;
   const update=()=>{jobStatus=label+' '+done+'/'+items.length+(failed?' · '+failed+' 失败':'');report(jobStatus);$('.p-status').innerHTML=E(jobStatus)+' '+btn('cancel','取消','','p-quiet');};
   update();
   let cursor=0;const loop=async()=>{while(!controller.signal.aborted&&cursor<items.length){const item=items[cursor++];try{await worker(item,controller.signal);}catch(e){if(!controller.signal.aborted)failed++;}finally{done++;if(!closing)update();}await new Promise(r=>setTimeout(r,0));}};
   await Promise.all([loop(),loop()]);const canceled=controller.signal.aborted;job=null;jobStatus='';if(closing)return;
   if(after)after({failed,canceled});render(true);
   toast(canceled?'已取消，保留已完成的结果':label+'完成'+(failed?'，'+failed+' 项失败，可重试':''));
 }
 async function refresh(){
   if(job){toast('请先取消当前任务');return;}
   let readError='';await runJob('读取角色',[0],async(_,signal)=>{
     let next;try{next=await adapter.cards(signal);}catch(e){readError=e?.message||'未知错误';throw e;}if(signal.aborted||closing)return;
     if(!stateLoaded){try{state=validateState(adapter.load());stateLoaded=true;}catch{}}
     cards=next;roleReady=true;
     const ids=new Set(cards.map(c=>c.id));for(const k of storyMap.keys())if(!ids.has(k)){storyMap.delete(k);indexInfo.delete(k);dirtyIndex();}
     for(const k of storyErrors.keys())if(!ids.has(k))storyErrors.delete(k);
     for(const id of firstMap.keys())try{if(!ids.has(JSON.parse(id)[0]))firstMap.delete(id);}catch{}
     scanResults=[];scanned=false;batchPreview=null;batchReceipt=null;fullHits=null;
     if(scanRequested&&!cards.some(c=>c.shallow)){scanned=true;updateCandidates();}
   },({failed})=>{if(failed)jobStatus='无法读取角色库：'+(readError||'请点击刷新重试');});
   if(closing||!roleReady)return;
   if(scanRequested&&!scanned&&active==='scan')await scan(true);
   if(closing)return;
   if(active==='stories'||autoIndex)await resumeIndex();
 }
 async function index(list,force=false){
   if(job)return;
   const work=list.filter(c=>force||!storyMap.has(c.id)||indexInfo.get(c.id)!==cardIndexStamp(c));
   if(!work.length){render();return;}
   await runJob('索引故事',work,async(c,signal)=>{
     try{
       const rows=await adapter.stories(c,signal);if(signal.aborted||closing)return;
       const old=new Map((storyMap.get(c.id)||[]).map(x=>[x.id,x]));for(const row of rows){const prev=old.get(row.id);if(prev?.opening&&row.count===prev.count&&row.date===prev.date&&row.preview===prev.preview)row.opening=prev.opening;}
       storyMap.set(c.id,rows);indexInfo.set(c.id,cardIndexStamp(c));storyErrors.delete(c.id);dirtyIndex();
       for(const [id] of firstMap)try{if(JSON.parse(id)[0]===c.id)firstMap.delete(id);}catch{}
     }catch(e){if(!signal.aborted)storyErrors.set(c.id,e.message);throw e;}
   },()=>flushIndex());
 }
 async function resumeIndex(){
   if(job||closing)return;
   const list=cards.filter(c=>autoIndex||storyMap.has(c.id));
   if(list.some(c=>!storyMap.has(c.id)||indexInfo.get(c.id)!==cardIndexStamp(c)))await index(list);
 }
 async function details(list,label='读取角色详情',after){
   await runJob(label,list.filter(c=>c.shallow),async(c,signal)=>{const full=await adapter.detail(c,signal);if(signal.aborted||closing)return;const i=cards.findIndex(x=>x.id===c.id);if(i>=0)cards[i]=full;},result=>{if(after)after(result);else updateCandidates();});
 }
 async function scan(resuming=false){
   if(job)return;scanRequested=true;scheduleNav();
   await details(cards,'读取角色详情',({failed,canceled})=>{detailErrors=failed;scanned=true;if(!resuming)pairSelection.clear();updateCandidates();});
 }
 function updateCandidates(){if(scanned){scanResults=findCandidates(cards,state);const available=new Set(scanResults.map(r=>r.key));pairSelection=new Set([...pairSelection].filter(k=>available.has(k)));}}
 function applyBatch(){
   if(!batchPreview||job)return;const p=batchPreview;
   if(!p.ready.length)return;
   const current=planBatch(selectedResults(),cards,state,p.condition);
   if(JSON.stringify(current.ready.map(x=>x.ids))!==JSON.stringify(p.ready.map(x=>x.ids))){batchPreview={...current,condition:p.condition};render(false);toast('候选已变化，请重新确认');return;}
   const done=current.ready.length;
   if(save(s=>{for(const g of current.ready)join(s,g.ids,g.name);})){
     batchPreview=null;pairSelection.clear();updateCandidates();
     batchReceipt={text:'已归档 '+done+' 组人物 · '+current.cardCount+' 张卡'+(current.skipped.length?' · 跳过 '+current.skipped.length+' 组':'')};
     compare=null;render(false);toast('批量归档完成，可一次撤销');
   }
 }
 function mergeIds(ids){
   const included=new Set(ids);for(const id of ids){const existing=groupOf(state,id);existing?.members.forEach(i=>included.add(i));}
   if(!confirm('将 '+included.size+' 张角色卡归入同一个虚拟档案？原始文件和聊天不会移动或删除。'))return;
   let gid='';if(save(s=>{gid=join(s,ids,groupOf(s,ids[0])?.label||s.groups.find(g=>g.members.some(i=>ids.includes(i)))?.label||findCard(ids[0])?.name||'').id;})){updateCandidates();selected.clear();compare=null;toast('归档完成，可随时解除关联');showGroup(gid);}
 }
 function rememberStory(s,msgs){
   const rows=msgs.filter(m=>m&&typeof m.mes==='string');const first=rows.find(m=>!m.is_user&&!m.is_system);const c=findCard(s.avatar),g=groups().find(g=>g.members.some(x=>x.id===s.avatar));const user=msgs[0]?.user_name||rows.find(m=>m.is_user)?.name||'';const greetings=g?greetingsFor(g.members):[];
   firstMap.set(s.id,{first:str(first?.mes).slice(0,4000),last:str(rows[rows.length-1]?.mes).slice(0,4000),match:matchGreeting(first?.mes,greetings,c?.name||'',user)});
   const cachedRow=storyMap.get(s.avatar)?.find(x=>x.id===s.id);
   if(cachedRow){cachedRow.opening=chatText(first?.mes).slice(0,700);dirtyIndex();}
 }
 async function readStory(s,signal){const msgs=await adapter.messages(s,signal);if(!signal?.aborted)rememberStory(s,msgs);}
 async function matchGroup(g){
   if(job)return;await details(g.members);if(closing)return;const fresh=group(g.id);if(!fresh)return;
   await index(fresh.members);const all=storyList(fresh.members.map(c=>c.id));await runJob('匹配开场白',all,async(s,signal)=>readStory(s,signal));
 }
 async function openTarget(c,s){
   if(job){toast('请等待索引结束或先取消');return;}if(!c){toast('角色文件已不存在');return;}
   report('正在打开酒馆聊天…');job=new AbortController();openingTarget=true;
   try{await adapter.open(c,s);job=null;openingTarget=false;close();}catch(e){job=null;openingTarget=false;jobStatus='';render();toast(e.message);}
 }
 function close(){
   if(closing)return;if(openingTarget){toast('正在切换聊天，请稍等');return;}closing=true;try{flushCache();}catch(e){console.warn('[Palimpsest] 缓存保存失败',e);}releaseReader();job?.abort();clearTimeout(toastTimer);clearTimeout(navTimer);clearTimeout(indexTimer);window.removeEventListener('pagehide',flushCache);document.removeEventListener('keydown',keyCapture,true);host.remove();try{if(surface?.open)surface.close();}catch{}surface?.remove();try{focusBefore?.focus();}catch{}onClose();
 }
 function keyCapture(e){
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}
   else if(e.key==='Tab'){let focusables=[...root.querySelectorAll('button:not([disabled]),a[href],input:not([hidden]),select,textarea,summary,[tabindex="0"]')].filter(x=>x.getClientRects().length);if(!focusables.length)return;const i=focusables.indexOf(root.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();focusables[focusables.length-1].focus();}else if(!e.shiftKey&&(i<0||i===focusables.length-1)){e.preventDefault();focusables[0].focus();}}
 }
 surface?.addEventListener('cancel',e=>{e.preventDefault();close();});
 surface?.addEventListener('close',close);
 document.addEventListener('keydown',keyCapture,true);window.addEventListener('pagehide',flushCache);content.addEventListener('scroll',scheduleNav,{passive:true});
 root.addEventListener('input',e=>{if(e.target.matches('.p-query')){query=e.target.value;if(active==='scan')pairSelection.clear();fullHits=null;page=1;render(false,false);const button=content.querySelector('[data-action="full-search"]');if(button)button.disabled=!query.trim();}});
 root.addEventListener('change',e=>{
   const el=e.target,k=el.dataset.change;
   if(k==='story-min'||k==='story-sort'){if(k==='story-min')storyMin=Number(el.value)||0;else storySort=el.value;page=1;render(false);return;}
   if(k==='select-pair'){el.checked?pairSelection.add(el.value):pairSelection.delete(el.value);render(true);return;}
   if(k==='select-all-pairs'){pairSelection=new Set(el.checked?scanFiltered().map(r=>r.key):[]);render(true);return;}
   if(k==='select-card'){el.checked?selected.add(el.value):selected.delete(el.value);render(true);return;}
   if(k==='version-filter'){versionFilter=el.value;page=1;render(false);const g=group(detail.id);if(g)index(versionFilter?g.members.filter(c=>c.id===versionFilter):g.members);return;}
   if(k==='compare-a'||k==='compare-b'){compare[k==='compare-a'?'a':'b']=el.value;compare.bookLimit=24;render(false);return;}
   if(k==='greeting'){const id=el.dataset.id;save(s=>{s.stories[id]={...s.stories[id],greeting:el.value};});return;}
   if(['theme','font','home','sort','density'].includes(k))save(s=>s.settings[k]=k==='font'?Number(el.value):el.value);
 });
 root.addEventListener('submit',e=>{
   if(e.target.dataset.form!=='meta'||!edit)return;e.preventDefault();const fd=new FormData(e.target),target={...edit};const m={label:str(fd.get('label')).trim(),note:str(fd.get('note')),tags:str(fd.get('tags')).split(/[,，、]/).map(x=>x.trim()).filter(Boolean),favorite:fd.has('favorite')};
   let saved=save(s=>{if(target.type==='story')s.stories[target.id]={...s.stories[target.id],...m,status:fd.get('status')};else if(target.type==='card')s.cards[cardKey(target.id)]={...s.cards[cardKey(target.id)],...m};else {const g=group(target.id);if(g.virtual)Object.assign(s.groups.find(x=>x.id===g.id),m);else s.cards[cardKey(g.primary.id)]={...s.cards[cardKey(g.primary.id)],...m};}});
   if(saved){edit=null;render(true);toast('档案已保存');}
 });
 $('.p-import').addEventListener('change',async e=>{
   const file=e.target.files?.[0];e.target.value='';if(!file)return;
   try{if(file.size>20*1024*1024)throw Error('归档文件过大');const data=validateState(JSON.parse(await file.text()),{strict:true});if(!confirm('导入将替换当前重写本归档。原始角色与聊天不变。继续？'))return;
     if(save(s=>Object.assign(s,data))){releaseReader();detail=null;compare=null;edit=null;updateCandidates();render();toast('已恢复归档设置');}
   }catch(e){toast('无法导入：'+e.message);}
 });
 root.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.style.display='none';},true);
 root.addEventListener('click',async e=>{
   const button=e.target.closest('[data-action]');if(!button||button.disabled)return;const act=button.dataset.action,id=button.dataset.id;
   try{switch(act){
     case 'close':close();break;
     case 'cancel':job?.abort();break;
     case 'refresh':await refresh();break;
     case 'nav':goto(id);break;
     case 'group':showGroup(id);break;
     case 'story':showStory(id);break;
     case 'back':back();break;
     case 'filter':filter=id;page=1;render(false);break;
     case 'clear-query':query='';if(active==='scan')pairSelection.clear();fullHits=null;page=1;render(false);$('.p-query')?.focus();break;
     case 'clear-full':fullHits=null;render(false);break;
     case 'more':setPage(page+1);break;
     case 'detail-tab':detailTab=id;versionFilter='';page=1;render(false);if(id==='stories'||id==='greetings'){const g=group(detail.id);if(g)await index(g.members);}break;
     case 'version-stories':{const c=findCard(id);if(!c)break;detailTab='stories';versionFilter=id;render(false);await index([c]);break;}
     case 'index-group':{const g=group(id);if(g)await index(versionFilter?g.members.filter(c=>c.id===versionFilter):g.members,true);break;}
     case 'index-all':if(!job){autoIndex=true;dirtyIndex();await index(cards,storyMap.size===cards.length);}break;
     case 'scan-mode':scanMode=id;batchPreview=null;page=1;render(false);break;
     case 'scan':await scan();break;
     case 'scan-condition':scanCondition=id;pairSelection.clear();page=1;render(false);break;
     case 'clear-pairs':pairSelection.clear();render(true);break;
     case 'batch-preview':if(!job){batchPreview={...planBatch(selectedResults(),cards,state,scanCondition),condition:scanCondition};render(false);}break;
     case 'batch-apply':applyBatch();break;
     case 'dismiss-receipt':batchReceipt=null;render(true);break;
     case 'join-selected':mergeIds([...selected]);break;
     case 'join-pair':{const a=JSON.parse(id);mergeIds(a);break;}
     case 'ignore':if(save(s=>s.ignored.push(id))){updateCandidates();render();}break;
     case 'clear-ignored':if(save(s=>s.ignored=[])){updateCandidates();render();}break;
     case 'compare-pair':{const [a,b]=JSON.parse(id);compare={a,b,ids:[a,b],pair:id};render(false);await details([findCard(a),findCard(b)].filter(Boolean));break;}
     case 'version-compare':{const g=group(detail?.id);if(!g||!findCard(id))break;compare={a:g.primary.id,b:id,ids:g.members.map(c=>c.id)};render(false);await details([g.primary,findCard(id)]);break;}
     case 'compare-group':{const g=group(id);if(!g||g.members.length<2)break;const ids=g.members.slice().sort((a,b)=>a.date-b.date).map(c=>c.id);compare={a:ids[0],b:ids[ids.length-1],ids};render(false);await details(g.members);break;}
     case 'compare-view':compare.view=id;compare.bookLimit=24;render(true);break;
     case 'compare-jump':{const target=content.querySelector('[data-diff-key="'+id+'"]');if(target){target.open=true;target.scrollIntoView({block:'start'});}break;}
     case 'compare-more-book':compare.bookLimit=(compare.bookLimit||24)+24;render(true);break;
     case 'compare-load':await details(compare.ids.map(findCard).filter(Boolean));break;
     case 'primary':if(save(s=>{const g=groupOf(s,id);if(g)g.primary=id;}))toast('主版本已设置');break;
     case 'detach':if(confirm('解除该卡的虚拟归档？聊天仍保留在原卡下。')&&save(s=>detach(s,id))){updateCandidates();render();toast('关联已解除');}break;
     case 'favorite-group':{const g=group(id);if(g)save(s=>{if(g.virtual){const x=s.groups.find(x=>x.id===g.id);x.favorite=!g.favorite;}else s.cards[cardKey(g.primary.id)]={...s.cards[cardKey(g.primary.id)],favorite:!g.favorite};});break;}
     case 'favorite-story':{const st=story(id);if(st)save(s=>s.stories[id]={...s.stories[id],favorite:!sm(st).favorite});break;}
     case 'edit-group':case 'edit-card':case 'edit-story':{edit={type:act.slice(5),id};render(false);break;}
     case 'open-card':await openTarget(findCard(id));break;
     case 'open-story':{const s=story(id);if(s)await openTarget(findCard(s.avatar),s);break;}
     case 'read-story':{const s=story(id);if(s)await loadReader(s);break;}
     case 'reader-mode':readerMode=id;readerPage=0;render(true);content.querySelector('.p-reader')?.scrollIntoView({block:'start'});break;
     case 'reader-page':readerPage+=id==='next'?1:-1;render(true);content.querySelector('.p-reader')?.scrollIntoView({block:'start'});break;
     case 'match-group':{const g=group(id);if(g)await matchGroup(g);break;}
     case 'full-search':{const q=query.trim();if(!q||job)break;const results=[];await runJob('搜索全部正文',cards,async(c,signal)=>{const rows=await adapter.search(c,q,signal);results.push(...rows);},()=>{if(query.trim()===q)fullHits=results.sort((a,b)=>b.date-a.date);});break;}
     case 'undo':if(undo.length){batchPreview=null;batchReceipt=null;pairSelection.clear();const prev=undo.pop();try{adapter.save(prev);state=prev;releaseReader();detail=null;compare=null;edit=null;updateCandidates();render();toast('已撤销');}catch(e){undo.push(prev);toast('撤销失败：'+e.message);}}break;
     case 'export':{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Palimpsest-archive-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);break;}
     case 'import':$('.p-import').click();break;
     case 'clear-cache':if(job){toast('请先停止当前任务');break;}if(!confirm('清除当前浏览器的故事缓存？原始聊天和归档不会改变。'))break;releaseReader();clearTimeout(indexTimer);indexDirty=false;autoIndex=false;storyMap.clear();indexInfo.clear();storyErrors.clear();firstMap.clear();fullHits=null;adapter.cache?.clear('index');render();toast('已清空本机索引');break;
   }}catch(err){toast(err.message||'操作失败');}
 });
 try{render(false);}catch(e){close();throw e;}setTimeout(()=>{try{root.querySelector('[data-action="close"]')?.focus({preventScroll:true});}catch{}},0);
 function start(){if(started||closing)return;started=true;refresh().catch(e=>{if(!closing){job=null;jobStatus='无法读取角色库，请点击刷新重试';render(true);toast('读取失败：'+(e?.message||'未知错误'));}});}
 if(!deferStart)start();
 return {close,host,root,surface,mode,start};
}

const css=":host{all:initial;position:fixed;inset:0;z-index:2147483000!important;display:block!important;--p-font:14px;--bg:#f3f0e9;--panel:#fbf9f4;--nav:#e8e5db;--ink:#303b34;--muted:#777a70;--line:#dcd8cc;--accent:#536a56;--accent2:#33493a;--soft:#e4e9de;--hero:#4e5c4f;--danger:#a45248;--add:#deeadb;--remove:#f1dfd9;--shadow:0 20px 75px #171e1c38;color-scheme:light;}\n:host([data-theme=\"sage\"]){--bg:#e9eee7;--panel:#f5f8f2;--nav:#dce6d9;--ink:#2b4238;--muted:#64766b;--line:#cad7c9;--accent:#4c7765;--accent2:#315a4b;--soft:#d9e8de;--hero:#3e6052;--add:#cee7d3;--remove:#f0dfdb}\n:host([data-theme=\"dark\"]){color-scheme:dark;--bg:#202623;--panel:#2b332e;--nav:#18201c;--ink:#ece9df;--muted:#a8b1a8;--line:#445147;--accent:#a4b9a1;--accent2:#d6e5d0;--soft:#39483c;--hero:#354b3e;--danger:#f0a69b;--add:#314a38;--remove:#503630;--shadow:0 20px 75px #1018129c}\n*{box-sizing:border-box}\n.p-overlay{position:fixed;inset:0;display:grid;place-items:center;background:#17201b8f;backdrop-filter:blur(7px);font-family:system-ui,-apple-system,\"Segoe UI\",\"PingFang SC\",\"Microsoft YaHei\",sans-serif;font-size:var(--p-font);color:var(--ink);line-height:1.45;}\n.p-shell{display:flex;flex-direction:column;position:relative;width:min(1160px,94vw);height:min(850px,92dvh);max-height:94vh;min-height:0;background:var(--bg);border:1px solid var(--line);border-radius:19px;overflow:hidden;box-shadow:var(--shadow)}\n.p-header{flex:none;display:flex;justify-content:space-between;align-items:center;gap:14px;padding:18px 25px;background:var(--panel);border-bottom:1px solid var(--line)}\n.p-brand{display:flex;align-items:center;gap:14px}\n.p-mark{display:flex;align-items:baseline;justify-content:center;width:44px;height:44px;flex:none;border:1px solid var(--accent);border-radius:5px;color:var(--accent);font-family:Georgia,serif;font-weight:normal;font-size:34px;line-height:39px}\n.p-mark span{font-size:25px}\n.p-wordmark{font-family:Georgia,\"Times New Roman\",serif;font-size:1.9em;letter-spacing:-.045em;line-height:1.06}\n.p-subtitle{font-size:.77em;letter-spacing:.08em;color:var(--muted);margin-top:4px}\n.p-head-actions,.p-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}\n.p-layout{display:flex;flex:1;min-height:0;overflow:hidden}\n.p-nav{display:flex;flex-direction:column;gap:7px;width:156px;flex:0 0 156px;padding:22px 11px;background:var(--nav);border-right:1px solid var(--line)}\nbutton,input,textarea,select{font:inherit;color:inherit}\nbutton{cursor:pointer;border:none;appearance:none;background:none;letter-spacing:normal}\nbutton:disabled{cursor:not-allowed;opacity:.45}\nbutton:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}\n.p-nav-btn{display:flex;align-items:center;gap:11px;min-height:43px;padding:9px 15px;border-radius:8px;color:var(--muted);text-align:left;font-weight:550}\n.p-nav-btn:hover,.p-nav-btn.active{background:var(--panel);color:var(--accent2)}\n.p-nav-btn.active{box-shadow:0 1px 3px #141d1210}\n.p-nav-end{margin-top:auto;padding:15px 12px 0;color:var(--muted);font-size:.76em;line-height:1.8}\n.p-main{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}\n.p-toolbar{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 27px 0;min-height:15px}\n.p-toolbar:empty{display:none}\n.p-search{height:43px;display:flex;align-items:center;gap:9px;border:1px solid var(--line);background:var(--panel);border-radius:8px;padding:0 11px;min-width:0;flex:1;color:var(--muted)}\n.p-search input{width:100%;min-width:0;background:none;border:0;outline:none!important;color:var(--ink);padding:9px 0}\n.p-search button{padding:5px;display:grid;place-items:center;color:var(--muted)}\n.p-demo{font-size:.75em;color:var(--muted);white-space:nowrap}\n.p-content{flex:1;overflow:auto;min-height:0;min-width:0;padding:25px 27px 32px;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--line) transparent}\n.p-pagehead{display:flex;align-items:flex-end;justify-content:space-between;gap:13px;margin-bottom:21px}\nh1,h2,h3,p{margin:0}\nh1{font-family:Georgia,\"Noto Serif SC\",\"Songti SC\",SimSun,serif;font-weight:500;font-size:2em;letter-spacing:.02em;line-height:1.25;overflow-wrap:anywhere}\nh2{font-family:Georgia,\"Noto Serif SC\",\"Songti SC\",SimSun,serif;font-weight:500;font-size:1.9em;line-height:1.25}\nh3{font-weight:650;font-size:1.12em}\n.p-pagehead p,.p-profile p{color:var(--muted);font-size:.91em;margin-top:6px}\n.p-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border-radius:6px;padding:8px 12px;min-height:35px;background:transparent;color:var(--accent2);font-size:.9em;line-height:1.35;white-space:normal;text-align:center;border:1px solid transparent}\n.p-btn svg{flex:none;width:1.1em;height:1.1em}\n.p-btn:hover:not(:disabled){background:var(--soft)}\n.p-primary{background:var(--accent);color:var(--panel);border-color:var(--accent);font-weight:600}\n:host([data-theme=dark]) .p-primary{color:#202623}\n.p-primary:hover:not(:disabled){background:var(--accent2);color:var(--panel)}\n.p-secondary{border:1px solid var(--line);background:var(--panel)}\n.p-quiet{padding-inline:6px;color:var(--muted)}\n.p-icon{min-width:36px;height:36px;padding:6px}\n.p-icon svg{width:19px;height:19px}\n.p-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border:1px solid var(--line);border-radius:8px;background:var(--panel);margin-bottom:20px}\n.p-metrics>div{display:flex;flex-direction:column;padding:16px 20px;gap:4px;min-width:0}\n.p-metrics>div+div{border-left:1px solid var(--line)}\n.p-metrics strong{font:normal 2.05em/1 Georgia,serif;color:var(--accent2);font-variant-numeric:tabular-nums}\n.p-metrics span{font-size:.8em;color:var(--muted)}\n.p-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:17px 0 14px}\n.p-pills{display:flex;gap:3px;flex-wrap:wrap;margin-right:auto}\n.p-pills .p-btn,.p-tabs .p-btn{color:var(--muted)}\n.p-pills .selected,.p-tabs .selected{background:var(--soft);color:var(--accent2);font-weight:600}\n.p-select{min-width:0;max-width:100%;border:1px solid var(--line);background:var(--panel);border-radius:6px;padding:7px 8px;min-height:35px;font-size:.88em}\n.p-full{width:100%}\n.p-people{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:15px;align-items:stretch}\n.p-people.compact{grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px}\n.p-person{position:relative;overflow:hidden;border:1px solid var(--line);border-radius:10px;background:var(--panel)}\n.p-person-link{display:block;width:100%;padding:0;text-align:left;color:var(--ink);height:100%}\n.p-person-link:hover{background:var(--soft)}\n.p-portrait{position:relative;display:grid;place-items:center;overflow:hidden;aspect-ratio:4/3;background:linear-gradient(145deg,hsl(var(--cover-hue) 14% 36%),hsl(var(--cover-hue) 22% 58%));color:#ffffffbd;flex:none}\n.p-portrait>span{font:normal 3em/1 Georgia,serif;border:1px solid #ffffff40;width:76%;height:76%;display:grid;place-items:center;letter-spacing:-.06em}\n.p-portrait img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 28%}\n.p-person-body{padding:12px 11px}\n.p-person-body strong{display:block;font-size:1.03em;line-height:1.25;overflow-wrap:anywhere}\n.p-person-meta{display:block;color:var(--muted);font-size:.78em;min-height:1.4em;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.p-person-count{display:flex;align-items:center;justify-content:space-between;gap:5px;border-top:1px solid var(--line);padding-top:8px;margin-top:9px;font-size:.75em;color:var(--muted);flex-wrap:wrap}\n.p-person-count span{display:flex;align-items:center;gap:3px}\n.p-person-count svg{width:13px;height:13px}\n.p-fav{position:absolute;top:7px;right:7px;width:32px;height:32px;min-height:32px;padding:6px;background:#202c27a8;color:#fff!important;border-radius:50%;border:1px solid #ffffff5b}\n.filled svg{fill:#b29a64;stroke:#b29a64}\n.p-people.list{display:flex;flex-direction:column;gap:7px}\n.p-people.list .p-person-link{display:flex;align-items:center;padding:8px;gap:12px}\n.p-people.list .p-portrait{width:62px;height:62px;border-radius:5px;aspect-ratio:1}\n.p-people.list .p-person-body{flex:1;padding:0 38px 0 0}\n.p-people.list .p-person-count{border:none;margin:3px 0 0;padding-top:0;justify-content:flex-start;gap:12px}\n.p-people.list .p-fav{background:transparent;border:none;color:var(--muted)!important;top:50%;transform:translateY(-50%)}\n.p-recent{display:flex;justify-content:space-between;align-items:center;padding:15px 18px;margin-bottom:18px;background:var(--soft);border-radius:8px;gap:12px}\n.p-recent>div{display:flex;flex-direction:column;gap:3px;min-width:0}\n.p-recent span,.p-recent small{font-size:.78em;color:var(--muted)}\n.p-recent strong{overflow-wrap:anywhere}\n.p-feature{position:relative;padding:25px 26px;background:var(--hero);color:#f5f1e6;border-radius:9px;margin:14px 0 19px;overflow:hidden}\n.p-feature-label{color:#e3dfc9;font-size:.76em}\n.p-feature h2{margin:8px 0 11px;max-width:90%;overflow-wrap:anywhere}\n.p-feature p{font-size:.9em;max-width:70%;color:#e2e6d9}\n.p-feature>div{font-size:.8em;color:#d2dbcc;margin:12px 0}\n.p-light{background:#f4f0e4;color:#354b3e;border-color:#f4f0e4;font-weight:600}\n.p-light:hover:not(:disabled){color:#354b3e;background:#fff}\n.p-indexline,.p-footnote{font-size:.82em;color:var(--muted);display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:12px 0}\n.p-story{display:flex;align-items:flex-start;gap:13px;padding:15px 0;border-bottom:1px solid var(--line);min-width:0}\n.p-story:first-child{border-top:1px solid var(--line)}\n.p-book{width:62px;aspect-ratio:2/3;border-radius:4px 7px 7px 4px;box-shadow:inset 4px 0 #00000025,1px 2px 3px #00000015}\n.p-story-body{flex:1;min-width:0}\n.p-story-title{display:block;font-weight:650;color:var(--ink);padding:0;text-align:left;font-size:1.05em;overflow-wrap:anywhere;max-width:100%}\n.p-story-title:hover{text-decoration:underline;text-underline-offset:3px}\n.p-byline,.p-muted{font-size:.8em;color:var(--muted);overflow-wrap:anywhere}\n.p-byline{display:block;margin-top:4px}\n.p-story-body p{font-size:.88em;color:var(--ink);margin:7px 0;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\n.p-story-actions{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none}\n.p-crumb{display:flex;align-items:center;gap:9px;color:var(--muted)}\n.p-profile,.p-story-detail{display:flex;align-items:center;gap:21px;padding:0 0 19px;border-bottom:1px solid var(--line);margin-bottom:20px}\n.p-profile .p-portrait{width:118px;aspect-ratio:3/4;border-radius:8px}\n.p-profile>div:last-child,.p-story-detail>div:last-child{flex:1;min-width:0;overflow-wrap:anywhere}\n.p-profile .p-actions,.p-story-detail .p-actions{margin-top:13px}\n.p-tags{display:flex;gap:5px;flex-wrap:wrap;margin:7px 0}\n.p-tag{font-size:.75em;font-weight:500;background:var(--soft);color:var(--accent2);padding:3px 7px;border-radius:4px;overflow-wrap:anywhere}\n.p-tabs{display:flex;gap:6px;margin:15px 0 18px;border-bottom:1px solid var(--line);padding-bottom:9px;flex-wrap:wrap}\n.p-section-line{display:flex;align-items:center;justify-content:space-between;gap:10px;color:var(--muted);font-size:.87em;margin:13px 0;flex-wrap:wrap}\n.p-version{display:flex;align-items:flex-start;gap:14px;padding:15px 13px;background:var(--panel);border:1px solid var(--line);border-radius:8px;margin:10px 0}\n.p-version-index,.p-greeting-no{font:normal 1.5em/1 Georgia,serif;color:var(--muted);padding-top:4px}\n.p-version-body{flex:1;min-width:0}\n.p-version-body strong{overflow-wrap:anywhere}\n.p-version-body p{font-size:.82em;color:var(--muted);margin:5px 0;overflow-wrap:anywhere}\n.p-version .p-actions{margin-top:8px}\n.p-note{white-space:pre-wrap;overflow-wrap:anywhere}\n.p-greeting{display:grid;grid-template-columns:25px minmax(0,1fr);gap:12px;padding:13px 0;border-top:1px solid var(--line)}\ndetails summary{cursor:pointer;overflow-wrap:anywhere}\n.p-greeting summary{font-size:.91em;line-height:1.6}\npre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:.91em;line-height:1.65;margin:10px 0;max-width:100%;color:var(--ink)}\n.p-story-detail .p-book{width:87px}\n.p-story-detail p{margin:7px 0;color:var(--muted);font-size:.86em}\n.p-paper{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:17px;margin:13px 0}\n.p-paper h3{margin-bottom:12px}\n.p-paper p{font-size:.9em;color:var(--muted);line-height:1.6;margin:7px 0}\n.p-paper .p-actions{margin-top:13px}\n.p-warning{padding:11px 13px;background:var(--remove);color:var(--danger);border-radius:7px;font-size:.9em;margin:10px 0}\n.p-candidate{margin:12px 0;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:15px}\n.p-candidate-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}\n.p-candidate-top p{font-size:.84em;color:var(--muted);margin-top:5px}\n.p-confidence{display:inline-flex;padding:4px 8px;color:var(--accent2);background:var(--soft);border-radius:5px;font-weight:600;font-size:.78em}\n.p-confidence.name{background:var(--remove);color:var(--danger)}\n.p-pair{display:grid;grid-template-columns:minmax(0,1fr) 30px minmax(0,1fr);gap:10px;align-items:center;margin:15px 0}\n.p-pair>div{display:grid;grid-template-columns:55px minmax(0,1fr);column-gap:9px;align-content:center;min-width:0}\n.p-pair .p-portrait{width:55px;height:65px;border-radius:5px;grid-row:span 3}\n.p-pair strong,.p-pair span,.p-pair small{overflow-wrap:anywhere}\n.p-pair span,.p-pair small{font-size:.77em;color:var(--muted)}\n.p-pair-vs{text-align:center;font-size:1.3em!important}\n.p-manual-row{display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--line);padding:9px 0;cursor:pointer}\ninput[type=checkbox]{accent-color:var(--accent);width:18px;height:18px;flex:none}\n.p-manual-row .p-portrait{width:42px;height:48px;border-radius:4px}\n.p-manual-row div:last-child{min-width:0;overflow-wrap:anywhere;display:flex;flex-direction:column}\n.p-manual-row span{font-size:.8em;color:var(--muted)}\n.p-compare-select,.p-diff-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;margin:12px 0}\n.p-compare-select label{min-width:0;display:flex;flex-direction:column;gap:5px;color:var(--muted);font-size:.85em}\n.p-diff{border:1px solid var(--line);background:var(--panel);border-radius:7px;margin:8px 0;padding:13px}\n.p-diff summary{display:flex;justify-content:space-between;gap:10px;align-items:center}\n.p-diff summary:before{content:'›';color:var(--muted);margin-right:3px}\n.p-diff summary span{margin-left:auto;font-size:.82em}\n.p-diff[open] summary:before{content:'⌄'}\n.p-changed{color:var(--danger)}\n.p-diff-grid pre,.p-add,.p-remove{padding:10px;border-radius:5px;margin:0;overflow-wrap:anywhere;word-break:break-word}\n.p-add{background:var(--add)}\n.p-remove{background:var(--remove)}\n.p-paper>.p-add,.p-paper>.p-remove{margin:7px 0}\n.p-form{max-width:710px;display:flex;flex-direction:column;gap:14px}\n.p-form label{display:flex;flex-direction:column;gap:7px;font-weight:550}\n.p-form input:not([type=checkbox]),.p-form textarea{border:1px solid var(--line);border-radius:7px;background:var(--panel);padding:10px;width:100%;resize:vertical;font-weight:400}\n.p-check{flex-direction:row!important;align-items:center}\n.p-setting{display:flex;align-items:center;justify-content:space-between;gap:14px;border-top:1px solid var(--line);padding:13px 0}\n.p-setting p{margin:3px 0 0;font-size:.82em}\n.p-empty{text-align:center;padding:42px 12px;color:var(--muted);border:1px dashed var(--line);border-radius:9px;margin:14px 0}\n.p-empty h3{color:var(--ink);font:500 1.25em Georgia,\"Songti SC\",serif;margin:10px 0}\n.p-empty p{font-size:.88em;line-height:1.6;max-width:310px;margin:0 auto 14px}\n.p-empty-icon{color:var(--accent)}\n.p-empty-icon svg{width:28px;height:28px}\n.p-more{grid-column:1/-1;text-align:center;padding:15px}\n.p-status{flex:none;background:var(--panel);border-top:1px solid var(--line);min-height:29px;padding:5px 24px;color:var(--muted);font-size:.76em;overflow-wrap:anywhere;display:flex;align-items:center;gap:8px}\n.p-status .p-btn{min-height:20px;padding:0 8px}\n.p-toast{position:absolute;z-index:5;left:50%;bottom:45px;transform:translate(-50%,10px);opacity:0;pointer-events:none;max-width:calc(100% - 32px);width:max-content;background:var(--ink);color:var(--panel);box-shadow:0 8px 25px #0003;border-radius:8px;padding:11px 16px;font-size:.85em;transition:opacity .15s,transform .15s;text-align:center;overflow-wrap:anywhere}\n.p-toast.show{opacity:1;transform:translate(-50%,0)}\n@media(max-width:640px){\n .p-overlay{place-items:stretch;backdrop-filter:none}\n .p-shell{width:100%;height:100dvh;max-height:100dvh;border:0;border-radius:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)}\n .p-header{padding:13px 15px}\n .p-mark{width:38px;height:38px;font-size:29px;line-height:34px}\n .p-brand{gap:10px}\n .p-wordmark{font-size:1.7em}\n .p-head-actions{gap:5px}\n .p-head-actions span{display:none}\n .p-layout{flex-direction:column-reverse}\n .p-nav{width:100%;flex:0 0 auto;flex-direction:row;justify-content:space-around;padding:6px 9px;gap:3px;border-right:0;border-top:1px solid var(--line)}\n .p-nav-btn{flex:1;min-width:0;flex-direction:column;justify-content:center;gap:3px;padding:6px 3px;font-size:.78em;min-height:48px;text-align:center}\n .p-nav-btn svg{width:20px;height:20px}\n .p-nav-end{display:none}\n .p-toolbar{padding:13px 14px 0;gap:7px}\n .p-content{padding:20px 14px 26px}\n .p-pagehead{align-items:flex-start;flex-direction:column;gap:10px;margin-bottom:15px}\n h1{font-size:1.75em}\n .p-metrics>div{padding:12px 9px}\n .p-metrics strong{font-size:1.72em}\n .p-metrics span{font-size:.73em}\n .p-people{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}\n .p-people.compact{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}\n .p-person-body{padding:9px 8px}\n .p-person-count{font-size:.71em;gap:3px}\n .p-btn{padding:8px 10px;min-height:38px}\n .p-icon{min-width:37px}\n .p-fav{min-height:32px}\n .p-controls{gap:6px}\n .p-pills{gap:1px}\n .p-pills .p-btn{padding:7px 8px}\n .p-profile{gap:13px;align-items:flex-start}\n .p-profile .p-portrait{width:86px}\n .p-profile h1{font-size:1.5em}\n .p-profile .p-actions{gap:4px}\n .p-profile .p-actions .p-btn{font-size:.79em;padding:5px 7px}\n .p-version{padding:12px 9px;gap:8px}\n .p-version-index{font-size:1.25em}\n .p-version .p-btn{font-size:.78em;padding:6px 8px}\n .p-feature{padding:19px 18px}\n .p-feature p{max-width:100%}\n .p-story{gap:10px;padding:12px 0}\n .p-book{width:50px}\n .p-story-actions .p-btn{font-size:.77em;padding:7px 9px}\n .p-story-body p{font-size:.84em}\n .p-pair{grid-template-columns:minmax(0,1fr) 14px minmax(0,1fr);gap:6px}\n .p-pair>div{grid-template-columns:36px minmax(0,1fr);gap:5px}\n .p-pair .p-portrait{width:36px;height:48px}\n .p-pair .p-portrait>span{font-size:1.5em}\n .p-candidate{padding:13px 10px}\n .p-diff-grid{grid-template-columns:1fr}\n .p-status{padding:4px 14px;min-height:25px;}\n .p-toast{bottom:84px}\n .p-setting{gap:8px}\n .p-select{font-size:.87em}\n .p-recent{padding:12px 10px}\n .p-recent .p-btn{font-size:.78em}\n}\n@media(max-width:350px){.p-people.compact{grid-template-columns:repeat(2,minmax(0,1fr))}.p-person-count svg{display:none}.p-story-actions{gap:3px}.p-profile .p-portrait{width:68px}}\n@media(prefers-reduced-motion:reduce){*{transition:none!important}}\n\n/* 0.1.1 — viewport hardening and the read-only story reader. */\n.p-overlay{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:100%;height:100%;overflow:hidden}\n.p-shell{min-width:0;max-width:calc(100% - 24px)}\n.p-header,.p-toolbar,.p-layout,.p-main,.p-content{min-width:0;max-width:100%}\n.p-header .p-brand,.p-pagehead>div:first-child{min-width:0}\n.p-head-actions{flex:none}\n.p-content{overflow-x:hidden}\n.p-controls,.p-story-tools,.p-story-heading{min-width:0}\n.p-feature.p-feature-compact{display:flex;align-items:center;gap:14px;padding:16px 18px;margin:12px 0 18px}\n.p-feature-compact .p-book{width:53px}\n.p-feature-compact .p-feature-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;margin:0;color:#f5f1e6;font-size:1em}\n.p-feature-compact h2{font-size:1.28em;max-width:100%;margin:0;line-height:1.35}\n.p-feature-compact small{font-size:.79em;color:#dce4d5;overflow-wrap:anywhere}\n.p-feature-compact .p-feature-actions{display:flex;flex-wrap:wrap;align-items:center;gap:5px;justify-content:flex-end;margin:0}\n.p-feature-quiet{color:#f4f0e4}\n.p-feature-quiet:hover:not(:disabled){color:#354b3e}\n.p-story-filters{margin-bottom:8px}\n.p-story-tools{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin:0 0 13px}\n.p-story-tools>.p-muted{margin-right:auto}\n.p-story-tools select{max-width:100%;min-width:0}\n.p-stories{display:flex;flex-direction:column;gap:8px}\n.p-story{background:var(--panel);border:1px solid var(--line);border-radius:9px;padding:15px;gap:13px;align-items:flex-start}\n.p-story:first-child{border-top:1px solid var(--line)}\n.p-story-cover{flex:none;padding-top:1px}\n.p-story .p-book{width:61px}\n.p-story-body{min-width:0}\n.p-story-title{font-size:1.06em;line-height:1.35}\n.p-story-status{display:inline-block;color:var(--accent2);font-size:.91em;padding:1px 5px;background:var(--soft);border-radius:3px;vertical-align:baseline}\n.p-story-excerpt{margin:9px 0 8px;border-left:2px solid var(--line);padding-left:9px;min-width:0}\n.p-story-excerpt>span{color:var(--muted);font-size:.73em;display:block}\n.p-story-body .p-story-excerpt p{font-size:.89em;line-height:1.55;margin:3px 0 0;-webkit-line-clamp:3}\n.p-story-actions{gap:3px}\n.p-story-actions .p-btn{min-width:54px}\n.p-story-actions .p-icon{min-width:32px}\n.p-story-heading{display:flex;align-items:center;gap:16px;padding:0 0 16px}\n.p-story-heading>.p-book{width:70px}\n.p-story-heading>div:last-child{min-width:0;flex:1}\n.p-story-heading h1{font-size:1.65em;overflow-wrap:anywhere;line-height:1.35}\n.p-story-heading p{color:var(--muted);font-size:.8em;line-height:1.5;margin:6px 0 9px;overflow-wrap:anywhere}\n.p-story-heading .p-actions{gap:6px}\n.p-reader{border:1px solid var(--line);border-radius:10px;background:var(--panel);overflow:hidden;max-width:100%;min-width:0}\n.p-reader-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:11px 15px;border-bottom:1px solid var(--line);background:var(--panel)}\n.p-reader-tabs{margin:0!important;min-width:0}\n.p-reader-tabs .p-btn{padding:6px 13px}\n.p-reader-messages{padding:4px 20px 15px;min-width:0}\n.p-message{padding:17px 0;border-bottom:1px solid var(--line);min-width:0}\n.p-message:last-child{border-bottom:0}\n.p-message-head{display:flex;align-items:center;gap:8px;margin-bottom:9px;min-width:0}\n.p-message-head strong{font-size:.91em;overflow-wrap:anywhere;min-width:0}\n.p-message-role{padding:3px 6px;border:1px solid var(--line);color:var(--accent2);border-radius:4px;font-size:.65em;font-weight:650;letter-spacing:.045em;flex:none}\n.p-message.user .p-message-role{background:var(--soft);border-color:transparent}\n.p-message.system .p-message-role{color:var(--muted)}\n.p-message-number{margin-left:auto;color:var(--muted);font-size:.74em;flex:none}\n.p-message-text{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.75;font-size:1.02em;max-width:100%}\n.p-message.user .p-message-text{background:var(--soft);border-radius:6px;padding:11px 13px}\n.p-message.system .p-message-text{color:var(--muted);font-size:.9em}\n.p-reader-pages{display:flex;justify-content:center;align-items:center;gap:12px;padding:9px 12px;background:var(--bg);border-bottom:1px solid var(--line);font-size:.84em;color:var(--muted)}\n.p-reader-pages:last-child{border-top:1px solid var(--line);border-bottom:0}\n.p-reader-end{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:11px;border-top:1px solid var(--line);font-size:.78em;color:var(--muted)}\n.p-reader-loading{min-height:95px;border:1px solid var(--line);border-radius:8px;display:flex;justify-content:center;align-items:center;gap:9px;color:var(--muted);background:var(--panel)}\n.p-loader{width:15px;height:15px;border:2px solid var(--line);border-top-color:var(--accent);border-radius:50%;animation:p-spin .9s linear infinite}\n@keyframes p-spin{to{transform:rotate(360deg)}}\n.p-story-info summary{color:var(--accent2);font-weight:600}\n.p-original-file{overflow-wrap:anywhere;white-space:normal}\n.p-story-info h3{margin-top:15px}\n@media(max-width:640px){\n .p-shell{max-width:100%;width:100%;height:100%;max-height:100%}\n .p-feature.p-feature-compact{flex-wrap:wrap;gap:10px;padding:12px}\n .p-feature-compact .p-book{width:45px}\n .p-feature-compact h2{font-size:1.12em}\n .p-feature-compact .p-feature-actions{justify-content:flex-end;width:100%}\n .p-feature-compact .p-feature-actions .p-btn{min-height:33px}\n .p-story{padding:11px 10px;gap:9px}\n .p-story .p-book{width:45px}\n .p-story-actions .p-btn{min-width:47px;min-height:31px;padding:4px 7px}\n .p-story-actions .p-icon{min-width:29px}\n .p-story-title{font-size:.98em}\n .p-story-excerpt{padding-left:7px;margin:7px 0}\n .p-story-info{padding:13px}\n .p-story-heading{gap:11px}\n .p-story-heading>.p-book{width:53px}\n .p-story-heading h1{font-size:1.25em}\n .p-story-heading .p-btn{font-size:.83em;min-height:33px;padding:5px 9px}\n .p-reader-bar{padding:9px 10px;gap:5px}\n .p-reader-tabs .p-btn{padding:6px 9px;min-height:33px}\n .p-reader-messages{padding:2px 13px 9px}\n .p-message{padding:13px 0}\n .p-message-text{line-height:1.75}\n .p-story-tools{gap:5px}\n .p-story-tools .p-select{max-width:45%;font-size:.8em}\n}\n@media(max-width:350px){\n .p-story{gap:7px;padding:9px 7px}\n .p-story .p-book{width:37px}\n .p-story-actions .p-btn{min-width:41px;font-size:.75em}\n .p-reader-bar{padding:8px}\n}\n@media(prefers-reduced-motion:reduce){.p-loader{animation:none}}\n\n/* 0.1.2 — readable, context-focused comparison. */\n.p-compare-summary{display:grid;grid-template-columns:1fr 1fr 1.6fr;background:var(--panel);border:1px solid var(--line);border-radius:9px;margin:15px 0;overflow:hidden}\n.p-compare-summary>div{display:flex;flex-direction:column;gap:4px;padding:13px 14px;min-width:0}\n.p-compare-summary>div+div{border-left:1px solid var(--line)}\n.p-compare-summary strong{font-family:Georgia,\"Songti SC\",serif;font-weight:500;color:var(--accent2);font-size:1.55em;line-height:1.2}\n.p-compare-summary>div>span{font-size:.78em;color:var(--muted)}\n.p-compare-summary .p-compare-legend{flex-direction:row;align-items:center;justify-content:center;gap:9px;flex-wrap:wrap}\n.p-compare-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:12px 0}\n.p-compare-toolbar .p-muted{font-size:.78em}\n.p-compare-jumps{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 15px}\n.p-compare-jumps:empty{display:none}\n.p-compare-jumps .p-btn{font-size:.79em;min-height:29px;padding:5px 9px}\n.p-diff-section{padding:0;overflow:hidden;background:var(--panel);border-radius:9px;margin:12px 0;scroll-margin-top:10px}\n.p-diff-section>summary{padding:13px 15px;color:var(--ink);font-weight:650;gap:8px}\n.p-diff-section[open]>summary{border-bottom:1px solid var(--line)}\n.p-diff-content,.p-diff-section>div:not(.p-diff-content),.p-diff-section>p{margin:0}\n.p-diff-content{padding:13px 14px}\n.p-diff-section>.p-book-summary,.p-diff-section>.p-world-entry,.p-diff-section>.p-format-change,.p-diff-section>p{margin:12px 14px}\n.p-diff-mark{color:inherit;border-radius:2px;padding:0 .04em;box-decoration-break:clone;-webkit-box-decoration-break:clone}\n.p-diff-mark.remove{background:var(--mark-remove,#f5b5ad);color:var(--mark-remove-ink,#712c24);text-decoration:line-through;text-decoration-thickness:1.3px}\n.p-diff-mark.add{background:var(--mark-add,#bce3c2);color:var(--mark-add-ink,#19582a);text-decoration:underline;text-decoration-thickness:1.3px;text-underline-offset:2px}\n:host([data-theme=\"dark\"]){--mark-remove:#84473e;--mark-remove-ink:#ffe7e1;--mark-add:#345f40;--mark-add-ink:#dcf5e0}\n.p-diff-hunks{display:flex;flex-direction:column;gap:12px}\n.p-diff-hunk{border:1px solid var(--line);border-radius:7px;overflow:hidden;min-width:0}\n.p-hunk-title{font-size:.75em;color:var(--muted);padding:6px 10px;border-bottom:1px solid var(--line);background:var(--bg)}\n.p-diff-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));min-width:0}\n.p-diff-side{min-width:0;padding:10px 12px}\n.p-diff-side+.p-diff-side{border-left:1px solid var(--line)}\n.p-side-title{display:flex;align-items:center;gap:5px;font-size:.75em;color:var(--muted);margin-bottom:7px;font-weight:600}\n.p-side-dot{width:7px;height:7px;border-radius:50%;display:inline-block;background:var(--muted)}\n.p-side-dot.remove{background:#c16f62}\n.p-side-dot.add{background:#609b6d}\n.p-diff-side pre,.p-equal-text{margin:0;background:none;padding:0;white-space:pre-wrap;word-break:normal;overflow-wrap:anywhere;line-height:1.7;font-size:.96em;color:var(--ink);max-width:100%}\n.p-equal-text{padding:10px 0}\n.p-format-change{font-size:.82em;color:var(--muted);background:var(--soft);border-radius:6px;padding:9px 11px;line-height:1.55;margin:8px 0}\n.p-format-change .p-btn{min-height:27px;font-size:.92em;padding:2px 7px}\n.p-book-summary{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:4px 0 13px;color:var(--muted);font-size:.84em}\n.p-diff-count,.p-change-pill{display:inline-flex;align-items:center;gap:4px;background:var(--soft);color:var(--accent2);border-radius:5px;padding:3px 7px;font-size:.78em;white-space:nowrap;font-weight:600}\n.p-diff-count.add,.p-change-pill.add{background:var(--add);color:var(--accent2)}\n.p-diff-count.remove,.p-change-pill.remove{background:var(--remove);color:var(--danger)}\n.p-change-pill.changed{background:var(--soft);color:var(--accent2)}\n.p-world-entry{border:1px solid var(--line);border-radius:7px;margin:9px 0;overflow:hidden}\n.p-world-entry>summary{display:flex;gap:9px;justify-content:space-between;align-items:center;padding:10px 12px;cursor:pointer}\n.p-world-entry>summary:before{content:'›';flex:none;font-size:1.1em;color:var(--muted)}\n.p-world-entry[open]>summary:before{content:'⌄'}\n.p-world-entry-title{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}\n.p-world-entry-title strong{font-size:.94em;overflow-wrap:anywhere}\n.p-world-entry-title small{font-size:.74em;color:var(--muted);overflow-wrap:anywhere}\n.p-world-entry-body{padding:0 11px 11px}\n.p-world-entry-body>.p-muted{font-size:.85em;padding:5px 0}\n.p-world-config{border:1px solid var(--line);border-radius:6px;margin:10px 0;overflow:hidden}\n.p-world-config>summary{font-size:.84em;padding:9px 10px;cursor:pointer;color:var(--accent2);background:var(--bg)}\n.p-config-head,.p-config-row{display:grid;grid-template-columns:minmax(100px,1fr) minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:start;padding:9px 10px}\n.p-config-head{font-size:.74em;color:var(--muted);border-bottom:1px solid var(--line)}\n.p-config-row+.p-config-row{border-top:1px solid var(--line)}\n.p-config-row{font-size:.84em;line-height:1.55}\n.p-config-row>strong,.p-config-row>div{min-width:0;overflow-wrap:anywhere;white-space:pre-wrap}\n.p-config-from,.p-config-to{border-radius:4px;padding:4px 6px;background:var(--bg)}\n.p-config-from{border-left:2px solid #c16f62}\n.p-config-to{border-left:2px solid #609b6d}\n.p-config-side{display:none}\n.p-config-row small{display:block;color:var(--muted)}\n.p-diff-footnote{padding:5px 0 2px;font-size:.76em}\n@media(max-width:640px){\n .p-compare-summary{grid-template-columns:1fr 1fr}\n .p-compare-summary>div{padding:11px 10px}\n .p-compare-summary .p-compare-legend{grid-column:1/-1;border-left:0;border-top:1px solid var(--line);padding:8px 10px}\n .p-compare-toolbar{gap:5px;margin:8px 0}\n .p-compare-toolbar .p-btn{padding:7px 10px;min-height:34px}\n .p-diff-section>summary{padding:11px 10px}\n .p-diff-content{padding:9px}\n .p-diff-section>.p-book-summary,.p-diff-section>.p-world-entry,.p-diff-section>.p-format-change,.p-diff-section>p{margin:9px}\n .p-diff-pair{grid-template-columns:minmax(0,1fr)}\n .p-diff-side{padding:9px 10px}\n .p-diff-side+.p-diff-side{border-left:0;border-top:1px solid var(--line)}\n .p-world-entry>summary{padding:9px 8px}\n .p-world-entry-body{padding:0 7px 8px}\n .p-config-head{display:none}\n .p-config-row{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:8px}\n .p-config-row>strong{grid-column:1/-1}\n .p-config-side{display:block;font-size:.7em;color:var(--muted);margin-bottom:3px}\n}\n\n/* 0.1.3: selective batch archive, confirmation and live version differences */\n.p-batch-tools{background:var(--panel);border:1px solid var(--line);border-radius:9px;padding:14px;margin:14px 0 16px}\n.p-batch-filters{display:flex;flex-wrap:wrap;gap:6px;padding-bottom:12px;border-bottom:1px solid var(--line)}\n.p-condition{border:1px solid var(--line);padding:7px 10px;font-size:.86em;gap:7px}\n.p-condition span{font-size:.83em;font-variant-numeric:tabular-nums;color:var(--muted)}\n.p-condition.selected{background:var(--soft);border-color:var(--accent);color:var(--accent2);font-weight:650}\n.p-batch-select{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 0 8px}\n.p-batch-selection{display:flex;align-items:center;gap:12px;flex-wrap:wrap}\n.p-check-line,.p-candidate-check{display:flex;align-items:center;gap:9px;cursor:pointer;min-width:0}\n.p-check-line input,.p-candidate-check input{margin:0;flex:none;cursor:pointer;width:19px;height:19px}\n.p-candidate-check{align-items:flex-start;flex:1;overflow-wrap:anywhere}\n.p-candidate-check input{margin-top:5px}\n.p-candidate.p-chosen{border-color:var(--accent);box-shadow:inset 3px 0 0 var(--accent)}\n.p-candidate-fields{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 11px}\n.p-delta-field,.p-delta-chip{font-size:.8em;border-radius:4px;line-height:1.5;padding:3px 7px;overflow-wrap:anywhere}\n.p-delta-field{border:1px solid var(--line);color:var(--ink);background:var(--panel)}\n.p-delta-chip{font-weight:650;color:var(--accent2);background:var(--soft)}\n.p-delta-chip.caution{color:var(--danger);background:var(--remove)}\n.p-delta-chip.base{color:var(--accent2);background:var(--soft)}\n.p-version-summary{display:flex;gap:5px;align-items:center;flex-wrap:wrap;margin:10px 0 6px;padding:8px;border:1px solid var(--line);border-radius:6px;background:var(--bg)}\n.p-version-summary>span:not([class]){color:var(--muted);font-size:.8em}\n.p-version-summary .p-btn{min-height:26px;padding:3px 6px;font-size:.8em;margin-left:auto;color:var(--accent2)}\n.p-batch-receipt{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap;padding:12px;background:var(--soft);border:1px solid var(--line);border-radius:8px;margin:10px 0}\n.p-batch-group{background:var(--panel);border:1px solid var(--line);border-radius:7px;margin:10px 0;overflow:hidden}\n.p-batch-group summary{cursor:pointer;padding:11px 12px;display:flex;align-items:center;gap:9px;justify-content:space-between}\n.p-batch-group summary>div{min-width:0;flex:1;display:flex;flex-direction:column;gap:3px;overflow-wrap:anywhere}\n.p-batch-group summary>div:before{content:'›';color:var(--muted);display:inline;position:absolute}\n.p-batch-group summary>div{padding-left:14px}\n.p-batch-group[open] summary>div:before{content:'⌄'}\n.p-batch-group summary small{font-size:.8em;color:var(--muted)}\n.p-batch-group summary .p-confidence{flex:none}\n.p-batch-members{border-top:1px solid var(--line);padding:9px 12px;display:flex;flex-direction:column;gap:5px;overflow-wrap:anywhere}\n.p-batch-members>div{font-size:.87em}\n.p-batch-skipped{margin:21px 0 10px}\n@media(max-width:600px){\n .p-batch-tools{padding:10px}\n .p-batch-filters{gap:5px}\n .p-condition{padding:6px 8px;font-size:.82em;min-height:32px}\n .p-batch-selection{gap:8px;justify-content:space-between;width:100%}\n .p-batch-select>.p-actions{width:100%;justify-content:space-between}\n .p-batch-select>.p-actions>.p-primary{flex:1}\n .p-version-summary{padding:6px}\n .p-batch-group summary{padding:10px}\n}\n.p-batch-tools{margin-bottom:7px}\n.p-batch-filters{border-bottom:0;padding-bottom:9px}\n.p-batch-dock{position:sticky;top:0;z-index:4;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px 13px;margin:0 0 12px;box-shadow:0 3px 10px #161e1710}\n@media(max-width:600px){.p-batch-dock{padding:9px;gap:7px}.p-batch-dock .p-muted{font-size:.76em}}\n/* 0.1.4: retain scroll when returning and hide the misleading initial empty state. */\n.p-loading{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:240px;color:var(--muted);text-align:center}\n.p-loading h3{color:var(--ink);font-size:1.1em;font-weight:600}\n.p-content{overflow-anchor:none}\n";
// Standalone extension. No modifications to the core character list.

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