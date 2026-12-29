import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {human,vehicle} from '../src/models.js'
import {movement,pose,camera} from '../src/motion.js'
import {Physics,initPhysics} from '../src/physics.js'

await initPhysics()

function makeGame() {
  const sim=new Physics([{x:0,z:2,w:14,d:1,h:4}])
  const pressed=new Set(),sounds=[]
  return {
    time:0,stamina:100,walkYaw:0,yaw:0,pitch:.14,height:0,vy:0,cam:0,
    player:{x:0,z:0}, camera:new T.PerspectiveCamera(),hero:human('hero'),
    get pos(){return this.car||this.player},audio:{fx:n=>sounds.push(n),stations:['-','A','B','C']},
    combat:{attack:0},data:{radio:1,gun:1},fleet:{list:[]},ui:{toast:n=>sounds.push(n)},
    sim,body:sim.body({x:0,z:0}),keys:{held:k=>pressed.has(k),tap:k=>pressed.has(k)},pressed,sounds
  }
}

function step(g) {
  const dt=1/60
  g.time+=dt
  movement(g,dt)
  g.sim.step(dt)
  pose(g)
  camera(g,dt)
}

test('Câmera recua até a parede, corrida segue a direção da visão e o salto retorna ao chão',()=>{
  const g=makeGame()
  step(g)
  assert(g.camera.position.z>1&&g.camera.position.z<1.5)
  g.yaw=Math.PI/2
  g.pressed.add('KeyW').add('ShiftLeft').add('Space')
  step(g)
  g.pressed.delete('Space')
  for(let i=1;i<20;i++)step(g)
  assert(g.height>.95&&g.stamina<90)
  assert(Math.abs(g.player.x-3)<.05)
  g.pressed.clear()
  for(let i=0;i<45;i++)step(g)
  assert.equal(g.height,0)
  g.pressed.add("KeyW").add("KeyX")
  step(g)
  assert.equal(g.speed,1.85)
  assert(g.sounds.includes('jump')&&g.sounds.includes('foot'))
  g.sim.world.free()
})

test('Câmera interna e rádio funcionam nos automóveis e na moto',()=>{
  for(const type of ['sport','bike']){
    const g=makeGame()
    g.car={mesh:vehicle(type),type,x:0,z:0,speed:10,yaw:Math.PI}
    g.hero.userData.ride(type==='bike')
    g.pressed.add('KeyC')
    step(g)
    assert.equal(g.cam,1)
    assert.equal(g.hero.visible,type==='bike')
    g.pressed.add('KeyT')
    step(g)
    assert.equal(g.cam,2)
    assert(!g.hero.visible)
    assert(g.camera.position.distanceTo(g.car.mesh.userData.eye)<1e-5)
    assert.equal(g.data.radio,2)
    assert(g.sounds.includes('B'))
    g.sim.world.free()
  }
})

test('Exaustão limita o sprint, a mira acompanha o mouse e o impacto frontal causa dano',()=>{
  const g=makeGame()
  g.pressed.add('KeyW').add('ShiftLeft')
  g.stamina=0.1
  step(g)
  step(g)
  assert(g.exhausted)
  assert.equal(g.speed,5)
  g.pressed.add('Mouse2')
  g.yaw=Math.PI*.4
  step(g)
  assert(g.aim)
  assert.equal(g.walkYaw,g.yaw)
  const car={mesh:vehicle('sedan'),speed:13,x:g.player.x,z:g.player.z+2.65,yaw:0,
    body:{linvel:()=>({x:0,y:0,z:-13})}}
  g.fleet.list.push(car)
  let damage=0
  g.damage=loss=>damage+=loss
  step(g)
  assert(damage>25)
  assert(g.sounds.includes('crash'))
  g.sim.world.free()
})
