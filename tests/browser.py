"""Run Python 3.10+ and Chrome or Chromium. Set CHROME if detection fails."""
import os
import pathlib
import shutil
import subprocess
import tempfile
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

GAME = (pathlib.Path(__file__).resolve().parents[1] / "index.html").read_text("utf-8-sig")
MARK = "if(lobby){ /* Wait"
assert GAME.count(MARK) == 1
CHROME = os.getenv("CHROME") or next((path for path in (
    shutil.which("chromium"), shutil.which("google-chrome"), shutil.which("chrome"),
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
) if path and pathlib.Path(path).is_file()), None)
if not CHROME:
    raise SystemExit("Set CHROME to the browser executable.")

# Each check runs inside the real game page before the live clock starts.
CASES = [
    ("preset", "?test=0", r"""try{
 if(!params.has('map')){
 $('random41').click();if(!chosen)throw Error('random')
 $('choices').children[6].click();$('levels').children[2].click()
 for(const [name,v] of [['style40',4],['cap29',60],['side18',2],['mins17',15]]){$(name).value=v;$(name).onchange()}
 $('share41').click();const url=$('url41').value
 if(!url.includes('style=4')||url.includes('play=')||url.includes('#'))throw Error('share')
 $('slots41').children[0].children[1].click();$('random41').click()
 if(!$('url41').hidden)throw Error('stale')
 $('slots41').children[0].children[0].click()
 }else{
 if(!lobby||chosen!==6||level!==2||settings17.sides[0]!==2||settings17.minutes!==15||settings17.cap!==60||$('style40').value!=='4')throw Error('restore')
 report('/done',{method:'POST',body:'preset OK'})
 }
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,260)})}"""),
    ("planning", "?test=1&solo=1&play=1", r"""try{
 live=true;render();$('pause').click()
 const original=JSON.stringify(g)
 let p
 for(let x=60;x<300&&!p;x+=5)for(let y=100;y<530;y+=5)if(valid(g,0,{x,y,build:5})){p={x,y,build:5};break}
 plan37(p);render()
 if(!paused||g.tick||!own(g,0,5).length||g.cash[0]>=1000||$('undo37').disabled)throw Error('plan')
 tabs21[2].click();commands15[1].click();render()
 if(g.corps[0][1].mode!==1||history37.length!==2)throw Error('branch')
 $('undo37').click();$('undo37').click()
 if(JSON.stringify(g)!==original)throw Error('undo')
 for(let i=0;i<14;i++)plan37({mode:1+i%2})
 if(history37.length!==12)throw Error('bound')
 $('pause').click();commands15[2].click()
 if(history37.length||paused||q.length!==1)throw Error('resume')
 report('/done',{method:'POST',body:'planning and undo OK'})
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,275)})}"""),
    ("placement", "?test=2&solo=1&play=1", r"""try{
live=true;placing=5;const r=cv.getBoundingClientRect()
function click27(p,shiftKey){start=end=cursor=p;paintOverlay();cv.onpointerup({button:0,shiftKey,clientX:r.left+p.x*r.width/1020,clientY:r.top+p.y*r.height/680})}
function site27(){for(let x=60;x<375;x+=8)for(let y=80;y<590;y+=8)if(canPlace({x,y}))return {x,y};throw Error('site')}
let a=site27();click27(a,true)
if(!placing||q.length!==1||canPlace(a))throw Error('repeat')
click27(site27(),false)
if(placing||q.length!==2)throw Error('release')
while(q.length)apply(0,q.shift())
if(own(g,0,5).length<2)throw Error('orders')
report('/done',{method:'POST',body:'shift and collision OK'})
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,300)})}"""),
    ("power", "?test=3&solo=1&play=1", r"""try{
live=true;g=game();add(g,0,5,125,320)
for(let i=0;i<3;i++)add(g,0,7,140+i*60,420)
add(g,1,6,815,420)
let last=g.units.at(-2);last.wait=30
$('grid28').open=true;render()
if(!$('headline28').textContent.includes('完工後缺 2'))throw Error('forecast')
last.wait=0;render()
const rows=$('loads28')
if(rows.children.length!==3||!rows.children[2].textContent.includes('缺'))throw Error('rows')
rows.children[2].children[2].click();apply(0,q.shift());render()
if(!power(g,0).live.has(last.id))throw Error('boost')
rows.children[0].children[0].click()
if(sel[0]!==last.id)throw Error('select')
rows.children[0].children[1].click();apply(0,q.shift());render()
if(!last.off||!power(g,0).ok)throw Error('off')
report('/done',{method:'POST',body:'grid OK'})
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,300)})}"""),
    ("quotas", "?test=4&solo=1&play=1", r"""try{
 live=true;render()
 if(!params.has('resume')){
 $('quota34').open=true;let el=$('sea34');el.value=8;el.onchange();apply(0,q.shift());render()
 if(!$('limits34').textContent.includes('海8'))throw Error('apply')
 saveGame19('manual');location.href='?test=again&play=1&solo=1&resume=manual'
 }else{
 if(g.quotas[0][2]!==8||$('sea34').value!=='8')throw Error('restore')
 report('/done',{method:'POST',body:'quota UI and save OK'})
 }
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,300)})}"""),
    ("mining", "?test=5&solo=1&play=1", r"""try{
 live=true;g=game();add(g,0,5,100,200);add(g,0,8,90,310);const refinery=g.units.at(-1)
 add(g,0,4,104,306);const truck=g.units.at(-1);truck.cargo=65;render()
 mousePoint={x:104,y:306,clientX:200,clientY:240};paintOverlay()
 if(!fieldNote.textContent.includes('精煉廠 #'))throw Error('refinery '+fieldNote.textContent)
 refinery.off=true;paintOverlay()
 if(!fieldNote.textContent.includes('指揮部 #'))throw Error('HQ')
 truck.cargo=0;truck.mine=0;mousePoint={...g.ore[0],clientX:240,clientY:200};paintOverlay()
 if(!fieldNote.textContent.includes('派車 1'))throw Error('ore '+fieldNote.textContent)
 if(freight38({...truck,t:1}))throw Error('enemy')
 report('/done',{method:'POST',body:'ore overlay OK'})
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,280)})}"""),
    ("tracking", "?test=6&solo=1&play=1", r"""try{
 live=true;g=game(0,1,rules17(true));let tank=own(g,1,1)[0]
 tank.x=310;tank.y=310;render()
 const r=cv.getBoundingClientRect()
 start=end=tank;cv.onpointerup({button:0,pointerType:'touch',clientX:r.left+tank.x*r.width/1020,clientY:r.top+tank.y*r.height/680})
 if($('card39').hidden||!$('body39').textContent.includes('敵方'))throw Error('tap')
 tank.hp=58;render()
 if(!$('body39').textContent.includes('58 /'))throw Error('follow')
 tank.x=835;render()
 if(!$('card39').hidden||follow39)throw Error('fog')
 sel=[own(g,0,0)[0].id];render();$('pin39').click();paintOverlay()
 if($('card39').hidden)throw Error('pin')
 $('close39').click();paintOverlay()
 if(!$('card39').hidden)throw Error('close')
 report('/done',{method:'POST',body:'tracking OK'})
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,250)})}"""),
    ("campaign", "?test=7", r"""try{
if(lobby){$('story20').click();$('stages20').children[5].click();$('deploy20').click()}
else if(params.has('resume')){
 if(!paused||g.mission.count!==170||g.rules.cap!==45)throw Error('resume')
 g.mission.count=449;g.flags[3].v=30;step(g);render()
 if(g.win!==0||$('next20').textContent!=='下一關')throw Error('six')
 $('next20').click()
}else if(g.map===5){
 g.tick=205;g.mission.count=170;saveGame19('manual');location.href='?test=again&play=1&solo=1&resume=stage5.manual&map=5'
}else{
 if(g.map!==6||g.rules.cap!==60)throw Error('seven')
 g.mission.count=1199;g.flags[2].v=30;step(g);render()
 if(g.win!==0||$('next20').textContent!=='戰役手冊'||!records20()[6])throw Error('final')
 report('/done',{method:'POST',body:'bonus campaign OK'})
}
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,280)})}"""),
    ("archive", "?test=8&solo=1&play=1", r"""try{
 if(!lobby){
 live=true
 for(let i=0;i<11;i++){g=game(i%7);sample24(g);g.tick=100+i;g.win=i%2;sample24(g);archive32()}
 g=setup20(6);g.mission.count=1199;g.flags[2].v=30;step(g);render();render()
 const rows=history32()
 if(rows.length!==10||rows[1].tick!==110||rows[9].tick!==102)throw Error('limit')
 location.href='?test=again&'
 }else{
 if($('list32').children.length!==10)throw Error('list')
 $('list32').children[0].click()
 if(!$('debrief').open||!$('results').textContent.includes('白帆封鎖')||!$('again').hidden)throw Error('dialog')
 $('review').click();$('list32').children[1].click()
 if($('lines24').querySelectorAll('polyline').length!==2||!$('results').textContent.includes('0:11'))throw Error('chart')
 report('/done',{method:'POST',body:'archive OK'})
 }
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,260)})}"""),
    ("charts", "?test=9&solo=1&play=1&stage=1", r"""try{
live=true;g=setup20(1)
for(let i=0;i<301;i++)step(g)
if(client17(g).history24.length)throw Error('fog')
g.tick=3599;step(g);render()
if($('plot24').hidden||$('lines24').querySelectorAll('polyline').length!==2)throw Error('graph')
$('metrics24').children[2].click();$('cursor24').value=0;$('cursor24').oninput()
if(!$('legend24').textContent.includes('0:00'))throw Error('slider')
report('/done',{method:'POST',body:'fog and graph OK'})
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,300)})}"""),
    ("zone", "?test=10", r"""try{
 if(lobby){
 $('choices').children[5].click();$('goal17').value=3;$('goal17').onchange()
 if($('zoneRow42').hidden)throw Error('selector')
 $('zone42').value=4;$('zone42').onchange();$('launch').click()
 }else{
 live=true;render()
 if(!zone42(g)?.sea||!$('intel17').textContent.includes('E 海點')||!$('link').value.includes('zone=4'))throw Error('zone')
 zone42(g).v=30;g.hold[0]=599;step(g);render()
 if(g.win!==0||!g.result.includes('E 海點'))throw Error('result')
 report('/done',{method:'POST',body:'zone OK'})
 }
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,300)})}"""),
    ("radar", "?test=11&play=1&solo=1", r"""try{
 live=true;g=game(0,1,rules17(true))
 add(g,0,5,180,330);add(g,0,35,190,350)
 render();$('scan43').click();if(firing18!=='scan')throw Error('aim')
 const r=mini17.getBoundingClientRect()
 mini17.onclick({clientX:r.left+r.width*836/1020,clientY:r.top+r.height*310/680})
 apply(0,q.shift());render()
 if(!vision17.seen.has(own(g,1,0)[0].id)||!$('scan43').disabled||g.cash[0]!==900||client17(g).scans[0].end)throw Error('sweep')
 g.tick=80;render();if(vision17.seen.has(own(g,1,0)[0].id))throw Error('end')
 report('/done',{method:'POST',body:'sweep OK'})
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,280)})}"""),
    ("refund", "?test=12&play=1&solo=1", r"""try{
 live=true;render();$('pause').click()
 let p;for(let x=50;x<290&&!p;x+=6)for(let y=120;y<540;y+=6)if(valid(g,0,{build:5,x,y})){p={build:5,x,y};break}
 plan37(p);sel=[g.units.at(-1).id];render()
 $('sell').click();$('sell').click()
 if(g.cash[0]!==1000||own(g,0,5).length)throw Error('construction')
 projectButtons[0].click();render()
 $('cancel44').click();$('cancel44').click()
 if(g.cash[0]!==1000||g.labs[0].job)throw Error('lab')
 $('undo37').click();if(!g.labs[0].job)throw Error('undo')
 report('/done',{method:'POST',body:'refund OK'})
}catch(e){report('/done',{method:'POST',body:e.stack.slice(0,280)})}"""),
]
HOOK = """
let sentTest=false
async function report(path,options){
 if(sentTest)return
 sentTest=true
 const r=await fetch(path,options)
 const url=await r.text()
 if(url){localStorage.clear();location.replace(url)}
}
"""
ERRORS = """<script>window.onerror=(m,u,l)=>fetch('/done',{method:'POST',body:m+' '+l})</script>"""


