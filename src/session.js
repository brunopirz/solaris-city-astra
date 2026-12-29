import {starter,snapshot} from './fleet.js'
import {missions,current,start,tick} from './story.js'
import {dist,offset,face,clamp} from './physics.js'
import {roadSpawn} from './navigation.js'
import {venues,secrets,wardrobe} from './economy.js'
import {chats} from './people.js'

const key='solaris.mare.1'
export function readSave(suffix=''){
 try{return JSON.parse(localStorage.getItem(key+suffix))}catch{return null}
}
export const defaults={quality:0,traffic:21,crowd:26,sensitivity:1,volume:55,music:55}
export const fresh=()=>({
 cash:650,hp:100,ammo:96,mag:[0,12,30],owned:[0,1],gun:0,home:false,rent:0,dress:0,clothes:[0],med:2,repair:2,
 hour:17.25,rain:false,radio:1,story:0,done:[],choices:{},found:[],kills:0,
 player:{x:369,z:60},yaw:0,garage:[starter],level:0,driving:-1,job:null
})
export class Session{
 get pos(){return this.car||this.player}
 get step(){return this.data.job?current(this.data.job):null}
 get target(){
  const s=this.step
  if(this.waypoint)return this.waypoint
  if(!s||s.type==='escape')return null
  if(s.type==='fight'){
   const enemies=this.people.list.filter(a=>a.enemy&&a.hp>0)
   return enemies.sort((a,b)=>dist(a,this.pos)-dist(b,this.pos))[0]||s
  }
  return s
 }
 place(q){
  this.player={x:q.x,z:q.z}
  this.body.setEnabled(true);this.body.setTranslation({...this.player,y:.84},true)
  this.body.setLinvel({x:0,y:0,z:0},true)
  this.height=this.vy=0
 }
 save(settingsOnly=false){
  try{
   localStorage.setItem(key+'.prefs',JSON.stringify(this.settings))
   if(!settingsOnly){
    const d=this.data,cars=this.fleet.list.filter(c=>c.own||c===this.car)
    d.level=this.level;d.player=this.player;d.yaw=this.yaw;d.garage=cars.map(snapshot);d.driving=cars.indexOf(this.car)
    localStorage.setItem(key,JSON.stringify(d))
   }
   return true
  }catch{this.ui.toast('O navegador bloqueou o armazenamento local.');return false}
 }
 load(d){
  this.people.clearPolice()
  this.people.clearStep()
  for(const a of [...this.people.list])this.people.remove(a)
  for(const c of [...this.fleet.list])this.fleet.remove(c)
  this.car=null;this.data=d;this.cam=0;this.waypoint=null;this.stamina=100
  this.place(d.player);this.yaw=d.yaw;this.pitch=.14;this.walkYaw=d.yaw
  this.hero.userData.ride(false);this.hero.visible=true;this.hero.userData.dress(wardrobe[d.dress][1])
  this.hero.position.set(d.player.x,.05,d.player.z)
  const cars=d.garage.map(c=>this.fleet.add(c))
  if(cars[d.driving])this.fleet.enter(cars[d.driving],true)
  this.level=d.level;this.sim.step(1/60)
  this.people.step(this.step)
  this.level=d.level
  for(const a of this.people.list.filter(a=>a.enemy).slice(0,d.kills))this.people.remove(a)
  this.arrest=false;this.choice=null;this.event=null;this.eventTime=65
  this.combat.reload=this.combat.next=0
 }
 begin(id){
  const d=this.data
  if(id>=16&&d.job?.id<16){d.paused=d.job}
  d.job=start(id,d.choices);d.kills=0;this.waypoint=null
  this.people.step(this.step)
  this.ui.line=0;this.ui.show('intro')
  this.save()
 }
 resumeMain(){
  const d=this.data
  if(d.paused){
   d.job=d.paused;d.paused=null;d.kills=0
   this.people.step(this.step);this.save();this.ui.play()
  }else if(d.story<16)this.begin(d.story)
  else{d.job=null;this.people.clearStep();this.save();this.ui.play()}
 }
 crime(n,absolute=false){
  this.level=clamp(absolute?Math.max(this.level,n):this.level+n,0,6)
  this.people.lost=0;this.people.last={x:this.pos.x,z:this.pos.z}
 }
 damage(amount){
  if(this.invulnerable>0)return
  if(this.car?.hp>0){this.car.hp=Math.max(0,this.car.hp-amount*.45);amount*=.38}
  this.data.hp=Math.max(0,this.data.hp-amount)
  this.hurt=.5;this.shake=.1;this.invulnerable=.35
 }
 interaction(){
  const g=this,s=g.step,p=g.pos
  if(g.car)return {label:'Sair do veículo',action:()=>g.fleet.exit()}
  if(s&&dist(p,s)<=s.radius&&['talk','use','choice'].includes(s.type))
   return {label:s.type==='choice'?'Decidir':s.type==='talk'?'Conversar':'Interagir',action:()=>{if(s.type==='choice')g.ui.show('choice');else g.use=true}}
  const v=venues.find(v=>dist(v,p)<4)
  if(v)return {label:v.name+' • '+v.desc,action:()=>{g.ui.venue=v;g.ui.show('shop')}}
  const secret=secrets.findIndex((pt,i)=>!g.data.found.includes(i)&&dist(pt,p)<4)
  if(secret>=0)return {label:'Abrir caixa escondida',action:()=>{g.data.found.push(secret);g.data.cash+=525;g.ui.toast('Reserva encontrada   + $525');g.audio.fx('win');g.save()}}
  if(g.event&&dist(g.event,p)<4)return {label:'Devolver carteira perdida',action:()=>{g.event=null;g.data.cash+=125;g.ui.toast('Gratificação   + $125');g.save()}}
  const npc=g.people.list.find(a=>!a.enemy&&!a.cop&&a.hp>0&&dist(a,p)<2.4&&a.state!=='contact')
  if(npc)return {label:'Conversar',action:()=>{npc.yaw=face(npc,p);npc.state='chat';npc.timer=3;g.audio.fx('talk');g.ui.toast(chats[npc.role])}}
  const c=g.fleet.near(p)
  if(c)return {label:'Entrar no veículo',action:()=>g.fleet.enter(c)}
 }
 progress(dt){
  const d=this.data,p=this.pos
  if(this.waypoint&&dist(this.waypoint,p)<5)this.waypoint=null
  if((this.eventTime-=dt)<=0){
   this.eventTime=70+Math.random()*65
   this.event=this.event?null:roadSpawn(p,17,40)
   if(this.event){this.event.x+=1;this.ui.toast('Uma carteira caiu perto daqui • procure o ? no mapa')}
  }
  const result=d.job&&tick(d.job,{dt,x:p.x,z:p.z,driving:!!this.car,speed:this.car?.speed||0,interact:this.use,
    wanted:this.level,hp:d.hp,kills:d.kills,choice:this.choice})
  this.use=false;this.choice=null
  if(result?.event==='advance'){
   d.kills=0;this.people.step(this.step);this.audio.fx('step')
   if(result.message)this.ui.toast(result.message)
   this.save()
  }else if(result?.event==='complete'){
   const {id,choices}=d.job
   this.ui.result={id,...result}
   d.cash+=missions[id].reward
   if(d.home)d.rent+=150
   if(id<16)d.story++
   else if(!d.done.includes(id))d.done.push(id)
   d.choices=choices;d.job=null;d.kills=0
   this.people.clearStep();this.save();this.audio.fx('win');this.ui.show('complete')
  }else if(result?.event==='fail'||d.hp<=0){
   this.ui.result={id:d.job?.id,message:this.arrest?'A polícia deteve Caio.':result?.message||'Você foi derrubado.'}
   this.ui.show('fail')
  }
 }
 recover(){
  const d=this.data
  if(d.hp<=0){
   if(this.car)this.fleet.exit(true)
   d.hp=100;d.cash=Math.max(0,d.cash-80);this.place({x:79,z:120})
  }
  this.people.clearPolice();this.arrest=false
  if(d.job)this.begin(d.job.id)
  else{this.save();this.ui.play()}
 }
}
