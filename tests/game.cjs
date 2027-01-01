// Run with Node 18+. No packages or active network connection required.
const html = require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8')
const script=html.split('<script>')[1].split('</script>')[0]
const engine=script.slice(0,script.indexOf('const $='))
function test(name,body,validate){
 const result = new Function(engine+'\n'+body)()
 if(!validate(result))throw Error(name+': '+JSON.stringify(result))
 console.log('PASS',name)
}

test('mining and HQ rerouting',`
let cases=0
for(let m=0;m<3;m++)for(let t of [0,1]){
let g=game(m),hq=own(g,t,0)[0],y=hq.y,x=hq.x
function make(k,d){add(g,t,k,x+d,y);return g.units.at(-1)}
make(5,50);let a=make(8,-95),b=make(8,95),u=make(4,116)
u.cargo=65;u.home=a.id
haul(g,u);if(u.home!==b.id||g.mined[t]!==65)throw Error('nearest')
u.x=x+80;u.cargo=65;b.off=true;haul(g,u);if(u.home!==hq.id)throw Error('power')
b.off=false;b.wait=4;haul(g,u);if(u.home!==hq.id)throw Error('wait')
b.wait=0;b.x=x+125;haul(g,u);if(u.home!==b.id)throw Error('retarget')
b.x=x-120;haul(g,u);if(u.home!==hq.id)throw Error('move')
manage(g,t,{action:'sell',site:a.id});b.hp=0
for(let i=0;i<220;i++)haul(g,u)
if(g.mined[t]<195||g.cash[t]<1195)throw Error('hq')
cases++}return cases
`,n=>n===6)

test('mountain routes',`
let out=[]
for(let i of [3,4])for(let t of [0,1]){
 let g=game(i),h=own(g,t,0)[0],m=maps[i],n=mesh(g,false)
 for(const o of m.rocks)if(passable(m,false,o)||valid(g,t,{...o,build:5}))throw Error('terrain')
 for(const f of g.flags.filter(f=>!f.sea)){
 let u={...h,k:1}
 for(let j=0;j<500&&dist(u,f)>10;j++){
 let p=route(g,u,f),a=Math.atan2(p.y-u.y,p.x-u.x)
 u.x+=3.75*Math.cos(a);u.y+=3.75*Math.sin(a)
 if(!passable(m,false,u))throw Error('illegal')
 }
 out.push([i,t,Math.round(dist(u,f))])
 }
 add(g,t,4,h.x,h.y);let u=g.units.at(-1)
 for(const o of g.ore.filter(o=>o.t===t)){
 u.mine=g.ore.indexOf(o);let start=g.mined[t]
 for(let j=0;j<400&&g.mined[t]===start;j++){haul(g,u);if(!passable(m,false,u))throw Error('ore route')}
 if(g.mined[t]===start)out.push(['stuck',u.x,u.y,o])
 }
}
return out
`,rows=>rows.length===6&&rows.every(r=>r.length===3&&r[2]<=10))

test('power and production budgets',`
let g=game(0)
add(g,0,5,155,210);add(g,0,6,141,359);add(g,0,6,218,320)
let [a,b]=own(g,0,6)
order(g,0,{reserve:800})
order(g,0,{action:'manual',site:a.id});g.cash[0]=820
produce(g,0)
if(g.cash[0]!==820)throw Error('budget')
order(g,0,{reserve:0});produce(g,0)
if(!a.manual||a.cool||b.cool!==90||g.cash[0]!==765)throw Error('manual')
order(g,0,{build:2});if(a.cool!==90)throw Error('purchase')
order(g,0,{action:'manual',site:a.id});order(g,0,{reserve:-1});return [g.cash[0],a.manual,g.orders[0].reserve]
`,r=>r.join()==="710,false,0")

