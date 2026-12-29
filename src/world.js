import {coast as makeCoast, wheelBase} from './coast.js'
import {Batch, brands, random, worldMaterial} from './atelier.js'
import {terrain, plants, ocean, streetLighting} from './terrain.js'
import {district} from './physics.js'

export const storefronts = [
  [345,30,0],[345,60,1],[75,30,2],[-105,30,3],[75,120,4],
  [165,-60,2],[255,-60,5],[-195,-60,0],[75,-240,6],[-15,210,6]
]
const white=0xfff7df,metal=0x37505e,glass=0x41637a,cream=0xeedbbf
const coastal=[0xffac99,0x89e2dd,0xffe6bd,0xf9d7ed,0xb1dce4,0xffda91]
const steel=[0xb1c1ce,0xd8f0ef,0xe6eeef,0x96c6d4]
const ochre=[0xfba945,0xdd6662,0x44b6af,0xf6cb71,0x95c18f,0xf79f86]
const pick=(a,rnd)=>a[Math.floor(rnd()*a.length)]
const rect=(x,z,w,h,d)=>({x,z,w,h,d})

// Lots are laid out before mesh creation so physical walls are available at spawn.
function makeSector(i,j,boxes) {
  const x=i+45,z=j+45,area=district({x,z}),seed=370000+i*781+j
  const rnd=random(seed),lots=[]
  const downtown=area==='Downtown',beach=area==='Ocean Beach',yard=area==='Industrial District'
  const farm=area==='Countryside',villa=area==='Rich Hills',havana=area==='Little Havana'
  for(const dx of [30,60]) for(const dz of [30,60]) {
    const a=i+dx,b=j+dz
    const shop=storefronts.find(([sx,sz])=>sx===a+15&&sz===b)
    const h=shop&&shop[2]===0&&a===330?16:shop&&a===330?10:
      downtown?24+Math.floor(rnd()*25)*3:beach?(rnd()>.68?33:9)+Math.floor(rnd()*6)*3:
      farm?6:villa?6+Math.floor(rnd()*2)*3:yard?10:6+Math.floor(rnd()*4)*3
    const w=shop?26:farm?17:20+Math.floor(rnd()*7),d=shop?26:farm?14:20+Math.floor(rnd()*7)
    const tint=pick(beach?coastal:havana?ochre:yard||downtown?steel:farm?[0xb24d38,0xe9cb84]:[0xfff3dd,0xfadfbc],rnd)
    const brand=shop?shop[2]:downtown?pick([7,13,15,12],rnd):beach?pick([5,8,11,16,17],rnd):havana?pick([9,10,17,14],rnd):14
    const kind=farm?(dx===60?'field':dz===30?'barn':'mill'):villa?'villa':yard?(dz===60?'containers':'storage'):downtown?'tower':beach?'hotel':'home'
    const lot={x:a+(shop?2:0),z:b,w,h,d,tint,brand,kind,shop:!!shop,style:Math.floor(rnd()*3)}
    lots.push(lot)
    if(shop) {
      const f=shop[0],height=4.6
      for(const s of [-1,1]){
        boxes.push(rect(f-.22,b+s*7.75,.44,height,10.5))
        boxes.push(rect(f-13,b+s*12.7,26,height,.6))
        boxes.push(rect(f-18,b+s*9,3.8,3.54,4))
        if(lot.brand===0){
          for(const row of [5,9])boxes.push(rect(f-row,b+s*9,1.72,1.02,2.72))
        }else{
          const rack=lot.brand===1
          boxes.push(rect(f-7,b+s*9,rack?5:7,rack?2.15:1.54,1.5))
        }
      }
      boxes.push(rect(f-25.75,b,.5,height,26),rect(f-12,b,1.5,1.1,12))
    }else if(kind==='containers'){
      for(const dz of [-6,0,6]) boxes.push(rect(a,b+dz,17,5,4))
    }else if(kind==='mill'){
      boxes.push(rect(a,b,5,13,5))
    }else if(kind!=='field') boxes.push(rect(a,b,w,h,d))
  }
  return {x,z,seed,area,lots}
}

