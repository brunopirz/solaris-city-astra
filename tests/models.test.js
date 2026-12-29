import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {human,vehicle} from '../src/models.js'

function inspect(node) {
  node.updateMatrixWorld()
  let calls=0, vertices=0
  node.traverseVisible(child=>{
    assert(child.matrixWorld.elements.every(Number.isFinite))
    if(!child.isMesh)return
    const a=child.geometry.attributes
    assert.equal(a.normal.count,a.position.count)
    assert(a.position.array.every(Number.isFinite))
    if(a.color) assert.equal(a.color.count,a.position.count)
    calls++
    vertices+=a.position.count
  })
  return {calls,vertices}
}

function checkLOD(node) {
  const camera=new T.PerspectiveCamera(),lod=node.children.find(c=>c.isLOD)
  camera.position.set(0,1.1,3)
  camera.updateMatrixWorld()
  lod.update(camera)
  const near=inspect(node)
  camera.position.z=240
  camera.updateMatrixWorld()
  lod.update(camera)
  const far=inspect(node)
  assert(far.calls<near.calls)
  assert(far.vertices<near.vertices)
}

test('Os sete veículos aceitam pintura, vista interna, dano e troca de nível de detalhe',()=>{
  for(const kind of ['sport','sedan','suv','bike','pickup','police','truck']){
    const v=vehicle(kind),api=v.userData
    api.paint(0xfd12c3)
    assert(api.width>.62&&api.length>2&&api.eye.y>1)
    api.interior(true)
    api.animate(1,5,.3,.77,true,1)
    inspect(v)
    api.interior(false)
    api.animate(1.1,0,0,0,false,0)
    checkLOD(v)
  }
})

test('Personagens mantêm articulações válidas ao trocar de roupa, correr, montar e lutar',()=>{
  for(const [index,role] of ['hero','civil','police','agent','tourist','merchant','worker','driver','gangster'].entries()){
    const obj=human(role,0xff6033,index)
    const api=obj.userData
    api.dress(0x998877)
    api.ride(true)
    inspect(obj)
    api.ride(false)
    for(let i=1;i<5;i++) {
      api.animate(i*.05,i*2,i===4,i===3,i/4,i>2)
      inspect(obj)
    }
    checkLOD(obj)
  }
})
