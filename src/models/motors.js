import * as T from 'three'
import {Part,group,add,paint,surface,lacquer,luminous,shadow,beam} from './geometry.js'

const rubber=0x151625,black=0x101423,alloy=0xb4c7ce,chrome=0xecf3ee,grey=0x435064,glass=0x19354b
const red=0xff253e,amber=0xffab3f, white=0xf0feff
const sides=[-1,1]
// Width, length, waist height, roof, windscreen bottom/top, hatch top/bottom,
// axle positions, tire radius.
const profiles={
  sport:[1.98,4.48,.84,1.28,-1.15,-.31,.49,1.62,-1.41,1.39,.36],
  sedan:[1.91,4.65,.94,1.52,-1.32,-.54,.74,1.63,-1.46,1.4,.36],
  police:[1.98,4.73,.94,1.52,-1.32,-.54,.74,1.63,-1.46,1.4,.36],
  pickup:[2.07,5.14,1.21,1.91,-1.43,-.82,.43,.57,-1.62,1.63,.433],
  suv:[2.06,4.8,1.16,1.84,-1.47,-.94,1.75,2.12,-1.51,1.49,.431],
  truck:[2.35,6.4,1.45,2.46,-3.13,-2.87,-1.04,-.91,-2.04,1.85,.497],
  bike:[.68,2.24,.78,1.16,-.81,-.73,.32,.56,-.79,.79,.324]
}

function rim(bike,sport) {
  const wheel=new Part(), w=bike?.26:.345
  wheel.rod(rubber,[-w,0,0],[w,0,0],1,20)
  for(const s of sides) {
    const x=(w+.082)*s
    wheel.rod(0x212230,[w*s,0,0],[x,0,0],1,20,.91)
    wheel.rod(alloy,[x,0,0],[x+s*.012,0,0],sport?.761:.683,20)
    wheel.rod(black,[x+s*.012,0,0],[x+s*.021,0,0],sport?.705:.62,20)
    wheel.rod(grey,[x+s*.021,0,0],[x+s*.029,0,0],.473,16)
    const count=sport?5:7
    for(let i=0;i<count;i++) {
      const a=i*Math.PI*2/count
      wheel.box(sport?chrome:alloy,x+s*.034,.355*Math.cos(a),.355*Math.sin(a),.047,.732,.104,a+.117)
    }
    wheel.rod(sport?0xfcc383:alloy,[x+s*.05,0,0],[x+s*.083,0,0],.164,10)
  }
  return wheel.finish()
}

// Raised lettering on the plate, drawn from miniature bitmap glyphs.
function plate(p,z,h) {
  p.box(black,0,h,z,.458,.159,.021)
  p.box(0xfdf3d3,0,h,z+.014,.414,.133,.022)
  p.box(0x318f99,0,h+.051,z+.026,.412,.02,.003)
  const glyphs=[0x79cf,0x7b6f,0x4927,0,0x7b6f,0x2492,0x73e7]
  for(let i=0;i<glyphs.length;i++)for(let j=0;j<15;j++)if(glyphs[i]&(1<<(14-j))) {
    p.quad(0x142239,...[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>
      [(i-3)*.052+(j%3-1.5+u)*.014,h+.026-(Math.floor(j/3)+v)*.015,z+.028]))
  }
}

function cabin(top,body,dimensions,sport,truck) {
  const [width,,h,r,f,a,b,z]=dimensions
  const x=width*.454, w=x*(sport?.751:truck?.94:.854)
  const outline=(y,d,front,rear)=>[[-d,y,front],[d,y,front],[d,y,rear],[-d,y,rear]]
  top.loft(glass,[outline(h-.012,x,f,z),outline(r,w,a,b)])
  // Two-tone reflected horizon.
  const halo=t=>outline(h+(r-h)*t,x+(w-x)*t+.005,f+(a-f)*t-.006,z+(b-z)*t+.006)
  top.loft(0x2e5468,[halo(.65),halo(.93)],false)
  top.loft(0x6594a6,[halo(.89),halo(.93)],false)
  top.loft(paint,[outline(r-.036,w+.047,a-.051,b+.053),outline(r+.018,w,a,b),outline(r+.057,w-.086,a+.065,b-.069)])
  for(const s of sides) {
    const bottom=s*x, upper=s*w
    top.rod(paint,[bottom,h,f],[upper,r,a],.05)
    top.rod(paint,[bottom,h,z],[upper,r,b],sport?.116:.069,6,.059)
    top.rod(black,[bottom,h,z],[bottom,h,f],.026)
    if(!truck) top.rod(black,[bottom,h,.31],[upper,r,.21],.045)
    top.rod(paint,[upper,r,b],[upper,r,a],.036)
    body.rod(black,[bottom,h,f+.35],[s*(x+.202),h+.125,f+.35],.031)
    body.box(paint,s*(x+.216),h+.138,f+.35,.187,.101,.134,0,s*.14)
    body.box(glass,s*(x+.216),h+.141,f+.419,.156,.079,.017,0,s*.14)
  }
}