test('fog, victory and AI radar',`
const expect=(x,k)=>{if(!x)throw Error(k)}
let result=[]
for(let m=0;m<5;m++){
 let g=game(m,2,rules17(true,5,1,1500))
 const orig=JSON.stringify(strategy(g))
 for(let i=0;i<6;i++)add(g,0,25,110,300)
 expect(JSON.stringify(strategy(g))===orig,'AI cheat')
 add(g,1,5,820,250);add(g,1,35,740,350);const radar=g.units.at(-1)
 const b=g.units.at(-3);b.x=460;b.y=315
 expect(sight17(g,1).seen.has(b.id),'radar')
 radar.off=true;expect(!sight17(g,1).seen.has(b.id),'power')
 g.flags.forEach(f=>f.v=30)
 for(let j=1;j<=599;j++){g.tick=j;finish17(g)}
 expect(g.win===-1,'early')
 g.flags[0].v=0;g.flags.forEach(f=>f.v=0);finish17(g)
 expect(g.hold[0]===0,'reset')
 g.flags.forEach(f=>f.v=-30);for(let j=0;j<600;j++)finish17(g)
 expect(g.win===1,'hold')
 g=game(m,2,rules17(true,5,2));g.tick=10;g.score[0]=599;g.flags[0].v=30;finish17(g);expect(g.win===0,'points')
 g=game(m,2,rules17(true,5));g.tick=3000;finish17(g);expect(g.win===2,'draw')
 own(g,0,0)[0].hp--;finish17(g);expect(g.win===1,'tie')
 g.score[0]=1;finish17(g);expect(g.win===0,'timeout')
 g=game(m,2,rules17(true));for(let j=0;j<1200;j++){ai(g);step(g)}
 result.push([m,own(g,1,35).length,g.score])
}return result
`,rows=>rows.length===5&&rows.every(r=>r[1]>0))

test('faction weapons',`
let res=[]
const ok=(v,k)=>{if(!v)throw Error(k)}
for(let side=0;side<3;side++){
 let g=game(2,2,rules17(true)),t=1;g.rules.sides[1]=side
 let make=(k,x,y,t=1)=>{add(g,t,k,x,y);return g.units.at(-1)}
 let a=make(5,800,280),b=make(39+side,805,380),bat=g.batteries[1]
 g.labs[1].tier=3
 let target=make(23,766,340,0),jet=make(12,733,320,0),ally=make(23,746,340);ally.hp-=150
 let site=make(8,768,340,0)
 ok(reason(g,1,39+(side+1)%3)==='其他陣營專屬','gate')
 order(g,1,{build:36+side});ok(own(g,1,36+side).length===1,'production')
 b.off=true;g.tick++;pulses18(g);ok(!bat.charge,'off')
 b.off=false;make(39+side,808,305)
 for(let j=0;j<900;j++){g.tick++;pulses18(g)}
 ok(bat.charge===900,'charge')
 order(g,1,{strike:true,x:100,y:300});ok(!bat.uses,'fog')
 aiStrike18(g,sight17(g,1));ok(bat.uses===1,'ai')
 order(g,1,{strike:true,x:746,y:340});ok(bat.uses===1,'spam')
 for(let j=0;j<19;j++){g.tick++;pulses18(g)}
 ok(target.hp===target.max&&ally.hp===ally.max-150,'warning')
 g.tick++;pulses18(g)
 ok(site.hp===site.max,'building')
 ok(side===2?ally.hp===ally.max-50&&ally.shield===g.tick+60:side===1?jet.jam===g.tick+50&&jet.hp===jet.max-55:jet.hp===jet.max&&target.hp===target.max-130,'effect')
 res.push([side,bat.uses,target.hp,jet.hp,ally.hp])
}return res
`,rows=>rows.length===3)

