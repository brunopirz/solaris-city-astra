// Geometry & original texture atlas shared by every streamed block.
import * as T from 'three'
export function random(seed) {
  return () => ((seed = (Math.imul(1664525,seed) + 1013904223) >>> 0) / 4294967296)
}
const uv = {}
const colors = new Map()
const color = c => {
  if(!colors.has(c)) colors.set(c, new T.Color(c))
  return colors.get(c)
}
const size = 2048
export const brands = [
  ['CORAL','#af3552','#ffe6ac'], ['É T E R','#241936','#ffa8ee'], ['PISTA','#ffbb37','#142442'],
  ['IMPACTO','#394059','#ffab5a'], ['✚  VITA','#168d89','#ffffff'], ['MARÉ','#243369','#78ffff'],
  ['LUME','#fc773f','#fffad6'], ['ORBE BANK','#194a5e','#fbf8d4'], ['CASCATA','#147f9b','#fcf4de'],
  ['RITMO','#4d265b','#ffa055'], ['SALSA','#f35152','#fffaca'], ['LAGUNA','#a84977','#ffdfad'],
  ['SOLARIS','#142643','#ff955c'],['VÉRTICE','#114554','#bbf6e3'],['NAU','#304776','#fffff9'],
  ['ATLAS','#375161','#ffffff'],['PALMA','#046868','#faffa8'],['BRISA','#da655c','#fff2ce'],
  ['AZUL','#15445d','#98f6ff'],['OCEAN DR','#305f55','#f9ffff']
]
function canvas(w,h) {
  const e=document.createElement('canvas')
  e.width=w;e.height=h
  return e.getContext('2d')
}
export function worldMaterial() {
  const rnd=random(118)
  const base=canvas(size,size), glow=canvas(size,size)
  base.fillStyle='#ffffff';base.fillRect(0,0,size,size)
  glow.fillStyle='#000';glow.fillRect(0,0,size,size)
  const rect=(name,x,y,w,h,b=1)=>uv[name]=[(x+b)/size,1-(y+h-b)/size,(w-2*b)/size,(h-2*b)/size]
  rect('flat',16,1728,48,48)
  rect('lit',112,1728,48,48)
  glow.fillStyle='#fff';glow.fillRect(96,1710,80,80)
  // Continuous glass curtain, punched windows, deco hotel, concrete industrial ribbing.
  for(let j=0;j<4;j++) {
    const x=512*j
    rect('wall'+j,x,0,512,1024)
    for(let row=0;row<16;row++)for(let col=0;col<8;col++) {
      const a=x+64*col,b=64*row
      const dx=[1,12,3,6][j],dy=[3,10,10,18][j]
      const width=64-2*dx,height=64-2*dy
      base.fillStyle=j===0?'#53939b':j===3?'#c3d1db':'white'
      base.fillRect(a,b,64,64)
      base.fillStyle='rgba(20,26,51,0.16)'
      base.fillRect(a,b,64,6);base.fillRect(a,b,2,64)
      base.fillStyle='#7a8887'
      base.fillRect(a+dx-1,b+dy-2,width+2,height+4)
      const g=base.createLinearGradient(a,b+dy,a+12,b+64-dy)
      g.addColorStop(0,j===0?'#70adbc':'#527189')
      g.addColorStop(.65,j===0?'#47708b':'#1c384e')
      g.addColorStop(1,j===0?'#294667':'#3a5158')
      base.fillStyle=g;base.fillRect(a+dx,b+dy,width,height)
      if(rnd()<.48) {
        base.fillStyle='rgba(252,214,180,0.21)'
        base.fillRect(a+dx,b+dy,width,height*rnd())
      }
      base.fillStyle='rgba(250,255,250,0.36)'
      if(j>0)base.fillRect(a+31,b+dy,2,height)
      base.fillRect(a+dx,b+dy+height*.21,width,1)
      if(j===2) {
        base.fillStyle='#eef1f2';base.fillRect(a,b+51,64,3)
        base.fillStyle='#a4aab0';base.fillRect(a,b+54,64,7)
      }
      if(rnd()<.45) {
        glow.fillStyle=['#ffcf84','#abf2ff','#ffecce','#dd9061','#6495b1'][Math.floor(rnd()*5)]
        glow.fillRect(a+dx,b+dy,width*.46,height);glow.fillRect(a+34,b+dy,width*.46,height)
      }
    }
  }
  brands.forEach(([name,bg,fg],i)=>{
    const x=(i%4)*512,y=1024+Math.floor(i/4)*128
    rect('sign'+i,x,y,512,128,3)
    for(const c of [base,glow]) {
      c.fillStyle=c===base?bg:'#100d1f';c.fillRect(x,y,512,128)
      c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
      c.font=(i%3===0?'italic ':'')+'900 89px sans-serif'
      c.fillText(name,x+256,y+67,466)
      c.fillRect(x+8,y+6,496,3);c.fillRect(x+8,y+119,496,3)
    }
  })
  ;['HOTEL','CORAL','MARÉ','SOL','BAR','DISCO','LUZ'].forEach((name,i)=>{
    const x=320+i*112,y=1664
    rect('blade'+i,x,y,112,384,2)
    for(const c of [base,glow]) {
      c.fillStyle=c===base?'#263251':'#3c2746';c.fillRect(x,y,112,384)
      c.strokeStyle=c.fillStyle=i%2?'#72fbff':'#ff7d97'
      c.shadowColor=c.fillStyle;c.shadowBlur=15;c.lineWidth=4
      c.strokeRect(x+8,y+8,96,368)
      c.font='bold 64px sans-serif';c.textAlign='center';c.textBaseline='middle'
      for(let ch=0;ch<name.length;ch++) c.fillText(name[ch],x+56,y+24+(ch+.5)*336/name.length)
      c.shadowBlur=0
    }
  })
  rect('banner',1160,1668,170,368,2)
  const grad=base.createLinearGradient(0,1668,0,2036)
  grad.addColorStop(0,'#fece50');grad.addColorStop(.38,'#ff5f69');grad.addColorStop(1,'#285070')
  base.fillStyle=grad;base.fillRect(1160,1668,170,368)
  base.fillStyle='#ffeda1';base.beginPath();base.arc(1245,1770,58,0,Math.PI*2);base.fill()
  for(let i=0;i<6;i++){
    base.fillStyle=i%2?'#3199a4':'#1c607e'
    base.fillRect(1160,1784+i*13,170,i*2+3)
  }
  base.textAlign='center';base.textBaseline='middle'
  base.fillStyle='#fff9e4'
  base.font='bold 49px sans-serif';base.fillText('OCEAN',1245,1902,156);base.fillText('BEACH',1245,1955,156)
  base.fillRect(1170,2002,150,4)
  rect('glass',1360,1668,672,216,3)
  const shopfront=base.createLinearGradient(1360,1668,1360,1884)
  shopfront.addColorStop(0,'#427583')
  shopfront.addColorStop(.46,'#659aa9')
  shopfront.addColorStop(.66,'#325372')
  shopfront.addColorStop(1,'#254456')
  base.fillStyle=shopfront;base.fillRect(1360,1668,672,216)
  for(let i=0;i<6;i++){
    const left=1360+i*112
    if(i===4||i===1){
      base.fillStyle='#4f8690';base.fillRect(left,1668,112,212)
      base.fillStyle='#f1cb98';base.fillRect(left+16,1762,80,5)
      base.fillStyle='#e0a989';base.fillRect(left+16,1774,80,2)
    }
    base.fillStyle='rgba(24,33,50,.4)'
    base.fillRect(left,1810,112,74)
    for(let j=0;j<4;j++){
      const x=left+24*j+6,h=9+rnd()*44
      base.fillStyle='rgba(16,32,43,.52)';base.fillRect(x,1862-h,21,h)
    }
    const shine=glow.createLinearGradient(0,1680,0,1870)
    shine.addColorStop(0,'#e6af7c');shine.addColorStop(.28,'#85544e');shine.addColorStop(.77,'#341f30');shine.addColorStop(1,'#080a11')
    glow.fillStyle=shine;glow.fillRect(left+2,1672,108,205)
    glow.fillStyle='#e5cdac';glow.fillRect(left+20,1685,72,5)
  }
  base.save()
  base.beginPath();base.rect(1360,1668,672,216);base.clip()
  for(let i=0;i<9;i++){
    const left=1360+i*90
    base.fillStyle=i%2===0?'rgba(223,254,255,.115)':'rgba(193,236,249,.06)'
    base.beginPath();base.moveTo(left,1668);base.lineTo(left+26,1668)
    base.lineTo(left-114,1884);base.lineTo(left-140,1884);base.closePath();base.fill()
  }
  base.restore()
  for(let i=0;i<6;i++){
    for(const c of [base,glow]){
      c.fillStyle='#25364a';c.fillRect(1360+i*112,1668,5,216)
      c.fillRect(1360,1702,672,6)
    }
  }
  rect('floor',1360,1900,660,132,2)
  for(let i=0;i<30;i++)for(let j=0;j<6;j++){
    base.fillStyle=(i+j)%2?'#fffaf4':'#e6dccc'
    base.fillRect(1360+22*i,1900+22*j,22,22)
  }
  const tex=c=>{
    const m=new T.CanvasTexture(c.canvas)
    m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
    return m
  }
  return new T.MeshStandardMaterial({map:tex(base),vertexColors:true,emissive:0xffffff,emissiveMap:tex(glow),emissiveIntensity:.2,roughness:.72})
}
export function paving(type){
  const rnd=random(1214),s=512,c=canvas(s,s)
  c.fillStyle=({asphalt:'#535462',pavers:'#d7caba',grass:'#8eb35d',sand:'#ffe0ac'})[type]
  c.fillRect(0,0,s,s)
  if(type==='pavers'){
    for(let i=0;i<s;i+=64)for(let j=0;j<s;j+=64) {
      c.fillStyle='rgba(80,58,49,'+rnd()*.075+')';c.fillRect(i,j,64,64)
      c.lineWidth=1;c.strokeStyle='#a39789';c.strokeRect(i+.5,j+.5,63,63)
      c.strokeStyle='#ebe2d1';c.strokeRect(i+1.5,j+1.5,61,61)
    }
  }
  const img=c.getImageData(0,0,s,s)
  for(let i=0;i<img.data.length;i+=4) {
    const val=(rnd()-.5)*(type==='pavers'?14:type==='sand'?21:39)
    for(let j=i;j<i+3;j++) img.data[j]+=val
  }
  c.putImageData(img,0,0)
  const map=new T.CanvasTexture(c.canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace
  return new T.MeshStandardMaterial({map,roughness:.95,vertexColors:true})
}
const v=new T.Vector3(),u=new T.Vector3(),n=new T.Vector3()
// Quads are indexed, with optional corner tint for baked ambient occlusion.
export class Batch {
  p=[]; n=[]; uv=[]; c=[]; i=[]
  face(a,b,c,d,tint,mat='flat',sx=1,sy=1,ao=1){
    u.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    v.set(d[0]-a[0],d[1]-a[1],d[2]-a[2])
    n.crossVectors(u,v).normalize()
    const start=this.p.length/3
    const [x,y,w,h]=uv[mat]||[0,0,1,1],co=color(tint)
    this.i.push(start,start+1,start+2,start,start+2,start+3)
    this.uv.push(x,y,x+sx*w,y,x+sx*w,y+sy*h,x,y+sy*h)
    for(const p of [a,b,c,d]){
      const m=p===a||p===b?ao:1
      this.p.push(...p);this.n.push(n.x,n.y,n.z);this.c.push(co.r*m,co.g*m,co.b*m)
    }
  }
  // Panel orientation 0 faces +z, 1 faces +x, 2 faces -z, 3 faces -x
  panel(x,y,z,w,h,side,tint,mat,sx,sy,ao) {
    const dx=[1,0,-1,0][side]*w*.5,dz=[0,-1,0,1][side]*w*.5,t=y+h
    this.face([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,t,z+dz],[x-dx,t,z-dz],tint,mat,sx,sy,ao)
  }
  plane(x,y,z,w,d,tint,mat,sx,sy) {
    const a=w*.5,b=d*.5
    this.face([x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b],[x-a,y,z-b],tint,mat,sx,sy)
  }
  box(x,y,z,w,h,d,tint,mat='flat',ao=.78) {
    const a=w*.5,b=d*.5,wall=mat.startsWith('wall')
    const tx=wall?Math.min(8,Math.round(w/3.3))/8:1,tz=wall?Math.min(8,Math.round(d/3.3))/8:1
    const ty=wall?Math.min(16,Math.max(1,Math.round(h/3.1)))/16:1
    this.panel(x,y,z+b,w,h,0,tint,mat,tx,ty,ao)
    this.panel(x+a,y,z,d,h,1,tint,mat,tz,ty,ao)
    this.panel(x,y,z-b,w,h,2,tint,mat,tx,ty,ao)
    this.panel(x-a,y,z,d,h,3,tint,mat,tz,ty,ao)
    this.plane(x,y+h,z,w,d,tint,wall?'flat':mat)
    if(y>.1)this.face([x-a,y,z-b],[x+a,y,z-b],[x+a,y,z+b],[x-a,y,z+b],tint,wall?'flat':mat,1,1,.7)
  }
  rod(a,b,r,top,tint,count=6,mat='flat') {
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize()
    const p=new T.Vector3(Math.abs(axis.x)>.9?0:1,Math.abs(axis.x)>.9?1:0,0).cross(axis).normalize()
    const q=new T.Vector3().crossVectors(axis,p)
    let prev,tip
    for(let i=0;i<=count;i++){
      const t=i*2*Math.PI/count
      const off=p.clone().multiplyScalar(Math.cos(t)).addScaledVector(q,Math.sin(t))
      const c=new T.Vector3().fromArray(a).addScaledVector(off,r).toArray()
      const d=new T.Vector3().fromArray(b).addScaledVector(off,top).toArray()
      if(i)this.face(prev,c,d,tip,tint,mat,1,1,.72)
      prev=c;tip=d
    }
  }
  geometry(){
    const g=new T.BufferGeometry()
    for(const [name,arr,sz] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]]) g.setAttribute(name,new T.Float32BufferAttribute(arr,sz))
    g.setIndex(this.i);g.computeBoundingSphere()
    return g
  }
  mesh(material,cast=true){
    const mesh=new T.Mesh(this.geometry(),material)
    mesh.castShadow=cast;mesh.receiveShadow=true
    return mesh
  }
}