class Handler(BaseHTTPRequestHandler):
    def setup(self):
        # Chrome may open a spare socket without sending a request.
        super().setup()
        self.connection.settimeout(1.5)

    def log_message(self, *_):
        pass

    def reply(self, body):
        data = body.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if not self.path.startswith("/?"):
            return self.reply("")
        js = HOOK + "\n;(()=>{\n" + CASES[self.server.index][2] + "\n})()\n"
        self.reply(GAME.replace("<script>", ERRORS + "<script>", 1).replace(MARK, js + MARK))

    def do_POST(self):
        if self.path != "/done":
            return self.send_error(404)
        result = self.rfile.read(min(1024, int(self.headers["Content-Length"]))).decode()
        if not result.endswith(" OK"):
            self.server.error = result
            return self.reply("")
        print("PASS", CASES[self.server.index][0], flush=True)
        self.server.index += 1
        self.reply(CASES[self.server.index][1] if self.server.index < len(CASES) else "")


with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder, HTTPServer(("127.0.0.1", 0), Handler) as server:
    server.index, server.error, server.timeout = 0, None, 1
    url = f"http://127.0.0.1:{server.server_port}/" + CASES[0][1]
    process = subprocess.Popen([CHROME, "--headless=new", "--no-first-run",
                                "--disable-background-networking", "--window-size=1280,800",
                                "--user-data-dir=" + folder, url], stderr=subprocess.DEVNULL)
    try:
        deadline = time.monotonic() + 60
        while not server.error and server.index < len(CASES) and time.monotonic() < deadline:
            server.handle_request()
        if server.index < len(CASES):
            raise SystemExit(CASES[server.index][0] + ": " + (server.error or "timeout"))
    finally:
        process.terminate()
        process.wait(timeout=10)
