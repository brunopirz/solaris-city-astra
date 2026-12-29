import * as T from 'three'
import {Part,group,add,paint,surface,shadow} from './geometry.js'

const cream=0xffe5b3, gold=0xf0ae4f, sole=0xfff1db, ink=0x182032
const shirts=[[-.04,.39,.255],[.13,.36,.23],[.34,.43,.28],[.49,.49,.26],[.56,.26,.19]]

// Project a hand-drawn frond pattern onto the changing radius of the shirt.
function hibiscus(part) {
  for(const face of [-1,1]) {
    function project(x,y) {
      const i=shirts.findIndex(a=>a[0]>=y)
      const [a,w0,d0]=shirts[i-1], [b,w1,d1]=shirts[i]
      const t=(y-a)/(b-a), w=(w0+(w1-w0)*t)/2, d=(d0+(d1-d0)*t)/2
      const u=Math.abs(x)/w
      const v=u<.693 ? 1-u*.106 : .927-(u-.693)
      return [x,y,face*(d*v+.006)]
    }
    for(let j=0;j<4;j++) for(let i=-1;i<=1;i++) {
      if(face===-1 && !i) continue
      const x=i*.105+(j%2?.006:-.006), y=.035+j*.124
      const s=(i+j)%2 ? -1 : 1
      const p=(u,v)=>project(x+s*(u*.81+v*.59),y+v*.81-u*.59)
      const c=(i+j)%3?cream:0xffac72
      part.tri(c,p(-.005,-.049),p(.005,-.042),p(0,.065))
      for(const k of [-1,1])for(let n=0;n<4;n++) {
        const t=n*.022-.045
        part.quad(c,p(0,t),p(k*.021,t+.01),p(k*(.032-.004*n),t+.041),p(0,t+.015))
      }
    }
  }
}

