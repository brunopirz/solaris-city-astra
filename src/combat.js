import * as T from 'three'
import {dist,offset,turn,face} from './physics.js'
import {guns} from './economy.js'
export class Combat{
 constructor(g){
  this.g=g;this.reload=this.next=this.noise=this.attack=this.flash=0
  this.lines=[]
  for(let i=0;i<10;i++){
   const m=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial())
   m.frustumCulled=m.visible=false;g.scene.add(m);this.lines.push(m)
  }
 }
 trace(p,q,hostile=false){
  const l=this.lines.shift()
  l.geometry.setFromPoints([new T.Vector3(p.x,1.3,p.z),new T.Vector3(q.x,1.1,q.z)])
  l.material.color.set(hostile?0xff5522:0xffed94)
  l.visible=true;l.userData.ttl=.075;this.lines.push(l)
  this.g.audio.fx(hostile?'far':'shot')
 }
 update(dt){
  const g=this.g,d=g.data,k=g.keys,p=g.pos
  for(const l of this.lines)if(l.visible&&(l.userData.ttl-=dt)<0)l.visible=false
  this.noise-=dt;this.next-=dt;this.flash-=dt
  this.attack=Math.max(0,this.attack-dt*3)
  for(let i of d.owned)if(k.tap('Digit'+(i+1))){d.gun=i;this.reload=0}
  const gun=d.gun
  if(this.reload>0){
   this.reload-=dt
   if(this.reload<=0){
    const n=Math.min(guns[gun][1]-d.mag[gun],d.ammo)
    d.mag[gun]+=n;d.ammo-=n
   }
   return
  }
  const fire=k.held('Mouse0')||k.tap('Mouse0')
  if(gun&&d.mag[gun]<guns[gun][1]&&(k.tap('KeyR')||!d.mag[gun]&&fire)){
   if(d.ammo){this.reload=1.15;g.audio.fx('load')}else g.ui.toast('Sem munição • visite Impacto ou Lume')
   return
  }
  if(!fire||this.next>0||g.car&&!gun)return
  this.attack=1;this.next=[.39,.22,.1][gun];this.noise=gun?2.1:.4
  if(gun)d.mag[gun]--
  else g.audio.fx('hit')
  const max=gun?72:2.6
  const yaw=gun||g.aim?g.yaw:g.walkYaw
  const ray=offset(p,yaw,max)
  const targets=[...g.people.list,...g.fleet.list].filter(a=>{
   if(a===p||a.hp<=0||a.state==='contact')return false
   const r=dist(p,a),angle=Math.abs(turn(yaw,face(p,a)))
   return r<=max&&angle<(gun?Math.atan2(a.body?1.1:.62,r)+(a.enemy?.095:.018):1.18)&&!isFinite(g.sim.wall(p,a))
  }).sort((a,b)=>dist(p,a)-dist(p,b))
  const a=targets[0]
  if(gun){this.trace(offset(p,yaw,.6,.24),a||ray);g.shake=.04}
  if(a){
   this.flash=.16
   if(a.body){a.hp=Math.max(0,a.hp-(gun?18:5));if(!a.own)g.crime(1)}
   else g.people.harm(a,[35,50,36][gun])
  }else if(gun&&g.step?.type!=='fight'&&g.level===0)g.crime(1)
 }
}
