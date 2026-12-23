(()=>{
'use strict';
const $=s=>document.querySelector(s),WIND='東南西北',{IDS,INDEX}=Shape;
const el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(v===undefined||v===null||v===false)continue;if(k==='class')e.className=v;else if(k==='svg')e.innerHTML=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k in e&&!k.includes('-')&&k!=='role')e[k]=v;else e.setAttribute(k,v===true?'':v)}for(const kid of kids.flat(3))if(kid!==null&&kid!==undefined&&kid!==false)e.append(kid);return e};
const put=(node,...kids)=>node.replaceChildren(...kids.flat(3).filter(k=>k!==null&&k!==undefined&&k!==false));
const fresh=()=>({melds:[],tiles:[],win:null,flowers:[]});
const {freshCtx,need,meldTiles}=Engine;
const KEY='mahjong-tai-v1',clone=x=>JSON.parse(JSON.stringify(x));
let hand=fresh(),ctx=freshCtx(),mode='hand',past=[],menuAt=null,exampleAt=-1,storageOk=true,isSample=false;
let rules=Engine.defaults(),money={di:100,tai:20};
let book={names:['我','下家','對家','上家'],dealer:0,streak:0,round:0,firstDealer:0,log:[]};
let quiz={right:0,played:0,q:null,guess:3,done:false};

// ---- storage, with every loaded value checked
const int=(v,lo,hi,d)=>Number.isInteger(v)&&v>=lo&&v<=hi?v:d;
function cleanRules(r){const d=Engine.defaults();for(const k in d.tai)d.tai[k]=int(r?.tai?.[k],0,99,d.tai[k]);for(const o of Engine.OPTIONS)if(o.choices.some(c=>c[0]===r?.opt?.[o.id]))d.opt[o.id]=r.opt[o.id];return d}
function cleanHand(h){
 const out=fresh(),used=new Array(34).fill(0),take=t=>t.every(i=>++used[i]<=4);
 for(const m of (Array.isArray(h?.melds)?h.melds:[]).slice(0,5)){const i=int(m?.i,0,33,-1);if(i<0||!['chi','pon','kong','ankong'].includes(m.k)||(m.k==='chi'&&(i>26||i%9>6)))return null;if(!take(meldTiles(m)))return null;out.melds.push({k:m.k,i})}
 for(const t of (Array.isArray(h?.tiles)?h.tiles:[]).slice(0,17-3*out.melds.length)){const i=int(t,0,33,-1);if(i<0||!take([i]))return null;out.tiles.push(i)}
 out.win=out.tiles.includes(h?.win)&&out.tiles.length===need(out)?h.win:null;
 out.flowers=[...new Set((Array.isArray(h?.flowers)?h.flowers:[]).filter(f=>int(f,0,7,-1)>=0))].sort();
 if(out.tiles.length===need(out)&&out.win===null&&out.tiles.length)out.win=out.tiles.at(-1);return out}
function cleanCtx(c){return {self:c?.self!==false,round:int(c?.round,0,3,0),seat:int(c?.seat,0,3,1),dealer:c?.dealer===true,streak:int(c?.streak,0,30,0),last:c?.last===true,kong:c?.kong===true,rob:c?.rob===true,eight:c?.eight==='rob'?'rob':'',ready:['ting','heaven','earth'].includes(c?.ready)?c.ready:'',first:['heaven','earth','human'].includes(c?.first)?c.first:'',loserDealer:!!c?.loserDealer}}
function cleanBook(b){
 if(!b||!Array.isArray(b.names))return book;const log=[];
 for(const x of (Array.isArray(b.log)?b.log:[]).slice(-400)){const d=Array.isArray(x?.d)&&x.d.length===4&&x.d.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<1e8)&&x.d.reduce((p,q)=>p+q,0)===0?x.d:null;if(d)log.push({d,t:String(x.t??'').slice(0,160),b:{dealer:int(x.b?.dealer,0,3,0),streak:int(x.b?.streak,0,30,0),round:int(x.b?.round,0,99,0),firstDealer:int(x.b?.firstDealer,0,3,0)}})}
 return {names:[0,1,2,3].map(i=>String(b.names[i]??'').trim().slice(0,12)||'玩家'+(i+1)),dealer:int(b.dealer,0,3,0),streak:int(b.streak,0,30,0),round:int(b.round,0,99,0),firstDealer:int(b.firstDealer,0,3,0),log}}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(!s)return false;rules=cleanRules(s.rules);money={di:int(s.money?.di,0,1e6,100),tai:int(s.money?.tai,0,1e6,20)};book=cleanBook(s.book);const h=cleanHand(s.hand);if(h&&(h.tiles.length||h.melds.length||h.flowers.length)){hand=h;ctx=cleanCtx(s.ctx);return true}}catch{}return false}
function save(){try{localStorage.setItem(KEY,JSON.stringify({rules,money,book,hand:isSample?null:hand,ctx}));storageOk=true}catch{if(storageOk)toast('瀏覽器不允許儲存，關掉分頁後資料會消失');storageOk=false}}