const bodyCache=new Map()
function template(role,variant) {
  const key=role+variant
  if(bodyCache.has(key))return bodyCache.get(key)
  const hero=role==='hero', officer=role==='police'||role==='agent', worker=role==='worker'
  const tourist=role==='tourist', apron=role==='merchant', gang=role==='gangster'
  const skin=[0xb96a46,0xe59d6d,0x81432e,0xf3bc90][variant]
  const hair=[0x241924,0x493128,0x201822,0xb97844][variant]
  const shirt=officer?0x203252:worker?0xe7751b:paint
  const pants=hero?0x222f49:officer?ink:tourist?0xe5c49d:[0x3a4255,0x466689,0xbd936c,0x334d55][variant]
  const body=new Part(), head=new Part()
  body.form(shirt,shirts,12,.53)
  body.form(skin,[[.512,.16,.15],[.66,.133,.14]],8)
  body.form(pants,[[-.102,.312,.205],[-.06,.35,.242],[.018,.36,.24]],10)
  if(hero) {
    hibiscus(body)
    body.form(cream,[[.54,.215,.191],[.585,.202,.176]],10)
    body.tri(skin,[0,.347,-.152],[.08,.56,-.106],[-.08,.56,-.106])
    for(const s of [-1,1]){
      body.tri(cream,[s*.085,.577,-.065],[s*.148,.413,-.138],[s*.04,.47,-.145])
      body.rod(gold,[s*.076,.548,-.108],[0,.412,-.154],.005)
    }
    for(let i=0;i<5;i++)body.box(cream,0,.01+.079*i,-.128-(i>1?.012:0),.011,.012,.012)
    body.box(0x784332,.108,-.02,.125,.058,.03,.009)
  }
  if(officer||worker) {
    for(const s of [-1,1]) body.box(worker?0xffde60:ink,s*.119,.35,0,.05,.375,.275)
    body.box(worker?0xead788:0x121828,0,.245,0,.41,.075,.285)
    if(officer){
      body.box(ink,0,.33,0,.329,.266,.295)
      body.box(gold,-.09,.408,-.153,.047,.065,.009)
      body.box(0xeaf4fb,0,.389,.15,.235,.034,.01)
    }
  }
  if(apron)body.box(0x354350,0,.168,-.125,.26,.56,.04)
  if(gang)body.form(ink,[[.45,.37,.316],[.591,.27,.224]],8)
  if(tourist) {
    body.box(0x5f453d,0,.304,.151,.32,.393,.174)
    body.box(0xcb824b,0,.273,.23,.263,.181,.071)
  }
  // Head, ear and temple detail. Origin is at the base of the neck.
  head.form(skin,[[.013,.112,.135,0,-.038],[.073,.197,.211,0,-.015],[.2,.209,.22],[.257,.171,.2]],10)
  head.form(hair,[[.079,.178,.098,0,.068],[.167,.218,.165,0,.039],[.219,.228,.239],[.257,.208,.241],[.292,.137,.17,-.013]],10)
  if(hero) {
    // Swept top over a cropped undercut, trimmed beard and gold ear stud.
    head.form(0x332231,[[.205,.203,.203,0,-.017],[.267,.242,.25,.009,-.024],[.31,.152,.17,-.017,-.037],[.316,.075,.046,-.035,-.067]],10)
    head.form(0x452828,[[.003,.105,.128,0,-.045],[.031,.158,.166,0,-.033],[.068,.194,.168,0,-.017]],10)
    head.box(gold,-.107,.087,.002,.02,.015,.018)
    for(let i=0;i<3;i++)head.box(0x4b3030,.087-i*.035,.275,-.093,.023,.041,.116,-.26,0,.42)
  }
  if(officer||worker||tourist||gang) {
    const hat=officer?ink:worker?0xffba1f:tourist?0xe4b971:paint
    head.form(hat,[[.193,.257,.275],[.265,.252,.267],[.312,.15,.174]],10)
    head.box(hat,0,.196,gang?.115:-.141,.207,.023,.123)
    if(tourist)head.form(hat,[[.191,.38,.399],[.207,.38,.399]])
  } else if(variant===3) {
    head.form(hair,[[-.115,.255,.109,0,.099],[.097,.268,.175,0,.083],[.23,.243,.166,0,.049]],8)
  }
  for(const s of [-1,1]) {
    head.box(skin,s*.103,.113,-.002,.029,.06,.041)
    if(hero||officer||tourist) {
      head.box(ink,s*.05,.145,-.107,.088,.052,.032,0,-s*.172,0)
      head.box(0x80adc2,s*.05,.155,-.124,.071,.009,.005,0,-s*.172,0)
      head.box(gold,s*.104,.154,-.05,.008,.009,.119)
    } else head.box(ink,s*.045,.142,-.107,.021,.022,.014)
    head.box(hair,s*.048,.176,-.108,.066,.014,.009,0,-s*.21,s*.09)
  }
  head.box(skin,0,.113,-.118,.031,.045,.037,.21)
  head.box(0x643636,0,.07,-.123,.056,.008,.009)
  const limbs=[-1,1].map(s=>{
    const arm=new Part(),hand=new Part(),thigh=new Part(),shin=new Part()
    arm.form(skin,[[-.325,.087,.09],[-.222,.119,.124],[-.105,.108,.116]],8)
    arm.form(shirt,[[-.188,.144,.155],[-.112,.15,.174],[.013,.14,.158],[.058,.068,.096,-.02*s]],8)
    if(hero){
      arm.form(cream,[[-.186,.151,.161],[-.166,.152,.166]],8)
      for(let i=0;i<3;i++)arm.box(cream,0,-.112+.044*i,.078,.061,.012,.01,0,0,s*.65)
    }
    hand.form(skin,[[-.284,.064,.068],[-.134,.091,.096],[-.064,.099,.102],[.014,.086,.09]],8)
    hand.form(skin,[[-.37,.064,.069],[-.342,.087,.11],[-.285,.075,.09],[-.249,.066,.065]],8)
    hand.box(skin,-s*.033,-.296,-.038,.034,.081,.048,.51)
    if(hero) {
      hand.rod(s<0?gold:ink,[0,-.25,0],[0,-.216,0],.043,10)
      if(s<0)hand.rod(ink,[-.036,-.233,0],[-.048,-.233,0],.028,10)
      else for(let i=0;i<2;i++)hand.rod(0x583936,[0,-.117-i*.026,0],[0,-.105-i*.026,0],.052,8)
    }
    thigh.form(pants,[[-.465,.133,.147],[-.382,.141,.169],[-.144,.179,.213],[.011,.17,.199]],8)
    shin.form(tourist?skin:pants,[[-.395,.102,.118],[-.16,.136,.159,0,.016],[-.032,.124,.13],[.033,.126,.146]],8)
    if(hero) {
      thigh.box(0x2f3b54,0,-.134,.091,.115,.125,.024)
      shin.form(0x415069,[[-.374,.12,.14],[-.336,.125,.143]])
    }
    shin.form(officer?ink:sole,[[-.495,.138,.276,0,-.047],[-.46,.14,.284,0,-.047]],10)
    shin.form(officer?ink:hero?0xd8c9b4:0x323442,[[-.46,.136,.276,0,-.047],[-.418,.135,.25,0,-.042],[-.373,.109,.139]],10)
    if(hero) {
      shin.box(0xd65337,0,-.428,.084,.108,.047,.009)
      shin.box(0xcf422f,s*.066,-.438,-.044,.01,.024,.126,-.164)
    }
    return [arm,hand,thigh,shin].map(p=>p.finish())
  })
  const far=new Part()
  far.box(shirt,0,1.196,0,.437,.568,.246)
  far.box(skin,0,1.593,0,.195,.251,.218)
  far.box(worker?0xffba1f:hair,0,1.728,.016,.212,.133,.225)
  const leg=new Part()
  leg.box(pants,0,-.416,0,.166,.876,.169)
  leg.box(ink,0,-.859,-.041,.135,.124,.266)
  for(const s of [-1,1]) {
    far.box(shirt,s*.254,1.351,0,.126,.279,.155)
    far.box(skin,s*.268,.989,-.023,.089,.48,.105,.093)
  }
  const result={body:body.finish(),head:head.finish(),limbs,far:far.finish(),leg:leg.finish()}
  bodyCache.set(key,result)
  return result
}

