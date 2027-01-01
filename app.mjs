import {escape as E,validateState,defaults,cardKey,storyKey,pairKey,normalizeCard,getGroups,groupOf,join,detach,diff,findCandidates,candidateLabels,candidateMatches,planBatch,greetingsFor,matchGreeting,dateText,clean,norm,str,displayStoryTitle,chatText,normalizeMessages} from './core.mjs';
import {cardIndexStamp,restoreIndex,indexSnapshot,restoreNavigation} from './cache.mjs';
import {rawEqual,rawDisplay,valueRead,textDiff,diffHunks,compareBook,compareGreetings} from './compare.mjs';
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
export function mountArchive({adapter,css,onClose=()=>{},surfaceMode="root",deferStart=false}){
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
