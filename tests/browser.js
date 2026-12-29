import {launch} from './chrome.js'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{hmr:false,port:5193,host:'127.0.0.1'}})
await server.listen()
const browser=await launch()
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0])
 const click=a=>page.locator('[data-action="'+a+'"]').click()
 const key=k=>page.keyboard.press(k)
 const mode=m=>page.waitForFunction(m=>window.solaris?.ui.mode===m,m)
 await mode('title')
 await click('controls');await click('back')
 await click('settings')
 await page.selectOption('select','0.72')
 await page.selectOption('select','0')
 await click('back')
 await click('new')
 await mode('intro');await key('Enter');await key('Enter')
 await mode('play')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.solaris.player.z<55.7)
 await page.keyboard.up('w')
 await key('f')
 await page.waitForFunction(()=>window.solaris.car?.own)
 await key('c');await page.waitForFunction(()=>window.solaris.cam===1)
 await key('c');await page.waitForFunction(()=>window.solaris.cam===2)
 await key('t');await page.waitForFunction(()=>window.solaris.data.radio===2)
 await page.keyboard.down('w')
 await page.waitForFunction(()=>window.solaris.car?.speed>6)
 await page.keyboard.up('w');await page.keyboard.down('Space')
 await page.waitForFunction(()=>window.solaris.car?.speed<.4)
 await page.keyboard.up('Space')
 await key('e');await page.waitForFunction(()=>!window.solaris.car)
 await key('m');await mode('map');await click('gps/1')
 await key('m');await mode('play')
 await key('Tab');await mode('inventory');await click('gun/1');await key('Tab')
 await mode('play')
 await key('j');await mode('jobs');await click('job/17');await mode('intro')
 await key('Enter');await key('Enter')
 await mode('play');await key('j');await click('main');await mode('play')
 await key('Escape');await mode('pause');await click('save')
 const sample=await page.evaluate(()=>{
  const g=window.solaris
  const ctx=g.renderer.getContext()
  return {gpu:ctx.getParameter(ctx.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),car:g.fleet.list[0].z,cars:g.fleet.list.length,
   walkers:g.people.list.length,drivers:g.fleet.list.filter(c=>c.mode==='flow'&&c.speed>0).length,gun:g.data.gun,job:g.data.job.id}
 })
 console.log('Controls, traffic and jobs',sample)
 assert(sample.cars>4&&sample.walkers>3&&sample.drivers>0&&sample.gun===1&&sample.job===0&&sample.car<53)
 await page.reload();await click('continue');await mode('play')
 await page.waitForTimeout(1800)
 const performance=await page.evaluate(async()=>{
  const g=window.solaris,t=window.performance.now()
  const start=g.renderer.info.render.frame
  await new Promise(resolve=>setTimeout(resolve,4000))
  return {fps:1000*(g.renderer.info.render.frame-start)/(window.performance.now()-t),resolution:g.quality,calls:g.renderer.info.render.calls}
 })
 console.log('Four seconds after reload',performance)
 await key('Escape');await mode('pause')
 const checks=await page.evaluate(async()=>{
  const g=window.solaris
  const {venues,wares,secrets}=await import('/src/economy.js')
  const {fresh}=await import('/src/session.js')
  const yes=(ok,what)=>{if(!ok)throw Error(what)}
  yes(g.data.gun===1&&g.data.job.id===0,'save')
  const d=fresh();d.cash=50000
  g.load(d);g.begin(0)
  for(const v of venues){
   g.place(v);g.sim.step(1/60);g.interaction().action()
   yes(g.ui.mode==='shop','enter '+v.name)
   const buy=regex=>{
    const i=wares(g,v).findIndex(([name])=>regex.test(name))
    yes(i>=0,'Missing product '+regex);g.ui.action('buy/'+i)
   }
   switch(v.type){
    case 'fashion':buy(/Comprar/);yes(d.dress!==0,'clothes');break
    case 'property':buy(/Apartamento/);yes(d.home,'property');break
    case 'garage':buy(/Retirar Aris/);buy(/Tangerina|Pérola/);buy(/Comprar/);break
    case 'restaurant':d.hp=24;buy(/Menu/);yes(d.hp===100,'meal');break
    case 'station':buy(/reparo/);break
    case 'clinic':buy(/médico/);break
    case 'guns':buy(/Raio/);yes(d.gun===2,'weapon')
   }
  }
  yes(g.fleet.list.length===3,'purchases')
  g.place(secrets[0]);g.interaction().action();yes(d.found.length===1,'cash')
  g.place({x:0,z:0});g.sim.step(.016);g.ui.show('play')
  for(let l=1;l<=6;l++){
   g.people.clearPolice();g.crime(l)
   for(let j=0;j<20;j++){
    g.people.reinforce=0;g.people.police(.016)
    if(g.people.list.some(a=>a.cop))break
   }
   yes(g.level===l,'level '+l)
   yes(g.people.list.some(a=>a.cop),'police')
   if(l>=2)yes(g.fleet.list.some(c=>c.mode==='cop'),'chase')
   if(l>=3)yes(g.fleet.list.some(c=>c.mode==='block'),'block')
   if(l>=5)yes(g.people.list.some(a=>a.role==='agent'),'special')
   for(const c of [...g.fleet.list])if(!c.own)g.fleet.remove(c)
  }
  g.people.clearPolice();g.crime(1)
  g.people.spawn('police',g.pos,'search')
  for(let i=0;i<200&&g.ui.mode==='play';i++)g.stepGame(1/60)
  yes(g.ui.mode==='fail'&&g.arrest,'arrest')
  g.recover();yes(g.ui.mode==='intro'&&d.hp===100,'respawn')
  return {cash:d.cash,vehicles:d.garage.length,police:6,shops:venues.length}
 })
 console.log('Stores and police',checks)
 assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
