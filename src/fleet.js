import {vehicle,human} from './models.js'
import {clamp,dist,offset,turn,face,quat,axis} from './physics.js'
import {roadSpawn,pursuit} from './navigation.js'

export const catalog={
 sport:['Aris Vento',46,12,3800], sedan:['Noma S4',34,9,1250], suv:['Terra X',32,8,1800],
 bike:['Raia R',43,14,950], pickup:['Marujo',32,8,1550], truck:['Doca 8',26,6,2150], police:['Vigia GT',43,11,3550]
}
const colors=[0x08c9ba,0xef482e,0xfaf3de,0xfabc35,0x454872,0x137db2,0xb95084,0x373943]
export const starter={x:365,z:54,type:'sport',color:colors[0],yaw:0,hp:100,own:true}
export function snapshot({x,z,type,color,yaw,hp,own}){return {x,z,type,color,yaw,hp,own}}
const sample=a=>a[Math.floor(Math.random()*a.length)]
const approach=(a,b,l)=>a+clamp(b-a,-l,l)
export function drive(c,k,dt,wet){
 const v=c.body.linvel(),f=Math.sin(c.yaw),n=Math.cos(c.yaw)
 let speed=v.x*f-v.z*n, sideways=v.x*n+v.z*f
 const [,top,power]=catalog[c.type],hand=k.held('Space')
 const throttle=Number(k.held('KeyW'))-Number(k.held('KeyS'))
 c.steer=approach(c.steer,Number(k.held('KeyD'))-Number(k.held('KeyA')),dt*5)
 if(hand||!throttle||c.hp<=0)speed=approach(speed,0,(hand?22:c.hp<=0?11:2+Math.abs(speed)*.055)*dt)
 else speed=approach(speed,(throttle>0?top:-12)*(.52+.48*c.hp/100),dt*(speed*throttle<0?22:power))
 const yawSpeed=c.steer*(hand?2.65:2.04-Math.abs(speed)*.022)*clamp(speed/6,-1,1)
 c.yaw+=yawSpeed*dt
 sideways-=speed*yawSpeed*dt
 sideways*=Math.exp(-dt*(hand?2:wet?6:11))
 c.body.setRotation(quat(c.yaw),true)
 c.body.setLinvel({x:Math.sin(c.yaw)*speed+Math.cos(c.yaw)*sideways,y:0,z:-Math.cos(c.yaw)*speed+Math.sin(c.yaw)*sideways},true)
 c.expected=Math.hypot(speed,sideways)
}

