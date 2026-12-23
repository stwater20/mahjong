const test=require('node:test'),a=require('node:assert/strict'),E=require('../engine.js'),S=require('../shape.js');
const CASES=require('./cases.json'),money={di:100,tai:20};
const hand=c=>E.parse(c.hand,c.win,c.melds,[...c.flowers].map(f=>E.FLOWER.indexOf(f)));
const rules=(opt={},tai={})=>{const r=E.defaults();Object.assign(r.opt,opt);Object.assign(r.tai,tai);for(const k in opt)a.ok(E.OPTIONS.some(o=>o.id===k&&o.choices.some(x=>x[0]===opt[k])),k);for(const k in tai)a.ok(k in E.defaults().tai,k);return r};
const run=(c,R)=>E.score(hand(c),c.ctx,R),by=id=>CASES.find(c=>c.id===id),list=r=>r.items.map(x=>x.name+x.tai).join('+');
const GROUP={圈風門風:['圈風','門風'],三元牌:['紅中','青發','白板']};

test('77 個查證牌例，用預設規則算出的台數與明細都相同',()=>{
 a.equal(CASES.length,77);
 for(const c of CASES){const r=run(c,rules());if(c.expect===null){a.equal(r.ok,false,c.id);continue}
  a.ok(r.ok,c.id+' '+r.reason);a.equal(r.handTai,c.expect,`${c.id}: ${list(r)}`);
  if(c.id==='D20'||!c.detail.includes('＋')&&!/\d$/.test(c.detail))continue;
  const got={};for(const x of r.items){if(['zhuang','lian'].includes(x.id))continue;const g=Object.keys(GROUP).find(k=>GROUP[k].includes(x.name))||x.name;got[g]=(got[g]||0)+x.tai}
  const want=Object.fromEntries(c.detail.split('＋').map(s=>{const m=s.match(/^(.*?)(\d+)$/);return [m[1],+m[2]]}));a.deepEqual(got,want,c.id)}
});

// The same hands under each source's own house rules must give the number that source printed.
const SOURCES={
 S6:[{ziplus:true,xiaoyuan:true,daxi:true,tianplus:true,hua3:'zhu',pingwait:'loose'},{}],
 S17:[{pingzimo:true,pingwait:'loose',qiuplus:true,ziplus:true,xiaoxi:false,huaplus:true,tianplus:true,hua3:'zhu',east:'dealer'},{banqiu:0}],
 S7:[{qiuplus:true,wuplus:false},{pengpeng:2,ligu:8,hedi:0}],
 S3:[{pingwait:'strict',tianplus:true},{ziyise:8,renhu:8}],
 S15:[{ziplus:true,daxi:true},{}]};
const DEALER_INCLUDED={Q03:3,Q28:5,Q34:1,Q36:1};
// Q14: 一元麻將 adds 獨聽 to 半求人 but not to 全求人. Q37: 逗陣's own page counts no 獨聽 for 地胡. Q38: it also adds 門清 to 地聽. None of these has its own switch.
const NO_SWITCH={Q14:-1,Q37:1,Q38:-1};
test('把規則調成各來源的打法，51 個來源牌例都得到來源寫的台數',()=>{
 let n=0;for(const c of CASES.filter(c=>c.src)){const [opt,tai]=SOURCES[c.src.split(' ')[0]],ctx={...c.ctx};if(opt.east==='dealer'&&ctx.dealer)ctx.seat=0;
  const r=E.score(hand(c),ctx,rules(opt,tai));a.ok(r.ok,c.id);a.equal(r.handTai+(DEALER_INCLUDED[c.id]||0)-(NO_SWITCH[c.id]||0),c.source,`${c.id} ${c.src}: ${list(r)}`);n++}
 a.equal(n,51);
});