// ---- hand editing
const wanted=()=>need(hand);
const used=()=>{const c=Shape.count(hand.tiles);for(const m of hand.melds)for(const t of meldTiles(m))c[t]++;return c};
const MODES=[['hand','手牌','一張一張點進手牌。補滿後，最後點的那張當成胡的牌。'],['chi','吃','點順子裡最小的那張，例如點三萬就加入三四五萬。'],['pon','碰','點一下就加入三張一樣的牌。'],['kong','明槓','點一下就加入四張，包含加槓。'],['ankong','暗槓','點一下就加入四張，蓋著的槓仍算門清。']];
function canAdd(i){
 if(isSample)return mode!=='chi'||(i<27&&i%9<7);
 const c=used(),room=wanted()-hand.tiles.length;
 if(mode==='hand')return room>0&&c[i]<4;
 if(hand.melds.length>=5||room<3)return false;
 if(mode==='chi')return i<27&&i%9<7&&[0,1,2].every(k=>c[i+k]<4);
 return c[i]+(mode==='pon'?3:4)<=4;
}
const remember=()=>{past.push(clone({hand,ctx,isSample}));if(past.length>60)past.shift()};
function add(i){if(!canAdd(i))return;remember();if(isSample){hand=fresh();ctx={...freshCtx(),round:ctx.round,seat:ctx.seat,dealer:ctx.dealer,self:ctx.self}}isSample=false;menuAt=null;if(mode==='hand'){hand.tiles.push(i);if(hand.tiles.length===wanted())hand.win=i}else hand.melds.push({k:mode,i});render()}
function removeTile(i){remember();isSample=false;menuAt=null;const at=hand.tiles.lastIndexOf(i);hand.tiles.splice(at,1);hand.win=null;render();$('#palette .tile:not(:disabled)')?.focus({preventScroll:true})}
const sorted=()=>hand.tiles.slice().sort((a,b)=>a-b);