function commercial(m,lot) {
  const {x,z,w,d,brand}=lot,f=x+w/2,y=4.6,accent=brands[brand][1]
  for(let k=0;k<5;k++)m.plane(x,.042,z+(k-2)*5.2,w,5.2,0xdacbbf,'floor')
  m.box(x,y-.2,z,w,.2,d,white)
  m.box(f-25.75,0,z,.5,y,d,0xe9d4c4)
  for(const s of [-1,1]){
    m.box(x,0,z+s*12.7,w,y,.6,cream)
    const c=z+s*7.75
    m.box(f-.22,0,c,.44,y,10.5,white)
    m.box(f-.22,.53,c,.51,3,9.8,glass)
    m.panel(f+.045,.54,c,9.78,2.98,1,white,'glass')
    for(const i of [-3,0,3])m.box(f-.22,.5,c+i,.58,3,.09,white)
    m.box(f-.28,0,z+s*2.66,.7,y,.32,accent)
    m.box(f-6,4.28,z+s*4,5,.13,.3,0xfff0c8,'lit')
  }
  m.box(f-12,0,z,1.5,1.1,12,accent)
  m.box(f-12,1.06,z,1.58,.13,12.18,white)
  m.box(f-12,1.18,z+1,.4,.35,1,metal)
  m.panel(f-25.47,1.4,z,9,2.25,1,white,'sign'+brand)
  m.box(f+1,3.75,z,3.3,.36,d+.1,accent)
  m.box(f+2.66,3.82,z,.05,.12,d,0xffdb93,'lit')
  m.panel(f+1.3,4.15,z,8.6,2.15,1,white,'sign'+brand)
  m.box(f+.95,4.12,z,.65,2.23,8.72,metal)
}
function building(m,l) {
  const {x,z,w,h,d,tint,kind,style,shop}=l
  if(shop) commercial(m,l)
  if(!shop&&kind==='field') {
    m.plane(x,.026,z,26,25,0xb09058)
    for(let i=-11;i<13;i+=3)m.box(x,.04,z+i,23,.26,1.7,0x6d903b)
    return
  }
  if(!shop&&kind==='mill') {
    m.rod([x,0,z],[x,13,z],2.7,2.2,0xd9dede,10)
    m.rod([x,13,z],[x,14.5,z],2.4,.05,0xb95842,10)
    return
  }
  if(!shop&&kind==='containers'){
    for(const dz of [-6,0,6]) {
      const shade=[0xac523f,0x376c81,0xd69644][dz/6+1]
      m.box(x,.01,z+dz,17,2.4,4,shade)
      m.box(x,2.48,z+dz,17,2.4,4,dz===0?0x54765e:shade)
    }
    return
  }
  const trim=kind==='storage'?metal:white
  if(!shop){
    if(kind==='storage'||kind==='barn'){
      m.box(x,0,z,w,h,d,tint,'wall3')
      m.box(x,0,z,w+.1,h*.6,d+.1,tint)
    }else{
      m.box(x,0,z,w,4.6,d,style===0?0x517083:0x395679,'wall0')
      for(const s of [-1,1]){
        m.panel(x+s*(w*.5+.03),.32,z,d-.4,3.45,s>0?1:3,white,'glass')
        m.panel(x,.32,z+s*(d*.5+.03),w-.4,3.45,s>0?0:2,white,'glass')
      }
      m.box(x,.01,z,w+.32,.32,d+.32,cream)
      m.box(x,3.96,z,w+.9,.61,d+.9,tint)
    }
  }
  if(shop||!['storage','barn'].includes(kind)) {
    const wall=kind==='tower'?'wall0':kind==='villa'?'wall2':style===0?'wall1':'wall2'
    const top=Math.max(1,h-4.6)
    m.box(x,4.6,z,w,top,d,tint,wall,.66)
    if(kind==='tower'&&style!==0){
      m.box(x,h,z,w*.78,h*.16,d*.8,style===2?0x47879c:0x679fb0,'wall0')
      m.box(x,h*1.16,z,w*.8,.56,d*.82,0x7eefff,'lit')
      if(style===2)m.rod([x,h*1.16,z],[x,h*1.32,z],.31,.08,metal,5)
    }
  }
  m.box(x,h,z,w+.74,.44,d+.74,trim)
  if(kind==='tower'||kind==='hotel') {
    m.box(x,h+.44,z,w*.46,2,d*.47,cream)
    m.box(x,h-.36,z,w+.2,.32,d+.2,style===1?0xfc978d:0x5bd7e3,'lit')
  }
  if(!shop&&(kind==='home'||kind==='barn')){
    const a=w/2+.8,b=d/2+.8
    m.face([x-a,h+.44,z+b],[x+a,h+.44,z+b],[x+a,h+3,z],[x-a,h+3,z],0xb6543f)
    m.face([x+a,h+.44,z-b],[x-a,h+.44,z-b],[x-a,h+3,z],[x+a,h+3,z],0xde7045)
    for(const s of [-1,1]){
      const f=x+s*a,ridge=[f,h+3,z]
      m.face([f,h+.44,z+s*b],[f,h+.44,z-s*b],ridge,ridge,tint)
    }
  }
}
function stock(m,l) {
  const {x,z,w,brand}=l,f=x+w/2,accent=brands[brand][1]
  for(const s of [-1,1]){
    const c=z+s*9
    m.box(f-18,0,c,3,3.54,4,metal)
    for(let q=0;q<4;q++) {
      m.box(f-16.5,.42+.74*q,c,.86,.09,4,cream)
      for(let k=0;k<5;k++)m.box(f-16.28,.5+.74*q,c+k*.68-1.35,.3,.38,.42,coastal[(q+k)%6])
    }
    m.panel(f-1.12,1,z+s*7.7,5.4,1.35,3,white,'sign'+brand)
    if(brand===0){
      for(const row of [5,9]){
        const a=f-row
        m.box(a,0,c,.17,.81,.17,metal)
        m.box(a,.81,c,1.7,.09,1.7,0x9c6546)
        m.box(a,.9,c,.31,.32,.31,cream)
        m.rod([a,.99,c],[a,1.46,c],.07,.19,0x42a289)
        for(const k of [-1,1]){
          m.box(a,0,c+1.1*k,1.08,.5,.48,accent)
          m.box(a,.5,c+1.3*k,1.08,.59,.12,accent)
        }
        m.box(a,2.68,c,.04,1.52,.04,metal)
        m.rod([a,2.62,c],[a,2.9,c],.44,.12,accent)
        m.box(a,2.55,c,.34,.17,.34,0xffbc57,'lit')
      }
    }else if(brand===1){
      m.box(f-7,0,c,5,.17,1.5,cream)
      for(const d of [1,-1])m.box(f-7+d*2.3,0,c,.1,2.12,.1,metal)
      m.box(f-7,2.12,c,4.72,.1,.1,metal)
      for(let i=0;i<11;i++){
        const a=f-9+i*.39,hue=ochre[i%6]
        m.box(a,1.89,c,.08,.28,.08,metal)
        m.box(a,.6,c,.2,1.34,.66,hue)
        m.box(a,1.55,c,.2,.28,1.04,hue)
      }
    }else if(brand===2){
      for(const row of [6,8,10]){
        const a=f-row
        for(let q=0;q<4;q++) {
          m.rod([a,.34*q,c],[a,.34*q+.31,c],.65,.65,0x202331,10)
          m.rod([a,.34*q+.31,c],[a,.34*q+.33,c],.65,.32,0x181921,10)
        }
      }
      m.box(f-4,0,c,1.02,1.72,2.3,accent)
      for(let i=0;i<5;i++)m.box(f-3.48,.24+i*.32,c,.02,.04,2,metal)
    }else{
      m.box(f-7,0,c,7,1.16,1.4,accent)
      m.box(f-7,1.16,c,7.08,.08,1.48,white)
      if(brand===4){
        m.box(f-7,0,c+.73*s,.98,2.42,.14,accent)
        m.box(f-7,1.89,c+.61*s,.71,.2,.14,white)
        m.box(f-7,1.63,c+.61*s,.2,.71,.14,white)
      }
      for(let i=0;i<6;i++){
        const a=f-9.5+i
        m.box(a,1.24,c,.4,.29,.45,coastal[(i+brand)%6])
        m.box(a,1.53,c,.33,.22,.39,cream)
      }
    }
    if(brand===6){
      m.box(f+2.1,.04,c,.79,1.18,1.28,accent)
      m.box(f+2.1,1.22,c,.71,.68,1.24,metal)
      m.box(f+2.45,1.39,c,.05,.34,.87,0x76dce5,'lit')
      m.box(f+2.1,1.9,c,.82,.11,1.3,white)
    }
  }
}

