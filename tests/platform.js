// Browser-level smoke test for the single-file build. Uses fresh browser
// contexts, visible UI, real keyboard events and the player's save data.
// xvfb-run -a node tests/platform.js firefox
// EDGE_PATH=/path/to/msedge node tests/platform.js edge
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {chromium,firefox} from 'playwright'

const game=new URL('../dist/index.html',import.meta.url).href
async function testBrowser(name){
  assert.ok(['firefox','edge','chromium'].includes(name))
  const browser=name==='firefox'?await firefox.launch({
    headless:process.platform==='linux'&&!process.env.DISPLAY,
    firefoxUserPrefs:{'webgl.force-enabled':true,'gfx.webrender.software':true}
  }):await chromium.launch({
    ...name==='edge'?process.env.EDGE_PATH?{executablePath:process.env.EDGE_PATH}:{channel:'msedge'}:{executablePath:process.env.CHROME_PATH},
    args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  })
  const log=(...args)=>console.log(name,browser.version(),...args)
  const errors=[]
  try{
    const page=await browser.newPage({viewport:{width:1024,height:640}})
    page.setDefaultTimeout(25000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',msg=>{if(msg.type()==='error')log('console',msg.text().slice(0,350))})
    const show=mode=>page.locator('#menu.'+mode).waitFor({state:'attached'})
    const shot=async id=>{
      if(process.env.QA_OUTPUT)await page.screenshot({path:join(process.env.QA_OUTPUT,name+'-'+id+'.jpg'),quality:90})
    }
    const click=action=>page.locator('button[data-action="'+action+'"]').click()
    const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('solaris.mare.1')))
    const press=key=>page.keyboard.press(key)
    const frame=async()=>{
      const colors=await page.locator('#view').evaluate(c=>new Promise(resolve=>requestAnimationFrame(()=>{
        const sample=document.createElement('canvas')
        sample.width=24;sample.height=14
        const ctx=sample.getContext('2d')
        ctx.drawImage(c,0,0,24,14)
        resolve(new Set(new Uint32Array(ctx.getImageData(0,0,24,14).data.buffer)).size)
      })))
      assert.ok(colors>30,'WebGL frame did not render ('+colors+' colors)')
      return colors
    }
    await page.goto(game)
    await show('title')
    log('title frame',await frame())
    await shot('title')
    await click('new')
    await show('intro')
    await press('Enter')
    await press('Enter')
    await show('play')
    await page.locator('#hud #goal strong').waitFor()
    assert.match(await page.locator('#goal').textContent(),/Maré de chegada/)
    const start=await save()
    assert.equal(start.job.id,0)
    log('HUD',await page.locator('#goal').textContent(),'frame',await frame())
    await shot('hud')
    await page.keyboard.down('w')
    await page.waitForFunction(()=>parseInt(document.querySelector('#marker').textContent,10)<=19)
    await page.keyboard.up('w')
    await press('m')
    await show('map')
    await page.locator('#bigmap').waitFor()
    await press('m')
    await show('play')
    await press('Tab')
    await show('inventory')
    await click('gun/1')
    await press('Tab')
    await show('play')
    await page.waitForFunction(()=>document.querySelector('#weapon').textContent.includes('Faísca'))
    await press('Escape')
    await show('pause')
    await click('save')
    const before=await save()
    assert.ok(before.player.z<start.player.z-1,'Position did not change')
    assert.equal(before.gun,1)
    log('W, M, Tab, Esc, save ok',start.player,before.player)
    await page.reload()
    await show('title')
    await click('continue')
    await show('play')
    await page.waitForFunction(()=>document.querySelector('#weapon').textContent.includes('Faísca'))
    assert.match(await page.locator('#goal').textContent(),/Maré de chegada/)
    await press('Escape')
    await show('pause')
    await click('save')
    const after=await save()
    assert.ok(Math.abs(after.player.z-before.player.z)<.25)
    assert.equal(after.gun,before.gun)
    assert.deepEqual(after.job,before.job)
    assert.equal(after.cash,before.cash)
    assert.deepEqual(errors,[])
    log('PASS file:// reload and resume',after.player)
  }finally{
    if(errors.length)log('page errors',errors)
    await browser.close()
  }
}
const names=process.argv.slice(2)
for(const name of names.length?names:['firefox'])await testBrowser(name)