const tile=(id,props={})=>{const real=typeof id==='number'?IDS[id]:id,label=Tiles.name(real),no=real[0]==='f'?Engine.flowerNo(+real[1]-1,rules):0;return props.onclick?el('button',{type:'button',...props,class:'tile '+(props.class||''),svg:Tiles.svg(real,no),'aria-label':props['aria-label']||label}):el('span',{...props,class:'tile '+(props.class||''),svg:Tiles.svg(real,no),role:'img','aria-label':label})};
const MELD={chi:'吃',pon:'碰',kong:'明槓',ankong:'暗槓'};
function handNodes(h,edit){
 const out=[];
 h.melds.forEach((m,n)=>{const id='meld'+n,faces=meldTiles(m).map((t,k)=>m.k==='ankong'&&(k===0||k===3)?el('span',{class:'tile back'}):tile(t)),tag=el('span',{class:'tag'},MELD[m.k]);
  if(!edit)return out.push(el('div',{class:'group meld'},faces,tag));
  const b=el('button',{type:'button',class:'meldbtn','aria-expanded':String(menuAt===id),onclick:e=>{e.stopPropagation();openMenu(id)}},el('span',{class:'sr'},`${MELD[m.k]}${Tiles.name(IDS[m.i])}${m.k==='chi'?'起的順子':''}，開啟選項`),el('span',{class:'faces','aria-hidden':'true'},faces));
  out.push(el('div',{class:'group meld'},b,tag,menuAt===id&&el('div',{class:'menu'},el('button',{onclick:()=>{remember();isSample=false;menuAt=null;hand.melds.splice(n,1);hand.win=null;render()}},'拿掉這組'))))});
 const rest=h.tiles.slice().sort((a,b)=>a-b);if(h.win!==null)rest.splice(rest.indexOf(h.win),1);
 const full=h.tiles.length===need(h);
 const cell=(t,k)=>{if(!edit)return tile(t);const w=el('span',{class:'group'});w.append(tile(t,{onclick:e=>{e.stopPropagation();openMenu(k)},'aria-label':Tiles.name(IDS[t])+'，開啟選項','aria-expanded':String(menuAt===k)}));if(menuAt===k)w.append(el('div',{class:'menu'},full&&el('button',{onclick:()=>{remember();isSample=false;hand.win=t;menuAt=null;render()}},'胡這張'),el('button',{onclick:()=>removeTile(t)},'拿掉')));return w};
 const slots=edit?Math.max(0,need(h)-h.tiles.length):0;
 const n=rest.length+slots,per=n<=9?9:n===10?10:Math.max(8,Math.ceil(n/2));
 if(n)out.push(el('div',{class:'group mine',style:'--per:'+per},rest.map(cell),Array.from({length:slots},()=>el('span',{class:'slot'}))));
 if(h.win!==null)out.push(el('div',{class:'group win'},el('span',{class:'wintag'},'胡這張'),edit?(()=>{const w=cell(h.win,'win');w.firstChild.classList.add('gold');return w})():tile(h.win,{class:'gold'})));
 if(h.flowers.length)out.push(el('div',{class:'group flowers','aria-label':'花牌'},h.flowers.map(f=>tile('f'+(f+1)))));
 return out;
}
function openMenu(k){menuAt=menuAt===k?null:k;renderHand();$('#hand .menu button')?.focus({preventScroll:true})}
function renderHand(){$('#hand').replaceChildren(...handNodes(hand,true))}
function renderPalette(){
 $('#modes').replaceChildren(...MODES.map(([id,name])=>el('button',{type:'button',role:'radio','aria-checked':String(mode===id),'data-mode':id,onclick:()=>{mode=id;renderPalette()}},name)));
 $('#modeHint').textContent=isSample?'點任何一張牌就會收掉範例，開始排你的牌。':hand.tiles.length===wanted()?'已經 17 張。要換牌，先點上面的牌再選「拿掉」。':MODES.find(m=>m[0]===mode)[2];
 const full=!isSample&&hand.tiles.length===wanted();$('.picker').classList.toggle('full',full);
 const c=isSample?new Array(34).fill(0):used(),row=(from,to,cls='')=>el('div',{class:'prow '+cls},Array.from({length:to-from},(_,k)=>{const i=from+k,b=tile(i,{onclick:()=>add(i),disabled:!canAdd(i),'data-tile':IDS[i],'aria-label':(mode==='hand'?'加入':MELD[mode])+Tiles.name(IDS[i])+(c[i]?`，已用 ${c[i]} 張`:'')});if(c[i])b.append(el('span',{class:'n','aria-hidden':'true'},c[i]));return b}));
 $('#palette').replaceChildren(row(0,9),row(9,18),row(18,27),row(27,34,'h'),el('div',{class:'prow fl'},el('span',{},'花牌'),[0,1,2,3,4,5,6,7].sort((a,b)=>(a>3)-(b>3)||Engine.flowerNo(a,rules)-Engine.flowerNo(b,rules)).map(f=>tile('f'+(f+1),{onclick:()=>{remember();isSample=false;hand.flowers=hand.flowers.includes(f)?hand.flowers.filter(x=>x!==f):[...hand.flowers,f].sort();render()},'aria-pressed':String(hand.flowers.includes(f)),'data-flower':f}))));
}
function renderWaits(){
 const box=$('#waits');box.replaceChildren();if(hand.tiles.length!==wanted()-1)return;
 const mine=hand.melds.flatMap(meldTiles),w=Shape.waits(hand.tiles,5-hand.melds.length,mine);
 if(!w.length){box.append(el('p',{},'差一張，但目前還沒聽牌。'));return}
 box.append(el('p',{},`聽 ${w.length} 種牌。點一張看胡牌後的台數。`),el('div',{class:'list'},w.map(i=>{const t=k=>{const r=Engine.score({...hand,tiles:[...hand.tiles,i],win:i},{...ctx,self:k,last:false,kong:false,rob:false,first:''},rules);return r.ok?r.total:0};return el('button',{class:'wait','data-wait':IDS[i],onclick:()=>{remember();isSample=false;hand.tiles.push(i);hand.win=i;render()}},tile(i),el('span',{},el('b',{},Tiles.name(IDS[i])),el('small',{},el('span',{},`自摸 ${t(true)} 台`),el('span',{},`別人打 ${t(false)} 台`))))})));
}