function neighbourhood(m,s) {
  // Fabric pennants across Little Havana's shopping streets.
  if(s.area==='Little Havana'){
    for(const span of [-24,24]) {
      const sx=s.x+span,sz=s.z+45
      const pt=i=>[sx,5.42+Math.pow((i-12)*.086,2),sz-10.5+i*.875]
      for(const k of [0,24])m.rod([sx,0,pt(k)[2]],pt(k),.085,.053,metal)
      for(let i=0;i<24;i++){
        const a=pt(i),b=pt(i+1)
        const tip=[sx,b[1]-.78,(a[2]+b[2])/2]
        m.rod(a,b,.025,.025,metal,3)
        m.face(a,b,tip,tip,ochre[i%6])
        m.face(b,a,tip,tip,ochre[i%6])
      }
    }
  }
  if(s.area==='Industrial District'&&s.x<-200&&s.z>140){
    const x=s.x+15,z=s.z-15
    const hue=0xe89d32
    m.box(x,10,z,2.8,24,3.2,hue)
    m.box(x+3,29,z,2.8,2.38,3.3,glass)
    m.box(x+7,31.4,z,41,1.09,2.9,hue)
    m.box(x-12,29.8,z,5,2.3,3.48,metal)
    m.box(x,32,z,1.39,6,1.7,hue)
    m.rod([x-12,32,z],[x,38,z],.1,.1,metal)
    m.rod([x+26,32,z],[x,38,z],.1,.1,metal)
    for(const d of [-1,1])m.rod([x+22,32,z+d],[x+22,21,z+d],.08,.08,metal)
    m.box(x+22,20,z,1.34,1.17,2.34,hue)
  }
}
function villaDetail(m,l){
  const {x,z,w,h,d,tint,style}=l
  const a=w/2,b=d/2
  for(const s of [-1,1]){
    m.box(x+s*(a+.17),0,z-b*.57,.68,3.94,d*.34,tint)
    m.box(x+s*(a+.17),.19,z-b*.57,.75,3.18,d*.3,0x915d42)
    for(let i=0;i<10;i++)m.box(x+s*(a+.17),.3+i*.31,z-b*.57,.81,.05,d*.3,0x5d4238)
    m.box(x+s*(a+.85),.02,z+b*.58,.89,.47,d*.33,white)
    m.box(x+s*(a+.85),.46,z+b*.58,.74,.6,d*.31,0x477736)
    m.box(x,0,z+s*(b+.76),w*.77,.94,.73,0x3d7438)
    m.box(x+a*.52,0,z+s*b,w*.42,4.04,.6,0xbb9d7a)
    m.box(x+a*.52,.78,z+s*b,w*.34,2.34,.7,glass)
    m.box(x+a*.52,.59,z+s*b,w*.37,.19,.88,cream)
    m.box(x-a*.43,3.82,z+s*(b+.45),w*.48,.42,1.92,0xa17556)
  }
  if(style!==1) {
    m.box(x+a*.51,h+.43,z,w*.33,2.51,d*.52,tint,'wall2')
    m.box(x+a*.51,h+2.91,z,w*.36,.24,d*.57,white)
  }
}

