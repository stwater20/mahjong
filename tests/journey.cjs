const {chromium}=require('playwright'),a=require('node:assert/strict');
(async()=>{const b=await chromium.launch({channel:process.env.PW_CHANNEL||undefined});try{
const url=process.env.TEST_URL||'http://127.0.0.1:8080/',ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Taipei',locale:'zh-TW',reducedMotion:'reduce'}),p=await ctx.newPage(),errs=[];
p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(6000);await p.goto(url);
const click=s=>p.click(s),text=s=>p.innerText(s),tiles=async ids=>{for(const t of ids.split(' '))await click(`[data-tile="${t}"]`)},fact=(name)=>p.locator('#facts button',{hasText:name}).first().click(),item=id=>p.locator(`#result [data-item=${id}]`).count(),total=async()=>+(await text('#totalTai'));
// the sample is already scored, and the first tap starts the visitor's own hand
a.ok(await total()>0);await click('[data-tile="2m"]');a.match(await text('#progress'),/還差 16 張/);
// type in 16 tiles, look at the waits, then finish the hand from there
await tiles('3m 4m 6m 7m 8m 1p 2p 3p 4p 5p 6p 5s 5s 6s 7s');a.match(await text('#waits'),/聽 2 種牌/);a.deepEqual(await p.$$eval('[data-wait]',x=>x.map(e=>e.dataset.wait)),['5s','8s']);
await click('[data-wait="8s"]');await fact('別人放槍');a.equal(await item('pinghu'),1);a.equal(await item('menqing'),1);
await fact('自摸');a.equal(await item('pinghu'),0);a.match(await text('#result .skip summary'),/沒有另外算/);
await fact('別人放槍');const before=await total();
// choose another winning tile from the hand menu
await p.locator('#hand .mine button',{has:p.locator('svg')}).first().click();await p.locator('.menu button',{hasText:'胡這張'}).click();a.equal(await p.locator('#hand .gold').getAttribute('aria-label'),'二萬，開啟選項');await click('#undo');a.equal(await total(),before);
// house rules change the total, survive a reload, and can be restored
await click('#openRules');for(const k of [1,2])await click('[aria-label="平胡增加"]');await p.locator('#dlgBody .go').click();a.equal(await total(),before+2);
await p.reload();a.equal(await total(),before+2);await click('#openRules');await p.locator('#dlgBody button',{hasText:'還原預設'}).click();await click('#dlgClose');a.equal(await total(),before);
// share link round trip in a clean profile
await p.evaluate(()=>{navigator.clipboard.writeText=async t=>{window.copied=t}});await click('#share');const link=await p.evaluate(()=>window.copied);a.match(link,/#h=[\w-]+$/);
const other=await (await b.newContext({viewport:{width:1280,height:900}})).newPage();other.on('pageerror',e=>errs.push(e.message));await other.goto(link);a.equal(+(await other.innerText('#totalTai')),before);a.equal(new URL(other.url()).hash,'');
for(const bad of ['#h=AAAAAAAAAAAA','#h='+Buffer.from(JSON.stringify({h:[[],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],0,[]],c:[]})).toString('base64url'),'#h='+Buffer.from('{"h":[[[9,99]],["x"],null,[88]],"c":[1]}').toString('base64url')]){await other.goto('about:blank');await other.goto(url+bad);a.ok(await other.locator('#palette .tile').count()===42)}
// melds, flowers and an impossible hand
await click('#clear');await p.locator('#modes button',{hasText:'碰'}).click();await tiles('C F');await p.locator('#modes button',{hasText:'暗槓'}).click();await tiles('B');await p.locator('#modes button',{hasText:'吃'}).click();a.ok(await p.locator('[data-tile="8m"]').isDisabled());await tiles('4m');await p.locator('#modes button',{hasText:'手牌'}).click();await tiles('9s 7p 8p 9s 9p');a.equal(await item('dasanyuan'),1);
await click('[data-flower="1"]');a.equal(await item('zhenghua'),1);
await p.locator('.meldbtn').first().click();await p.locator('.menu button',{hasText:'拿掉這組'}).click();a.match(await text('#progress'),/還差 3 張/);await tiles('1p 3p 5p');a.match(await text('#result'),/拆不成五組/);
// eight flowers win at once; the robbed flower is paid by one player and carries over to the ledger
await click('#clear');for(let f=0;f<8;f++)await click(`[data-flower="${f}"]`);a.equal(await item('baxian'),1);a.equal(await p.locator('#result .pay .row').count(),3);
await fact('搶別人的第八張');a.equal(await item('qiqiang'),1);await fact('被搶花的人');a.match(await text('#result .pay'),/被搶花的莊家付（9 台）/);await click('#toBook');a.equal(await text('#dlgBody output'),'8 台');await click('#dlgClose');
// flower numbering and "dealer sits east" are house rules
const no=()=>p.locator('[data-flower="6"] text').last().textContent();a.equal(await no(),'3');await click('#openRules');await click('[aria-label="你的牌上，3 號花是哪張：竹 3、菊 4"]');await click('[aria-label="門風怎麼定：莊家就是東"]');await click('#dlgClose');a.equal(await no(),'4');
await p.locator('#facts [role=radiogroup]').nth(1).locator('button',{hasText:'我'}).click();a.equal(await p.locator('#facts [aria-labelledby="l-我的門風"] [aria-checked=true]').innerText(),'東');
await click('#openRules');await p.locator('#dlgBody button',{hasText:'還原預設'}).click();await click('#dlgClose');
// practice
await click('#tab-quiz');for(let i=0;i<3;i++){await p.click('[aria-label=多一台]');await click('#answer');a.match(await text('.verdict'),/台/);await click('#nextQuiz')}a.match(await text('#quiz .score'),/\/ 3/);
// ledger: rename (as text, never markup), record, undo, draw, reload
await click('#tab-book');await p.locator('[data-pos="1"] .who').click();await p.fill('#dlgBody input','<img src=x>');await p.locator('#dlgBody .go').click();a.equal(await p.locator('[data-pos="1"] .who').innerText(),'<img src=x>');
await click('#newRound');await p.locator('#dlgBody .seg').nth(0).locator('button').nth(1).click();for(let i=0;i<4;i++)await click('[aria-label=手牌台數增加]');await click('#saveRound');const sums=()=>p.$$eval('[data-sum]',x=>x.map(e=>+e.innerText.replace(/[+,]/g,'')));
a.deepEqual(await sums(),[-200,560,-180,-180]);a.match(await text('[data-pos="1"]'),/莊/);await click('#drawRound');a.match(await text('[data-pos="1"]'),/連 1/);await p.reload();await click('#tab-book');a.deepEqual(await sums(),[-200,560,-180,-180]);
await click('#undoRound');await click('#undoRound');a.deepEqual(await sums(),[0,0,0,0]);a.match(await text('[data-pos="0"]'),/莊/);
// every example hand in the guide opens on the counting page with the same total
await p.goto(url+'guide.html');a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));const links=await p.$$eval('a[href*="#h="]',x=>x.map(e=>[e.href,+(e.textContent.match(/整手 (\d+) 台/)||[0,12])[1]]));a.equal(links.length,13);
for(const [href,tai] of links){await p.goto('about:blank');await p.goto(href);a.equal(await total(),tai)}
a.deepEqual(errs,[]);console.log('journey ok');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
