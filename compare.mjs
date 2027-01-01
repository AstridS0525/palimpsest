// Display-only structured comparison and bounded text diff. No card writes.
import {str,chatText} from './core.mjs';
const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
export function rawEqual(a,b){
  if(a===b)return true;
  if(typeof a==='string'&&typeof b==='string')return a.replace(/\r\n/g,'\n')===b.replace(/\r\n/g,'\n');
  if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>rawEqual(v,b[i]));
  if(isRecord(a)&&isRecord(b)){const ak=Object.keys(a),bk=Object.keys(b);return ak.length===bk.length&&ak.every(k=>own(b,k)&&rawEqual(a[k],b[k]));}
  return false;
}
export function rawDisplay(v){
  return v===undefined?'':typeof v==='string'?v:JSON.stringify(v,null,2)??'';
}
const propLabels={id:'条目标识',uid:'条目标识',name:'名称',comment:'条目标题',title:'标题',description:'描述',content:'正文',keys:'主要触发词',key:'主要触发词',secondary_keys:'次要触发词',keysecondary:'次要触发词',key_secondary:'次要触发词',enabled:'启用',disable:'禁用',constant:'常驻激活',selective:'选择性触发',insertion_order:'插入顺序',order:'顺序',position:'插入位置',use_regex:'正则匹配',extensions:'扩展设置',exclude_recursion:'排除递归',prevent_recursion:'阻止递归',display_index:'显示顺序',probability:'触发概率',useProbability:'启用概率',depth:'插入深度',scan_depth:'扫描深度',token_budget:'Token 预算',recursive_scanning:'递归扫描',case_sensitive:'区分大小写',match_whole_words:'全词匹配',group:'分组',group_weight:'分组权重',role:'消息角色',sticky:'粘滞',cooldown:'冷却',delay:'延迟',automation_id:'自动化 ID',vectorized:'向量化',ignore_budget:'忽略预算'};
function propName(k){return propLabels[k]||k.replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2');}
export function valueRead(v,key=''){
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
export function textDiff(left,right){
  left=str(left);right=str(right);if(left===right)return left?[{op:'equal',text:left}]:[];
  const coarse=tokenDiff(toLines(left),toLines(right),260),out=[];
  let a='',b='';
  const flush=()=>{if(a||b){for(const p of tokenDiff(Array.from(a),Array.from(b),500))pushDiff(out,p.op,p.text);a='';b='';}};
  for(const p of coarse){if(p.op==='equal'){flush();pushDiff(out,'equal',p.text);}else if(p.op==='remove')a+=p.text;else b+=p.text;}
  flush();return out;
}
export function diffHunks(ops,full=false,context=88){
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
export function compareBook(left,right){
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
export function compareGreetings(a,b){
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
