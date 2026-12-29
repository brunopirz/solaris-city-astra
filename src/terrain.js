import * as T from 'three'
import {Batch, paving, random} from './atelier.js'

const white=0xeee7d4
const yellow=0xffbb49
const PI=Math.PI
export function terrain(scene,material) {
  const road=new Batch(),paver=new Batch(),sand=new Batch(),grass=new Batch(),stripe=new Batch()
  road.plane(0,-.023,0,850,850,0xffffff,'tile',70,70)
  const tile=(x,z,w,d)=>paver.plane(x,.005,z,w,d,0xffffff,'tile',w/12,d/12)
  tile(374,0,12,736);tile(-392,0,48,736);tile(0,-392,760,48);tile(0,392,760,48)
  for(let i=-360;i<360;i+=90)for(let j=-360;j<360;j+=90){
    const x=i+45,z=j+45
    tile(x,z,74,74)
    if((z<-180&&x<180)||(x<-180&&z<0))grass.plane(x,.014,z,62,62,0xffffff,'tile',5,5)
  }
  sand.plane(408,.022,0,56,832,0xffffff,'tile',5,75)
  const lines=(x,z,vertical)=>{
    const mark=(side,off,w,d,c,y=.004)=>vertical?stripe.plane(x+side,y,z+off,w,d,c):stripe.plane(x+off,y,z+side,d,w,c)
    for(const sign of [-1,1]){
      mark(sign*.14,0,.104,62,yellow)
      mark(sign*7.54,0,.13,67,white)
      mark(sign*8.13,0,.23,73.99,0xbfb8a6,.024)
      for(let p=-28;p<=28;p+=8)mark(sign*4.2,p,.13,3.4,white)
      for(let p=-7.2;p<7.7;p+=1.2)mark(p,sign*34,.55,2.5,white)
      mark(sign*4.02,sign*31.3,7,.26,white)
      for(let p=-32;p<=32;p+=16)mark(sign*8.13,p,.24,3.8,0xe56a54,.033)
    }
  }
  for(let i=-360;i<=360;i+=90)for(let j=-315;j<360;j+=90){
    lines(i,j,true);lines(j,i,false)
  }
  for(const [batch,type] of [[road,'asphalt'],[paver,'pavers'],[grass,'grass'],[sand,'sand'],[stripe,null]])scene.add(batch.mesh(type?paving(type):material,false))
}