test('來源提到的規則開關，各自只改變該改的牌',()=>{
 const t=(id,opt,tai)=>run(by(id),rules(opt,tai)).handTai;
 a.equal(t('D09',{pingwait:'strict'}),1);a.equal(t('D10',{pingwait:'strict'}),1);a.equal(t('D11',{pingwait:'loose'}),3);
 a.equal(t('D12',{pingzimo:true}),5);a.equal(t('D13',{pinghua:true}),3);a.equal(t('D18',{ziplus:true}),25);
 a.equal(t('D23',{hua3:'zhu'}),1);a.equal(t('D05',{wuplus:false}),8);a.equal(t('D07',{duting:'shape'}),2);a.equal(t('D16',{xiaoxi:false}),15);a.equal(t('D17',{daxi:true}),22);
 a.equal(t('D22',{huaplus:true}),5);a.equal(t('D22',{see:true}),8);a.equal(t('D06',{},{wuziwuhua:2}),3);a.equal(t('D24',{},{angang:2}),7);
 a.equal(t('Q49',{},{ligu:8}),10);a.equal(t('D25',{},{pengpeng:0}),3);
});

test('見花見字：每張花、每組風牌都算，不看門風圈風',()=>{
 const R=rules({see:true}),h=E.parse('234m678m123p11sWWW','W',[['pon','S']],[0,5]);
 const r=E.score(h,{self:false,round:0,seat:3},R);a.deepEqual(r.items.map(x=>x.name),['見字','見字','見花','見花']);
 a.equal(E.score(h,{self:false,round:0,seat:3},rules()).handTai,0);
});

test('莊家與門風分開：莊家不一定坐東',()=>{
 const h=E.parse('234m678m123p11sWWW','W',[['chi','4s']],[]);
 const r=E.score(h,{self:true,round:0,seat:2,dealer:true,streak:1},rules());a.equal(r.items[0].id,'zhuang');a.ok(r.items.some(x=>x.id==='menfeng'));a.equal(r.total,r.handTai+3);
 const s=E.score(h,{self:true,round:0,seat:2,dealer:true,streak:1},rules({east:'dealer'}));a.equal(s.ctx.dealer,false);a.equal(s.extra,3);
});

test('矛盾的情況會被拿掉，不會偷加台',()=>{
 const h=hand(by('Q01')),R=rules(),s=c=>E.score(h,c,R);
 a.equal(s({self:false,kong:true}).items.some(x=>x.id==='gangkai'),false);a.equal(s({self:true,rob:true}).items.some(x=>x.id==='qianggang'),false);
 a.equal(s({self:true,dealer:false,first:'heaven'}).items.some(x=>x.id==='tianhu'),false);a.equal(s({self:true,dealer:true,first:'earth'}).items.some(x=>x.id==='dihu'),false);
 a.equal(s({self:false,dealer:true,first:'human'}).items.some(x=>x.id==='renhu'),false);a.equal(s({self:true,ready:'ting'}).items.some(x=>x.id==='ting'),false);
 a.equal(s({self:false,loserDealer:true}).extra,1);a.equal(s({self:true,eight:'rob'}).robTai,0);
 a.equal(E.score(h,{self:true,ready:'ting'},rules({},{ting:1})).items.some(x=>x.id==='ting'),true);
});

test('八仙過海與七搶一',()=>{
 const R=rules(),f=[0,1,2,3,4,5,6,7],empty={melds:[],tiles:[],win:null,flowers:f};
 let r=E.score(empty,{self:false,seat:1},R);a.ok(r.ok);a.equal(r.total,8);a.deepEqual(E.settle(r,money).rows.map(x=>[x.name,x.count,x.amount]),[['莊家',1,280],['另外兩家各',2,260]]);
 r=E.score(empty,{seat:1,eight:'rob',streak:2,loserDealer:true},R);a.equal(r.total,8);a.deepEqual(E.settle(r,money),{rows:[{name:'被搶花的莊家',tai:13,count:1,amount:360}],total:360});
 r=E.score(empty,{seat:1,eight:'rob'},R);a.equal(r.extra,0);a.equal(E.settle(r,money).total,260);
 // Q50: the hand (9) also completes after the replacement draw, so all three pay it and the robbed player adds 8
 const q=by('Q50');r=E.score({...hand(q),flowers:f},{...q.ctx,eight:'rob'},R);a.equal(r.handTai,9);a.equal(r.total,17);a.deepEqual(E.settle(r,money).rows.map(x=>[x.name,x.tai]),[['被搶花的人',17],['莊家',10],['剩下那家',9]]);
 r=E.score({...hand(q),flowers:f},{...q.ctx,eight:'rob',loserDealer:true},R);a.deepEqual(E.settle(r,money).rows.map(x=>[x.name,x.tai,x.count]),[['被搶花的莊家',18,1],['另外兩家各',9,2]]);
 a.equal(E.score({...empty,flowers:f.slice(1)},{},R).ok,false);
 const off=rules({},{baxian:0,qiqiang:0});a.equal(E.score(empty,{},off).ok,false);a.equal(E.score({...hand(by('Q01')),flowers:f},{self:true,seat:1},off).handTai,3+4);
});

