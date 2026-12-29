import {axis,dist,clamp} from './physics.js'
export const junction=p=>({x:axis(p.x),z:axis(p.z)})
export function road(p){
 const node=junction(p)
 return Math.abs(node.x-p.x)<Math.abs(node.z-p.z)?
  {x:node.x,z:clamp(p.z,-366,366)}:{z:node.z,x:clamp(p.x,-366,366)}
}
export function route(p,q){
 const a=road(p), b=road(q)
 const ends=o=>o.x===axis(o.x)?[Math.floor,Math.ceil].map(f=>({x:o.x,z:axis(f(o.z/90)*90)})):
   [Math.floor,Math.ceil].map(f=>({z:o.z,x:axis(f(o.x/90)*90)}))
 if(a.x===b.x||a.z===b.z)return [p,a,b,q]
 let best, length=Infinity
 for(const i of ends(a))for(const j of ends(b)){
   const mid={x:i.x,z:j.z}
   const d=dist(a,i)+dist(i,mid)+dist(mid,j)+dist(j,b)
   if(d<length){length=d; best=[p,a,i,mid,j,b,q]}
 }
 return best
}
export function pursuit(sim,p,q){
 if(!isFinite(sim.wall(p,q)))return q
 const path=route(p,q)
 for(let i=path.length-2;i>0;i--){
  if(dist(p,path[i])>2&&!isFinite(sim.wall(p,path[i])))return path[i]
 }
 return path[1]
}
export function roadSpawn(origin,min,max){
 const angle=Math.random()*6.28,r=min+Math.random()*(max-min)
 return road({x:clamp(origin.x+Math.sin(angle)*r,-360,360),z:clamp(origin.z+Math.cos(angle)*r,-360,360)})
}
