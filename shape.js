// Hand shapes only: which ways 17 tiles split, and which tiles finish a hand. Scoring lives in engine.js.
(function(root){
'use strict';
const IDS=[];for(const s of 'mps')for(let n=1;n<=9;n++)IDS.push(n+s);IDS.push('E','S','W','N','C','F','B');
const INDEX=Object.fromEntries(IDS.map((x,i)=>[x,i]));
const isHonor=i=>i>26,suit=i=>i>26?3:Math.floor(i/9),rank=i=>i>26?0:i%9+1;
const count=tiles=>{const c=new Array(34).fill(0);for(const t of tiles)c[t]++;return c};
// Every distinct way to read the counts as `need` sets plus one pair.
function splits(c,need){
 const out=[],sets=[];c=c.slice();
 const walk=(i,pair)=>{
  while(i<34&&!c[i])i++;
  if(i===34){if(pair>=0&&sets.length===need)out.push({pair,sets:sets.map(s=>({...s}))});return}
  if(c[i]>=3&&sets.length<need){c[i]-=3;sets.push({type:'tri',i});walk(i,pair);sets.pop();c[i]+=3}
  if(i<27&&i%9<7&&c[i+1]&&c[i+2]&&sets.length<need){c[i]--;c[i+1]--;c[i+2]--;sets.push({type:'seq',i});walk(i,pair);sets.pop();c[i]++;c[i+1]++;c[i+2]++}
  if(pair<0&&c[i]>=2){c[i]-=2;walk(i,i);c[i]+=2}
 };
 walk(0,-1);
 const seen=new Set();return out.filter(s=>{const k=s.pair+'|'+s.sets.map(x=>x.type+x.i).sort().join();return !seen.has(k)&&seen.add(k)});
}
const canSplit=(c,need)=>{
 c=c.slice();
 const melds=(i,n)=>{while(i<34&&!c[i])i++;if(i===34)return n===0;if(!n)return false;
  if(c[i]>=3){c[i]-=3;const ok=melds(i,n-1);c[i]+=3;if(ok)return true}
  if(i<27&&i%9<7&&c[i+1]&&c[i+2]){c[i]--;c[i+1]--;c[i+2]--;const ok=melds(i,n-1);c[i]++;c[i+1]++;c[i+2]++;if(ok)return true}
  return false};
 for(let p=0;p<34;p++)if(c[p]>=2){c[p]-=2;const ok=melds(0,need);c[p]+=2;if(ok)return true}
 return false;
};
// Seven pairs and one triplet (嚦咕嚦咕): 17 concealed tiles, four of a kind reads as two pairs.
const pairsAndTriplet=c=>{let pairs=0,odd=0;for(const n of c){pairs+=n>>1;odd+=n&1}return pairs===8&&odd===1&&c.some(n=>n===3)};
// `used` holds tiles visible in the player's own melds, so a fifth copy is never offered.
function waits(tiles,need,used=[],allowPairs=true){
 const c=count(tiles),u=count(used),out=[];
 for(let i=0;i<34;i++){if(c[i]+u[i]>=4)continue;c[i]++;if(canSplit(c,need)||(allowPairs&&need===5&&pairsAndTriplet(c)))out.push(i);c[i]--}
 return out;
}
const api={IDS,INDEX,isHonor,suit,rank,count,splits,canSplit,pairsAndTriplet,waits};
if(typeof module!=='undefined')module.exports=api;else root.Shape=api;
})(globalThis);