// Run two independent clients with a deterministic in-memory transport.
const network=x=>{
 const code=x.split('<script>')[1].split('</script>')[0].split('if(lobby){ /* Wait')[0]
 const stub=`let strokes=0,noop=()=>{},ctx=new Proxy({stroke(){strokes++}},{get:(o,k)=>o[k]||noop})
function el(){return {children:[],appendChild(a){this.children.push(a)},getContext:()=>ctx,setAttribute:noop,classList:{toggle:noop},style:{setProperty:noop},innerHTML:'',textContent:'',showModal:noop,close:noop,focus:noop}}
let els={},document={getElementById:id=>els[id]||(els[id]=el()),querySelector:()=>el(),body:el(),createElement:el},performance={now:()=>0},requestAnimationFrame=noop,cancelAnimationFrame=noop,window={matchMedia:()=>({matches:false}),addEventListener:noop},location={hash:isGuest?'#ink-'+'0'.repeat(32):''},URLSearchParams=class{get(k){return k==='play'||k==='fog'?'1':'0'}},crypto={getRandomValues:a=>a},setInterval=noop
`
 const peer=new Function('isGuest',stub+code+`
 let events={},out=[],later;const setTimeout=f=>{later=f;return 1}
 const ch={metadata:{side:2},on(k,f){events[k]=f},send(b){out.push(JSON.parse(JSON.stringify(b)))},open:true,dataChannel:{bufferedAmount:0},close(){ch.open=false}}
 bind(ch);events.open()
 return {fake:()=>{peer19={open:true,connect(){return ch}}},retry:()=>{later();ch.open=true;events.open()},events,out,ch,step:networkTick,cmd:b=>q.push(b),world:()=>g,state:()=>JSON.stringify([g,votes]),live:()=>live}
 `)
 let H=peer(false),G=peer(true)
 const send=(h,g)=>{while(h.out.length)g.events.data(h.out.shift())}
 const sync=()=>{send(H,G);send(G,H);if(G.world().units.some(u=>!H.world().units.some(v=>v.id===u.id&&v.hp===u.hp&&v.x===u.x)))throw Error('diverged '+H.world().tick)}
 function check(val,why){if(!val)throw Error(why)}
 sync()
 check(G.world().units.every(u=>u.t===1),'hidden spawn')
 check(G.world().rules.sides[1]===2&&H.world().rules.sides[1]===2,'pick')
 for(let n of [150,500]){H.cmd({reserve:n});G.cmd({reserve:n});G.step();send(G,H)}
 check(H.world().orders[1].reserve===300,'immediate')
 for(let n of [150,500]){H.step();sync();check(H.world().orders.every(d=>d.reserve===n),'throttle')}
 for(let i=0;i<20;i++){G.cmd({reserve:i===19?800:150});G.step();send(G,H)}
 for(let i=0;i<25;i++){H.step();sync();G.step();send(G,H)}
 check(H.world().orders[1].reserve===800,'burst')
 G.cmd({reserve:500});G.step();send(G,H);H.step();sync()
 let tick=H.world().tick;for(let j=0;j<12;j++)H.step()
 check(H.world().tick===tick+4,'lag pause');sync();H.step();sync()
 G.fake();G.events.close();H.events.close()
 tick=H.world().tick;H.step();check(!G.live()&&!H.live()&&H.world().tick===tick,'offline')
 G.retry();H.ch.open=true;H.events.open();sync()
 check(G.live()&&H.live()&&G.world().tick===tick&&G.world().orders[1].reserve===500,'rejoin')
 let a=H.world().units[1];a.x=716;a.y=310;H.step();sync()
 check(G.world().units.some(u=>u.id===a.id),'appears')
 a.x=120;H.step();sync()
 check(!G.world().units.some(u=>u.id===a.id),'removed')
 G.cmd({build:5,x:760,y:310});G.step();send(G,H);H.step();sync()
 check(H.world().units.some(u=>u.k===5),'construction')
 H.step();let dup=H.out[0];sync();G.events.data(dup);sync()
 H.step();H.out.shift();H.step();send(H,G);check(!G.live()&&G.out[0].sync,'gap')
 send(G,H);check(H.out[0].g,'full recovery');sync()
 for(let i=0;i<10;i++)H.step()
 check(H.out.filter(b=>b.n).length===4,'flow control')
 send(H,G);send(G,H);H.step();sync()
 H.ch.dataChannel.bufferedAmount=100000
 for(let i=0;i<20;i++)H.step()
 check(!H.out.some(b=>b.n),'channel congestion');H.ch.dataChannel.bufferedAmount=0;H.step();sync()
 const w=H.world();w.labs[1].tier=3
 const gen=w.units.find(v=>v.k===5);gen.wait=0
 w.units.push({...gen,id:++w.seq,k:41,x:760,y:420})
 w.batteries[1].charge=900
 G.cmd({strike:true,x:836,y:310});G.step();send(G,H);H.step();sync()
 check(G.world().batteries[1].uses===1,'guest fire')
 for(let i=0;i<24;i++){H.step();sync()}
 check(G.world().batteries[1].charge===w.batteries[1].charge,'sync')
 G.cmd({branch:3,mode:4});G.step();send(G,H);H.step();sync()
 check(G.world().corps[1][2].mode===4&&H.world().corps[1][2].mode===4,'naval command')
 check(!G.world().history24.length,'fog hides graphs')
 H.world().win=0;H.step();sync()
 check(G.world().history24.length>0,'release graph at match end')
 H.cmd({reset:true});H.step();sync()
 G.cmd({reset:true});G.step();send(G,H);H.step()
 check(H.out[0].epoch===1&&H.out[0].g.win===-1,'rematch');sync()
 H.step();H.out[0].u=[999,1,2];send(H,G);send(G,H);sync()
 return [G.live(),H.world().tick,G.world().units.every(u=>u.t===1)]
}
const result=network(html)
if(!result[0]||!result[2])throw Error('rematch')
console.log('PASS multiplayer commands, fog, resync, reconnect and rematch')
test('campaign deadlines, interrupted control and seven objectives',`return stages20.map((_,i)=>{
let g=setup20(i);g.tick=g.rules.minutes*600;finish17(g);if(g.win!==1)throw Error('timeout')
g=setup20(i);g.mined[0]=1300;g.report[0].kills=18;g.batteries[0].uses=1
if([1,2,4].includes(i)){g.flags.forEach(f=>f.v=30);finish17(g);g.flags.forEach(f=>f.v=0);finish17(g);if(g.mission.count||g.mission.chain.some(Boolean))throw Error('lost')}
g.flags.forEach(f=>f.v=30);while(g.win<0&&g.tick<500){g.tick++;finish17(g)}return [g.win,g.tick]})`,r=>JSON.stringify(r)==='[[0,1],[0,300],[0,350],[0,1],[0,300],[0,450],[0,400]]')
test('branch commands and global override',`
 const g=game()
 order(g,0,{branch:1,mode:2})
 order(g,0,{branch:2,mode:1})
 order(g,0,{branch:3,mode:4})
 order(g,0,{branch:7,mode:0})
 const modes=()=>[1,11,14].map(k=>unitOrder21(g,{t:0,k}).mode).join()
 const start=modes()
 order(g,0,{branch:2,mode:-1})
 const linked=modes()
 order(g,0,{mode:1})
 return [start,linked,modes()].join('/')
`,r=>r==='2,1,4/2,0,4/1,1,1')
test('retreat under independent orders',`const g=game(),u=g.units.find(u=>!u.t&&army(u));order(g,0,{branch:1,mode:1});u.hp=Math.ceil(u.max*.4);u.back=true;step(g);const first=u.back;u.hp=u.max;step(g);return [u.k,first,u.back]`,r=>r[1]&&!r[2])
test('AI regroup and release',`
 const g=game(2,2),hq=own(g,1,0)[0],team=[1,2,3].map(k=>({k,t:1,back:true,hp:20,max:100}))
 function run(){order(g,1,{mode:0});tactics25(g,team,[],hq,0);return g.corps[1][0].mode}
 const low=run();team.forEach(u=>u.hp=91)
 return [low,run()]
`,r=>r[0]===4&&r[1]!==4)
test('bounded graph samples with final score',`
 const g=game()
 for(let t=0;t<=150000;t+=100){g.tick=t;if(t%(g.interval24||100)===0)sample24(g)}
 g.mined[1]=650;sample24(g)
 const h=g.history24
 return h.length<=361&&h[0][0]===0&&h.at(-1)[0]===150000&&h.at(-1)[2]===650&&h.every((r,i)=>!i||r[0]>h[i-1][0])
`,Boolean)
test('custom army caps for both sides',`return [15,30,45,60,999].map(cap=>{
 const rules=rules17();rules.cap=cap
 const g=game(0,1,rules),n=limit29(rules)
 for(let t of [0,1]){
 g.cash[t]=50000;add(g,t,5,160,180);add(g,t,6,160,245);add(g,t,6,210,245)
 while(g.units.filter(u=>u.t===t&&army(u)).length<n-1)add(g,t,2,120,250)
 produce(g,t);for(const f of own(g,t,6))f.cool=0
 if(reason(g,t,2)!=='已滿')throw Error('manual')
 order(g,t,{build:2});produce(g,t)
 if(g.units.filter(u=>u.t===t&&army(u)).length!==n)throw Error('cap')
 }
 return n
})`,r=>r.join()==='15,30,45,60,30')
test('relay checkpoints and naval score persist',`
 let g=setup20(5)
 g.flags[0].v=30;for(let i=0;i<160;i++)finish17(g)
 g.flags[4].v=30;finish17(g);g.flags[4].v=0;finish17(g)
 if(g.mission.count!==150)return false
 g=setup20(6);g.flags[2].v=g.flags[3].v=30
 for(let i=0;i<100;i++)finish17(g)
 g.flags.forEach(f=>f.v=0);finish17(g)
 return g.mission.count===200
`,Boolean)
test('new maps connect islands, deposits and sea lanes',`return [5,6].map(i=>{let g=game(i),m=maps[i];return [m.name,...[false,true].map(sea=>{let nav=mesh(g,sea),targets=g.flags.filter(f=>f.sea===sea);if(!sea)targets.push(...m.isles.slice(0,2),...g.ore);else targets.push({x:510,y:20},{x:510,y:656});return targets.map(f=>[passable(m,sea,f),nav.nearest(f).region])})]})`,r=>r.every(([,land,water])=>[land,water].every(path=>path.every(([open,region])=>open&&region===path[0][1]))))
test('automatic reinforcement quotas and manual override',`const g=game();g.cash[0]=50000;add(g,0,5,100,300);add(g,0,6,170,250);add(g,0,6,100,250)
order(g,0,{quota:4,branch:1});produce(g,0)
const count=()=>g.units.filter(u=>!u.t&&ground(u)).length
const first=count();g.units.splice(g.units.findIndex(u=>!u.t&&ground(u)),1);produce(g,0)
const second=count();for(let f of own(g,0,6))f.cool=0
order(g,0,{quota:0,branch:1});produce(g,0);const third=count();order(g,0,{build:2})
return [first,second,third,count()]`,r=>r.join()==='4,4,4,5')
test('scouts use observed positions only',`let g=game(2,1,rules17(true)),hq=own(g,1,0)[0],basePoint={x:hq.x,y:hq.y}
const scout=own(g,0,2)[0]
function target(){
 const v=sight17(g,0);recon36(g,0,v)
 const {x,y}=objectiveHQ(g,0,v);return [x,Math.round(y)]
}
hq.y+=219
let a=target();Object.assign(scout,basePoint)
let b=target();hq.y-=438;let c=target()
scout.y=hq.y;let d=target();scout.x=150;hq.y+=438;let e=target()
return [a,b,c,d,e]`,r=>r[0][1]===338&&r[1][1]===r[2][1]&&r[3][1]===119&&r[4][1]===119)
test('find relocated HQ on each map under fog',`return maps.map((m,i)=>{const g=game(i,1,rules17(true)),h=own(g,1,0)[0],home=m.isles[1];g.units=g.units.filter(u=>u.k===0)
let y=home.y+home.h-25
while(!valid(g,1,{build:0,x:h.x,y},h)&&y>home.y+100)y-=5
h.y=y;add(g,0,1,home.x-40,home.y);const u=g.units.at(-1);u.hp=u.max=100000;order(g,0,{mode:1})
let tick=0;while(tick<450&&!sight17(g,0).seen.has(h.id)){step(g);tick++}
return [i,tick]})`,r=>r.every(([,ticks])=>ticks<450))
test('named flag hold resets on loss',`return maps.map((m,i)=>[0,1].map(t=>{
 const rules=rules17(true,0,3);rules.zone=t?m.posts.length:0
 const g=game(i,1,rules),flag=zone42(g)
 g.score[1-t]=700;flag.v=t?-30:30
 for(let n=0;n<599;n++)finish17(g)
 if(g.win!==-1||g.hold[t]!==599)throw Error('early')
 flag.v=0;finish17(g);if(g.hold[t])throw Error('reset')
 flag.v=t?-30:30;for(let n=0;n<600;n++)finish17(g)
 return g.win
}))`,r=>r.every(pair=>pair.join()==='0,1'))
test('radar scan power, cost and recovery',`const g=game(0,1,rules17(true)),enemy=own(g,1,0)[0],p={scan43:true,x:enemy.x,y:enemy.y}
const see=()=>sight17(g,0).seen.has(enemy.id)
order(g,0,p);const initial=g.cash[0];add(g,0,5,180,330);add(g,0,35,190,350);const radar=g.units.at(-1)
const a=see();order(g,0,p);const b=see();order(g,0,p);const cash=g.cash[0]
radar.off=true;const c=see();radar.off=false;g.tick=80;const d=see()
g.tick=600;order(g,0,p);return [initial,a,b,cash,c,d,see(),g.cash[0]]`,r=>r.join()==='1000,false,true,900,false,false,true,800')
test('late cancellation and partial research refund',`let g=game();g.cash[0]=2000;let p;for(let x=50;x<300&&!p;x+=5)for(let y=120;y<560;y+=8)if(valid(g,0,{build:5,x,y})){p={build:5,x,y};break}
order(g,0,p);const site=g.units.at(-1),cancel={action:'cancelSite',site:site.id}
order(g,1,cancel);if(!g.units.includes(site))throw Error('enemy')
site.wait=0;order(g,0,cancel);if(!g.units.includes(site))throw Error('late')
site.wait=site.total;order(g,0,cancel);order(g,0,cancel);let x=g.cash[0]
order(g,0,{action:'research',index:0});let j=g.labs[0].job;j.left=j.total/2
let b={action:'cancelLab',index:0,level:j.level}
order(g,0,b);order(g,0,b);return [x,g.cash[0],g.labs[0].job]`,r=>r[0]===2000&&r[1]===1825&&r[2]===null)
