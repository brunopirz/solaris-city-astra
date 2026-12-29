import test from 'node:test'
import assert from 'node:assert/strict'
import {initPhysics,Physics} from '../src/physics.js'
await initPhysics()
test('Rapier • capsule, walls, line of sight and high speed collision',()=>{
 const sim=new Physics([{x:0,z:-10,w:20,h:5,d:.2}])
 const p=sim.body({x:0,z:0}),car=sim.body({x:4,z:2},2,4)
 for(let i=0;i<60;i++){
   p.setLinvel({x:0,y:0,z:-15},true)
   car.setLinvel({x:0,y:0,z:-50},true)
   sim.step(1/60)
 }
 assert.ok(p.translation().z>-10 && p.translation().z< -9)
 assert.ok(car.translation().z> -8.1 && car.translation().z< -7)
 assert.ok(sim.wall({x:0,z:0},{x:0,z:-20})<10)
 assert.equal(sim.free({x:4,z:-8}),false)
})
