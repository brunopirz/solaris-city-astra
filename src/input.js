import {clamp} from './physics.js'
export class Input{
 constructor(game,canvas){
  const down=this.down=new Set(),hits=this.hits=new Set()
  const press=k=>{if(!down.has(k))hits.add(k);down.add(k)}
  const active=()=>game.ui?.mode==='play'
  const motion=(x,y)=>{
   game.yaw+=clamp(x,-160,160)*.0026*game.settings.sensitivity
   game.pitch=clamp(game.pitch+y*.0021*game.settings.sensitivity,-.7,1.12)
   game.pan=1.45
  }
  window.addEventListener('keydown',e=>{
   if(['Tab','Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)&&active())e.preventDefault()
   if(active()&&e.code.startsWith('Control'))press(e.code)
   if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
   if(game.ui?.key(e.code))e.preventDefault()
   else if(active())press(e.code)
  })
  window.addEventListener('keyup',e=>down.delete(e.code))
  window.addEventListener('blur',()=>{this.clear();if(active())game.ui.show('pause')})
  document.addEventListener('contextmenu',e=>e.preventDefault())
  document.addEventListener('pointerlockchange',()=>{
   if(!document.pointerLockElement&&active()&&performance.now()-game.ui.opened>250)game.ui.show('pause')
  })
  canvas.addEventListener('mousedown',e=>{
   if(!active())return
   if(!document.pointerLockElement)this.lock()
   press('Mouse'+e.button)
  })
  window.addEventListener('mouseup',e=>down.delete('Mouse'+e.button))
  window.addEventListener('mousemove',e=>{
   if(active()&&(document.pointerLockElement||e.target===canvas))motion(e.movementX,e.movementY)
  })
  this.lock=()=>{try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}}
 }
 held(key){return this.down.has(key)}
 tap(key){return this.hits.has(key)}
 clear(){this.hits.clear();this.down.clear()}
}
