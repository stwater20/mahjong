const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),E=require('../engine.js');
const html=fs.readFileSync(path.join(__dirname,'../guide.html'),'utf8'),D=E.defaults(),rule=id=>E.RULES.find(r=>r.id===id);
const open=s=>{const o=JSON.parse(Buffer.from(s,'base64url')),c=o.c;return {hand:{melds:o.h[0].map(([k,i])=>({k:['chi','pon','kong','ankong'][k],i})),tiles:o.h[1],win:o.h[2],flowers:o.h[3]},ctx:{...E.freshCtx(),self:!!c[0],round:c[1],seat:c[2],dealer:!!c[3],streak:c[4]}}};
test('說明頁的台數和條件與引擎相同，預設有台的規則都有列',()=>{
 const seen=new Set();
 for(const [,id,name,tai,desc] of html.matchAll(/<tr data-id="([^"]+)"><th scope="row">(.*?)<\/th><td>(\d+)<\/td><td>(.*?)<\/td>/g)){const r=rule(id);a.deepEqual([name,+tai,desc],[r.name,r.tai,r.desc]);seen.add(id)}
 for(const [,id,name,tai,desc] of html.matchAll(/<li data-id="([^"]+)"><h4>(.*?)<b>(\d+) 台<\/b><\/h4><p>(.*?)<\/p>/g)){const r=rule(id);a.deepEqual([name,+tai,desc],[r.name,r.tai,r.desc]);seen.add(id)}
 a.deepEqual(E.RULES.filter(r=>r.tai&&!seen.has(r.id)).map(r=>r.name),[]);
});
test('每個範例牌打開後，真的有那個台型，總台數也相同',()=>{
 const list=[...html.matchAll(/<li data-id="([^"]+)">.*?#h=([\w-]+)">整手 (\d+) 台/g)];a.equal(list.length,12);
 for(const [,id,code,total] of list){const {hand,ctx}=open(code),r=E.score(hand,ctx,D);a.ok(r.complete,id);a.ok(r.items.some(i=>i.id===id),id);a.equal(r.total,+total,id)}
});
test('逐步範例的台數和金額由引擎算出',()=>{
 const block=html.match(/id="worked">(.*?)<\/div><\/div>/)[1],code=html.match(/#h=([\w-]+)">在算台頁打開這手牌/)[1],{hand,ctx}=open(code),r=E.score(hand,ctx,D),pay=E.settle(r,{di:100,tai:20});
 for(const i of r.items)a.ok(block.includes(`<span>${i.name}</span><b>${i.tai} 台</b>`),i.name);
 const listed=[...block.split('合計')[0].matchAll(/<b>(\d+) 台/g)].reduce((s,m)=>s+ +m[1],0);a.equal(listed,r.total,'明細加總要等於合計');
 a.equal(r.total,12);a.equal(pay.rows[0].amount,340);a.equal(pay.total,1020);a.match(block,/340 元/);a.match(block,/1,020 元/);
 a.equal(E.score(hand,{...ctx,self:false},D).handTai,4);
});
test('說明頁寫的獨聽、莊家與花胡規則符合引擎',()=>{
 const s=(h,c={})=>E.score(h,{...E.freshCtx(),self:false,seat:1,...c},D);
 a.ok(!s(E.parse('123456m123789p2333s2s','2s')).items.some(i=>i.id==='duting'));
 for(const [n,d] of [[0,1],[1,3],[2,5],[3,7]])a.equal(s(E.parse('123456m123789p2333s4s','4s'),{dealer:true,seat:0,streak:n}).D,d);
 a.equal(D.opt.xiaoyuan,false);a.equal(D.opt.daxi,false);a.equal(D.opt.xiaoxi,true);a.equal(D.opt.ziplus,false);a.equal(D.opt.huaplus,false);a.equal(D.opt.qiuplus,false);a.equal(D.opt.tianplus,false);a.equal(D.opt.wuplus,true);
});