function cockpit(dash,dimensions) {
  const [width,length,h,,f,a]=dimensions, x=-.375, z=(f+a)*.5+.139
  const depth=length*.5+z
  dash.box(paint,0,h-.081,z-depth*.5,width*.919,.093,depth-.046)
  for(const s of sides) {
    dash.rod(black,[s*width*.421,h,z-.29],[s*width*.34,h+.76,z+.29],.052)
  }
  dash.box(black,0,h-.11,z-.266,width*.884,.245,.493)
  dash.box(grey,0,h-.013,z-.181,width*.876,.059,.31)
  dash.box(rubber,0,h-.083,z,.437,.157,.032)
  dash.box(0x198888,0,h-.067,z+.019,.335,.099,.008)
  dash.box(black,x,h,z,.416,.172,.06)
  for(const s of sides) {
    dash.rod(0x35697a,[x+s*.084,h,.036+z],[x+s*.084,h,.041+z],.068,20)
    dash.rod(black,[x+s*.084,h,.041+z],[x+s*.084,h,.043+z],.059,20)
    for(let j=0;j<12;j++) {
      const a=j*.414-2.272
      dash.box(j>=10?red:chrome,x+s*.084+.052*Math.sin(a),h+.052*Math.cos(a),z+.046,.003,.012,.002,0,0,-a)
    }
    dash.box(grey,x+s*.096,h-.023,z+.214,.192,.03,.023,0,0,s*.18)
  }
  for(let i=0;i<20;i++) {
    const v=n=>[x+.183*Math.sin(n*Math.PI*.1),h+.179*Math.cos(n*Math.PI*.1),z+.225-.04*Math.cos(n*Math.PI*.1)]
    dash.rod(rubber,v(i),v(i+1),.017)
  }
  dash.rod(black,[x,h-.032,z+.2],[x,h-.032,z+.243],.073,10)
  dash.rod(alloy,[x,h-.032,z+.241],[x,h-.032,z+.249],.028,6)
}

