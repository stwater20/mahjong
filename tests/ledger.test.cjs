const test=require('node:test'),a=require('node:assert/strict'),E=require('../engine.js'),S=require('../shape.js');
const R=E.defaults();R.tai.zhuang=1;R.tai.lian=2;const money={di:100,tai:20};
const pay=x=>E.ledger({streak:0,rules:R,money,...x});
test('閒家自摸：莊家多付莊家台，其他兩家只付手牌',()=>{const p=pay({win:1,self:true,tai:4,dealer:0});a.deepEqual(p.delta,[-200,560,-180,-180])});
test('閒家胡、閒家放槍：不加莊家台，只有放槍的付',()=>{a.deepEqual(pay({win:1,self:false,lose:2,tai:4,dealer:0,streak:3}).delta,[0,180,-180,0])});
test('閒家胡、莊家放槍：加莊家與連莊',()=>{a.deepEqual(pay({win:1,self:false,lose:0,tai:4,dealer:0,streak:2}).delta,[-280,280,0,0])});
test('莊家自摸連一：三家都多付三台',()=>{a.deepEqual(pay({win:0,self:true,tai:5,dealer:0,streak:1}).delta,[780,-260,-260,-260])});
test('任何一局四家收付加總為零',()=>{for(let w=0;w<4;w++)for(let l=0;l<4;l++)for(const self of [true,false])for(let d=0;d<4;d++)for(let n=0;n<4;n++){if(!self&&l===w)continue;const p=pay({win:w,self,lose:l,tai:n*3,dealer:d,streak:n});a.equal(p.delta.reduce((x,y)=>x+y,0),0);a.equal(p.delta[w],p.total);a.equal(p.rows.length,self?3:1)}});
test('算台單與記帳對同一手牌算出相同金額',()=>{
 let seed=7;const rnd=()=>{seed=(seed*48271)%2147483647;return seed/2147483647};
 for(let k=0;k<500;k++){const q=E.deal(rnd,R),loserDealer=!q.ctx.self&&!q.ctx.dealer&&rnd()<.4,ctx={...q.ctx,loserDealer,streak:Math.floor(rnd()*3)},r=E.score(q.hand,ctx,R);a.ok(r.ok);
  const win=ctx.dealer?0:1,lose=loserDealer?0:2;const book=E.ledger({win,self:ctx.self,lose,tai:r.handTai,dealer:0,streak:ctx.streak,rules:R,money});a.equal(E.settle(r,money).total,book.total,JSON.stringify(q))}
});
test('練習題都是合法的 17 張胡牌，每種牌不超過四張',()=>{
 let seed=99;const rnd=()=>{seed=(seed*48271)%2147483647;return seed/2147483647};const seen=new Set();
 for(let k=0;k<1500;k++){const {hand:h,ctx}=E.deal(rnd,R),all=[...h.tiles,...h.melds.flatMap(E.meldTiles)];a.equal(h.tiles.length+3*h.melds.length,17);a.ok(S.count(all).every(n=>n<=4));a.ok(h.tiles.includes(h.win));a.equal(new Set(h.flowers).size,h.flowers.length);const r=E.score(h,ctx,R);a.ok(r.ok);r.items.forEach(x=>seen.add(x.id))}
 for(const id of ['pinghu','pengpeng','hunyise','qingyise','sanyuan','quanfeng','menfeng','zhenghua','duting','menqing','zimo','zhuang','lian'])a.ok(seen.has(id),'練習題沒有出現 '+id);
});
