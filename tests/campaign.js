// End-to-end traversal in the live Vite build, using accelerated simulation
// and command input. Traffic/crowd are disabled to keep routes reproducible.
import {launch} from './chrome.js'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{hmr:false,port:5194,host:'127.0.0.1'}})
await server.listen()
const browser=await launch()
try{
const page=await browser.newPage({viewport:{width:960,height:540}})
page.on('pageerror',e=>console.error(e.stack))
page.on('console',msg=>{if(msg.type()==='log')console.log(msg.text())})
await page.addInitScript(()=>{let seed=247;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)})
await page.goto(server.resolvedUrls.local[0])
await page.waitForSelector('.start')
const result=await page.evaluate(async ({branch,sides})=>{
 const g=window.solaris
 const {route,road}=await import('/src/navigation.js')
 const {dist,turn,face,offset,axis}=await import('/src/physics.js')
 const dt=1/30
 g.settings.crowd=g.settings.traffic=0
 g.settings.volume=0
 g.ui.action('new')
 function step(keys=[],hits=[]){
  g.keys.down=new Set(keys)
  g.keys.hits=new Set(hits)
  g.stepGame(dt)
  if(g.ui.mode==='fail')throw Error(g.ui.result.message+' '+JSON.stringify(g.step))
 }
 const pos=p=>[p.x.toFixed(1),p.z.toFixed(1)].join()
 function walkTo(q,r=1.9){
  const path=route(g.pos,q).slice(1)
  let stuck=0
  for(let i=0;i<12000;i++){
   const p=g.pos
   if(dist(q,p)<r||g.ui.mode!=='play')return
   while(path.length>1&&(dist(p,path[0])<1.8))path.shift()
   let yaw=face(p,path[0])
   const hit=g.fleet.list.find(c=>dist(c,offset(p,yaw,1.6))<2.6&&dist(q,c)>.1)
   if(hit&&dist(q,p)>r+.2){
    const diff=turn(yaw,face(p,hit))
    if(Math.abs(diff)<1.2)yaw+=diff>0?-1.2:1.2
   }
   if(stuck>8)yaw+=1.25
   g.yaw=yaw
   step(['KeyW','ShiftLeft'],stuck>3?['Space']:[])
   stuck=dist(p,g.pos)<.05?stuck+1:0
  }
  throw Error('Walk stuck '+pos(g.pos)+' to '+pos(q))
 }
 function enter(){
  if(g.car)return
  const c=g.fleet.list.find(c=>c.own)
  walkTo(c,4)
  if(g.ui.mode!=='play')return
  step([],['KeyF'])
  if(!g.car)throw Error('Failed to enter')
 }
 function stop(){
  for(let j=0;j<90&&g.car.speed>.12;j++)step(['Space'])
 }
 function exit(){
  if(!g.car)return
  stop();step([],['KeyE'])
  if(g.car)throw Error('Failed to exit')
 }
 function travel(q,escape=false){
  enter()
  if(g.ui.mode!=='play')return
  const c=g.car,points=route(c,q).slice(1)
  let reverse=0
  for(let j=0;j<8000;j++){
   if(escape&&j%120===0)console.log('Wanted',g.level,'last',g.people.lost,pos(g.pos),'police',g.people.list.filter(a=>a.cop).map(pos).join('|'))
   if(!escape&&q.type&&g.step!==q)return
   if(!q.type&&!escape&&dist(c,q)<10)return
   if(escape&&(!g.level||dist(c,q)<10))return
   while(points.length>1&&(dist(c,points[0])<5.75))points.shift()
   let goal=points[0]
   const reach=dist(c,goal)
   let ahead=goal
   if(reach>30){
    if(Math.abs(goal.x-c.x)<18)ahead={x:goal.x,z:c.z+Math.sign(goal.z-c.z)*22}
    else if(Math.abs(goal.z-c.z)<18)ahead={z:goal.z,x:c.x+Math.sign(goal.x-c.x)*22}
   }
   const delta=turn(c.yaw,face(c,ahead))
   const target=(points.length===1&&q.type&&!q.maxSpeed?(escape?36:20):Math.min(escape?36:22,Math.sqrt(reach*15)))*Math.max(.26,1-Math.abs(delta)*.65)
   const out=(q.maxSpeed&&dist(c,q)<9)?['Space']:c.speed>target+1?['Space']:c.speed<target?['KeyW']:[]
   if(Math.abs(delta)>.1)out.push(delta>0?'KeyD':'KeyA')
   if(j>90&&c.speed<.8&&out[0]==='KeyW'&&!reverse)reverse=30
   if(reverse>0){reverse--;step(['KeyS',delta>0?'KeyA':'KeyD'])}
   else step(out)
   if(c.wait>.52)console.log('Impact at',pos(c),'route',pos(goal),'speed',c.speed.toFixed(2),'hp',c.hp.toFixed(1))
   if(c.hp<55&&g.data.repair&&g.ui.mode==='play'){g.ui.show('inventory');g.ui.action('repair');g.ui.show('play')}
   if(!c.hp)throw Error('Car disabled '+pos(c)+' to '+pos(q))
  }
  throw Error('Drive stuck '+pos(c)+' to '+pos(q)+' intermediate '+pos(points[0]))
 }
 function fight(s){
  exit()
  const approach=road(s)
  for(let i=0;i<1200&&g.step===s;i++){
   const a=g.target,p=g.pos
   g.yaw=face(p,a)
   const keys=['Mouse2'],hits=g.data.gun===1?[]:['Digit2']
   if(dist(p,a)>20||isFinite(g.sim.wall(p,a))){
     const path=route(p,approach)
     let t=path.slice(1).reverse().find(t=>!isFinite(g.sim.wall(p,t))&&dist(p,t)>1)
     g.yaw=face(p,t||a)
     keys.splice(0,1,'KeyW','ShiftLeft')
   }else keys.push('Mouse0')
   step(keys,hits)
  }
 }
 const outcomes=[]
 const {fresh}=await import('/src/session.js')
 const {missions}=await import('/src/story.js')
 for(const id of sides?Array.from({length:20},(_,i)=>i+16):[0]){
  if(sides){
   // Each secondary contract is tested in isolation, with a parked car
   // within reach of the starting point. No further position changes.
   const d=fresh(),start=missions[id].steps[0],point=road(start)
   d.story=16;d.player={x:point.x+3,z:point.z}
   Object.assign(d.garage[0],point,{yaw:id===33?Math.PI:0})
   g.load(d);g.begin(id)
  }
  try{
  for(let n=0;n<150;n++){
  if(g.ui.mode==='complete'){
   console.log('Done',g.ui.result.id,g.data.cash,Math.round(g.time)+'s')
   if(sides){outcomes.push(id);break}
   g.ui.action('next')
  }
  if(g.ui.mode==='intro')g.ui.show('play')
  if(!sides&&g.data.story===16)break
  const s=g.step
  console.log('Step',g.data.job.id,g.data.job.index,s.type,pos(s),'from',pos(g.pos),'HP',Math.round(g.data.hp))
  if(g.data.hp<62&&g.data.med){g.ui.show('inventory');g.ui.action('med');g.ui.show('play')}
  if(s.type==='drive')travel(s)
  else if(s.type==='escape'){
   for(let i=0;i<8&&g.level;i++){
    const p=g.pos,q={x:axis(p.x),z:axis(p.z)}
    if(i%2===0)q.z=q.z>0?-350:350
    else q.x=q.x>0?-350:350
    travel(q,true)
   }
  }
  else if(s.type==='fight'){if(id===30)walkTo(road(s),17);fight(s)}
  else{
   if(g.car&&dist(g.pos,s)>380)travel(road(s))
   exit();walkTo(s,Math.min(3.45,s.radius-.05))
   if(g.step===s)step([],['KeyE'])
   if(g.ui.mode==='choice'){g.ui.action('decide/'+branch);step()}
  }
  if(g.step===s)throw Error('No progress '+s.text+' at '+pos(g.pos)+' target '+pos(g.target)+' car '+pos(g.fleet.list[0])+' kills '+g.data.kills+' ammo '+g.data.ammo)
  if(g.step)g.world.update(g.pos.x,g.pos.z,g.time,0,.6)
 }
  }catch(error){
   if(!sides)throw error
   console.log('FAIL',id,error.message)
  }
 }
 return {outcomes,story:g.data.story,cash:g.data.cash,choices:g.data.choices,time:g.time}
},{branch:Number(process.argv.includes('--alternate')||process.env.BRANCH||0),sides:!!process.env.SIDES||process.argv.includes('--sides')})
assert.equal(result.story,16)
console.log(result)
if(process.env.SIDES||process.argv.includes('--sides'))assert.equal(result.outcomes.length,20)
}finally{await browser.close();await server.close()}