function decorate(m,l) {
  const {x,z,w,h,d,brand,kind,style,shop}=l
  const a=w*.5,b=d*.5,f=x+a,accent=brands[brand][1]
  if(!shop&&kind==='villa') villaDetail(m,l)
  if(!shop&&kind==='mill') {
    for(const y of [2,5,8,11])m.rod([x,y,z],[x,y+.28,z],2.85-y*.04,2.86-y*.04,metal,10)
    return
  }
  if(!shop&&kind==='field')return
  if(!shop&&kind==='containers'){
    for(const k of [-6,0,6]) for(let i=-8;i<=8;i++)m.box(x+i,.05,z+k,.09,4.82,4.09,0x294656)
    return
  }
  if(!shop&&(kind==='storage'||kind==='barn')){
    for(const s of [1,-1]){
      m.box(x+s*a,0,z,.11,5,9,0x5b6068)
      for(let i=0;i<5;i++)m.box(x+s*a,i,z,.16,.052,9,metal)
    }
    m.panel(f+.15,5.24,z,6,1.5,1,white,'sign'+brand)
    if(kind==='storage'&&style===2){
      for(const r of [0,3]){
        const c=x-a+3
        m.rod([c,h,z+r],[c,h+18,z+r],1.2,.9,0xa14a43,8)
        for(const y of [10,14,17])m.rod([c,h+y,z+r],[c,h+y+1,z+r],1.16,1.14,cream,8)
      }
    }
    return
  }
  if(!shop){
    for(const u of [-1,1]){
      for(const r of [-1,-.5,0,.5,1]) m.box(x+r*(a-.28),0,z+u*b,.55,4,.8,white)
      m.box(x+u*a,0,z,.11,3.62,4.8,metal)
      m.box(x+u*a,0,z,.14,3.42,4.4,0x22516c)
      m.box(x+u*a,0,z,.19,3.42,.11,cream)
      m.box(x+u*(a+.6),3.48,z,2.26,.26,d*.92,kind==='villa'?white:accent)
    }
    if(kind!=='villa'){
      m.panel(f+.08,4.18,z,7.6,1.9,1,white,'sign'+brand)
      m.panel(x,4.18,z+b+.04,7.6,1.9,0,white,'sign'+brand)
      m.panel(x-a-.08,4.18,z,7.6,1.9,3,white,'sign'+brand)
    }
  }else{
    stock(m,l)
  }
  if(kind==='hotel'||kind==='tower'||kind==='villa') {
    const highrise=kind==='tower'
    for(let y=7;y<h-.3;y+=highrise?9.3:3.15){
      m.box(x,y,z,w+1,.22,d+1,white)
      if(!highrise&&style!==0)m.box(f+.51,y+.22,z,.09,.5,d+.75,style===1?0x709ea0:0x60879f)
    }
    for(const s of [-1,1]) {
      m.box(x+s*(a-1),4.6,z,1,h-3,d+1.1,white)
      m.box(x,4.6,z+s*(b-1.7),w+1.1,h-3,1,white)
    }
    if(kind==='hotel'){
      const bx=f+1.55, bz=z+b-2, ht=Math.min(7,h-4.1)
      m.box(bx,4.3,bz,2.25,ht,.54,metal)
      const blade=(brand===0?1:brand===1?0:brand%7)
      m.panel(bx,4.32,bz+.28,2.22,ht-.04,0,white,'blade'+blade)
      m.panel(bx,4.32,bz-.28,2.22,ht-.04,2,white,'blade'+blade)
      m.box(bx+1.13,4.3,bz,.08,ht,.44,blade%2?0x76f8ff:0xff7197,'lit')
    }
  }
}

