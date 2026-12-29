import * as T from 'three'
import {clamp} from './physics.js'

const fragmentShader=`
varying vec3 v;
uniform float sunY,night,rain,t;
uniform vec3 sun;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 x){
 vec2 p=floor(x),f=fract(x);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
}
void main(){
 vec3 d=normalize(v);
 float up=max(d.y,0.), h=pow(up,.55), a=distance(d,sun);
 float noon=smoothstep(.13,.58,sunY);
 vec3 horizon=mix(vec3(1.,.65,.43),vec3(.75,.92,1.),noon);
 vec3 mid=mix(vec3(.94,.39,.50),vec3(.26,.71,.94),noon);
 vec3 high=mix(vec3(.10,.15,.50),vec3(.07,.30,.68),noon);
 vec3 sky=mix(mix(horizon,mid,smoothstep(0.,.42,h)),high,smoothstep(.20,.88,h));
 sky=mix(sky,mix(vec3(.29,.21,.40),vec3(.025,.05,.16),smoothstep(0.,.66,h)),night);
 float star=hash(floor(d.xy*620.));
 sky+=step(.999,star)*night*smoothstep(.12,.55,up)*.7;
 sky+=vec3(.55,.43,.09)*exp(-a*3.8)*(1.-night);
 sky=mix(sky,vec3(1.,.998,.80),1.-smoothstep(.064,.066,a));
 sky+=vec3(.44,.34,.2)*max(0.,1.-distance(d,-sun)*4.)*night;
 sky=mix(sky,vec3(.95,1.,1.),1.-smoothstep(.032,.034,distance(d,-sun)));
 vec2 uv=d.xz/max(.04,up+.07)*vec2(.8,2.6)+vec2(t*.011,0.);
 float f=.54*noise(uv)+.255*noise(uv*2.1)+.125*noise(uv*4.35)+.08*noise(uv*9.);
 vec3 cloud=mix(mix(vec3(1.,.78,.67),vec3(1.),noon),vec3(.14,.16,.31),night);
 sky=mix(sky,cloud,smoothstep(.51,.78,f)*smoothstep(.015,.21,up)*.77);
 sky=mix(sky,vec3(.42,.47,.60)*(.7+f*.4)*(1.-night*.64),rain*.88);
 gl_FragColor=vec4(sky,1.);
}`

export class Sky{
 constructor(scene,renderer){
  this.scene=scene
  this.renderer=renderer
  this.uniforms={sun:{value:new T.Vector3()},night:{value:0},rain:{value:0},sunY:{value:0},t:{value:0}}
  this.dome=new T.Mesh(new T.SphereGeometry(750,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:this.uniforms,
    vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader}))
  this.dome.renderOrder=-20
  scene.fog=new T.FogExp2(0xffbd99,.005)
  this.key=new T.DirectionalLight(0xffda85,2.3)
  this.fill=new T.HemisphereLight(0xffeee5,0xffb0ab,1.65)
  this.key.castShadow=true
  this.key.shadow.mapSize.set(2048,2048)
  this.key.shadow.normalBias=.045
  this.key.shadow.bias=-.00015
  Object.assign(this.key.shadow.camera,{top:38,bottom:-38,left:-38,right:38,near:.5,far:200})
  let drops=[]
  for(let i=0;i<1000;i++){
   const x=Math.random()*36-18,z=Math.random()*36-18,y=Math.random()*18
   drops.push(x,y,z,x-.05,y+.48,z)
  }
  this.showers=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(drops,3)),
    new T.LineBasicMaterial({color:0xa7dcff,transparent:true,opacity:.4,depthWrite:false}))
  scene.add(this.key,this.key.target,this.fill,this.dome,this.showers)
  this.rain=0
 }
 update(camera,p,hour,wet,time,dt,quality){
  let phase=(hour-6)*Math.PI/12
  let y=Math.sin(phase),night=clamp((.075-y)*4,0,1),day=clamp((y-.12)*2,0,1)
  let u=this.uniforms
  this.rain+=clamp(+wet-this.rain,-dt*.24,dt*.24)
  u.sun.value.set(.09,y,Math.cos(phase)).normalize()
  u.night.value=night;u.sunY.value=y;u.rain.value=this.rain;u.t.value=time
  this.dome.position.copy(camera.position)
  this.key.target.position.set(Math.round(p.x*4)/4,1,Math.round(p.z*4)/4)
  this.key.position.copy(this.key.target.position).addScaledVector(new T.Vector3(.49,Math.max(.39,Math.abs(y)),Math.cos(phase)*(night>.5?-1:1)).normalize(),105)
  const col=c=>new T.Color(c)
  this.fill.color.set(0xffe9fa).lerp(col(0xf2fcff),day).lerp(col(0x768fee),night)
  this.fill.groundColor.set(0xffbb9b).lerp(col(0x655894),night)
  this.fill.intensity=1.77-night*.85
  this.key.color.set(0xffb372).lerp(col(0xfff4dd),day).lerp(col(0x91baff),night)
  this.key.intensity=(2.35+day*.55-night*1.53)*(1-this.rain*.76)
  this.renderer.shadowMap.enabled=quality>.49
  this.scene.fog.color.set(0xffbd98).lerp(col(0xc0e7ff),day).lerp(col(0x8d99b3),this.rain).lerp(col(0x2a274d),night)
  this.scene.fog.density=.0046+.004*this.rain+.001*night+.001*(1-quality)
  this.showers.visible=this.rain>.05
  if(this.showers.visible){
   this.showers.position.set(p.x,0,p.z)
   this.showers.material.opacity=.45*this.rain
   let attr=this.showers.geometry.attributes.position
   for(let i=0;i<attr.count;i+=2){
    let yy=(attr.getY(i)-dt*21+18)%18
    attr.setY(i,yy);attr.setY(i+1,yy+.48)
   }
   attr.needsUpdate=true
  }
  return night
 }
}