const weapon=new Part()
weapon.box(0x242230,0,-.302,-.025,.043,.088,.137,.13)
weapon.box(0x343747,0,-.391,-.064,.049,.254,.058)
weapon.box(0xd79952,0,-.414,-.096,.035,.152,.012)
weapon.box(ink,0,-.496,-.065,.033,.082,.03)
const pistol=weapon.finish()

export function human(role='civil',color=0xe36648,seed=0) {
  const hero=role==='hero', variant=hero?0:(Math.abs(seed|0)%4)
  const model=template(role,variant)
  const root=new T.Group(), lod=new T.LOD()
  root.add(lod)
  const hips=new T.Group()
  lod.addLevel(hips,0)
  const far=add(lod,model.far)
  const farLegs=[-1,1].map(s=>add(far,model.leg,surface,s*.102,.93,0))
  lod.addLevel(far,hero?120:42,.1)
  root.name=hero?'Caio':role
  if(!hero)root.scale.set(1-.037*variant,.92+.028*variant,1)
  const body=add(hips,model.body),head=add(body,model.head,surface,0,.565,-.011)
  const limbs=model.limbs.map(([arm,hand,thigh,shin],i)=>{
    const s=i*2-1
    const a=add(body,arm,surface,s*.237,.487,0)
    const b=add(a,hand,surface,0,-.303,0)
    const c=add(hips,thigh,surface,s*.094,0,0)
    const d=add(c,shin,surface,0,-.435,0)
    c.rotation.z=.043*s
    return {s,a,b,c,d}
  })
  const shade=shadow(root,1.2,.87)
  const gun=add(limbs[1].b,pistol)
  let ride=false,last=0,step=seed%6
  const api=root.userData
  api.dress=hex=>root.traverse(node=>node.userData.tint?.(hex))
  api.ride=value=>{ride=value;shade.visible=!ride;api.animate(last)}
  api.animate=(t,speed=0,air=false,aim=false,attack=0,armed=false)=>{
    const v=Math.abs(speed), moving=Math.min(1,v/1.5),run=Math.min(1,Math.max(0,(v-2)/4))
    step+=Math.min(.1,Math.max(0,t-last))*(5.25+v*1.24)*moving
    last=t
    const swing=Math.sin(step)*moving, breath=Math.sin(2.8*t+seed)
    const shoot=aim||(attack&&armed)
    gun.visible=armed
    shade.visible=!ride&&!air
    hips.position.y=.93+(ride?0:Math.abs(swing)*.022-moving*.013)
    far.position.y=hips.position.y-.93
    far.rotation.z=.035*swing
    farLegs[0].rotation.x=ride?.59:-swing*(.48+.17*run)
    farLegs[1].rotation.x=ride?.59:swing*(.48+.17*run)
    body.rotation.x=ride?-.31:shoot?-.088:-.16*run+.012*breath
    body.rotation.y=ride?0:shoot?.19:!armed&&attack?.52*attack:.126*swing
    body.rotation.z=ride?0:.033*swing
    head.rotation.y=-body.rotation.y*.75+(aim?0:.09*Math.sin(t*1.27+seed))
    head.rotation.x=-body.rotation.x*.72
    for(const {s,a,b,c,d} of limbs) {
      const lift=Math.max(0,Math.cos(step)*s)*moving
      d.rotation.x=ride?-1.33:air?-.93:-.09-lift*(.59+.87*run)
      c.rotation.x=ride?1.12:air?.27+s*.63:.05+s*swing*(.477+.34*run)+lift*.22
      c.rotation.z=(ride?.4:.043)*s
      a.rotation.z=s*(.111+.03*breath)
      a.rotation.y=0
      a.rotation.x=-.16-s*swing*(.37+.55*run)
      b.rotation.x=.26+run*.88+.13*moving
      if(air) {a.rotation.x=.46-s*.67;a.rotation.z=s*.68}
      if(ride){a.rotation.x=1.16;b.rotation.x=.51}
      if(shoot || (!armed&&attack)) {
        const punch=!armed&&s>0?attack:0
        a.rotation.x=armed?(s>0?1.405:.874)+attack*.07:.51+.92*punch
        a.rotation.z=s*(armed?-.098:.024)
        a.rotation.y=s===1?-.171:-.46
        b.rotation.x=armed?(s>0?.278:1.19):1.61-1.42*punch
      }
    }
  }
  api.dress(color)
  api.animate(0)
  return root
}