function street(m,s) {
  const {x,z}=s
  for(const dx of [-36,36]){
    const side=Math.sign(dx)
    const a=x+dx+.48*side,b=z+14
    m.rod([a,0,b],[a,6.8,b],.13,.073,metal)
    m.rod([a,6.7,b],[a+side*2,7.25,b],.086,.072,metal)
    m.box(a+side*2,7.2,b,1.24,.16,.45,metal)
    m.box(a+side*2,7.12,b,1.12,.1,.37,0xffde95,'lit')
    const k=x+side*35,c=z-35
    m.rod([k,0,c],[k,5.9,c],.13,.104,metal)
    m.box(k+side*3.55,5.72,c,7.22,.14,.14,metal)
    m.box(k+side*6.67,4.51,c,.52,1.33,.44,0x2a3c43)
    for(let i=0;i<3;i++){
      const hue=[0x42f5a3,0x977042,0x894753][i]
      m.box(k+side*6.67,4.62+i*.4,c,.29,.29,.5,hue,i?'flat':'lit')
    }
    m.box(k,3.38,c,2.2,.55,.13,0x2a7865)
    if(k===350)m.panel(k,3.39,c+.07,2.17,.53,0,white,'sign19')
    const seat=z-13
    m.box(a,.43,seat,.69,.13,2.45,0xab6c43)
    m.box(a-side*.32,.6,seat,.12,.4,2.45,0xb57a53)
    for(const sign of [1,-1])m.box(a,0,seat+sign,.5,.4,.11,metal)
  }
}
const evictionHouse=rect(381,-111,10,4.5,12)
function cottage(b) {
  const {x,z}=evictionHouse
  b.box(x,0,z,10,4.5,12,0x49a0c7)
  b.box(x,4.36,z,11,.48,13,white)
  b.box(376,.02,z,.11,2.86,1.82,0x784a37)
  b.box(375.9,1.24,z,.12,.6,.47,white)
  b.box(375.83,1.63,z,.06,.11,.44,0xe73548)
  for(const k of [-1,1]){
    b.box(376,1.01,z+k*3,.15,1.56,2.14,white)
    b.box(376,1.16,z+k*3,.18,1.26,1.86,glass)
    b.box(376,1.16,z+k*3,.21,1.26,.09,white)
    b.box(375.2,0,z+k*5,.22,3.2,.22,white)
  }
  b.box(375.6,3.2,z,2,.18,11.3,cream)
}

