import {launch} from './chrome.js'
const browser=await launch()
const page=await browser.newPage({viewport:{width:1366,height:768}})
page.on('pageerror',e=>console.error(e.stack))
page.on('console',msg=>console.log(msg.type(),msg.text().slice(0,600)))
await page.goto(process.env.URL||'http://127.0.0.1:5187')
const shot=async name=>{
 await page.waitForTimeout(600)
 await page.screenshot({path:'/tmp/'+name+'.jpg',quality:91})
 console.log(name,await page.evaluate(()=>[window.solaris?.ui.mode,window.solaris?.renderer.info.render,document.getElementById('boot')?.innerText]))
}
await page.waitForSelector('.start',{timeout:12000}).catch(()=>{})
await shot('title')
for(const id of ['intro','play','map']){
 await page.keyboard.press(id==='map'?'m':'Enter')
 if(id==='play')await page.keyboard.press('Enter')
 await shot(id)
}
await browser.close()
