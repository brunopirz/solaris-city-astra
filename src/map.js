import {venues} from './economy.js'
import {route} from './navigation.js'
import {dist} from './physics.js'
export function mapClick(event){
 const rect=event.target.getBoundingClientRect()
 return {x:(event.clientX-rect.left)/rect.width*900-450,z:(event.clientY-rect.top)/rect.height*900-450}
}
export function drawMap(canvas,g,big=false){
 const ctx=canvas.getContext('2d'),p=g.pos,w=canvas.width,scale=w/(big?900:g.car?215:152)
 const x=big?0:p.x,z=big?0:p.z
 ctx.setTransform(scale,0,0,scale,w/2-x*scale,w/2-z*scale)
 ctx.fillStyle='#125366';ctx.fillRect(-1000,-1000,2000,2000)
 ctx.fillStyle='#876c5c';ctx.fillRect(380,-395,53,790)
 ctx.fillStyle='#222336';ctx.fillRect(-395,-395,775,790)
 ctx.fillStyle='#293d3d';ctx.fillRect(-395,-395,575,215)
 ctx.fillStyle='#3c3e53'
 for(const b of g.world.boxes)ctx.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
 ctx.fillStyle='#74737e'
 for(let i=-360;i<=360;i+=90){
  ctx.fillRect(i-7,-367,14,734);ctx.fillRect(-367,i-7,734,14)
 }
 const gold='#ffce5c',blue='#5cfae1'
 ctx.lineCap='round';ctx.lineJoin='round'
 let target=g.target
 if(target){
  ctx.strokeStyle=g.waypoint?blue:gold
  ctx.lineWidth=(big?6:7)/scale
  ctx.beginPath()
  for(const a of route(p,target))ctx.lineTo(a.x,a.z)
  ctx.stroke()
 }
 ctx.textAlign='center';ctx.textBaseline='middle'
 if(big){
  ctx.font='700 20px Barlow'
  for(const [name,a,b] of [['RICH HILLS',-272,-138],['OCEAN BEACH',280,138],['DOWNTOWN',42,-47],
    ['INDUSTRIAL DISTRICT',-229,139],['COUNTRYSIDE',-75,-290],['LITTLE HAVANA',48,229]]){
    ctx.fillStyle='#161425db';ctx.fillRect(a-ctx.measureText(name).width/2-8,b-14,ctx.measureText(name).width+16,28)
    ctx.fillStyle='#fff5ea';ctx.fillText(name,a,b)
  }
 }
 function dot(q,color,label,r,edge=false){
  const ratio=!big&&edge?Math.min(1,(w/2-r-9)/(dist(q,p)*scale)):1
  const a=x+(q.x-x)*ratio,b=z+(q.z-z)*ratio
  ctx.fillStyle=color;ctx.strokeStyle='#18192a';ctx.lineWidth=3/scale
  ctx.beginPath();ctx.arc(a,b,r/scale,0,2*Math.PI);ctx.fill();ctx.stroke()
  if(label){
   ctx.font='700 '+(1.38*r/scale)+'px Barlow'
   ctx.fillStyle='#15162a';ctx.fillText(label,a,b)
  }
 }
 for(const v of venues)dot(v,'#ffeace',v.icon,big?15:14)
 for(const a of g.fleet.list){
  if(a.own&&a!==g.car)dot(a,blue,'V',13)
  if(a.mode==='cop'||a.mode==='block')dot(a,'#7db2ff','',10)
 }
 for(const a of g.people.list)if(a.hp>0&&(a.enemy||a.cop))dot(a,a.enemy?'#ff5266':'#7db2ff','',9)
 if(g.event)dot(g.event,'#fda4f1','?',16)
 if(g.step&&g.step.type!=='escape')dot(g.step,gold,'!',16,!g.waypoint)
 if(g.waypoint)dot(g.waypoint,blue,'',11,true)
 ctx.translate(p.x,p.z);ctx.rotate(g.yaw)
 ctx.scale(1/scale,1/scale)
 ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(14,14);ctx.lineTo(0,8);ctx.lineTo(-14,14);ctx.closePath()
 ctx.lineWidth=4;ctx.strokeStyle='#151529';ctx.fillStyle='white';ctx.stroke();ctx.fill()
}
