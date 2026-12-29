import * as T from 'three'
import {clamp,turn} from './physics.js'

const decay = (rate,dt) => 1-Math.exp(-rate*dt)

function trafficImpact(g) {
  if(g.invulnerable>0)return
  for(const car of g.fleet.list) {
    if(car.speed<6)continue
    const dx=g.player.x-car.x, dz=g.player.z-car.z
    const sin=Math.sin(car.yaw), cos=Math.cos(car.yaw)
    const along=dx*sin-dz*cos, across=dx*cos+dz*sin
    const {width,length}=car.mesh.userData
    if(Math.abs(along)>length*.5+.47||Math.abs(across)>width*.5+.34)continue
    const v=car.body.linvel()
    const impact=(v.x*dx+v.z*dz)/Math.max(.01,Math.hypot(dx,dz))
    if(impact<4)continue
    g.damage(Math.min(65,impact*2.15))
    g.audio.fx('crash')
    break
  }
}

// Horizontal motion is dynamic. The jump arc raises the Rapier capsule too.
export function movement(g,dt) {
  const k=g.keys
  g.aim=k.held('Mouse2')
  if(g.car){
    if(k.tap('KeyC')) {
      g.cam=(g.cam+1)%3
      g.car.mesh.userData.interior(g.cam===2)
      if(g.cam===2){g.yaw=g.car.yaw;g.pitch=.08;g.pan=0}
    }
    if(k.tap('KeyT')){
      g.data.radio=(g.data.radio+1)%4
      g.ui.toast(g.audio.stations[g.data.radio])
    }
    g.stamina=Math.min(100,g.stamina+18*dt)
    g.speed=g.car.speed
    return
  }
  const forward=Number(k.held('KeyW'))-Number(k.held('KeyS'))
  const right=Number(k.held('KeyD'))-Number(k.held('KeyA'))
  const moving=!!(forward||right)
  const direction=g.yaw+Math.atan2(right,forward)
  const walk=k.held('ControlLeft')||k.held('ControlRight')||k.held('KeyX')
  if(g.stamina>=21)g.exhausted=false
  const sprint=moving&&!g.exhausted&&!g.aim&&!walk&&(k.held('ShiftLeft')||k.held('ShiftRight'))
  const speed=!moving?0:g.aim?2.65:sprint?9:walk?1.85:5
  g.body.setLinvel({x:Math.sin(direction)*speed,y:0,z:-Math.cos(direction)*speed},true)
  g.speed=speed
  if(g.aim||g.combat.attack>0&&g.data.gun)g.walkYaw=g.yaw
  else if(moving)g.walkYaw+=turn(g.walkYaw,direction)*decay(18,dt)
  if(k.tap('Space')&&g.height<=0&&g.stamina>=10){
    g.vy=5.9
    g.stamina-=10
    g.audio.fx('jump')
  }
  g.stamina=clamp(g.stamina+dt*(sprint?-15:g.height>0?0:12),0,100)
  if(!g.stamina)g.exhausted=true
  const oldHeight=g.height
  g.height=Math.max(0,g.height+g.vy*dt-8.6*dt*dt)
  if(oldHeight!==g.height){
    g.body.setTranslation({x:g.player.x,z:g.player.z,y:.84+g.height},true)
  }
  g.vy=g.height>0?g.vy-17.2*dt:0
  g.footTimer=(g.footTimer||0)-dt
  if(moving&&g.height<=0&&g.footTimer<=0) {
    g.audio.fx('foot')
    g.footTimer=Math.PI/(5.25+speed*1.24)
  }
  trafficImpact(g)
}

export function pose(g) {
  const actor=g.hero, car=g.car
  if(!car){
    const {x,z}=g.body.translation()
    g.player={x,z}
    actor.visible=true
    actor.position.set(x,.032+g.height,z)
    actor.rotation.y=-g.walkYaw
  } else {
    actor.visible=car.type==='bike'&&g.cam!==2
    if(!actor.visible)return
    car.mesh.localToWorld(actor.position.copy(car.mesh.userData.seat))
    actor.rotation.y=-car.yaw
  }
  actor.userData.animate(g.time,g.speed,!car&&g.height>0,g.aim,g.combat.attack,!!g.data.gun)
}

const anchor=new T.Vector3(), desired=new T.Vector3(), aimPoint=new T.Vector3()
const direction=new T.Vector3(), lateral=new T.Vector3(), velocity=new T.Vector3()

export function camera(g,dt) {
  const c=g.camera, car=g.car, p=g.pos
  const inside=car&&g.cam===2, aim=g.aim&&!inside
  g.pan=(g.pan||0)-dt
  if(car&&!g.aim&&((g.pan<=0&&p.speed>1)||inside&&g.pan<=0)) {
    g.yaw+=turn(g.yaw,car.yaw)*decay(inside?18:5,dt)
    g.pitch+=((inside?.067:g.cam===1?.278:.209)-g.pitch)*decay(4,dt)
  }
  const pitch=inside?clamp(g.pitch,-.61,.57):g.pitch
  const cos=Math.cos(g.yaw),sin=Math.sin(g.yaw)
  direction.set(sin*Math.cos(pitch),-Math.sin(pitch),-cos*Math.cos(pitch))
  lateral.set(cos,0,sin)
  const fov=inside?77:aim?48:car?64+Math.min(10,p.speed*.25):59
  c.fov+=(fov-c.fov)*decay(11,dt)
  c.updateProjectionMatrix()
  if(inside){
    car.mesh.localToWorld(c.position.copy(car.mesh.userData.eye))
    aimPoint.copy(c.position).addScaledVector(direction,15)
    g.followDistance=0
  }else{
    const tall=car?.type==='truck'
    const radius=car?(g.cam===1?10.7:tall?9.6:7.15):aim?2.31:4.42
    const y=car?(tall?2.94:1.84):1.39+g.height*.74
    anchor.set(p.x,y,p.z)
    // Smooth zoom and camera recentering locally so that tight turns do not
    // drag the camera through the vehicle or leave the actor behind.
    const zoom=g.followDistance||radius
    g.followDistance=zoom+(radius-zoom)*decay(12,dt)
    const side=car?0:aim?.61:.32
    g.shoulder=(g.shoulder??side)+(side-(g.shoulder??side))*decay(13,dt)
    desired.copy(anchor).addScaledVector(direction,-g.followDistance)
      .addScaledVector(lateral,g.shoulder)
    desired.y=Math.max(.26,desired.y)
    const length=desired.distanceTo(anchor)
    const allowed=Math.max(.09,g.sim.wall(anchor,desired)-.23)
    if(allowed<length) {
      desired.lerpVectors(anchor,desired,allowed/length)
      g.followDistance=Math.min(g.followDistance,allowed)
    }
    c.position.copy(desired)
    aimPoint.copy(anchor).addScaledVector(direction,aim?14:28)
    if(!car&&allowed<.82)g.hero.visible=false
    if(desired.y===.26&&pitch<0)aimPoint.y=anchor.y+(anchor.y-.26)*28/Math.max(1,g.followDistance)
  }
  if(g.shake>0) {
    velocity.set(Math.random()-.5,Math.random()-.5,0)
    c.position.addScaledVector(velocity,g.shake)
  }
  c.lookAt(aimPoint)
  c.updateMatrixWorld()
}