// ---- conditions
const seg=(label,options,value,set,note)=>el('div',{class:'f'},el('span',{class:'lab',id:'l-'+label},label),el('div',{class:'seg',role:'radiogroup','aria-labelledby':'l-'+label},options.map(([v,t])=>el('button',{type:'button',role:'radio','aria-checked':String(v===value),onclick:()=>set(v)},t))),note&&el('p',{class:'note under'},note));
const stepper=(value,lo,hi,set,name,suffix='')=>el('div',{class:'step',role:'group','aria-label':name},el('button',{type:'button','aria-label':name+'減少',disabled:value<=lo,onclick:()=>set(value-1)},'−'),el('output',{},value+suffix),el('button',{type:'button','aria-label':name+'增加',disabled:value>=hi,onclick:()=>set(value+1)},'＋'));
const refocus=(root,fn)=>{const list=()=>[...root.querySelectorAll('button')],at=list().indexOf(document.activeElement);fn();if(at>=0)list()[at]?.focus({preventScroll:true})};
function setCtx(patch){remember();Object.assign(ctx,patch);fixCtx();refocus($('#facts'),render)}
const fixCtx=()=>{ctx=Engine.fix(ctx,hand,rules)};
function renderFacts(){
 fixCtx();
 const eight=Engine.flowerWin(hand,rules),toggle=(name,key)=>el('button',{type:'button','aria-pressed':String(ctx[key]),onclick:()=>setCtx({[key]:!ctx[key],first:'',...(key==='rob'?{last:false}:key==='last'?{rob:false}:{})})},name);
 const chip=(name,key,value)=>el('button',{type:'button','aria-pressed':String(ctx[key]===value),onclick:()=>setCtx(ctx[key]===value?{[key]:''}:key==='first'?{first:value}:{[key]:value,first:''})},name);
 const winds=[...WIND].map((w,i)=>[i,w]),taken=ctx.eight==='rob',owner=ctx.dealer?'me':ctx.loserDealer?'loser':'other';
 const owners=[['me','我'],...(!ctx.self||taken?[['loser',taken?'被搶花的人':'放槍的人']]:[]),['other',ctx.self&&!taken?'別人':'另外兩家']];
 put($('#facts'),
  eight?rules.tai.baxian&&rules.tai.qiqiang?seg('八張花怎麼來的',[['','自己拿齊'],['rob','搶別人的第八張']],ctx.eight,v=>setCtx({eight:v})):el('p',{class:'note'},'八張花牌到齊，直接胡牌。'):seg('胡牌方式',[[true,'自摸'],[false,'別人放槍']],ctx.self,v=>setCtx({self:v})),
  seg('誰做莊',owners,owner,v=>setCtx({dealer:v==='me',loserDealer:v==='loser',...(rules.opt.east==='dealer'?{seat:v==='me'?0:ctx.seat||1}:{})})),
  seg('圈風',winds,ctx.round,v=>setCtx({round:v})),
  seg('我的門風',winds,ctx.seat,v=>setCtx({seat:v}),rules.opt.east==='dealer'?'莊家坐東，逆時針依序是南、西、北。':'開門那家是東，逆時針依序是南、西、北。'),
  el('div',{class:'f'},el('span',{class:'lab'},'莊家連莊'),stepper(ctx.streak,0,20,v=>setCtx({streak:v}),'連莊次數',' 次')),
  el('div',{class:'f'},el('span',{class:'lab'},'特殊情況，沒有就不用選'),el('div',{class:'chips'},
   !eight&&toggle(ctx.self?'海底撈月':'河底撈魚','last'),ctx.self&&toggle('槓上開花','kong'),!ctx.self&&toggle('搶槓','rob'),
   !eight&&(ctx.self?(ctx.dealer?chip('天胡','first','heaven'):chip('地胡','first','earth')):!ctx.dealer&&chip('人胡','first','human')),
   rules.tai.ting>0&&chip('報聽','ready','ting'),chip('天聽','ready','heaven'),chip('地聽','ready','earth'))));
}

// ---- result
const nt=n=>n.toLocaleString('zh-TW');
const itemList=r=>el('ul',{class:'items'},r.items.map(x=>el('li',{'data-item':x.id},el('b',{},x.name),el('span',{class:'v'},x.tai+' 台'),x.why&&el('small',{},x.why))));
const skippedList=r=>r.skipped.length?el('details',{class:'skip'},el('summary',{},`沒有另外算的 ${r.skipped.length} 項`),el('ul',{},r.skipped.map(x=>el('li',{},`${x.name}：${x.why}`)))):null;
let current=null;
function renderResult(){
 const box=$('#result'),dock=$('#dock'),filled=hand.tiles.length+3*hand.melds.length;
 current=Engine.score(hand,ctx,rules);const r=current;
 dock.hidden=!r.ok||$('#view-count').hidden;
 $('#progress').textContent=isSample?'範例牌，點「清空」換成自己的':r.ok?(r.complete?'胡牌了':'八張花牌，直接胡'):filled<17?`還差 ${17-filled} 張`:'湊不成胡牌';
 if(!r.ok){box.replaceChildren(el('div',{class:'empty'},el('b',{},filled<17?'把胡的牌點進來':'這手牌還不能胡'),filled<17?'吃、碰、槓的牌先切換上方的加牌方式，再點牌。補滿 17 張就會自動算台。':r.reason));return}
 const pay=Engine.settle(r,money),rate=(k,label)=>el('label',{},label+' ',el('input',{type:'number',inputMode:'numeric',min:0,max:1000000,value:money[k],'aria-label':label+'多少元',onchange:e=>{money[k]=int(Math.round(+e.target.value),0,1e6,money[k]);renderResult();save()}}));
 dock.replaceChildren(el('span',{},r.ctx.self&&r.complete?'自摸':'胡牌',' ',el('b',{},r.total),' 台'),el('span',{},`共收 ${nt(pay.total)} 元　看明細`));
 put(box,
  el('div',{class:'total'},el('b',{id:'totalTai'},r.total),el('span',{},'台'),el('small',{},r.shape,r.extra?el('br'):null,r.extra?`莊家要多付 ${r.extra} 台`:null)),
  r.items.length?itemList(r):el('p',{class:'note'},'沒有任何台型，只收底。'),skippedList(r),
  el('div',{class:'pay'},el('div',{class:'rate'},rate('di','底'),rate('tai','每台')),pay.rows.map(p=>el('div',{class:'row'},el('span',{},`${p.name}付（${p.tai} 台）`+(p.count>1?` × ${p.count} 家`:'')),el('b',{},nt(p.amount)+' 元'))),(pay.rows.length>1||pay.rows[0].count>1)&&el('div',{class:'row sum'},el('span',{},'你一共收'),el('b',{},nt(pay.total)+' 元')),el('button',{class:'go',id:'toBook',onclick:()=>openRound(r.robTai&&!r.complete?{tai:r.robTai,self:false}:{tai:r.handTai,self:r.ctx.self,rob:r.robTai})},'記到今晚的帳')));
}
function render(){renderHand();renderPalette();renderWaits();renderFacts();renderResult();$('#undo').disabled=!past.length;$('#clear').disabled=!hand.tiles.length&&!hand.melds.length&&!hand.flowers.length;save()}