export class Fleet{
 constructor(g){this.g=g;this.list=[];this.count=0}
 add(desc,mode='park'){
  const {x,z,type,yaw=0,color=sample(colors)}=desc,mesh=vehicle(type,color)
  const {width,length,seat}=mesh.userData
  const c={type,color,x,z,yaw,mode,mesh,own:!!desc.own,hp:desc.hp??100,speed:0,steer:0,
    body:this.g.sim.body(desc,width||2,length||4.6,yaw),wait:0,stuck:0}
  if(type==='bike'&&mode==='flow'){
    c.rider=human('driver',0x343745,this.count)
    c.rider.userData.ride(true)
    c.rider.position.copy(seat);mesh.add(c.rider)
  }
  mesh.position.set(x,0,z);mesh.rotation.y=-yaw
  this.g.scene.add(mesh);this.list.push(c);this.count++
  return c
 }
 remove(c){
  this.g.sim.remove(c.body);this.g.scene.remove(c.mesh);this.list.splice(this.list.indexOf(c),1)
 }
 near(p,max=4.5){
  return this.list.filter(c=>dist(c,p)<max&&!isFinite(this.g.sim.wall(c,p))).sort((a,b)=>dist(a,p)-dist(b,p))[0]
 }
 enter(c,loading=false){
  const g=this.g
  if(!loading&&(c.mode==='flow'||c.mode==='cop'||c.mode==='block')) {
   g.crime(c.type==='police'?2:1)
   g.people.spawn('driver',offset(c,c.yaw,0,-1.85),'flee')
  }
  if(c.rider)c.mesh.remove(c.rider)
  g.car=c;c.mode='player';g.body.setEnabled(false)
  g.pitch=.19;g.yaw=c.yaw;g.pan=0
  g.hero.visible=c.type==='bike'
  g.hero.userData.ride(g.hero.visible)
  if(!loading){g.audio.fx('door');g.ui.toast(catalog[c.type][0]+'   •   C  câmera   /   T  rádio')}
 }
 exit(force=false){
  const g=this.g,c=g.car
  if(!c)return
  if(c.speed>7&&!force)return g.ui.toast('Reduza para menos de 25 km/h')
  let q
  for(let r=1.8;r<7&&!q;r+=.8){
    q=[-1,1,0,2,-.5,.5,1.5,-1.5].map(i=>offset(c,c.yaw+i*Math.PI/2,r)).find(pt=>g.sim.free(pt))
  }
  if(!q&&!force)return g.ui.toast('Saída bloqueada')
  q=q||{x:369,z:60}
  c.mode='park';c.mesh.userData.interior(false)
  g.car=null;g.cam=0;g.hero.visible=true;g.hero.userData.ride(false)
  g.place(q);g.pitch=.14;g.audio.fx('door')
 }
 spawnTraffic(){
  const g=this.g,p=g.pos
  for(let i=0;i<8;i++){
   const pt=roadSpawn(p,24,155)
   if(dist(p,pt)<23)continue
   const vertical=pt.x===axis(pt.x),yaw=(vertical?0:Math.PI/2)+(Math.random()<.5?0:Math.PI)
   const parked=this.count%4===2
   const a=offset(pt,yaw,0,parked?6.4:3.3)
   if(!g.sim.free(a,2.8)||this.list.some(c=>dist(c,a)<7))continue
   const c=this.add({...a,yaw,type:sample(['sport','pickup','sedan','suv','truck','bike','sedan'])},parked?'park':'flow')
   if(!parked)this.next(c)
   return
  }
 }
 next(c){
  const dir=Math.round(c.yaw/(Math.PI/2))
  const target=c.node||{x:axis(c.x),z:axis(c.z)}
  if(c.node||dist(target,c)<8||Math.abs(turn(c.yaw,face(c,target)))>1.4){
   const choices=[]
   for(const n of [0,0,0,1,-1]){
    const yaw=(dir+n)*Math.PI/2
    const pt=offset(target,yaw,90)
    if(Math.abs(pt.x)<361&&Math.abs(pt.z)<361)choices.push({pt,yaw})
   }
   const pick=sample(choices)
   c.node=pick.pt;c.target=offset(c.node,pick.yaw,0,3.3)
  }else{c.node=target;c.target=offset(c.node,c.yaw,0,3.3)}
 }
 ai(c,dt){
  const g=this.g,police=c.mode==='cop'
  if(!police&&dist(c,c.target)<4.5)this.next(c)
  const target=police?pursuit(g.sim,c,g.pos):c.target
  const angle=turn(c.yaw,face(c,target))
  c.yaw+=clamp(angle,-2.25*dt,2.25*dt)
  let v=police?Math.min(12+g.level*3.5,dist(c,g.pos)*1.35):10
  if(Math.abs(angle)>.4)v*=.5
  if(!police){
   const q=offset(c,c.yaw,5.3)
   if(this.list.some(o=>o!==c&&dist(q,o)<4.1)||(!g.car&&dist(q,g.pos)<3.4))v=0
   if(dist(c,g.pos)<13&&g.combat.noise>0)v+=5
  }
  if(!c.hp)v=0
  c.stuck=c.speed<1?c.stuck+dt:0
  if(c.stuck>4){c.mode='park';return}
  const speed=approach(c.speed,v,dt*(v>c.speed?8:19))
  c.body.setRotation(quat(c.yaw),true)
  c.body.setLinvel({x:Math.sin(c.yaw)*speed,y:0,z:-Math.cos(c.yaw)*speed},true)
 }
 before(dt){
  const g=this.g
  const target=Math.round(g.settings.traffic*(.5+.5*g.quality))
  for(const c of [...this.list]){
   if(g.car===c){drive(c,g.keys,dt,g.data.rain);continue}
   const d=dist(c,g.pos)
   if(!c.own&&(d>205||this.list.length>target+3&&d>90&&c.mode!=='cop')){this.remove(c);continue}
   if(c.mode==='cop'||c.mode==='flow')this.ai(c,dt)
   else if(c.speed>.01){
    let v=c.body.linvel(),drag=Math.exp(-dt*3)
    c.body.setLinvel({x:v.x*drag,y:0,z:v.z*drag},true)
   }
  }
  if(this.list.length<target)this.spawnTraffic()
 }
 after(dt){
  const g=this.g
  for(const c of this.list){
   const p=c.body.translation(),v=c.body.linvel()
   c.x=p.x;c.z=p.z;c.speed=Math.hypot(v.x,v.z)
   c.wait-=dt
   if(c===g.car&&c.wait<0&&c.expected-c.speed>4){
    const loss=c.expected-c.speed
    c.hp=Math.max(0,c.hp-loss*1.25)
    c.wait=.55;g.audio.fx('crash');g.shake=.3
    if(loss>16)g.damage((loss-15)*.8)
    if(!c.hp)g.ui.toast('Motor avariado • E sair • kit de reparo no inventário')
   }
   const m=c.mesh
   m.visible=dist(c,g.pos)<185
   if(!m.visible)continue
   m.position.set(p.x,.02,p.z);m.rotation.y=-c.yaw
   m.userData.animate(g.time,c.speed,c.steer,1-c.hp/100,c.mode==='cop'||c.mode==='block',g.night)
  }
 }
}
