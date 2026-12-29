import * as T from 'three'
import {Batch, random} from './atelier.js'

const steel=0x455365, chrome=0xe7e2d3, dark=0x1f4056, coral=0xf85f57, aqua=0x2ec5c7, white=0xfff4c9
const colors=[0xff6356,0x13c5c0,0xffbd43,0xec4975,0x188bc7]
const tau=Math.PI*2

export const wheelBase={x:408,z:-46,w:16,d:6,h:3}
function ferrisWheel(scene,material){
  const {x,z}=wheelBase
  const y=20,count=18, radius=15,base=new Batch(),wheel=new Batch(),cab=new Batch()
  base.box(x,0,z,16,1.8,6,steel)
  base.box(x,1.8,z,16,.9,6,coral)
  base.box(x,2.7,z,16,.21,6.02,white,'lit')
  base.panel(x,.34,z+3.01,5.3,1.32,0,white,'sign12')
  for(const side of [-1,1]){
    for(const foot of [1,-1]){
      base.rod([x+foot*7,2,z+side*2.65],[x,y,z+side*2.1],.66,.48,chrome,7)
    }
    base.rod([x,y,z],[x,y,z+side*2.6],1.92,1.92,coral,16)
    base.rod([x,y,z+side*2.55],[x,y,z+side*2.72],1.98,.003,white,16,'lit')
  }
  base.rod([x,y,z-3],[x,y,z+3],.64,.64,dark,10)
  for(let i=0;i<count;i++){
    const a=i*tau/count, b=(i+1)*tau/count
    const rim=(theta,r,offset)=>[Math.cos(theta)*r,Math.sin(theta)*r,offset]
    const shade=colors[i%colors.length]
    for(const side of [-1,1]){
      const p=side*1.21
      wheel.rod(rim(a,.5,p),rim(a,radius,p),.1,.11,chrome,4)
      wheel.rod(rim(a,13,p),rim(b,13,p),.17,.17,coral,4,'lit')
      wheel.rod(rim(a,radius,p),rim(b,radius,p),.19,.19,shade,5,'lit')
      wheel.rod(rim(a,13,p),rim(b,radius,p),.06,.06,chrome,4)
    }
    wheel.rod(rim(a,radius,-1.4),rim(a,radius,1.4),.1,.1,steel,5)
  }
  cab.box(0,-2.3,0,2.24,.95,2.22,coral)
  cab.box(0,-1.36,0,2,.93,2,dark)
  cab.box(0,-1.34,0,2.32,.11,2.29,white,'lit')
  cab.box(0,-.46,0,2.32,.19,2.29,chrome)
  cab.box(0,-.27,0,.34,.28,.34,steel)
  const rim=wheel.mesh(material),pods=new T.InstancedMesh(cab.geometry(),material,count)
  const dummy=new T.Matrix4()
  rim.position.set(x,y,z)
  pods.position.copy(rim.position)
  pods.boundingSphere=new T.Sphere(new T.Vector3(),18)
  pods.castShadow=pods.receiveShadow=true
  scene.add(base.mesh(material),rim,pods)
  return (time,cx,cz)=>{
    if(Math.hypot(cx-x,cz-z)>420){rim.visible=pods.visible=false;return}
    rim.visible=pods.visible=true
    const t=time*.069
    rim.rotation.z=t
    for(let i=0;i<count;i++){
      const a=i*tau/count+t
      pods.setMatrixAt(i,dummy.makeTranslation(radius*Math.cos(a),radius*Math.sin(a),0))
    }
    pods.instanceMatrix.needsUpdate=true
  }
}