// ---- share link: hand and conditions live in the fragment, which browsers do not send to servers
const pack=o=>btoa(JSON.stringify(o)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unpack=s=>JSON.parse(atob(s.replace(/-/g,'+').replace(/_/g,'/')));
function shareUrl(){return location.origin+location.pathname+'#h='+pack({h:[hand.melds.map(m=>[['chi','pon','kong','ankong'].indexOf(m.k),m.i]),hand.tiles,hand.win,hand.flowers],c:[+ctx.self,ctx.round,ctx.seat,+ctx.dealer,ctx.streak,+ctx.last,+ctx.kong,+ctx.rob,ctx.ready,ctx.first,+ctx.loserDealer,ctx.eight]})}
function readShare(){
 const m=location.hash.match(/^#h=([\w-]{8,700})$/);if(!location.hash)return false;history.replaceState(null,'',location.pathname+location.search);if(!m)return false;
 try{const o=unpack(m[1]),[melds,tiles,win,flowers]=o.h,h=cleanHand({melds:melds.map(([k,i])=>({k:['chi','pon','kong','ankong'][k],i})),tiles,win,flowers});if(!h)throw 0;const [self,round,seat,dealer,streak,last,kong,rob,ready,first,loserDealer,eight]=o.c;hand=h;ctx=cleanCtx({self:!!self,round,seat,dealer:!!dealer,streak,last:!!last,kong:!!kong,rob:!!rob,ready,first,loserDealer:!!loserDealer,eight});fixCtx();isSample=false;return true}catch{toast('這個連結的牌讀不出來');return false}}
async function copy(text,ok){try{await navigator.clipboard.writeText(text);toast(ok)}catch{openDialog('手動複製',[el('p',{class:'note'},'瀏覽器不允許自動複製，請全選後複製。'),el('input',{type:'text',readOnly:true,value:text,'aria-label':'要複製的內容',onfocus:e=>e.target.select()})])}}

// ---- dialog and toast
let toastTimer;function toast(t){const b=$('#toast');b.textContent=t;b.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>b.hidden=true,3200)}
function openDialog(title,nodes){$('#dlgTitle').textContent=title;put($('#dlgBody'),nodes);if(!$('#dlg').open)$('#dlg').showModal();$('#dlgBody').scrollTop=0}
const closeDialog=()=>$('#dlg').close();
function rulesDialog(){
 const redraw=()=>{const y=$('#dlg').scrollTop,a=document.activeElement?.getAttribute('aria-label');rulesDialog();$('#dlg').scrollTop=y;if(a)$('#dlgBody').querySelector(`[aria-label="${a}"]`)?.focus({preventScroll:true});render()};
 const groups=[...new Set(Engine.RULES.map(r=>r.group))],d=Engine.defaults();
 openDialog('我家規則',[el('p',{class:'note'},'預設值採多數來源的算法。每家規則不同，開打前先講好。調成 0 就是不算。'),
  [...new Set(Engine.OPTIONS.map(o=>o.group))].map(g=>[el('h3',{},g),Engine.OPTIONS.filter(o=>o.group===g).map(o=>el('div',{class:'opt'},el('p',{id:'o-'+o.id},o.name),el('div',{class:'seg',role:'radiogroup','aria-labelledby':'o-'+o.id},o.choices.map(([v,t])=>el('button',{type:'button',role:'radio','aria-label':o.name+'：'+t,'aria-checked':String(rules.opt[o.id]===v),onclick:()=>{rules.opt[o.id]=v;redraw()}},t))),o.note&&el('p',{class:'note',style:'font-weight:400;margin:7px 0 0'},o.note)))]).flat(),
  groups.map(g=>[el('h3',{},g),Engine.RULES.filter(r=>r.group===g).map(r=>el('div',{class:'rule'+(rules.tai[r.id]?'':' off')},el('b',{},r.name),el('small',{},r.desc),stepper(rules.tai[r.id],0,40,v=>{rules.tai[r.id]=v;redraw()},r.name)))]).flat(),
  el('div',{class:'btns'},el('button',{class:'btn',onclick:()=>{rules=d;redraw();toast('已還原成預設規則')}},'還原預設'),el('button',{class:'go',onclick:closeDialog},'完成'))]);
}

// ---- practice
function newQuiz(){quiz.q=Engine.deal(()=>crypto.getRandomValues(new Uint32Array(1))[0]/2**32,rules);quiz.done=false;quiz.guess=3;renderQuiz()}
function renderQuiz(){
 if(!quiz.q)return newQuiz();const q=quiz.q,r=Engine.score(q.hand,q.ctx,rules),ok=quiz.guess===r.total;
 const facts=[q.ctx.self?'自摸':'別人放槍',WIND[q.ctx.round]+'風圈','門風'+WIND[q.ctx.seat],q.ctx.dealer?(q.ctx.streak?`你是莊家，連莊 ${q.ctx.streak} 次`:'你是莊家'):'你是閒家',q.ctx.last?(q.ctx.self?'最後一張摸到':'最後一張別人打出'):null].filter(Boolean);
 const set=v=>refocus($('#quiz'),()=>{quiz.guess=v;renderQuiz()});
 $('#quiz').replaceChildren(el('div',{class:'quizgrid'},el('div',{class:'table'},el('div',{class:'tablehead'},el('h2',{},'這手幾台？'),el('div',{class:'scene'},facts.map(f=>el('span',{},f)))),el('div',{id:'hand',class:'qhand'},handNodes(q.hand,false))),
  el('div',{class:'guess'},el('div',{class:'score'},el('span',{},'依「我家規則」計算'),el('span',{},`答對 ${quiz.right} / ${quiz.played}`)),
   quiz.done?[el('p',{class:'verdict '+(ok?'ok':'no'),role:'status'},ok?`答對了，${r.total} 台`:`是 ${r.total} 台，你猜 ${quiz.guess} 台`),r.items.length?itemList(r):el('p',{class:'note'},'沒有任何台型。'),skippedList(r),el('button',{class:'go',id:'nextQuiz',style:'margin-top:16px',onclick:()=>{newQuiz();$('#answer').focus({preventScroll:true})}},'下一手')]:
   [el('p',{},'含莊家與連莊的台。'),el('div',{class:'big'},el('button',{'aria-label':'少一台',disabled:!quiz.guess,onclick:()=>set(quiz.guess-1)},'−'),el('output',{'aria-live':'polite'},quiz.guess),el('button',{'aria-label':'多一台',disabled:quiz.guess>=60,onclick:()=>set(quiz.guess+1)},'＋')),el('button',{class:'go',id:'answer',onclick:()=>{quiz.done=true;quiz.played++;if(ok)quiz.right++;renderQuiz();$('#nextQuiz').focus({preventScroll:true})}},'對答案')])));
}

// ---- ledger
const totals=()=>book.log.reduce((s,x)=>s.map((v,i)=>v+x.d[i]),[0,0,0,0]);
const windOf=p=>rules.opt.east==='dealer'?WIND[(p-book.dealer+4)%4]:'閒';
function owe(sum){const plus=sum.map((v,i)=>[v,i]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]),minus=sum.map((v,i)=>[-v,i]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]),out=[];while(plus.length&&minus.length){const n=Math.min(plus[0][0],minus[0][0]);out.push([minus[0][1],plus[0][1],n]);if(!(plus[0][0]-=n))plus.shift();if(!(minus[0][0]-=n))minus.shift()}return out}
function moveDealer(keep){if(keep){book.streak++;return}book.streak=0;book.dealer=(book.dealer+1)%4;if(book.dealer===book.firstDealer)book.round++}
function addLog(d,t,after){book.log.push({d,t,b:{dealer:book.dealer,streak:book.streak,round:book.round,firstDealer:book.firstDealer}});after?.();save();renderBook()}
function openRound(pre={}){
 let f={win:pre.tai!==undefined&&current?.ok&&current.ctx.dealer?book.dealer:pre.tai!==undefined&&book.dealer===0?1:0,self:pre.self??true,lose:1,tai:pre.tai??0,rob:pre.rob??0,more:false};
 const draw=()=>{
  if(f.lose===f.win)f.lose=(f.win+1)%4;const people=book.names.map((n,i)=>[i,n]);
  const p=Engine.ledger({...f,dealer:book.dealer,streak:book.streak,rules,money});
  const act=document.activeElement?.closest?.('#dlgBody')?[...$('#dlgBody').querySelectorAll('button,input')].indexOf(document.activeElement):-1;
  openDialog('記一局',[el('p',{class:'note'},`${WIND[book.round%4]}風圈，${book.names[book.dealer]}做莊`+(book.streak?`，連 ${book.streak}`:'')),
   seg('誰胡了',people,f.win,v=>{f.win=v;draw()}),seg('怎麼胡',[[true,'自摸'],[false,'別人放槍']],f.self,v=>{f.self=v;draw()}),
   (!f.self||f.rob>0)&&seg(f.rob?'誰被搶花':'誰放槍',people.filter(x=>x[0]!==f.win),f.lose,v=>{f.lose=v;draw()}),
   el('div',{class:'f'},el('span',{class:'lab'},'手牌台數（不含莊家和連莊，會自動加）'),stepper(f.tai,0,99,v=>{f.tai=v;draw()},'手牌台數',' 台')),
   el('div',{class:'pay'},p.rows.map(x=>el('div',{class:'row'},el('span',{},`${book.names[x.seat]}付（${x.tai} 台）`),el('b',{},nt(x.amount)+' 元'))),el('div',{class:'row'},el('span',{},book.names[f.win]+'收'),el('b',{id:'roundTotal'},nt(p.total)+' 元'))),
   el('div',{class:'f chips'},el('button',{type:'button','aria-pressed':String(f.more),onclick:()=>{f.more=!f.more;draw()}},'這局還有別人胡，莊家先不動')),
   el('div',{class:'btns'},el('button',{class:'btn',onclick:closeDialog},'取消'),el('button',{class:'go',id:'saveRound',onclick:()=>{const w=f;closeDialog();addLog(p.delta,`${book.names[w.win]}${w.self?'自摸':`胡，${book.names[w.lose]}放槍`}，手牌 ${w.tai} 台${w.rob?`，搶${book.names[w.lose]}的花 ${w.rob} 台`:''}`,()=>{if(!w.more)moveDealer(w.win===book.dealer)});show('book');toast('已記下這一局')}},'記下來'))]);
  if(act>=0)[...$('#dlgBody').querySelectorAll('button,input')][act]?.focus({preventScroll:true});
 };draw();
}
function renameDialog(i){let v=book.names[i];const done=()=>{book.names[i]=v.trim().slice(0,12)||book.names[i];closeDialog();save();renderBook()};openDialog('改名字',[el('input',{type:'text',value:v,maxLength:12,'aria-label':'名字',oninput:e=>v=e.target.value,onkeydown:e=>{if(e.key==='Enter')done()}}),el('div',{class:'btns'},el('button',{class:'btn',onclick:()=>{book.dealer=i;book.firstDealer=i;book.streak=0;book.round=0;closeDialog();save();renderBook()}},'改由這家起莊'),el('button',{class:'go',onclick:done},'儲存'))])}
function transferDialog(){let f={from:1,to:0,n:''};const draw=()=>{if(f.from===f.to)f.to=(f.from+1)%4;const p=book.names.map((n,i)=>[i,n]);openDialog('其他收付',[el('p',{class:'note'},'詐胡、買東西代墊或單獨加註，都可以直接記金額。'),seg('誰付',p,f.from,v=>{f.from=v;draw()}),seg('付給誰',p.filter(x=>x[0]!==f.from),f.to,v=>{f.to=v;draw()}),el('div',{class:'f'},el('label',{class:'lab',htmlFor:'cash'},'金額'),el('input',{id:'cash',type:'number',inputMode:'numeric',min:1,max:1000000,value:f.n,oninput:e=>f.n=e.target.value})),el('div',{class:'btns'},el('button',{class:'go',onclick:()=>{const n=int(Math.round(+f.n),1,1e6,0);if(!n)return toast('請填 1 以上的金額');const d=[0,0,0,0];d[f.from]-=n;d[f.to]+=n;closeDialog();addLog(d,`${book.names[f.from]}付給${book.names[f.to]}`)}},'記下來'))])};draw()}
const confirmDialog=(title,text,yes,fn)=>openDialog(title,[el('p',{},text),el('div',{class:'btns'},el('button',{class:'btn',onclick:closeDialog},'取消'),el('button',{class:'go',id:'confirm',onclick:()=>{closeDialog();fn()}},yes))]);
function renderBook(){
 const sum=totals(),debts=owe(sum);
 $('#book').replaceChildren(el('div',{class:'bookgrid'},el('div',{},
  el('div',{class:'board','aria-label':'四家輸贏'},[0,1,2,3].map(p=>el('div',{class:'seat'+(p===book.dealer?' dealer':''),'data-pos':p},el('div',{class:'d'},p===book.dealer?'莊'+(book.streak?` 連 ${book.streak}`:''):windOf(p)),el('button',{class:'who',onclick:()=>renameDialog(p),'aria-label':`修改${book.names[p]}`},book.names[p]),el('div',{class:'sum'+(sum[p]<0?' minus':''),'data-sum':p},(sum[p]>0?'+':'')+nt(sum[p])))),el('div',{class:'mid'},el('b',{},WIND[book.round%4]+'風圈'),`${WIND[(book.dealer-book.firstDealer+4)%4]}局`,el('br'),`底 ${nt(money.di)}　每台 ${nt(money.tai)}`)),
  el('p',{class:'note',style:'margin:12px 0 18px'},'點名字可以改名或指定起莊的人。'),
  el('section',{class:'panel'},el('div',{class:'headrow'},el('h2',{},'紀錄'),book.log.length?el('div',{style:'display:flex;gap:6px'},el('button',{id:'undoRound',onclick:()=>{const x=book.log.pop();Object.assign(book,x.b);save();renderBook();toast('已取消上一筆')}},'取消上一筆'),el('button',{onclick:()=>confirmDialog('清掉今晚的帳？',`會刪除 ${book.log.length} 筆紀錄，名字會留著，刪除後無法復原。`,'清掉',()=>{book={...book,log:[],streak:0,round:0,dealer:book.firstDealer};save();renderBook()})},'重新開始')):null),book.log.length?el('ol',{class:'log'},book.log.map((x,i)=>[x,i]).reverse().slice(0,60).map(([x,i])=>el('li',{},el('span',{class:'no'},i+1),el('span',{},x.t),el('small',{},x.d.map((v,k)=>v?`${book.names[k]} ${v>0?'+':''}${nt(v)}`:null).filter(Boolean).join('　')||'沒有收付')))):el('p',{class:'note',style:'margin-top:6px'},'還沒有紀錄。'))),
  el('div',{},el('section',{class:'panel'},el('h2',{},'這局結果'),el('div',{class:'two',style:'margin-top:4px'},el('div',{class:'f'},el('label',{class:'lab',htmlFor:'di'},'底'),el('input',{id:'di',type:'number',inputMode:'numeric',min:0,max:1000000,value:money.di,onchange:e=>{money.di=int(Math.round(+e.target.value),0,1e6,money.di);save();renderBook()}})),el('div',{class:'f'},el('label',{class:'lab',htmlFor:'per'},'每台'),el('input',{id:'per',type:'number',inputMode:'numeric',min:0,max:1000000,value:money.tai,onchange:e=>{money.tai=int(Math.round(+e.target.value),0,1e6,money.tai);save();renderBook()}}))),el('button',{class:'go',id:'newRound',onclick:()=>openRound()},'有人胡了，記一局'),el('div',{class:'btns',style:'margin-top:9px'},el('button',{class:'btn',id:'drawRound',onclick:()=>addLog([0,0,0,0],'流局，莊家連莊',()=>moveDealer(true))},'流局'),el('button',{class:'btn',onclick:transferDialog},'其他收付'))),
   el('section',{class:'panel'},el('h2',{},'散場怎麼付'),debts.length?el('ul',{class:'owe',style:'margin-top:8px'},debts.map(([a,b,n])=>el('li',{},el('span',{},`${book.names[a]} 給 ${book.names[b]}`),el('b',{},nt(n)+' 元')))):el('p',{class:'note',style:'margin-top:6px'},'目前互不相欠。')))));
}

