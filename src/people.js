import {human} from './models.js'
import {clamp,dist,offset,face,axis,turn} from './physics.js'
import {roadSpawn,pursuit,road} from './navigation.js'
import {venues} from './economy.js'
const palette=[0xf5bb54,0xe67372,0x549bc0,0x26a69a,0xfef0cf,0x754d84,0x32455f]
const roles=['civil','tourist','civil','worker','merchant','driver']
export const chats={
 civil:'Dá uma volta pela areia. Já achei dinheiro enterrado por lá.',
 worker:'Na Pista você retira qualquer carro da sua garagem.',
 merchant:'O Maré vende apartamentos com renda de aluguel.',
 tourist:'Você viu a roda-gigante lá na praia?',
 driver:'Atalho bom é pela avenida que corta Downtown.',
 police:'Mantenha a rua livre, cidadão.',agent:'Afaste-se da operação.'
}
export class People{
 constructor(g){this.g=g;this.list=[];this.serial=0;this.reinforce=0;this.blocks=0;this.lost=0;this.capture=0;this.pool=new Map()}
 spawn(role,p,state='walk'){
  const id=++this.serial,special=role==='agent',cop=special||role==='police'
  const key=role+id%7
  let m=this.pool.get(key)?.pop()||human(role,palette[id%7],id)
  m.visible=true;m.rotation.set(0,0,0);m.position.set(p.x,0,p.z)
  const a={role,key,mesh:m,x:p.x,z:p.z,yaw:Math.PI,hp:special?145:80,state,cop,enemy:role==='gangster',
    speed:0,timer:3,wait:1+Math.random(),attack:0,seed:id}
  this.list.push(a);this.g.scene.add(m);return a
 }
 remove(a){
  this.g.scene.remove(a.mesh)
  if(!this.pool.has(a.key))this.pool.set(a.key,[])
  this.pool.get(a.key).push(a.mesh)
  this.list.splice(this.list.indexOf(a),1)
 }
 clearStep(){
  for(const a of [...this.list])if(a.enemy||a.state==='contact')this.remove(a)
 }
 clearPolice(){
  for(const a of [...this.list])if(a.cop)this.remove(a)
  for(const c of this.g.fleet.list)if(['cop','block'].includes(c.mode))c.mode='park'
  this.g.level=this.reinforce=this.blocks=this.capture=this.lost=0
 }
 step(s){
  this.clearStep()
  if(!s)return
  if(['talk','choice'].includes(s.type))this.spawn('civil',s,'contact')
  if(s.type==='fight'){
   for(let i=0;i<s.count;i++){
    const p=offset(s,(i*2.4),2+i%3*1.6)
    this.spawn('gangster',this.g.sim.free(p)&&!isFinite(this.g.sim.wall(p,s))?p:s,'guard')
   }
  }
  if(s.heat)this.g.crime(s.heat,true)
 }
 harm(a,damage){
  if(a.hp<=0||a.state==='contact')return
  const g=this.g
  a.hp-=damage
  if(!a.enemy)g.crime(a.cop?2:1)
  if(a.hp<=0){
   a.timer=2.7;a.state='down'
   if(a.enemy){g.data.kills++;g.data.ammo+=8}
  }else if(!a.cop&&!a.enemy){a.state='flee';a.timer=5}
 }
 walk(a){
  const g=this.g,p=road(a)
  const vertical=p.x===axis(p.x)
  const coord=vertical?'z':'x',side=vertical?'x':'z'
  let dir=Math.random()>.5?1:-1
  if(Math.abs(p[coord])>339)dir=-Math.sign(p[coord])
  p[coord]+=dir*(18+Math.random()*23)
  p[side]+=Math.sign(a[side]-p[side]||1)*10.1
  a.target=p;a.state='walk';a.timer=32
  const v=venues.find(v=>dist(v,a)<23&&a.x>v.x+6)
  if(v&&Math.random()<.55){a.target={x:v.x+8,z:v.z};a.shop=v;a.state='door'}
  if(a.role==='driver'){
   const c=g.fleet.list.find(c=>!c.own&&c.mode==='park'&&c.hp>0&&dist(c,a)<24)
   if(c){a.target=c;a.state='board'}
  }
 }
 police(dt){
  const g=this.g,p=g.pos
  if(!g.level)return
  this.reinforce-=dt;this.blocks-=dt
  const cops=this.list.filter(a=>a.cop&&a.hp>0)
  const cars=g.fleet.list.filter(c=>c.mode==='cop')
  const seen=[...cops,...cars].some(a=>dist(p,a)<32+g.level*2&&!isFinite(g.sim.wall(p,a)))
  if(seen){this.lost=0;this.last={x:p.x,z:p.z}}
  else this.lost+=dt
  if(this.lost>5+g.level*1.5){
    g.level--;this.lost=2.6
    if(!g.level){this.clearPolice();g.ui.toast('Fora do radar');return}
  }
  const grab=cops.some(a=>dist(a,p)<2.1&&!isFinite(g.sim.wall(p,a)))&&(!g.car||p.speed<2)
  this.capture=clamp(this.capture+dt*(grab?1:-2),0,3)
  if(this.capture>=3){g.arrest=true;g.data.hp=0}
  if(this.reinforce<=0 && this.lost<.7){
   this.reinforce=g.level>=4?3.2:6
   const q=roadSpawn(p,27,48)
   if(dist(p,q)>16&&g.sim.free(q,2.5)){
    if(g.level>=2&&cars.length<(g.level===6?5:g.level>=4?3:1))
     g.fleet.add({...q,type:'police',yaw:face(q,p)},'cop')
    if(cops.length<g.level+1)for(let i=0;i<(g.level>=4?2:1);i++)
     this.spawn(g.level>=5?'agent':'police',offset(q,face(q,p),4,i*2),'search')
   }
  }
  if(g.level>=3&&this.blocks<=0&&this.lost<.7){
   this.blocks=14
   const dir=g.car?p.yaw:g.yaw
   const q=road(offset(p,dir,65))
   const yaw=q.x===axis(q.x)?Math.PI/2:0
   for(let i=-1;i<(g.level===6?2:1);i++){
    const b=offset(q,yaw,5*i)
    if(dist(p,b)>22&&g.sim.free(b,2.5))g.fleet.add({...b,type:'police',yaw},'block')
   }
  }
 }
 think(a,d,dt){
  const g=this.g,p=g.pos
  a.wait-=dt;a.attack=Math.max(0,a.attack-4*dt)
  if(a.state==='contact'){a.yaw=face(a,p);return 0}
  // Officers and bystanders can step out of the moving lane.
  if(g.car&&p.speed>7&&d<19&&!a.enemy){
   const lateral=(a.x-p.x)*Math.cos(p.yaw)+(a.z-p.z)*Math.sin(p.yaw)
   if(Math.abs(lateral)<3.7){
    a.yaw=p.yaw+(lateral<0?-1:1)*Math.PI/2
    a.target=offset(a,a.yaw,6);a.state='flee';a.timer=1
    return 5.7
   }
  }
  if(a.enemy||a.cop){
   const eye=!isFinite(g.sim.wall(a,p))
   if(a.enemy&&a.state==='guard'&&d>29&&a.hp>=80)return 0
   a.state='pursue'
   a.target=pursuit(g.sim,a,a.cop&&this.lost>1&&this.last?this.last:p)
   if(eye&&d<26&&a.wait<0&&(a.enemy||g.level>1)){
    a.attack=1;a.wait=a.cop?2.1:2.7
    g.combat.trace(a,p,true)
    if(Math.random()<.68)g.damage(a.role==='agent'?9:a.enemy?6:5)
   }
   return eye&&d<(a.enemy?9:1.35)?0:a.cop?g.level===1?3.8:6:3.3
  }
  if(d<20&&(g.combat.noise>0||g.car&&p.speed>9&&d<10)){
    a.state='flee';a.timer=3;a.target=offset(a,face(p,a),20)
  }
  if(a.timer<=0||!a.target)this.walk(a)
  if(a.state==='chat')return 0
  if(dist(a,a.target)<(a.state==='board'?1.9:.55)){
    if(a.state==='door'){a.state='shop';a.target=a.shop}
    else if(a.state==='shop'){a.state='return';a.target={x:a.x+10,z:a.z}}
    else if(a.state==='board'&&a.target.mode==='park'&&g.fleet.list.includes(a.target)){
     const c=a.target;c.mode='flow';c.node=null;c.stuck=0;g.fleet.next(c);a.gone=true;return 0
    }else this.walk(a)
  }
  if(a.state==='walk'&&a.wait<0){
   a.wait=3
   let b=this.list.find(b=>b!==a&&b.state==='walk'&&dist(a,b)<2.5)
   if(b){
    a.state=b.state='chat';a.timer=b.timer=4
    a.yaw=face(a,b);b.yaw=face(b,a)
    if(d<14)g.audio.fx('talk')
    return 0
   }
  }
  return a.state==='flee'?5:1.1+.15*(a.seed%4)
 }
 update(dt){
  const g=this.g,p=g.pos
  this.police(dt)
  if(this.list.length<g.settings.crowd*(.5+.5*g.quality)){
   const q=roadSpawn(p,13,94)
   if(q.x===axis(q.x))q.x+=Math.random()>.5?10:-10
   else q.z+=Math.random()>.5?10:-10
   if(dist(q,p)>12&&g.sim.free(q))this.spawn(roles[Math.floor(Math.random()*roles.length)],q)
  }
  for(const a of [...this.list]){
   const d=dist(p,a),m=a.mesh
   a.timer-=dt
   if(a.gone||d>132&&a.state!=='contact'&&!a.enemy||a.hp<=0&&a.timer<=0){this.remove(a);continue}
   m.visible=d<115
   if(!m.visible)continue
   if(a.hp<=0){
    m.rotation.z=Math.min(1.56,(2.7-a.timer)*5);continue
   }
   if(g.car&&p.speed>6&&d<2.55){
    const proj=offset(p,p.yaw,1)
    const lateral=Math.abs((proj.z-p.z)*(a.x-p.x)-(proj.x-p.x)*(a.z-p.z))
    if(lateral<1.2)this.harm(a,100)
    if(a.hp<=0)continue
   }
   a.speed=this.think(a,d,dt)
   if(a.target&&a.state!=='chat'){
    a.yaw+=clamp(turn(a.yaw,face(a,a.target)),-8*dt,8*dt)
    const next=offset(a,a.yaw,a.speed*dt)
    if(g.sim.free(next,.28)){a.x=next.x;a.z=next.z}
    else if(!a.cop&&!a.enemy&&a.state!=='board')a.timer=0
   }
   m.position.set(a.x,.04,a.z);m.rotation.y=-a.yaw
   m.userData.animate(g.time+a.seed,a.speed,false,a.state==='pursue',a.attack,a.cop||a.enemy)
  }
 }
}
