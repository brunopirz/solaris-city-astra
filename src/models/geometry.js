// Mesh authoring helpers. Each rigid part is emitted as a single, flat-shaded
// buffer. Repeated actors share all geometry except their individual tints.
import * as T from 'three'

const colors = new Map()
function rgb(hex) {
  if (!colors.has(hex)) colors.set(hex, new T.Color(hex))
  return colors.get(hex)
}
export const paint = -1
export const surface = new T.MeshStandardMaterial({vertexColors:true, side:T.DoubleSide, roughness:.79})
export const lacquer = new T.MeshStandardMaterial({vertexColors:true, side:T.DoubleSide, roughness:.29, metalness:.19})
export const luminous = new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide})

export class Part {
  constructor() {
    this.pos=[]; this.col=[]; this.tint=[]
  }
  tri(color,a,b,c) {
    const {r,g,b:blue} = rgb(color===paint ? 0xffffff : color)
    if (color===paint) this.tint.push(this.pos.length)
    this.pos.push(...a,...b,...c)
    this.col.push(r,g,blue,r,g,blue,r,g,blue)
  }
  quad(color,a,b,c,d) {
    this.tri(color,a,b,c); this.tri(color,c,d,a)
  }
  // A succession of closed, equally subdivided outlines.
  loft(color,rings,caps=true) {
    const n=rings[0].length
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1], b=rings[j]
      for(let i=0;i<n;i++) {
        const k=(i+1)%n
        this.quad(color,a[i],a[k],b[k],b[i])
      }
    }
    if(caps) for(let i=2;i<n;i++){
      const a=rings[0],b=rings.at(-1)
      this.tri(color,a[0],a[i],a[i-1])
      this.tri(color,b[0],b[i-1],b[i])
    }
  }
  form(color, sections, n=10, power=.72) {
    const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),power)
    this.loft(color,sections.map(([y,w,d,x=0,z=0])=>Array.from({length:n},(_,i)=>{
      const a=2*Math.PI*i/n
      return [x+curve(Math.sin(a))*w/2,y,z+curve(Math.cos(a))*d/2]
    })))
  }
  box(color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const rotation = (rx||ry||rz) && new T.Euler(rx,ry,rz)
    this.loft(color,[-1,1].map(k=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>{
      const v=new T.Vector3(i*w*.5,k*h*.5,j*d*.5)
      if(rotation) v.applyEuler(rotation)
      return [x+v.x,y+v.y,z+v.z]
    })))
  }
  rod(color,a,b,r,segments=6,tip=r) {
    const v=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).normalize()
    const u=(Math.abs(v.x)>.97?new T.Vector3(0,0,1):new T.Vector3(1,0,0)).cross(v).normalize()
    const w=new T.Vector3().crossVectors(v,u)
    this.loft(color,[a,b].map((p,j)=>Array.from({length:segments},(_,i)=>{
      const t=Math.PI*2*i/segments, radius=j?tip:r
      return new T.Vector3(...p).addScaledVector(u,radius*Math.cos(t)).addScaledVector(w,radius*Math.sin(t)).toArray()
    })))
  }
  finish() {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    return {geo,tint:this.tint}
  }
}

export function add(parent,part,material=surface,x=0,y=0,z=0) {
  const {geo,tint}=part
  const obj=new T.Mesh(geo,material)
  if(tint.length) obj.userData.tint=hex=>{
    part.palette ||= new Map()
    if(!part.palette.has(hex)){
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',geo.attributes.position)
      geometry.setAttribute('normal',geo.attributes.normal)
      geometry.setAttribute('color',geo.attributes.color.clone())
      geometry.boundingSphere=geo.boundingSphere
      const c=rgb(hex), attr=geometry.attributes.color
      for(const i of tint) for(let j=i;j<i+9;j+=3) {
        attr.array[j]=c.r; attr.array[j+1]=c.g; attr.array[j+2]=c.b
      }
      part.palette.set(hex,geometry)
    }
    obj.geometry=part.palette.get(hex)
  }
  obj.position.set(x,y,z)
  obj.castShadow=material!==luminous
  obj.receiveShadow=material!==luminous
  parent.add(obj)
  return obj
}

export function group(parent,x=0,y=0,z=0) {
  const obj=new T.Group()
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}

const map=new Uint8Array(64*64*4)
for(let i=0;i<4096;i++) {
  const d=Math.hypot((i%64)-31.5,Math.floor(i/64)-31.5)/32
  map[i*4+3]=Math.round(Math.max(0,1-d*d)**1.4*154)
}
const falloff=new T.DataTexture(map,64,64)
falloff.magFilter=T.LinearFilter
falloff.needsUpdate=true
const shadowPaint=new T.MeshBasicMaterial({map:falloff,transparent:true,depthWrite:false})
const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
export function shadow(root,w,d) {
  const shade=new T.Mesh(plane,shadowPaint)
  shade.scale.set(w,1,d)
  shade.position.y=.037
  root.add(shade)
  return shade
}

// Two beams on the road via a shared additive falloff map. This avoids a
// shadow-casting spotlight per vehicle in dense traffic.
const beams=new Uint8Array(64*64*4)
for(let i=0;i<4096;i++){
  const x=(i%64-31.5)/32, t=Math.floor(i/64)/63
  const u=(Math.abs(x)-.176)/(t*.7+.091)
  const intensity=Math.max(0,1-u*u)**2*(1-t)**1.6*Math.min(1,t*19)
  beams.set([255,241,182,Math.round(intensity*131)],i*4)
}
const beamMap=new T.DataTexture(beams,64,64)
beamMap.magFilter=T.LinearFilter
beamMap.needsUpdate=true
const headlamps=new T.MeshBasicMaterial({map:beamMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
export function beam(parent,length) {
  const node=new T.Mesh(plane,headlamps)
  node.scale.set(7.1,1,12)
  node.position.set(0,.043,-length*.5-5.9)
  parent.add(node)
  return node
}