// ---- views
function show(v,focus){for(const b of document.querySelectorAll('#views button')){const on=b.dataset.view===v;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;$('#view-'+b.dataset.view).hidden=!on;if(on&&focus)b.focus()}if(v==='quiz')renderQuiz();if(v==='book')renderBook();$('#dock').hidden=v!=='count'||!current?.ok}
$('#views').addEventListener('click',e=>{const b=e.target.closest('button');if(b)show(b.dataset.view)});
$('#views').addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!k)return;const list=[...document.querySelectorAll('#views button')],at=list.findIndex(b=>b.getAttribute('aria-selected')==='true');show(list[(at+k+list.length)%list.length].dataset.view,true)});
document.addEventListener('keydown',e=>{const g=e.target.closest?.('[role=radiogroup]');if(!g||!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return;const list=[...g.querySelectorAll('[role=radio]')],at=list.indexOf(e.target);if(at<0)return;e.preventDefault();const next=(at+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+list.length)%list.length;list[next].focus();list[next].click()});
document.addEventListener('click',e=>{if(menuAt!==null&&!e.target.closest('.menu')){menuAt=null;renderHand()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuAt!==null){menuAt=null;renderHand();$('#hand button')?.focus()}});
$('#undo').onclick=()=>{const x=past.pop();if(x){hand=x.hand;ctx=x.ctx;isSample=x.isSample;menuAt=null;render()}};
$('#clear').onclick=()=>{remember();hand=fresh();ctx={...freshCtx(),round:ctx.round,seat:ctx.seat,dealer:ctx.dealer};isSample=false;mode='hand';menuAt=null;render()};
const loadExample=()=>{exampleAt=(exampleAt+1)%Engine.EXAMPLES.length;const x=clone(Engine.EXAMPLES[exampleAt]);hand=x.hand;ctx={...freshCtx(),...x.ctx};isSample=true;menuAt=null};
$('#example').onclick=()=>{remember();loadExample();render()};
$('#share').onclick=()=>{if(!hand.tiles.length&&!hand.melds.length)return toast('先點幾張牌再分享');copy(shareUrl(),'已複製連結，對方打開就看得到這手牌')};
$('#openRules').onclick=rulesDialog;$('#dlgClose').onclick=closeDialog;$('#dlg').addEventListener('click',e=>{if(e.target===$('#dlg'))closeDialog()});
$('#dock').onclick=()=>$('.slip').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});
addEventListener('hashchange',()=>{if(readShare()){show('count');render()}});
const had=load();if(!readShare()&&!had)loadExample();fixCtx();render();show('count');
})();