function chassis(type,D,p,cab,lights,dent) {
  const [width,length,h,r,f,,,,front,rear,radius]=D
  const w=width/2,l=length/2
  const sport=type==='sport', truck=type==='truck', suv=type==='suv', pickup=type==='pickup', police=type==='police'
  const nose=h-(sport?.198:truck?.056:.114), tail=h-(sport?.042:.051), base=radius*.562
  const section=(z,y,x)=>[
    [-x*.91,base,z],[x*.91,base,z],[x*.99,base+.099,z],[x,y-.12,z],[x*.939,y-.035,z],[x*.82,y,z],
    [-x*.82,y,z],[-x*.939,y-.035,z],[-x,y-.12,z],[-x*.99,base+.099,z]
  ]
  if(truck) {
    p.box(black,0,.731,-l,.996,.492,.065)
    for(let i=0;i<4;i++)p.box(grey,0,.534+.119*i,-l-.036,.942,.027,.019)

    p.loft(paint,[section(-l,nose,w*.96),section(-l+.21,h,w),section(-.87,h,w)])
    p.box(black,0,.506,1.155,1.76,.45,4.08)
    p.box(0xe0e3df,0,1.965,1.17,width,2.294,4.016)
    for(const s of sides) {
      for(const c of [-.79,3.13])p.box(alloy,s*w,1.96,c,.045,2.355,.093)
      p.box(paint,s*w,1.98,1.17,.04,.49,3.98)
      p.box(0xffbe42,s*w,2.325,1.17,.04,.099,3.98)
      p.box(grey,s*.45,1.981,l,.044,2.162,.045)
    }
    p.box(grey,0,1.981,l,.017,2.162,.045)
  } else p.loft(paint,[
    section(-l,nose,w*.9),section(-l+.25,nose+.063,w*.974),section(front+.199,h,w),
    section(.326,h,w*.971), section(rear,h,w),section(l-.222,h,w*.997),section(l,tail,w*.908)
  ])
  cabin(cab,p,D,sport,truck)
  p.box(black,0,base+.04,0,width*.936,.157,length+.063)
  p.box(black,0,base+.155,-l,.84,.169,.057)
  p.box(black,0,nose-.104,-l,.743,.119,.021)
  p.box(alloy,0,nose-.102,-l-.016,.102,.062,.016,0,0,.77)
  p.box(black,0,tail-.13,l,width*.847,.196,.035)
  p.box(black,0,base+.142,l,width*.81,.139,.048)
  plate(p,l+.024,base+.161)
  for(const s of sides) {
    const x=s*w
    for(const axle of [front,rear]) {
      p.rod(black,[x*.936,radius,axle],[x*1.002,radius,axle],radius+.038,18)
      if(!truck||axle===front) for(let i=0;i<10;i++) {
        const at=j=>[x*1.002,radius+(radius+.038)*Math.sin(j*Math.PI/10),axle+(radius+.038)*Math.cos(j*Math.PI/10)]
        p.rod(sport?paint:black,at(i),at(i+1),.021,4)
      }
    }
    p.box(truck?alloy:black,x*.976,base+.024,0,.102,.087,rear-front-.56)
    p.box(black,x*.977,h-.111,truck?-1.372:.116,.034,.047,.214)
    if(!sport&&!truck&&!pickup)p.box(black,x*.98,h-.111,.972,.034,.047,.214)
    p.box(black,x*.634,nose-.117,-l,.431,.173,.049)
    lights.box(white,x*.634,nose-.079,-l-.029,.391,.052,.026)
    lights.box(white,x*.791,nose-.127,-l-.03,.069,.104,.026)
    lights.box(amber,x*.828,nose-.209,-l,.097,.038,.089)
    for(let i=0;i<3;i++)lights.box(red,x*(.708-.094*i),tail-.119,l+.024,.048,.112,.029,0,0,s*-.29)
    lights.box(red,x*.45,tail-.059,l+.021,.71,.024,.022)
    p.rod(alloy,[x*.628,base+.069,l],[x*.628,base+.069,l+.097],.071,10)
    p.rod(black,[x*.628,base+.069,l+.098],[x*.628,base+.069,l+.101],.054,10)
    if(sport) {
      p.box(black,x*.977,.455,.727,.054,.262,.316,-.253)
      p.box(paint,x*.978,.452,.743,.06,.035,.331,-.253)
      p.box(black,x*.554,tail+.053,l-.206,.054,.198,.158)
      p.rod(black,[x*.385,nose+.053,-l+.178],[x*.396,h+.028,f+.009],.023,4)
      p.box(black,x*.996,.285,-.039,.032,.045,1.896)
    }
    if(suv||police)cab.box(black,s*.61,r+.078,.436,.055,.069,suv?2.29:1.04)
    if(pickup)p.box(black,x*.89,h+.049,1.576,.126,.117,1.929)
    if(police) {
      p.box(0xf2f1ef,x*.977,.592,.035,.047,.571,1.742)
      p.box(0x22559c,x*1.003,.639,.037,.019,.135,1.739)
      p.rod(0xe9b851,[x*1.017,.623,-.341],[x*1.038,.623,-.341],.177,6)
    }
    // Scars are separate, revealed as the impact damage accumulates.
    for(let i=0;i<4;i++){
      dent.box(i%2?black:alloy,x*.999,.447+i*.042,-.436+.117*i,.054,.022,.572-.07*i,-.234)
      dent.box(i%2?grey:black,s*(.417+i*.088),nose-.123,-l-.034,.032,.252-.028*i,.025,0,0,-.58)
    }
  }
  if(sport) {
    p.box(paint,0,tail+.143,l-.201,1.899,.065,.226,-.098)
    p.box(black,0,tail+.182,l-.101,1.872,.023,.034)
    for(let i=0;i<5;i++)p.box(black,0,h+.012,1.639+.073*i,1.339,.021,.039)
  }
  if(pickup) {
    p.box(black,0,h+.008,1.544,width*.914,.038,1.91)
    for(let i=-4;i<=4;i++)p.box(grey,i*.165,h+.032,1.58,.041,.023,1.7)
    p.box(paint,0,h+.068,l-.061,width*.893,.119,.124)
  }
  if(police)cab.box(black,0,r+.091,.026,1.379,.079,.283)
}

