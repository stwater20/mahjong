const test=require('node:test'),a=require('node:assert/strict'),S=require('../shape.js');
const parse=s=>{const r=[];for(const m of s.matchAll(/([1-9]+)([mps])|([ESWNCFB])/g))m[3]?r.push(S.INDEX[m[3]]):[...m[1]].forEach(n=>r.push(S.INDEX[n+m[2]]));return r};
let seed=20261223;const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%n};
// Independent check: pick sets in every order from all 55 possible sets, without the leftmost-tile shortcut.
const ALL=[...Array.from({length:34},(_,i)=>[i,i,i]),...Array.from({length:27},(_,i)=>i).filter(i=>i%9<7).map(i=>[i,i+1,i+2])];
function brute(c,need){const found=new Set();const go=(from,left,sets)=>{if(!left){if(c.every(x=>!x))found.add(sets.join('/'));return}for(let k=from;k<ALL.length;k++){const t=ALL[k];for(const x of t)c[x]--;if(t.every(x=>c[x]>=0))go(k,left-1,[...sets,t.join()]);for(const x of t)c[x]++}};
 for(let p=0;p<34;p++)if(c[p]>=2){c[p]-=2;go(0,need,['P'+p]);c[p]+=2}return found}
const key=s=>{const order=t=>ALL.findIndex(x=>x.join()===t);return ['P'+s.pair,...s.sets.map(x=>(x.type==='tri'?[x.i,x.i,x.i]:[x.i,x.i+1,x.i+2]).join()).sort((x,y)=>order(x)-order(y))].join('/')};
test('splits agree with an independent exhaustive search',()=>{
 let complete=0;
 for(let n=0;n<260;n++){const c=new Array(34).fill(0),tiles=[],base=rnd(3)*9;const add=t=>{if(t.every(x=>c[x]+t.filter(y=>y===x).length<=4)){t.forEach(x=>{c[x]++;tiles.push(x)});return true}};
  let sets=0;while(sets<5)if(add(rnd(3)?ALL[34+rnd(21)].slice():ALL[base+rnd(9)].slice()))sets++;while(!add(Array(2).fill(rnd(34))));
  if(n%4===0){const k=rnd(17);tiles[k]=rnd(34)}const cc=S.count(tiles);if(cc.some(x=>x>4))continue;
  const mine=new Set(S.splits(cc,5).map(key)),theirs=brute(cc.slice(),5);a.deepEqual([...mine].sort(),[...theirs].sort());a.equal(S.canSplit(cc,5),theirs.size>0);complete+=theirs.size>0}
 a.ok(complete>150);
});
test('multiple readings of one hand are all found',()=>{const r=S.splits(S.count(parse('111222333m456p77sEEE')),5);a.equal(r.length,2);a.deepEqual(r.map(x=>x.sets.filter(y=>y.type==='tri').length).sort(),[1,4])});
test('waits: two-sided, closed, edge, single and shanpon',()=>{
 const w=(s,n=5,used='')=>S.waits(parse(s),n,parse(used)).map(i=>S.IDS[i]).join();
 a.equal(w('23m456m789m123p456p77s'),'1m,4m,7m');a.equal(w('23m789m123p456p789p77s'),'1m,4m');a.equal(w('24m456m789m123p456p77s'),'3m');a.equal(w('12m456m789m123p456p77s'),'3m');
 a.equal(w('123m456m789m123p456p7s'),'7s');a.equal(w('123m456m789m123p55p77s'),'5p,7s');
 a.equal(w('1112m',1),'2m,3m');a.equal(w('2333m',1),'1m,2m,4m');a.equal(w('5s',0),'5s');
});
test('never offers a fifth copy of a tile',()=>{a.deepEqual(S.waits(parse('5s'),0,parse('555s')),[]);a.deepEqual(S.waits(parse('1111m'),1).map(i=>S.IDS[i]),[])});
test('seven pairs and one triplet',()=>{
 a.ok(S.pairsAndTriplet(S.count(parse('113344m5577p2299sEEE'))));a.ok(S.pairsAndTriplet(S.count(parse('111144m5577p2299sEEE'))));
 a.ok(!S.pairsAndTriplet(S.count(parse('113344m5577p2299sEEC'))));a.deepEqual(S.waits(parse('113344m5577p2299sEE'),5).length,8);
});