function palm() {
  const b=new Batch(),rnd=random(974),crown=[.64,8.3,.18],bark=0x8e6142
  b.rod([0,0,0],[.02,1,0],.36,.21,bark,8)
  b.rod([.02,.95,0],[.38,4.8,.1],.22,.16,0x966445,8)
  b.rod([.38,4.7,.1],crown,.17,.22,bark,8)
  for(let i=0;i<9;i++) {
    const t=i/9, x=.02+t*.68,z=t*.18,y=1.2+7*t
    b.rod([x,y,z],[x+.002,y+.06,z],.22-.035*Math.sin(t*PI),.202-.03*Math.sin(t*PI),0x664833)
  }
  b.rod([.6,7.7,.18],[.64,8.55,.18],.22,.42,0x71512f,7)
  for(let j=0;j<17;j++) {
    const a=j*2.4,dx=Math.sin(a),dz=Math.cos(a),shade=[0x246352,0x188055,0x479a51,0x4a8a42,0x236348,0x538845][j%6]
    const length=(3.7+rnd()*.8)*(j>=13?.74:1),lift=1.35+j*.154,hang=2.68+rnd()*.6
    function leaf(p,s=0) {
      const f=Math.sin(PI*p),u=(p+.09*Math.abs(s)*f)*length,v=s*.57*f
      return [crown[0]+dx*u+dz*v,crown[1]+p*lift-p*p*hang-Math.abs(s)*.38*f,crown[2]+dz*u-dx*v]
    }
    for(let i=0;i<5;i++){
      const t=i/5,r=(i+1)/5
      const la=leaf(t),lb=leaf(r)
      for(const side of [-1,1]){
        const low=leaf(t,side*.59),high=leaf(r,side)
        // Both faces are visible against the sky.
        b.face(la,lb,high,low,shade,'flat',1,1,.72)
        b.face(lb,la,low,high,shade,'flat',1,1,.72)
      }
    }
  }
  return b.geometry()
}
function tree() {
  const b=new Batch()
  b.rod([0,0,0],[0,4,0],.28,.22,0x86594a,7)
  for(let j=0;j<5;j++){
    const dx=Math.cos(j*1.71)*(j===4?0:1.65),dz=Math.sin(j*1.71)*(j===4?0:1.65),y=3.8+j*.45
    b.rod([0,2,0],[dx,y,dz],.15,.12,0x805340)
    b.rod([dx,y-.9,dz],[dx,y+.4,dz],.7,2.5,0x277051)
    b.rod([dx,y+.4,dz],[dx,y+1.6,dz],2.5,1.75,0x478241)
    b.rod([dx,y+1.6,dz],[dx,y+2,dz],1.75,.001,0x76a548)
  }
  return b.geometry()
}
export function plants(scene,material) {
  const palms=palm(),trees=tree(),rnd=random(46)
  const tmp=new T.Object3D(),batches=[]
  // Tree instances are grouped by neighbourhood for spatial culling.
  for(let i=-360;i<360;i+=90)for(let j=-360;j<360;j+=90) {
    const tropical=[],green=[]
    const place=(x,z,size,isPalm=true)=>{
      tmp.position.set(x,0,z);tmp.rotation.y=rnd()*PI*2;tmp.scale.setScalar(size)
      tmp.updateMatrix()
      ;(isPalm?tropical:green).push(tmp.matrix.clone())
    }
    {
      const u=i,v=j
      const east=u>=180,rural=v<-180&&!east
      for(const dz of [16,43,74]){
        place(u+9.4,v+dz,.8+rnd()*.6,east||(!rural&&rnd()>.58))
        place(u+80.6,v+dz,.86+rnd()*.7,east||(!rural&&rnd()>.58))
        if(u===270){
          place(dz===43?382:370.8,v+dz,(dz===16?.80:1.02)+rnd()*.45)
          place(386+rnd()*4,v+dz+rnd()*8,.7+rnd()*.45)
        }
      }
      for(const dx of [24,64]){
        place(u+dx,v+9.5,.72+rnd()*.62,east||(!rural&&rnd()>.62))
        place(u+dx,v+80.5,.72+rnd()*.62,east||(!rural&&rnd()>.62))
      }
    }
    for(const [geo,arr] of [[palms,tropical],[trees,green]])if(arr.length){
      const layer=new T.InstancedMesh(geo,material,arr.length)
      arr.forEach((m,k)=>layer.setMatrixAt(k,m))
      layer.castShadow=layer.receiveShadow=true;layer.computeBoundingSphere()
      scene.add(layer);batches.push(layer)
    }
  }
  return (x,z,q)=>{
    for(const layer of batches){
      const c=layer.boundingSphere.center,d=Math.hypot(c.x-x,c.z-z)
      layer.visible=d<145+q*103
      layer.castShadow=d<119
    }
  }
}
export function ocean(scene) {
  const water=new T.ShaderMaterial({
    fog:true, uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),t:{value:0},night:{value:0}},
    vertexShader:`
      varying vec3 pt;
      uniform float t;
      #include <fog_pars_vertex>
      void main() {
        pt=(modelMatrix*vec4(position,1.)).xyz;
        float depth=smoothstep(434.,442.,pt.x);
        float waves=sin(pt.z*.48+pt.x*1.3+t*1.7)*.13+cos(pt.x*.9+t*1.4)*.12;
        pt.y+=depth*waves;
        vec4 mvPosition=viewMatrix*vec4(pt,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      varying vec3 pt;
      uniform float t,night;
      #include <fog_pars_fragment>
      void main() {
        float phase=.9*pt.x+.5*sin(pt.z*.7+t*1.7)+t*1.3+.6*sin(pt.z*1.6+t);
        float crest=sin(phase)+.56*sin(phase*1.9+pt.z*.7+t*1.5);
        if(pt.x<432.5+1.1*sin(pt.z*.64+t*.81)+crest*.5)discard;
        vec3 view=normalize(cameraPosition-pt);
        vec3 norm=normalize(vec3(.1*cos(phase)+.13*sin(phase*2.),1.,.11*sin(phase+pt.z)));
        vec3 r=reflect(-view,norm);
        vec3 sea=mix(vec3(.018,.67,.66),vec3(.011,.14,.27),smoothstep(435.,466.,pt.x));
        vec3 sky=mix(vec3(.74,.86,.89),vec3(.23,.48,.76),smoothstep(0.,1.,r.y));
        float fresnel=pow(1.-max(0.,dot(view,norm)),3.);
        vec3 color=mix(sea,sky,.5*clamp(fresnel,0.,1.));
        color+=pow(max(0.,dot(r,normalize(vec3(.1,.2,-1.)))),60.)*vec3(1.,.61,.39);
        color+=.66*smoothstep(1.1,1.53,crest)*(1.-smoothstep(440.,450.,pt.x));
        color=mix(vec3(.83,.99,.98),color,smoothstep(433.,436.,pt.x+crest));
        gl_FragColor=vec4(color*mix(vec3(1.),vec3(.05,.09,.2),night),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
  const plane=new T.Mesh(new T.PlaneGeometry(640,1480,68,84),water)
  plane.rotation.x=-PI/2;plane.position.set(750,.033,0);scene.add(plane)
  return (time,night)=>{water.uniforms.t.value=time;water.uniforms.night.value=night}
}

// Street lamp pools use additive quads instead of a dynamic light per fixture.
export function streetLighting(scene){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,1,64,64,64)
  gradient.addColorStop(0,'#ffffff')
  gradient.addColorStop(.35,'rgba(255,255,255,.56)')
  gradient.addColorStop(.75,'rgba(255,255,255,.12)')
  gradient.addColorStop(1,'rgba(255,255,255,0)')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
  const tex=new T.CanvasTexture(canvas)
  const pool=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,vertexColors:true,
    blending:T.AdditiveBlending,fog:false})
  const ao=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,vertexColors:true,opacity:.42,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const lights=new Batch(),shadows=new Batch(),brown=0x2a1c28
  function lamp(x,z){
    shadows.plane(x,.045,z,1.48,1.48,brown,'raw')
    lights.plane(x,.062,z,15,16,0xffb166,'raw')
  }
  for(let i=-360;i<360;i+=90)for(let j=-360;j<360;j+=90){
    for(const s of [-1,1]){
      lamp(i+45+s*38.2,j+59)
      for(const row of [16,43,74])shadows.plane(i+45+s*35.6,.048,j+row,3.12,3.12,brown,'raw')
      for(const col of [24,64])shadows.plane(i+col,.048,j+45+s*35.5,2.7,2.7,brown,'raw')
      shadows.plane(i+45+s*36,.052,j+32,1.9,3.4,brown,'raw')
    }
    if(i===270){
      for(const slot of [0,30,60]){
        lamp(379,j+17+slot)
        shadows.plane(378.7,.05,j+slot+11,3.4,12,brown,'raw')
      }
      for(const row of [16,43,74])shadows.plane(row===43?382:370.8,.048,j+row,3.2,3.2,brown,'raw')
    }
  }
  const illuminated=lights.mesh(pool,false)
  scene.add(illuminated,shadows.mesh(ao,false))
  return night=>{pool.opacity=night*.34;illuminated.visible=night>.01}
}
