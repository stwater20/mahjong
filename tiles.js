// Original vector tile faces. No font files or images are needed.
(function(root){
'use strict';
const INK='#1d2f4f',RED='#c0272d',GREEN='#12704b',BLUE='#1f55a5';
const KAI=`font-family="BiauKai,'Kaiti TC',STKaiti,DFKai-SB,KaiTi,'Noto Serif TC','Noto Serif CJK TC','Songti TC',PMingLiU,serif"`;
const NUM='一二三四五六七八九',FLOWERS=['春','夏','秋','冬','梅','蘭','菊','竹'];
const HONORS={E:'東',S:'南',W:'西',N:'北',C:'中',F:'發',B:'白'};
const ORDER=[];for(const s of 'mps')for(let n=1;n<=9;n++)ORDER.push(n+s);ORDER.push('E','S','W','N','C','F','B');
const text=(t,y,size,fill,extra='')=>`<text x="30" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${fill}" ${KAI} ${extra}>${t}</text>`;
const pip=(x,y,r,c)=>`<g transform="translate(${x} ${y})"><circle r="${r}" fill="${c}"/><circle r="${(r*.72).toFixed(1)}" fill="none" stroke="#fffdf4" stroke-width="${(r*.13).toFixed(2)}"/><circle r="${(r*.33).toFixed(1)}" fill="#fffdf4"/><circle r="${(r*.15).toFixed(1)}" fill="${c}"/></g>`;
const PINS={
 2:[[30,22,GREEN],[30,58,BLUE]],
 3:[[15,18,BLUE],[30,40,RED],[45,62,GREEN]],
 4:[[17,22,BLUE],[43,22,GREEN],[17,58,GREEN],[43,58,BLUE]],
 5:[[15,20,BLUE],[45,20,GREEN],[30,40,RED],[15,60,GREEN],[45,60,BLUE]],
 6:[[18,17,GREEN],[42,17,GREEN],[18,42,RED],[42,42,RED],[18,63,RED],[42,63,RED]],
 7:[[14,13,GREEN],[30,20,GREEN],[46,27,GREEN],[18,46,RED],[42,46,RED],[18,65,RED],[42,65,RED]],
 8:[14,31.3,48.7,66].flatMap(y=>[[18,y,BLUE],[42,y,BLUE]]),
 9:[[17,GREEN],[40,RED],[63,BLUE]].flatMap(([y,c])=>[[12.5,y,c],[30,y,c],[47.5,y,c]])};
const RAD={2:12,3:9.6,4:10.4,5:9.6,6:9.4,7:7.8,8:7.6,9:7.7};
const stick=(x,y,h,c,rot=0)=>{const w=5.4;return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="2.4" fill="${c}"/><path d="M${-w/2-.8} ${-h/2+1.6}h${w+1.6}M${-w/2-.8} 0h${w+1.6}M${-w/2-.8} ${h/2-1.6}h${w+1.6}" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><path d="M0 ${-h/2+4}V-3M0 3V${h/2-4}" stroke="#fffdf4" stroke-width="1.1" stroke-linecap="round" opacity=".85"/></g>`};
const SOU={
 2:[[30,22,26,GREEN],[30,58,26,BLUE]],
 3:[[30,22,26,GREEN],[18,58,26,BLUE],[42,58,26,BLUE]],
 4:[[18,22,26,GREEN],[42,22,26,BLUE],[18,58,26,BLUE],[42,58,26,GREEN]],
 5:[[14,22,26,GREEN],[46,22,26,BLUE],[30,40,26,RED],[14,58,26,BLUE],[46,58,26,GREEN]],
 6:[14,30,46].flatMap(x=>[[x,22,26,GREEN],[x,58,26,BLUE]]),
 7:[[30,14,19,RED],...[14,30,46].flatMap(x=>[[x,39,19,x===30?BLUE:GREEN],[x,64,19,x===30?BLUE:GREEN]])],
 8:[[12,22,26,GREEN],[48,22,26,GREEN],[24,22,25,GREEN,-24],[36,22,25,GREEN,24],[12,58,26,BLUE],[48,58,26,BLUE],[24,58,25,BLUE,24],[36,58,25,BLUE,-24]],
 9:[[14,GREEN],[30,RED],[46,BLUE]].flatMap(([x,c])=>[[x,16,18.5,c],[x,40,18.5,c],[x,64,18.5,c]])};
const BIRD=`<path d="M31 47C20 52 13 61 12 71c8-1 14-5 19-12-2 7-2 11 0 16 6-4 9-12 7-22z" fill="${GREEN}"/><path d="M17 65c4-6 9-11 15-15M31 69c0-7 1-12 3-17" stroke="#fffdf4" stroke-width="1.3" fill="none"/><path d="M27 18c9-5 19 1 19 12 0 13-6 21-15 22-8 1-13-6-11-13 2-6 9-7 9-13 0-3-1-5-2-8z" fill="${BLUE}"/><path d="M29 33c7-3 13 1 12 8-1 5-6 8-11 7 5-4 5-9-1-15z" fill="${GREEN}"/><path d="M28 17l-9 3 8 5z" fill="#d18a1d"/><circle cx="32" cy="22" r="2.6" fill="#fffdf4"/><circle cx="32" cy="22" r="1.2" fill="${INK}"/><path d="M33 14c1-4 4-7 8-7M36 15c2-3 5-4 9-3" stroke="${RED}" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="42" cy="7" r="2" fill="${RED}"/><circle cx="46" cy="12" r="2" fill="${RED}"/>`;
const ART=[
 `<path d="M12 68c6-14 16-20 34-24" stroke="#7a5230" stroke-width="2.4" fill="none"/>${[[22,55],[39,46]].map(([x,y])=>[0,72,144,216,288].map(a=>`<circle cx="${x+4.6*Math.sin(a*Math.PI/180)}" cy="${y-4.6*Math.cos(a*Math.PI/180)}" r="3.7" fill="#d8576f"/>`).join('')+`<circle cx="${x}" cy="${y}" r="2" fill="#f7d774"/>`).join('')}`,
 `<path d="M29 73C24 60 15 54 8 53M31 73C32 58 41 50 53 49M30 73c-3-12 0-22 5-29" stroke="${GREEN}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M35 46c-7-1-9-5-8-9 5 0 8 3 8 9 1-6 5-9 10-8 0 5-3 8-10 8z" fill="#7a52a8"/>`,
 `<path d="M30 74V60" stroke="${GREEN}" stroke-width="2.6"/><path d="M30 71c4-5 9-6 14-4-3 5-8 6-14 4z" fill="${GREEN}"/>${Array.from({length:12},(_,i)=>`<ellipse cx="30" cy="42" rx="2.9" ry="6.2" transform="rotate(${i*30} 30 50)" fill="${i%2?'#e2a321':'#efbb3f'}"/>`).join('')}<circle cx="30" cy="50" r="4.4" fill="#a96512"/>`,
 `<path d="M24 74V44M38 74V40" stroke="${GREEN}" stroke-width="4.4"/><path d="M21 58h6M35 55h6" stroke="#fffdf4" stroke-width="1.6"/><path d="M24 50c-6-1-10-4-12-9 7 0 11 3 12 9zM38 48c1-6 5-9 12-10-1 6-5 10-12 10zM38 62c6-1 11 1 14 6-7 1-11-1-14-6z" fill="${GREEN}"/>`];
function face(id,no){
 const n=+id[0],s=id[1];
 if(s==='m')return text(NUM[n-1],36,31,INK)+text('萬',71,31,RED);
 if(s==='p'){if(n===1)return `<g transform="translate(30 40)"><circle r="23" fill="${GREEN}"/><circle r="19.4" fill="none" stroke="#fffdf4" stroke-width="1.6"/>${Array.from({length:12},(_,i)=>`<circle cx="0" cy="-15.4" r="2.1" fill="#fffdf4" transform="rotate(${i*30})"/>`).join('')}<circle r="11.4" fill="${RED}"/><circle r="8.4" fill="none" stroke="#fffdf4" stroke-width="1.4"/><circle r="4" fill="#fffdf4"/></g>`;return PINS[n].map(([x,y,c])=>pip(x,y,RAD[n],c)).join('')}
 if(s==='s')return n===1?BIRD:SOU[n].map(a=>stick(...a)).join('');
 if(id==='B')return `<rect x="10" y="11" width="40" height="58" rx="3" fill="none" stroke="${BLUE}" stroke-width="3"/><rect x="15.5" y="16.5" width="29" height="47" rx="2" fill="none" stroke="${BLUE}" stroke-width="1.4"/>`;
 if(HONORS[id])return text(HONORS[id],56,45,id==='C'?RED:id==='F'?GREEN:INK);
 const k=+id[1]-1; // f1..f8
 if(k<4)return text(FLOWERS[k],46,36,RED)+`<path d="M16 59c5-5 9 5 14 0s9 5 14 0" stroke="${GREEN}" stroke-width="2" fill="none" stroke-linecap="round"/><text x="50" y="16" text-anchor="middle" font-size="12" font-weight="700" fill="${RED}" font-family="Work,sans-serif">${k+1}</text>`;
 return text(FLOWERS[k],31,24,INK)+ART[k-4]+`<text x="51" y="15" text-anchor="middle" font-size="12" font-weight="700" fill="${BLUE}" font-family="Work,sans-serif">${no||k-3}</text>`;
}
function name(id){const n=+id[0],s=id[1];if('mps'.includes(s)&&n)return NUM[n-1]+{m:'萬',p:'筒',s:'條'}[s];if(HONORS[id])return id==='C'?'紅中':id==='F'?'青發':id==='B'?'白板':HONORS[id]+'風';return FLOWERS[+id[1]-1]}
const svg=(id,no)=>`<svg viewBox="0 0 60 80" aria-hidden="true" focusable="false">${face(id,no)}</svg>`;
const api={svg,name,ORDER,FLOWERS};
if(typeof module!=='undefined')module.exports=api;else root.Tiles=api;
})(globalThis);
