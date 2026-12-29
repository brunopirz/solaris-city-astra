import R from '@dimforge/rapier3d-compat'
export const clamp=(a,l,h)=>Math.max(l,Math.min(a,h))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const face=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const axis=a=>clamp(Math.round(a/90)*90,-360,360)
export const offset=(p,yaw,length,side=0)=>({x:p.x+Math.sin(yaw)*length+Math.cos(yaw)*side,z:p.z-Math.cos(yaw)*length+Math.sin(yaw)*side})
export const quat=yaw=>({x:0,y:-Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)})
export function district({x,z}){
  return x>180?'Ocean Beach':z<-180?'Countryside':x<-180&&z<0?'Rich Hills':x<-90&&z>=0?'Industrial District':z>=90?'Little Havana':'Downtown'
}
export const initPhysics=()=>R.init()
export class Physics{
  constructor(boxes,fixtures=[]){
    this.world=new R.World({x:0,y:0,z:0})
    this.boxes=boxes.concat([{x:438,z:0,w:10,d:820,h:20},{x:-400,z:0,w:10,d:820,h:20},
      ...[-400,400].map(z=>({x:20,z,w:850,d:10,h:20}))])
    for(const {x,z,w,d,h} of this.boxes){
      this.world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,h/2,z))
    }
    for(const {x,z,w,d,h,r} of fixtures){
      const shape=r?R.ColliderDesc.cylinder(h/2,r):R.ColliderDesc.cuboid(w/2,h/2,d/2)
      this.world.createCollider(shape.setTranslation(x,h/2,z).setCollisionGroups(0x0002ffff))
    }
    this.step(1/60)
  }
  body(p,w=0,d=0,yaw=0){
    const b=this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,.84,p.z)
      .enabledTranslations(true,false,true).lockRotations().setRotation(quat(yaw)).setCcdEnabled(true))
    this.world.createCollider((w?R.ColliderDesc.cuboid(w/2,.63,d/2):R.ColliderDesc.capsule(.54,.3))
      .setMass(w?1200:72).setFriction(.05).setRestitution(.03),b)
    return b
  }
  remove(body){this.world.removeRigidBody(body)}
  step(dt){this.world.timestep=dt;this.world.step()}
  // Distance to a static wall. Both camera and AI use this test.
  wall(p,q){
    const dx=q.x-p.x,dy=(q.y??1.2)-(p.y??1.2),dz=q.z-p.z
    const length=Math.hypot(dx,dy,dz)
    if(length<.001)return Infinity
    const ray=new R.Ray({x:p.x,y:p.y??1.2,z:p.z},{x:dx/length,y:dy/length,z:dz/length})
    return this.world.castRay(ray,length,true,R.QueryFilterFlags.ONLY_FIXED,0xffff0001)?.timeOfImpact??Infinity
  }
  free(p,r=.45,ignore){
    return !this.world.intersectionWithShape({x:p.x,y:.85,z:p.z},quat(0),new R.Ball(r),undefined,undefined,undefined,ignore)
  }
}
