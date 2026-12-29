import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildLayout,storefronts} from '../src/world.js'
import {Physics,initPhysics} from '../src/physics.js'
import {missions} from '../src/story.js'

const {boxes,sectors}=buildLayout()
await initPhysics()
const physics=new Physics(boxes)

test('64 setores e seis regiões com colisores fora das vias e calçadas',()=>{
  assert.equal(sectors.length,64)
  assert.equal(new Set(sectors.map(s=>s.area)).size,6)
  for(const box of boxes){
    const {x,z,w,d,h}=box
    assert.ok(w>0&&d>0&&h>0)
    assert.ok(!physics.free({x,z},.25))
    if(x>374)continue // Beach landmarks are beyond the road network.
    for(let i=-360;i<=360;i+=90){
      assert.ok(Math.abs(x-i)-w/2>=14)
      assert.ok(Math.abs(z-i)-d/2>=14)
    }
  }
})

test('cada loja tem passagem aberta até o balcão e paredes nas laterais',()=>{
  assert.equal(sectors.flatMap(s=>s.lots).filter(l=>l.shop).length,storefronts.length)
  for(const [x,z] of storefronts){
    for(let i=-3;i<11;i+=.5)assert.ok(physics.free({x:x-i,z},.4))
    for(const side of [-1,1])assert.ok(!physics.free({x,z:z+side*4},.35))
    assert.ok(!physics.free({x:x-12,z},.35))
  }
})

test('nenhum objetivo ou alternativa fica dentro de um colisor',()=>{
  for(const mission of missions)for(const objective of mission.steps) {
    for(const point of [objective,objective.alternate])if(point)
      assert.ok(physics.free(point,.4),mission.title+' @ '+point.x+','+point.z)
  }
})

test('postes, bancos e árvores das calçadas colidem sem bloquear os objetivos',()=>{
  const {fixtures}=buildLayout()
  const street=new Physics(boxes,fixtures)
  for(const f of fixtures)assert.ok(!street.free(f,.2))
  for(const m of missions)for(const s of m.steps)
   for(const q of [s,s.alternate])if(q){
    let found=false
    for(const dz of [-1,0,1])for(const dx of [-1,0,1])
     if(street.free({x:q.x+dx,z:q.z+dz},.38))found=true
    assert.ok(found,m.title)
   }
  street.world.free()
})