function umbrella(m,x,z,shade){
  m.rod([x,0,z],[x,2.6,z],.065,.038,0xb58955)
  for(let i=0;i<12;i++){
    const a=i*tau/12,b=(i+1)*tau/12,s=i%2?shade:0xfff3d5
    const pt=(t,r,h)=>[x+Math.sin(t)*r,h,z+Math.cos(t)*r]
    const lo=pt(a,1.83,1.97),hi=pt(b,1.83,1.97)
    m.face(lo,hi,pt(b,.04,2.6),pt(a,.04,2.6),s)
    m.face(hi,lo,pt(a,.04,2.6),pt(b,.04,2.6),s)
    m.face(pt(a,1.82,1.8),pt(b,1.82,1.8),hi,lo,s)
  }
  m.plane(x+.58,.08,z+1.15,2.1,1.26,shade)
  for(const i of [-1,1])m.plane(x+.58+i*.92,.084,z+1.15,.11,1.26,white)
}
function dinghy(m,x,z,sail,shade) {
  m.box(x,-.45,z,3.1,1.48,7.8,white)
  m.box(x,.84,z,3.19,.2,7.9,shade)
  m.box(x,1,z-1,2.04,.94,2.76,dark)
  m.box(x,1.94,z-1,2.34,.26,3.07,white)
  for(const s of [-1,1]){
    m.face([x+s*1.55,-.27,z+3.89],[x,-.27,z+6.5],[x,1,z+6.5],[x+s*1.55,1,z+3.89],white)
    m.face([x,-.27,z+6.5],[x+s*1.55,-.27,z+3.89],[x+s*1.55,1,z+3.89],[x,1,z+6.5],white)
  }
  m.rod([x,1,z],[x,sail?13:4,z],.077,.042,chrome)
  if(sail) for (const s of [-1,1]){
    const a=[x,2.4,z+s*.11],b=[x,2.4,z+s*3.88],c=[x,11.87,z+s*.19],d=[x,11.87,z+s*.11]
    m.face(a,b,c,d,s<0?shade:white);m.face(b,a,d,c,s<0?shade:white)
  }
}
function marina(b){
  b.box(462,.22,150,56,.89,4.2,0x96674f)
  b.box(450,.22,150,4,.86,78,0x946951)
  for(const k of [-1,1]) {
    for(let j=0;j<4;j++){
      const z=150+k*(j*9+6)
      b.box(458,.27,z+4*k,16,.68,2.2,0x9a6950)
      b.box(451.9,0,z+4*k,.34,1.92,.34,chrome)
      b.box(464.8,0,z+4*k,.34,1.92,.34,chrome)
      dinghy(b,455,z,j%2===0,colors[j])
      dinghy(b,461,z,j%2!==0,colors[4-j])
    }
  }
  for(let j=-5;j<=4;j++) dinghy(b,510+Math.cos(j)*24,j*76+25,true,colors[Math.abs(j)%5])
}
function scrub(m,x,z,rnd){
  const style=rnd()>.72
  for(let j=0;j<11;j++){
    const angle=j*2.395,h=.28+rnd()*.69,len=.47+rnd()*.45
    const shade=style?[0x8c4d57,0xba453f,0xf47447][j%3]:[0x357954,0x5a8948,0x7d9f4c][j%3]
    const blade=(y,r,s)=>[x+Math.sin(angle)*r+Math.cos(angle)*s,.09+y,z+Math.cos(angle)*r-Math.sin(angle)*s]
    const a=blade(0,0,0),b=blade(h*.61,len*.47,.15),c=blade(h,len,0),d=blade(h*.61,len*.47,-.15)
    m.face(a,b,c,d,shade,'flat',1,1,.36);m.face(a,d,c,b,shade,'flat',1,1,.4)
  }
}
function promenade(b,start,rnd){
  for(let slot=0;slot<3;slot++){
    const z=start+slot*30+11
    // Planters break up the pavement without closing off beach access.
    b.box(379.2,.02,z,1.5,.37,9,0xc3a590)
    b.box(379.2,.35,z,1.63,.16,9.2,creamWhite)
    b.plane(379.2,.515,z,1.22,8.8,0x6b4a38)
    for(let i=-4;i<=4;i++)scrub(b,379.2,z+i,rnd)
    const post=z+6
    b.rod([379,0,post],[379,5.8,post],.12,.066,dark)
    b.rod([379,5.45,post],[379,5.98,post],.23,.34,white,8,'lit')
    b.rod([379,5.98,post],[379,6.21,post],.44,.014,dark,8)
    b.box(379,.05,post, .42,.32,.42,dark)
    b.box(378,.46,z,.7,.11,3.9,0xad7351)
    for(const s of [-1,1])b.box(378,.03,z+s*1.6,.52,.44,.15,dark)
    if(slot===1){
      b.box(378.3,4.98,post,1.81,.08,.08,chrome)
      b.panel(378.23,2.1,post,1.31,2.84,0,white,'banner')
      b.panel(378.23,2.1,post,1.31,2.84,2,white,'banner')
    }
    const kiosk=slot===2&&start%180===0
    if(kiosk){
      const x=397,p=z-28
      for(const i of [-1,1])for(const j of [-1,1])b.box(x+i*1.48,0,p+j*1.3,.14,2.48,.16,dark)
      b.box(x,2.39,p,4.1,.27,3.6,white)
      b.box(x-.26,2.64,p,3,1.28,2.8,aqua)
      b.box(x-.26,3.92,p,3,.97,2.8,dark)
      b.box(x-.26,4.89,p,3.8,.26,3.5,coral)
      b.box(x+.86,5.1,p,.08,1.79,.08,white)
      b.box(x+1.38,6.37,p,1.1,.49,.04,coral)
      b.panel(x-.26,2.79,p+1.42,2.54,.71,0,white,'sign18')
      b.panel(x-1.78,2.79,p,2.54,.71,3,white,'sign18')
    }
    for(let j=0;j<4;j++){
      const a=389+j*9+rnd()*5,c=z+rnd()*21-10
      if(Math.abs(c+46)>8&&(!kiosk||Math.abs(c-z+28)>6))umbrella(b,a,c,colors[Math.floor(rnd()*5)])
    }
  }
}
const creamWhite=0xf6edd3
function border(b){
  const rnd=random(772)
  for(const sign of [-1,1]){
    b.box(2,.03,sign*395.6,794,.71,.61,0x987e65)
    b.box(2,.74,sign*395.6,794,.19,.75,chrome)
  }
  b.box(-395.6,.03,0,.61,.71,790,0x987e65)
  b.box(-395.6,.74,0,.75,.19,790,chrome)
  for(let i=0;i<28;i++){
    const delta=i*32-433
    for(const side of [0,1,2]){
      const x=side===2?-452-rnd()*74:delta
      const z=side===2?delta:(side===1?1:-1)*(456+rnd()*64)
      b.rod([x,-16,z],[x+6,20+rnd()*(delta>300?21:55),z+15],67+rnd()*25,8,side===1?0x786e73:0x547c65,8)
    }
    if(i<25){
      const h=24+rnd()*54
      b.box(delta,0,431,26,h,28,0xb1bbc3,'wall1')
      b.box(delta,h,431,19,4,21,0x8c97a2)
    }
    if(delta>0&&delta<400){
      const x=-436,z=delta
      b.box(x,0,z,16,33,17,metalBlue,'wall3')
      b.box(x+7,32,z,40,3,3,coral)
      b.box(x+25,23,z,.17,10,.17,dark)
    }
  }
}
const metalBlue=0x65798a
export function coast(scene,material){
  const anim=ferrisWheel(scene,material),rnd=random(419),shore=[]
  const port=new Batch(),rim=new Batch()
  marina(port);border(rim)
  const pier=port.mesh(material)
  scene.add(pier,rim.mesh(material,false))
  for(let j=-360;j<360;j+=90){
    const b=new Batch()
    promenade(b,j,rnd)
    const mesh=b.mesh(material)
    scene.add(mesh);shore.push({z:j+45,mesh})
  }
  return (time,x,z,q)=>{
    anim(time,x,z)
    pier.visible=x>70
    for(const s of shore){
      const d=Math.hypot(396-x,s.z-z)
      s.mesh.visible=d<178+q*100;s.mesh.castShadow=d<106
    }
  }
}