// The renderer streams detail separately. The complete collision map is
// available to Rapier even for a sector that is currently out of sight.
export function buildLayout() {
  const boxes=[],sectors=[]
  for(let i=-360;i<360;i+=90)for(let j=-360;j<360;j+=90){
    sectors.push(makeSector(i,j,boxes))
  }
  boxes.push({...wheelBase},{...evictionHouse})
  const fixtures=[]
  const post=(x,z,r=.125)=>fixtures.push({x,z,r,h:5})
  for(const {x,z} of sectors){
    for(const side of [-1,1]){
      const a=x+36.48*side
      post(a,z+14)
      post(x+side*35,z-35)
      fixtures.push(rect(a,z-13,.66,.84,2.4))
      for(const dz of [-29,-2,29])post(x+side*35.6,z+dz,.22)
      for(const dx of [-21,19])post(x+dx,z+side*35.5,.22)
    }
    if(x===315)for(const dz of [-29,-2,29])post(dz===-2?382:370.8,z+dz,.22)
  }
  return {boxes,sectors,fixtures}
}

export function createWorld(scene) {
  const material=worldMaterial(),{boxes,sectors,fixtures}=buildLayout()
  terrain(scene,material)
  const cullPlants=plants(scene,material),wave=ocean(scene),lighting=streetLighting(scene)
  for(const s of sectors){
    const m=new Batch()
    for(const lot of s.lots)building(m,lot)
    s.mass=m.mesh(material)
    scene.add(s.mass)
  }
  const seaside=makeCoast(scene,material)
  const coast=new Batch()
  cottage(coast)
  scene.add(coast.mesh(material))
  function stream(s){
    const m=new Batch()
    for(const lot of s.lots)decorate(m,lot)
    street(m,s)
    neighbourhood(m,s)
    s.mesh=m.mesh(material)
    scene.add(s.mesh)
  }
  function update(x,z,time,night,quality=1) {
    seaside(time,x,z,quality)
    lighting(night);wave(time,night);cullPlants(x,z,quality)
    material.emissiveIntensity=.12+night*1.75
    const queue=[]
    for(const s of sectors){
      s.dist=Math.hypot(s.x-x,s.z-z)
      s.mass.visible=s.dist<330+quality*140
      s.mass.castShadow=s.dist<154
      const distance=125+quality*77
      if(s.dist<distance&&!s.mesh)queue.push(s)
      if(s.mesh) {
        s.mesh.visible=s.dist<distance+20
        s.mesh.castShadow=s.dist<141
        if(s.dist>distance+85) {
          scene.remove(s.mesh)
          s.mesh.geometry.dispose()
          s.mesh=null
        }
      }
    }
    queue.sort((a,b)=>a.dist-b.dist)
    for(let i=0;i<queue.length;i++)if(i===0||queue[i].dist<82)stream(queue[i])
  }
  return {boxes,fixtures,update}
}