function motorcycle(body,lights,dent) {
  body.rod(black,[0,.321,.791],[0,.383,-.216],.1)
  body.rod(black,[0,.391,.392],[0,1,-.503],.093)
  body.box(grey,0,.51,-.087,.465,.333,.485)
  for(let i=0;i<5;i++)body.box(alloy,0,.399+.058*i,-.097,.487,.021,.423)
  body.form(paint,[[.548,.467,.487,0,-.245],[.877,.485,.58,0,-.204],[.984,.321,.416,0,-.278]],10)
  body.box(black,0,.76,.291,.342,.142,.717,.113)
  body.box(paint,0,.824,.656,.323,.151,.454,-.158)
  lights.box(red,0,.868,.903,.284,.079,.059)
  body.rod(black,[0,.92,-.549],[0,.92,-.755],.17,12)
  lights.rod(white,[0,.92,-.756],[0,.92,-.782],.133,12)
  body.rod(black,[-.366,1.096,-.55],[.366,1.096,-.55],.032)
  for(const s of sides) {
    body.rod(alloy,[s*.139,.307,-.791],[s*.139,1.122,-.555],.034)
    body.rod(grey,[s*.149,.32,.786],[s*.149,.763,.43],.047)
    body.rod(alloy,[s*.207,.379,.006],[s*.207,.54,.922],.077,10)
    body.rod(black,[s*.207,.54,.921],[s*.207,.55,.948],.058,10)
    body.rod(black,[s*.081,.33,-.031],[s*.356,.33,-.031],.037)
    dent.box(black,s*.247,.843,-.207,.039,.021,.193,.457)
  }
}

const cache=new Map()
function template(type) {
  if(cache.has(type))return cache.get(type)
  const D=profiles[type], bike=type==='bike'
  const body=new Part(), roof=new Part(),lights=new Part(),dent=new Part(),dashboard=new Part()
  if(bike)motorcycle(body,lights,dent)
  else {
    chassis(type,D,body,roof,lights,dent)
    cockpit(dashboard,D)
  }
  const [width,length,h,r,f,a,b,z,front,rear,radius]=D
  const far=new Part()
  if(bike) {
    far.box(paint,0,.626,0,.445,.513,1.29)
    far.box(black,0,.877,-.489,.685,.189,.239)
    for(const axle of [front,rear])far.rod(black,[-.127,radius,axle],[.127,radius,axle],radius,8)
  } else {
    far.box(paint,0,h*.61,0,width,h*.78,length)
    const line=(y,x,z,q)=>[[-x,y,z],[x,y,z],[x,y,q],[-x,y,q]]
    far.loft(glass,[line(h,width*.455,f,z),line(r,width*.361,a,b)])
    far.box(paint,0,r,(a+b)*.5,width*.744,.091,b-a)
    if(type==='truck')far.box(0xdadfe0,0,1.953,1.17,width,2.294,4.016)
    if(type==='police')far.box(0x9d304b,0,r+.128,.027,1.3,.189,.271)
    for(const s of sides){
      far.box(white,s*.595,h-.129,-length*.5,.46,.12,.071)
      far.box(red,s*.595,h-.129,length*.5,.46,.12,.071)
      for(const axle of [front,rear])
        far.rod(black,[s*(width*.5-.251),radius,axle],[s*(width*.5+.047),radius,axle],radius,8)
    }
  }
  const kit={far:far.finish(),body:body.finish(),lights:lights.finish(),dent:dent.finish(),wheel:rim(bike,type==='sport')}
  if(!bike) {kit.roof=roof.finish();kit.dashboard=dashboard.finish()}
  cache.set(type,kit)
  return kit
}

