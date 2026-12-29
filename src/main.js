import * as T from 'three'
import {createWorld} from './world.js'
import {human} from './models.js'
import {initPhysics,Physics,dist,offset,clamp} from './physics.js'
import {Fleet} from './fleet.js'
import {People} from './people.js'
import {Combat} from './combat.js'
import {Sky} from './sky.js'
import {movement,pose,camera} from './motion.js'
import {Session,readSave,defaults,fresh} from './session.js'
import {Input} from './input.js'
import {UI} from './ui.js'
import {Sound} from './sound.js'
import {secrets,venues} from './economy.js'
import './style.css'

class Game extends Session{
 constructor(){
  super()
  this.settings={...defaults,...readSave('.prefs')}
  this.scene=new T.Scene()
  this.camera=new T.PerspectiveCamera(55,innerWidth/innerHeight,.045,1000)
  this.renderer=new T.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true,powerPreference:'high-performance'})
  this.renderer.shadowMap.type=T.PCFSoftShadowMap
  this.sky=new Sky(this.scene,this.renderer)
  this.world=createWorld(this.scene)
  this.sim=new Physics(this.world.boxes,this.world.fixtures)
  this.body=this.sim.body({x:369,z:60})
  this.hero=human('hero',0xed543c)
  this.scene.add(this.hero)
  this.fleet=new Fleet(this)
  this.people=new People(this)
  this.combat=new Combat(this)
  this.audio=new Sound()
  this.keys=new Input(this,this.renderer.domElement)
  this.quality=this.settings.quality||1
  this.time=this.autosave=this.stride=this.speed=this.shake=this.hurt=this.invulnerable=this.night=this.pan=0
  this.weather=145
  this.load(fresh())
  this.fleet.after(0)
  this.makeProps()
  this.ui=new UI(this)
  this.resize()
  window.addEventListener('resize',()=>this.resize())
  window.addEventListener('pagehide',()=>{if(this.ui.mode==='play'||this.ui.mode==='pause')this.save()})
  this.ui.show('title')
 }
 resize(){
  this.camera.aspect=innerWidth/innerHeight
  this.camera.updateProjectionMatrix()
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5)*this.quality)
  this.renderer.setSize(innerWidth,innerHeight,false)
 }
 makeProps(){
  this.ring=new T.Mesh(new T.RingGeometry(.89,1,64),new T.MeshBasicMaterial({color:0xffcf51,side:T.DoubleSide,transparent:true,opacity:.85}))
  this.ring.rotation.x=-Math.PI/2;this.scene.add(this.ring)
  this.props=[...venues,...secrets,{}].map((v,i)=>{
   let shop=i<venues.length
   const m=new T.Mesh(shop?new T.OctahedronGeometry(.21):new T.BoxGeometry(.72,.46,.55),
    new T.MeshStandardMaterial({color:shop?0x4ef4db:0xffaf35,emissive:shop?0x16aa89:0x8c4907}))
   this.scene.add(m);return m
  })
 }
 renderProps(){
  const s=this.step,p=this.pos
  this.ring.visible=this.ui.mode==='play'&&!!s&&!['escape','fight'].includes(s.type)
  if(this.ring.visible){
   this.ring.position.set(s.x,.085,s.z);this.ring.scale.setScalar(Math.min(s.radius*.75,4.6))
  }
  this.props.forEach((m,i)=>{
   let shop=i<venues.length,j=i-venues.length
   const v=shop?venues[i]:secrets[j]||this.event
   m.visible=!!v&&dist(v,p)<58&&!this.ui.front&&(shop||!this.data.found.includes(j))
   if(m.visible){m.position.set(v.x,shop?1.55+.1*Math.cos(this.time*2):.3,v.z);m.rotation.y=this.time}
  })
 }
 stepGame(dt){
  const k=this.keys
  this.time+=dt;this.invulnerable-=dt;this.hurt-=dt;this.shake=Math.max(0,this.shake-dt*.8)
  this.data.hour=(this.data.hour+dt/55)%24
  if((this.weather-=dt)<0){this.data.rain=!this.data.rain;this.weather=(this.data.rain?42:110)+Math.random()*72}
  if(k.tap('KeyE'))this.interaction()?.action()
  else if(k.tap('KeyF')&&!this.car){
   const c=this.fleet.near(this.pos)
   if(c)this.fleet.enter(c)
   else this.ui.toast('Aproxime-se da porta de um veículo')
  }
  if(this.ui.mode!=='play')return
  movement(this,dt)
  this.fleet.before(dt)
  this.sim.step(dt)
  this.fleet.after(dt)
  this.combat.update(dt)
  pose(this)
  this.people.update(dt)
  this.progress(dt)
  if((this.autosave+=dt)>20&&this.ui.mode==='play'){this.save();this.autosave=0}
  k.hits.clear()
 }
 sceneCamera(dt){
  const cam=this.camera
  if(this.ui.front){
   cam.fov=51
   cam.position.set(367.82,1.45,64.02+Math.max(0,1.74-innerWidth/innerHeight)*3.7)
   cam.rotation.set(-.024,.064,0,'YXZ')
   cam.setViewOffset(innerWidth,innerHeight,-innerWidth*.138,0,innerWidth,innerHeight)
  }else if(this.ui.mode==='intro'){
   cam.clearViewOffset()
   const scene=this.step||this.pos
   const a=this.ui.line?-.35:.52
   const q=offset(scene,a,-10+Math.min(3,(performance.now()-this.ui.opened)/1700))
   const focus=new T.Vector3(scene.x,1.4,scene.z)
   const pt=new T.Vector3(q.x,4.5,q.z)
   cam.position.copy(focus).lerp(pt,clamp((this.sim.wall(focus,pt)-.3)/focus.distanceTo(pt),.12,1))
   cam.lookAt(focus);cam.fov=44
  }else{
   if(cam.view?.enabled)cam.clearViewOffset()
   camera(this,dt)
  }
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 frame(dt){
  const active=this.ui.mode==='play'
  if(active){
   const steps=Math.max(1,Math.ceil(dt*60))
   for(let i=0;i<steps&&this.ui.mode==='play';i++)this.stepGame(dt/steps)
  }else if(this.ui.front)this.hero.userData.animate(performance.now()/1000)
  this.sceneCamera(dt)
  const p=this.pos
  this.night=this.sky.update(this.camera,p,this.data.hour,this.data.rain,performance.now()/1000,dt,this.quality)
  this.world.update(p.x,p.z,performance.now()/1000,this.night,this.quality)
  this.renderProps()
  this.audio.update(this,dt)
  this.renderer.render(this.scene,this.camera)
  this.ui.update()
 }
}
async function boot(){
 await initPhysics()
 const game=new Game()
 if(import.meta.env.DEV)window.solaris=game
 let prev=performance.now(),frames=0,baseline=prev,acc=0
 function animate(now){
  let dt=clamp((now-prev)/1000,.001,.1);prev=now
  if(game.ui.mode==='play'){
   acc+=dt;frames++
   if(acc>2.5){
    game.fps=frames/acc
    const q=game.quality
    if(!game.settings.quality)game.quality=clamp(q+(game.fps<29?-.15:game.fps>52?.08:0),.46,1)
    if(q!==game.quality)game.resize()
    acc=frames=0
   }
  }
  game.frame(dt)
  requestAnimationFrame(animate)
 }
 animate(baseline)
 document.querySelector('#boot').remove()
}
boot().catch(error=>{
 console.error(error)
 document.querySelector('#boot small').textContent='Não foi possível iniciar. Verifique o WebGL 2. '+error.message
})