test('來源的付款例',()=>{
 const pay=(money,x)=>E.ledger({rules:rules(),streak:0,win:1,dealer:0,lose:2,self:true,money,...x});
 const m5={di:50,tai:20},m3={di:30,tai:10};
 a.equal(pay(m5,{self:false,tai:3}).total,110);a.equal(pay(m5,{self:false,tai:0}).total,50);
 a.deepEqual(pay(m3,{tai:3}).delta,[-70,190,-60,-60]);a.deepEqual(pay(m3,{tai:6}).delta,[-100,280,-90,-90]);a.equal(pay(m3,{tai:51}).total,1630);a.equal(pay(m3,{tai:4}).total,220);
 a.deepEqual(pay(m3,{win:0,tai:5,streak:2}).delta,[390,-130,-130,-130]);a.equal(pay(money,{win:0,tai:7,streak:2}).total,1020);a.equal(pay(money,{self:false,lose:0,tai:2,streak:3}).total,280);
});

test('看似單吊、實際聽多張',()=>{
 const w=(t,n=5,m=[])=>S.waits(E.parse(t).tiles,n,m,false).map(i=>S.IDS[i]);
 a.deepEqual(w('2345678m345p567sBBB'),['2m','5m','8m']);a.deepEqual(w('123456m123789p1112s'),['2s','3s']);a.deepEqual(w('123456m123789p2333s'),['1s','2s','4s']);a.deepEqual(w('34445m55p222555789s'),['4m','5p']);a.deepEqual(w('222555m777p888s9sEEE'),['7s','9s']);
});

test('不管怎麼調規則，範例與隨機手牌的明細加總都等於總台數',()=>{
 let seed=3;const rnd=()=>{seed=(seed*48271)%2147483647;return seed/2147483647};
 for(let k=0;k<1200;k++){const R=E.defaults();for(const o of E.OPTIONS)R.opt[o.id]=o.choices[Math.floor(rnd()*o.choices.length)][0];for(const x of E.RULES)if(rnd()<.2)R.tai[x.id]=Math.floor(rnd()*9);
  const {hand:h,ctx}=E.deal(rnd,R),r=E.score(h,{...ctx,ready:['','ting','heaven','earth'][Math.floor(rnd()*4)],first:['','','heaven','earth','human'][Math.floor(rnd()*5)],kong:rnd()<.2,rob:rnd()<.2},R);
  a.ok(r.ok);a.equal(r.items.reduce((s,x)=>s+x.tai,0),r.total);a.ok(r.items.every(x=>x.tai>0&&x.name&&x.why));a.ok(r.skipped.every(x=>x.name&&x.why));
  const s=E.settle(r,money);a.equal(s.total,s.rows.reduce((p,x)=>p+x.amount*x.count,0));a.equal(s.rows.reduce((p,x)=>p+x.count,0),r.ctx.self?3:1)}
});
test('五個範例都能算',()=>{for(const x of E.EXAMPLES)if(x.hand.win!==null)a.ok(E.score(x.hand,x.ctx,E.defaults()).ok)});