const needle=new Part()
needle.box(amber,0,.018,0,.004,.055,.004)
const dial=needle.finish()
const sirenBox=new T.BoxGeometry(.645,.144,.216)
const sirenPaint=[0xff1c45,0x159cff,0xffcccd,0xb3fbff].map(color=>new T.MeshBasicMaterial({color}))

export function vehicle(type='sport',color=0xff5522) {
  const root=new T.Group(), lod=new T.LOD()
  root.add(lod)
  const close=new T.Group(), pivot=group(close)
  lod.addLevel(close,0)
  root.name=type
  const kit=template(type),bike=type==='bike'
  const [width,length,h,r,f,a,,,front,rear,radius]=profiles[type]
  const far=add(lod,kit.far,lacquer)
  lod.addLevel(far,type==='police'?80:53,.1)
  const body=add(pivot,kit.body,lacquer), lights=add(pivot,kit.lights,luminous)
  const roof=!bike&&add(pivot,kit.roof,lacquer)
  const damage=add(pivot,kit.dent,surface)
  shadow(root,width*1.62,length*1.37)
  const headlamps=beam(close,length)
  const wheels=[]
  for(const axle of [front,rear])for(const side of (bike?[0]:sides)){
    const tire=add(close,kit.wheel,lacquer,side*(width*.5-.333*radius),radius,axle)
    tire.scale.setScalar(radius)
    tire.rotation.order='YXZ'
    wheels.push(tire)
  }
  const sirens=type==='police'&&sides.map((s,i)=>{
    const beacon=new T.Mesh(sirenBox,sirenPaint[i])
    beacon.position.set(s*.327,r+.187,.024)
    roof.add(beacon)
    return beacon
  })
  const api=root.userData
  api.eye=bike?new T.Vector3(0,1.47,-.298):new T.Vector3(-.375,h+.316,(f+a)*.5+.922)
  api.seat=new T.Vector3(0,-.02,.179)
  api.length=length;api.width=width
  let dash, gauges, last=0, phase=0
  api.interior=enabled=>{
    if(bike)return
    if(enabled&&!dash) {
      dash=add(pivot,kit.dashboard,surface)
      dash.userData.tint(color)
      gauges=sides.map(s=>add(dash,dial,luminous,-.375+s*.084,h,(f+a)*.5+.19))
    }
    roof.visible=!enabled
    body.visible=!enabled
    if(dash)dash.visible=enabled
  }
  api.paint=hex=>{
    color=hex
    dash?.userData.tint(hex)
    body.userData.tint(hex)
    far.userData.tint(hex)
    if(roof)roof.userData.tint(hex)
  }
  api.animate=(time,speed=0,steer=0,wear=0,siren=false,night=0)=>{
    phase=(phase-speed*Math.max(0,Math.min(.15,time-last))/radius)%(Math.PI*2)
    last=time
    if(dash?.visible){
      gauges[0].rotation.z=2.26-Math.min(4.52,Math.abs(speed)*.096)
      gauges[1].rotation.z=1.83-(Math.abs(speed)%10)*.325
    }
    const tilt=steer*Math.min(1,Math.abs(speed)/8)
    pivot.rotation.z=tilt*(bike?-.235:.036)
    pivot.position.y=Math.sin(17*time)*Math.min(.008,Math.abs(speed)*.00052)
    for(const tire of wheels){
      tire.rotation.x=phase
      tire.rotation.y=tire.position.z<0?-steer*.438:0
    }
    lights.material=night>.05||siren?luminous:surface
    headlamps.visible=night>.21&&(speed>.05||siren||dash?.visible===true)
    damage.visible=wear>.12
    if(wear>.12)damage.scale.y=.987+.056*wear
    body.rotation.x=wear>.57?(wear-.57)*.078:0
    if(sirens)for(let i=0;i<2;i++)sirens[i].material=sirenPaint[i+(siren&&(Math.floor(time*9)%2===i)?2:0)]
  }
  api.paint(color)
  api.animate(0)
  return root
}
