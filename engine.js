// Scoring for Taiwanese 16-tile mahjong. Every value and disputed ruling can be changed by the player.
(function(root){
'use strict';
const S=typeof module!=='undefined'?require('./shape.js'):root.Shape;
const WIND='東南西北',DRAGON={31:'紅中',32:'青發',33:'白板'};
const RULES=[
 {id:'zhuang',name:'莊家',group:'莊家',tai:1,desc:'莊家胡牌向每家多收，莊家付錢時也多付。'},
 {id:'lian',name:'連莊拉莊（每連一次）',group:'莊家',tai:2,desc:'連 N 拉 N，每連一次加這麼多台。'},
 {id:'zimo',name:'自摸',group:'胡牌方式',tai:1,desc:'自己摸到胡的那張。'},
 {id:'menqing',name:'門清',group:'胡牌方式',tai:1,desc:'沒有吃、碰、明槓。暗槓不影響。'},
 {id:'buqiu',name:'不求人',group:'胡牌方式',tai:1,desc:'門清又自摸時再加的台，三項合計 3 台。'},
 {id:'duting',name:'獨聽',group:'胡牌方式',tai:1,desc:'只聽一種牌：單吊、邊張或中洞。'},
 {id:'quanqiu',name:'全求人',group:'胡牌方式',tai:2,desc:'五組都吃碰明槓，單吊別人打的牌。'},
 {id:'banqiu',name:'半求人',group:'胡牌方式',tai:1,desc:'五組都吃碰明槓，單吊自摸。自摸的台另外算。'},
 {id:'haidi',name:'海底撈月',group:'胡牌方式',tai:1,desc:'摸到最後一張牌胡牌。'},
 {id:'hedi',name:'河底撈魚',group:'胡牌方式',tai:1,desc:'胡別人打出的最後一張牌。'},
 {id:'gangkai',name:'槓上開花',group:'胡牌方式',tai:1,desc:'開槓或補花後摸到的牌剛好胡。'},
 {id:'qianggang',name:'搶槓',group:'胡牌方式',tai:1,desc:'別人加槓的那張正好是你要的牌。'},
 {id:'ditian',name:'地聽',group:'胡牌方式',tai:4,desc:'打出第一張牌後就聽牌並宣告。門清不另外算。'},
 {id:'tianting',name:'天聽',group:'胡牌方式',tai:8,desc:'配完牌就聽牌並宣告。門清不另外算。'},
 {id:'renhu',name:'人胡',group:'胡牌方式',tai:16,desc:'閒家第一巡就胡別人打的牌。各家差很多，8 台或不算都有。'},
 {id:'dihu',name:'地胡',group:'胡牌方式',tai:16,desc:'閒家第一次摸牌就胡。'},
 {id:'tianhu',name:'天胡',group:'胡牌方式',tai:24,desc:'莊家配完牌就胡。有些牌桌算 16 台。'},
 {id:'quanfeng',name:'圈風',group:'字牌與花牌',tai:1,desc:'有當圈風牌的刻子或槓。'},
 {id:'menfeng',name:'門風',group:'字牌與花牌',tai:1,desc:'有自己門風牌的刻子或槓。'},
 {id:'sanyuan',name:'三元牌（每組）',group:'字牌與花牌',tai:1,desc:'中、發、白的刻子或槓，一組算一次。'},
 {id:'zhenghua',name:'正花（每張）',group:'字牌與花牌',tai:1,desc:'花牌號碼與門風相同：東 1、南 2、西 3、北 4。'},
 {id:'huagang',name:'花槓（每組）',group:'字牌與花牌',tai:2,desc:'春夏秋冬或梅蘭菊竹收齊一組。'},
 {id:'baxian',name:'八仙過海',group:'字牌與花牌',tai:8,desc:'八張花牌全部到齊，直接胡牌。'},
 {id:'qiqiang',name:'七搶一',group:'字牌與花牌',tai:8,desc:'已有七張花，搶別人摸到的第八張，由那個人付。'},
 {id:'pinghu',name:'平胡',group:'牌型',tai:2,desc:'五組順子、沒有字牌和花牌、兩面聽、胡別人的牌。'},
 {id:'pengpeng',name:'碰碰胡',group:'牌型',tai:4,desc:'五組都是刻子或槓。'},
 {id:'sananke',name:'三暗刻',group:'牌型',tai:2,desc:'三組自己摸齊的刻子，暗槓也算。'},
 {id:'sianke',name:'四暗刻',group:'牌型',tai:5,desc:'四組自己摸齊的刻子。'},
 {id:'wuanke',name:'五暗刻',group:'牌型',tai:8,desc:'五組自己摸齊的刻子。'},
 {id:'hunyise',name:'混一色',group:'牌型',tai:4,desc:'一種花色加上字牌。'},
 {id:'qingyise',name:'清一色',group:'牌型',tai:8,desc:'整手同一種花色。'},
 {id:'ziyise',name:'字一色',group:'牌型',tai:16,desc:'整手都是字牌。有些牌桌算 8 台。'},
 {id:'xiaosanyuan',name:'小三元',group:'牌型',tai:4,desc:'中發白有兩組刻子，剩下一種當眼睛。'},
 {id:'dasanyuan',name:'大三元',group:'牌型',tai:8,desc:'中發白三組都是刻子。'},
 {id:'xiaosixi',name:'小四喜',group:'牌型',tai:8,desc:'東南西北有三組刻子，剩下一種當眼睛。'},
 {id:'dasixi',name:'大四喜',group:'牌型',tai:16,desc:'東南西北四組都是刻子。'},
 {id:'ting',name:'報聽',group:'少數牌桌才算，預設 0',tai:0,desc:'宣告聽牌後不再換牌。有算的多半給 1 台。'},
 {id:'ligu',name:'嚦咕嚦咕（七對加一刻）',group:'少數牌桌才算，預設 0',tai:0,desc:'七個對子加一組刻子，全部沒亮出來。有算的多半給 8 台，0 就不能這樣胡。'},
 {id:'wuziwuhua',name:'無字無花',group:'少數牌桌才算，預設 0',tai:0,desc:'沒有字牌也沒有花牌。常和見花見字一起用，給 2 台。'},
 {id:'minggang',name:'明槓（每組）',group:'少數牌桌才算，預設 0',tai:0,desc:'包含碰了再加槓。有算的多半給 1 台。'},
 {id:'angang',name:'暗槓（每組）',group:'少數牌桌才算，預設 0',tai:0,desc:'有算的多半給 2 台。'},
 {id:'sigang',name:'四槓子',group:'少數牌桌才算，預設 0',tai:0,desc:'一個人開四次槓。有算的多半給 8 台。'},
 {id:'wugang',name:'五槓子',group:'少數牌桌才算，預設 0',tai:0,desc:'一個人開五次槓。有算的多半給 16 台。'}
];
const YN=[[false,'不加'],[true,'要加']];
const OPTIONS=[
 {id:'east',group:'常吵的規則',name:'門風怎麼定',choices:[['door','看開門位置'],['dealer','莊家就是東']],def:'door',note:'多數規則由擲骰開門的那家當東，莊家不一定是東。'},
 {id:'hua3',group:'常吵的規則',name:'你的牌上，3 號花是哪張',choices:[['ju','菊 3、竹 4'],['zhu','竹 3、菊 4']],def:'ju',note:'兩種印法都有，看牌面上的號碼。'},
 {id:'duting',group:'常吵的規則',name:'獨聽怎麼認定',choices:[['only','只剩一種牌能胡'],['shape','看最後補的那一搭']],def:'only',note:'例如 2333 可以單吊 2，也能胡 1 和 4。左邊的算法不給台，右邊的算法胡 2 時給 1 台。'},
 {id:'qiuplus',group:'常吵的規則',name:'全求人、半求人再加獨聽嗎',choices:YN,def:false},
 {id:'pingwait',group:'常吵的規則',name:'平胡的兩面聽怎麼看',choices:[['read','能看成兩面就算'],['strict','不能有別種看法'],['loose','聽兩種以上就算']],def:'read',note:'例如 12345 胡 3，可以看成 45 等 3，也可以看成 12 等 3。中間的算法不給平胡。'},
 {id:'pingzimo',group:'常吵的規則',name:'平胡可以自摸嗎',choices:[[false,'不行'],[true,'可以']],def:false},
 {id:'pinghua',group:'常吵的規則',name:'有花牌還算平胡嗎',choices:[[false,'不算'],[true,'算']],def:false},
 {id:'huaplus',group:'常吵的規則',name:'花槓再加正花嗎',choices:YN,def:false},
 {id:'see',group:'常吵的規則',name:'見花見字',choices:[[false,'不用'],[true,'採用']],def:false,note:'採用後，每張花牌、每組風牌刻子都有台，不必對門風和圈風。'},
 {id:'xiaoyuan',group:'大牌怎麼疊',name:'小三元再加三元牌嗎',choices:YN,def:false},
 {id:'xiaoxi',group:'大牌怎麼疊',name:'小四喜再加圈風門風嗎',choices:YN,def:true},
 {id:'daxi',group:'大牌怎麼疊',name:'大四喜再加圈風門風嗎',choices:YN,def:false},
 {id:'ziplus',group:'大牌怎麼疊',name:'字一色再加碰碰胡嗎',choices:YN,def:false},
 {id:'wuplus',group:'大牌怎麼疊',name:'五暗刻再加碰碰胡和門清嗎',choices:YN,def:true},
 {id:'tianplus',group:'大牌怎麼疊',name:'天胡、地胡再加門清自摸嗎',choices:YN,def:false}
];
const defaults=()=>({tai:Object.fromEntries(RULES.map(r=>[r.id,r.tai])),opt:Object.fromEntries(OPTIONS.map(o=>[o.id,o.def]))});
const NAME=Object.fromEntries(RULES.map(r=>[r.id,r.name.replace(/（.*/,'')]));
const FLOWER='春夏秋冬梅蘭菊竹',CN='一二三四五六七八九';
// Number printed on a flower tile (1 to 4). Sets differ on whether 菊 or 竹 is number 3.
const flowerNo=(f,R)=>f<6?f%4+1:(f===6)===(R.opt.hua3==='ju')?3:4;
const tileName=i=>i<27?CN[i%9]+'萬筒條'[Math.floor(i/9)]:i<31?WIND[i-27]+'風':DRAGON[i];
const meldTiles=m=>m.k==='chi'?[m.i,m.i+1,m.i+2]:Array(m.k==='pon'?3:4).fill(m.i);
const need=h=>17-3*h.melds.length;
const dealerTai=(streak,R)=>R.tai.zhuang+R.tai.lian*streak;
const freshCtx=()=>({self:true,round:0,seat:1,dealer:false,streak:0,last:false,kong:false,rob:false,ready:'',first:'',loserDealer:false,eight:''});
const flowerWin=(h,R)=>h.flowers.length===8&&(R.tai.baxian>0||R.tai.qiqiang>0);
// Drop combinations that cannot happen together, so a stale switch never adds points.
function fix(ctx,h,R){
 const c={...ctx};
 if(R.opt.east==='dealer')c.seat===0?c.dealer=true:c.dealer=false;
 if(flowerWin(h,R)){c.self=true;c.first='';c.last=false;if(!R.tai.qiqiang)c.eight='';else if(!R.tai.baxian)c.eight='rob'}else c.eight='';
 if(c.self)c.rob=false;else c.kong=false;if(c.rob)c.last=false;
 if((c.first==='heaven'&&!(c.self&&c.dealer))||(c.first==='earth'&&(!c.self||c.dealer))||(c.first==='human'&&(c.self||c.dealer)))c.first='';
 if(c.first){c.last=c.kong=c.rob=false;c.ready=''}
 if(c.ready==='ting'&&!R.tai.ting)c.ready='';
 if(c.dealer||(c.self&&c.eight!=='rob'))c.loserDealer=false;
 return c;
}
const book=()=>{const items=[],skipped=[];return {items,skipped,add:(id,tai,why,name)=>{if(tai>0)items.push({id,name:name||NAME[id],tai,why})},skip:(id,why,name)=>skipped.push({id,name:name||NAME[id],why})}};
// Everything about how the hand was won, shared by normal hands and seven pairs.
function manner(b,h,ctx,R,{clean,noClean,noBonus}){
 const T=R.tai,O=R.opt,{add,skip}=b,w=tileName(h.win);
 if(ctx.first==='heaven')add('tianhu',T.tianhu,'莊家配完牌就胡');
 else if(ctx.first==='earth')add('dihu',T.dihu,'閒家第一次摸牌就胡');
 else if(ctx.first==='human')add('renhu',T.renhu,'第一巡胡別人打出的牌');
 if(ctx.ready==='heaven')add('tianting',T.tianting,'配完牌就聽牌');else if(ctx.ready==='earth')add('ditian',T.ditian,'打出第一張就聽牌');else if(ctx.ready==='ting')add('ting',T.ting,'宣告聽牌後胡牌');
 const big=ctx.first==='heaven'?'天胡':ctx.first==='earth'?'地胡':'';
 if(big&&!O.tianplus)skip('zimo',`${big}已經包含`,'門清、自摸、不求人');
 else{
  const covered=noClean||(ctx.first==='human'?'人胡已經包含':ctx.ready==='heaven'?'天聽已經包含':ctx.ready==='earth'?'地聽已經包含':'');
  if(clean&&covered)skip('menqing',covered);else if(clean)add('menqing',T.menqing,h.melds.length?'只有暗槓，仍算門清':'沒有吃、碰、明槓');
  if(ctx.self){add('zimo',T.zimo,'自己摸到'+w);if(clean&&!noBonus)add('buqiu',T.buqiu,'沒有吃碰又自摸')}
 }
 if(ctx.last)ctx.self?add('haidi',T.haidi,'最後一張摸到'):add('hedi',T.hedi,'胡最後打出的一張');
 if(ctx.kong)add('gangkai',T.gangkai,'補牌摸到');
 if(ctx.rob)add('qianggang',T.qianggang,'胡別人加槓的牌');
}
function flowers(b,h,ctx,R){
 const T=R.tai,O=R.opt,{add,skip}=b,see=O.see;
 if(flowerWin(h,R)&&ctx.eight!=='rob'){add('baxian',T.baxian,'八張花牌到齊');skip('huagang','已算在八仙過海裡');return}
 if(flowerWin(h,R))return; // 七搶一 is added by score(): only the robbed player pays for it
 const set=[0,4].filter(o=>[0,1,2,3].every(k=>h.flowers.includes(o+k)));
 for(const o of set)add('huagang',T.huagang,o?'梅蘭菊竹到齊':'春夏秋冬到齊');
 for(const f of h.flowers){const mine=flowerNo(f,R)-1===ctx.seat;
  if(see)add('zhenghua',T.zhenghua,`拿到${FLOWER[f]}，見花就有台`,'見花');
  else if(mine&&set.includes(f<4?0:4)&&!O.huaplus)skip('zhenghua',`${FLOWER[f]}已算在花槓裡`);
  else if(mine)add('zhenghua',T.zhenghua,`門風${WIND[ctx.seat]}，拿到${FLOWER[f]}`)}
}
const wholeSuit=(b,all,R)=>{const T=R.tai,suits=new Set(all.filter(i=>i<27).map(S.suit)),honor=all.some(S.isHonor),name=()=>'萬筒條'[[...suits][0]];
 if(!suits.size)b.add('ziyise',T.ziyise,'整手都是字牌');else if(suits.size===1)honor?b.add('hunyise',T.hunyise,`只有${name()}子和字牌`):b.add('qingyise',T.qingyise,`整手都是${name()}子`);
 return {honor,honors:!suits.size}};
const shapeOf=(split,spot,w)=>{if(spot==='pair')return '單吊';const s=split.sets[spot];return s.type==='tri'?'對碰':w===s.i+1?'中洞':(w===s.i&&w%9===6)||(w===s.i+2&&w%9===2)?'邊張':'兩面'};
// One reading of the hand, with the winning tile placed in one definite spot.
function read(split,spot,h,ctx,R,waitCount,shapes){
 const T=R.tai,O=R.opt,b=book(),{add,skip}=b,w=h.win;
 const sets=[...h.melds.map(m=>({type:m.k==='chi'?'seq':'tri',i:m.i,dark:m.k==='ankong'})),...split.sets.map((s,k)=>({type:s.type,i:s.i,dark:s.type==='tri'&&(ctx.self||spot!==k)}))];
 const tris=sets.filter(s=>s.type==='tri'),dark=sets.filter(s=>s.dark).length,all=[...h.tiles,...h.melds.flatMap(meldTiles)];
 const clean=h.melds.every(m=>m.k==='ankong'),begged=h.melds.length===5&&h.melds.every(m=>m.k!=='ankong'),shape=shapeOf(split,spot,w);
 manner(b,h,ctx,R,{clean,noClean:dark===5&&!O.wuplus?'五暗刻已經包含':''});
 if(begged)ctx.self?add('banqiu',T.banqiu,'五組都亮出來，最後自摸'):add('quanqiu',T.quanqiu,'五組都亮出來，單吊別人打的'+tileName(w));
 const one=O.duting==='only'?waitCount===1:['單吊','中洞','邊張'].includes(shape);
 if(one&&ctx.first==='heaven')skip('duting','天胡沒有聽牌這一步');
 else if(one&&begged&&!O.qiuplus)skip('duting',`${ctx.self?'半':'全'}求人一定是單吊，不另外算`);
 else if(one)add('duting',T.duting,shape+'，'+(O.duting==='only'?'只聽':'胡')+tileName(w));
 // honours
 const has=i=>tris.some(s=>s.i===i),winds=[27,28,29,30].filter(has),dragons=[31,32,33].filter(has),pair=split.pair;
 const four=winds.length===4,small4=winds.length===3&&pair>=27&&pair<=30,three=dragons.length===3,small3=dragons.length===2&&pair>=31;
 if(four)add('dasixi',T.dasixi,'東南西北都是刻子');else if(small4)add('xiaosixi',T.xiaosixi,`三組風牌刻子，${tileName(pair)}當眼睛`);
 const covered=four&&!O.daxi?'大四喜':small4&&!O.xiaoxi?'小四喜':'';
 if(O.see)for(const i of winds)covered?skip('menfeng',`已算在${covered}裡`,'見字'):add('menfeng',T.menfeng,`${tileName(i)}刻子，見字就有台`,'見字');
 else{
  if(has(27+ctx.round))covered?skip('quanfeng',`已算在${covered}裡`):add('quanfeng',T.quanfeng,`現在是${WIND[ctx.round]}風圈，有${WIND[ctx.round]}的刻子`);
  if(has(27+ctx.seat))covered?skip('menfeng',`已算在${covered}裡`):add('menfeng',T.menfeng,`門風是${WIND[ctx.seat]}，有${WIND[ctx.seat]}的刻子`);
 }
 if(three)add('dasanyuan',T.dasanyuan,'中發白都是刻子');else if(small3)add('xiaosanyuan',T.xiaosanyuan,`兩組三元牌刻子，${tileName(pair)}當眼睛`);
 if(three||(small3&&!O.xiaoyuan))skip('sanyuan',`已算在${three?'大':'小'}三元裡`);else for(const d of dragons)add('sanyuan',T.sanyuan,'有'+tileName(d)+'的刻子',tileName(d));
 flowers(b,h,ctx,R);
 // whole-hand patterns
 const {honor,honors}=wholeSuit(b,all,R);
 if(tris.length===5){if(honors&&!O.ziplus)skip('pengpeng','字一色一定是碰碰胡，不另外算');else if(dark===5&&!O.wuplus)skip('pengpeng','五暗刻已經包含');else add('pengpeng',T.pengpeng,'五組都是刻子')}
 if(dark===5)add('wuanke',T.wuanke,'五組刻子都是自己摸齊');else if(dark===4)add('sianke',T.sianke,'四組刻子是自己摸齊');else if(dark===3)add('sananke',T.sananke,'三組刻子是自己摸齊');
 if(!ctx.self&&shape==='對碰'&&dark>=2)skip(['','','sananke','sianke','wuanke'][dark],`${tileName(w)}是別人打的，這組不算暗刻`);
 if(!tris.length){
  const two=O.pingwait==='loose'?waitCount>1:waitCount>1&&shape==='兩面'&&(O.pingwait==='read'||shapes.size===1);
  const no=honor?'有字牌':h.flowers.length&&!O.pinghua?'手上有花牌':ctx.self&&!O.pingzimo?'自摸不算平胡':!two?'不是兩面聽':'';
  no?skip('pinghu',no):add('pinghu',T.pinghu,'五組順子，兩面聽')}
 if(!honor&&!h.flowers.length)add('wuziwuhua',T.wuziwuhua,'沒有字牌和花牌');
 const open=h.melds.filter(m=>m.k==='kong').length,hidden=h.melds.filter(m=>m.k==='ankong').length;
 if(open)add('minggang',T.minggang*open,open+' 組');if(hidden)add('angang',T.angang*hidden,hidden+' 組');
 if(open+hidden===4)add('sigang',T.sigang,'開了四次槓');if(open+hidden===5)add('wugang',T.wugang,'開了五次槓');
 return {items:b.items,skipped:b.skipped.filter(x=>x.id==='zimo'||T[x.id]>0),shape:shape+(waitCount>1?`，原本聽 ${waitCount} 種`:''),sum:b.items.reduce((s,x)=>s+x.tai,0)};
}
function pairsHand(h,ctx,R,count){
 const b=book(),T=R.tai,trip=h.tiles.find((t,_,a)=>a.filter(x=>x===t).length===3);
 b.add('ligu',T.ligu,'七個對子加一組刻子');manner(b,h,ctx,R,{clean:true,noClean:'嚦咕嚦咕一定是門清',noBonus:true});
 if(count===1&&ctx.first!=='heaven')b.add('duting',T.duting,'只聽'+tileName(h.win));
 if(trip>=31)b.add('sanyuan',T.sanyuan,'有'+tileName(trip)+'的刻子',tileName(trip));
 else if(trip>=27&&R.opt.see)b.add('menfeng',T.menfeng,`${tileName(trip)}刻子，見字就有台`,'見字');
 else if(trip>=27){if(trip-27===ctx.round)b.add('quanfeng',T.quanfeng,`現在是${WIND[ctx.round]}風圈`);if(trip-27===ctx.seat)b.add('menfeng',T.menfeng,`門風是${WIND[ctx.seat]}`)}
 flowers(b,h,ctx,R);wholeSuit(b,h.tiles,R);
 return {items:b.items,skipped:b.skipped,shape:'七對加一刻'+(count>1?`，原本聽 ${count} 種`:''),sum:b.items.reduce((s,x)=>s+x.tai,0)};
}
// r.handTai: what every payer owes. r.robTai: only the robbed player owes it. r.D: dealer points between dealer and winner.
function finish(r,ctx,R,complete=true){
 const D=dealerTai(ctx.streak,R),items=r.items.slice(),robTai=ctx.eight==='rob'?R.tai.qiqiang:0;
 if(robTai)items.push({id:'qiqiang',name:NAME.qiqiang,tai:robTai,why:'搶到第八張花，由那個人付'});
 if(ctx.dealer){const head=[];if(R.tai.zhuang)head.push({id:'zhuang',name:'莊家',tai:R.tai.zhuang,why:'自己做莊'});if(ctx.streak&&R.tai.lian)head.push({id:'lian',name:`連${ctx.streak}拉${ctx.streak}`,tai:R.tai.lian*ctx.streak,why:`連莊 ${ctx.streak} 次`});items.unshift(...head)}
 return {ok:true,complete,ctx,items,skipped:r.skipped,shape:r.shape,handTai:r.sum,robTai,D,total:r.sum+robTai+(ctx.dealer?D:0),extra:!ctx.dealer&&(ctx.self&&!(robTai&&!complete)||ctx.loserDealer)?D:0};
}
function score(h,rawCtx,R){
 const n=need(h),bad=reason=>({ok:false,reason}),ctx=fix({...freshCtx(),...rawCtx},h,R),eight=flowerWin(h,R);
 const flowerOnly=()=>{const b=book();flowers(b,h,ctx,R);return finish({items:b.items,skipped:b.skipped,shape:'花牌胡，手牌不用湊成',sum:b.items.reduce((s,x)=>s+x.tai,0)},ctx,R,false)};
 if(h.tiles.length!==n)return eight?flowerOnly():bad('牌還沒補滿 17 張。');
 const c=S.count(h.tiles);if(h.win===null||!c[h.win])return eight?flowerOnly():bad('還沒指定胡的是哪一張。');
 const open=h.melds.flatMap(meldTiles),before=h.tiles.slice();before.splice(before.indexOf(h.win),1);
 const count=S.waits(before,5-h.melds.length,open,R.tai.ligu>0).length,spots=[],options=[];
 for(const s of S.splits(c,5-h.melds.length)){
  if(s.pair===h.win)spots.push([s,'pair']);
  s.sets.forEach((x,k)=>{if(x.type==='tri'?x.i===h.win:h.win>=x.i&&h.win<=x.i+2&&h.win<27)spots.push([s,k])});
 }
 const shapes=new Set(spots.map(([s,k])=>shapeOf(s,k,h.win)));
 for(const [s,k] of spots)options.push(read(s,k,h,ctx,R,count,shapes));
 if(!h.melds.length&&R.tai.ligu&&S.pairsAndTriplet(c))options.push(pairsHand(h,ctx,R,count));
 if(!options.length)return eight?flowerOnly():bad('這些牌拆不成五組加一對眼睛。檢查有沒有點錯，或吃碰槓的牌是不是放進了手牌。');
 options.sort((a,b)=>b.sum-a.sum||a.items.length-b.items.length);
 return finish(options[0],ctx,R);
}
// Who pays what. Each payer: base + (hand + dealer points if either side is the dealer) x price.
function settle(r,m){
 const c=r.ctx,pay=t=>m.di+m.tai*t,rows=[],hand=r.handTai+(c.dealer?r.D:0),one=(name,tai,count=1)=>rows.push({name,tai,count,amount:pay(tai)});
 if(r.robTai){
  one(c.loserDealer?'被搶花的莊家':'被搶花的人',hand+r.robTai+(c.loserDealer?r.D:0));
  if(r.complete){if(c.dealer||c.loserDealer)one('另外兩家各',hand,2);else{one('莊家',hand+r.D);one('剩下那家',hand)}}
 }else if(c.self){if(c.dealer)one('三家各',hand,3);else{one('莊家',hand+r.D);one('另外兩家各',hand,2)}}
 else one(c.loserDealer?'放槍的莊家':'放槍的人',hand+(c.loserDealer?r.D:0));
 return {rows,total:rows.reduce((s,x)=>s+x.amount*x.count,0)};
}
function ledger({win,self,lose,tai,rob=0,dealer,streak,rules,money}){
 const D=dealerTai(streak,rules),rows=[],delta=[0,0,0,0];
 for(let p=0;p<4;p++){if(p===win||(!self&&p!==lose))continue;const t=tai+(rob&&p===lose?rob:0)+(p===dealer||win===dealer?D:0),amount=money.di+money.tai*t;rows.push({seat:p,tai:t,amount});delta[p]-=amount;delta[win]+=amount}
 return {rows,delta,total:delta[win]};
}
// Practice hands: pick a flavour, build legal sets, then play out how it was won.
function deal(rnd,R){
 const pick=n=>Math.floor(rnd()*n),chance=p=>rnd()<p;
 for(let tries=0;tries<400;tries++){
  const c=new Array(34).fill(0),take=t=>{if(t.some(i=>c[i]+t.filter(x=>x===i).length>4))return false;t.forEach(i=>c[i]++);return true};
  const kind=['any','any','ping','ping','bump','mixed','mixed','pure','dragon','wind'][pick(10)],s0=pick(3)*9,sets=[];
  const make=()=>{const inSuit=['mixed','pure'].includes(kind)?s0:pick(3)*9;let tri=kind==='ping'?false:kind==='bump'?true:chance(.32),i;
   if(kind==='dragon'&&sets.length<2){tri=true;i=31+pick(3)}else if(kind==='wind'&&sets.length<2){tri=true;i=27+pick(4)}else if(tri)i=(kind!=='pure'&&chance(kind==='mixed'?.6:.25))?27+pick(7):inSuit+pick(9);else i=inSuit+pick(7);
   const t=tri?[i,i,i]:[i,i+1,i+2];if(take(t))sets.push({tri,i,t})};
  let guard=0;while(sets.length<5&&guard++<60)make();if(sets.length<5)continue;
  let pair=-1;guard=0;while(pair<0&&guard++<40){const i=kind==='pure'?s0+pick(9):kind==='mixed'?(chance(.5)?27+pick(7):s0+pick(9)):kind==='ping'?pick(27):pick(34);if(take([i,i]))pair=i}if(pair<0)continue;
  const h={melds:[],tiles:[pair,pair],win:null,flowers:[]};let open=kind==='ping'?pick(3):pick(5);
  for(const x of sets){if(open>0&&chance(.75)){open--;let k=x.tri?'pon':'chi';if(x.tri&&c[x.i]===3&&chance(.14)){k=chance(.5)?'kong':'ankong';c[x.i]++}h.melds.push({k,i:x.i})}else h.tiles.push(...x.t)}
  h.win=h.tiles[pick(h.tiles.length)];const flowers=chance(kind==='ping'?.25:.55)?1+pick(3):0;while(h.flowers.length<flowers){const f=pick(8);if(!h.flowers.includes(f))h.flowers.push(f)}h.flowers.sort();
  const dealer=chance(.25),seat=R.opt.east==='dealer'?(dealer?0:1+pick(3)):pick(4),ctx={...freshCtx(),self:chance(kind==='ping'?.2:.45),round:pick(4),seat,dealer,streak:dealer&&chance(.4)?1+pick(2):0,last:chance(.06)};
  if(score(h,ctx,R).ok)return {hand:h,ctx};
 }
 return {hand:EXAMPLES[0].hand,ctx:{...freshCtx(),...EXAMPLES[0].ctx}};
}
const X=(tiles,win,melds=[],flowers=[])=>{const t=[];for(const m of tiles.matchAll(/([1-9]+)([mps])|([ESWNCFB])/g))m[3]?t.push(S.INDEX[m[3]]):[...m[1]].forEach(n=>t.push(S.INDEX[n+m[2]]));return {tiles:t,win:win?S.INDEX[win]:null,melds:melds.map(([k,i])=>({k,i:S.INDEX[i]})),flowers}};
const EXAMPLES=[
 {hand:X('678s99sEEE123s','3s',[['pon','C'],['chi','3s']],[1]),ctx:{self:false,round:0,seat:1}},
 {hand:X('234m678m123p456p678s55s','8s'),ctx:{self:false,round:0,seat:2}},
 {hand:X('333s777p888mNN','8m',[['pon','9m'],['pon','2p']],[0]),ctx:{self:true,round:0,seat:0,dealer:true,streak:1}},
 {hand:X('BBB456m789p22s','B',[['pon','C'],['pon','F']],[]),ctx:{self:false,round:1,seat:3,loserDealer:true}},
 {hand:X('1112345678999m',null,[['pon','E']],[]),ctx:{self:true,round:0,seat:1}}
];
const api={RULES,OPTIONS,EXAMPLES,FLOWER,defaults,freshCtx,fix,flowerWin,flowerNo,score,settle,ledger,deal,tileName,meldTiles,need,parse:X};
if(typeof module!=='undefined')module.exports=api;else root.Engine=api;
})(globalThis);
