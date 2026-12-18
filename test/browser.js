import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
const engine=process.env.WEBKIT?webkit:chromium
const browser=await engine.launch({executablePath:process.env.BROWSER_PATH,args:engine===chromium?['--enable-unsafe-swiftshader']:[]})
const errors=[]
let offline=false
const server=createServer((req,res)=>{
  if(offline){req.socket.destroy();return}
  const path=req.url==='/'?'index.html':req.url.slice(1)
  const mime={html:'text/html',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json',woff2:'font/woff2',jpg:'image/jpeg',png:'image/png'}
  try{
    if(!/^[a-z0-9.-]+$/.test(path))throw Error()
    res.setHeader('Content-Type',mime[path.split('.').at(-1)])
    res.end(readFileSync('docs/'+path))
  }catch{res.writeHead(404);res.end()}
})
if(!process.env.URL)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const page=await context.newPage()
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
 page.on('pageerror',e=>{console.error(e);errors.push(e)})
 page.setDefaultTimeout(30000)
 const click=id=>page.locator('#'+id).tap()
 const shot=async name=>{await page.waitForTimeout(220);return page.screenshot({path:'/tmp/look'+name+'.png'})}
 const wait=fn=>page.waitForFunction(fn)
 const url=process.env.URL||'http://127.0.0.1:'+server.address().port+'/'
 await page.goto(url)
 await wait(()=>document.getElementById('count').textContent.length>0)
 await page.evaluate(()=>navigator.serviceWorker.ready)
 await page.waitForTimeout(900)
 console.log('Ready, WebGL',await page.locator('.backdrop').count())
 await shot('start')
 await page.evaluate(()=>{
   window.frameSamples=[]
   function sample(t){window.frameSamples.push(t);if(window.frameSamples.length<900)requestAnimationFrame(sample)}
   requestAnimationFrame(sample)
 })
 await page.touchscreen.tap(195,554)
 await wait(()=>document.querySelector('#left').textContent==='19,999,999,998')
 await page.mouse.move(195,554);await page.mouse.down()
 await wait(()=>document.querySelector('#count').textContent.startsWith('20 /'))
 await page.mouse.up()
 console.log('First tray timing',await page.evaluate(()=>{
   const f=window.frameSamples
   return {frames:f.length,seconds:(f.at(-1)-f[0])/1000}
 }))
 await click('sell')
 await wait(()=>document.getElementById('money').textContent==='$20')
 await click('upgrades');await shot('shop')
 const tab=i=>page.locator('[data-tab="'+i+'"]').tap()
 const buy=i=>page.locator('[data-buy="'+i+'"]').tap()
 await tab(1);await shot('market');await tab(2);await shot('boosts');await tab(0)
 await buy(0)
 await wait(()=>document.getElementById('forecast').innerText.includes('saved'))
 await shot('faster')
 await click('close')
 await page.waitForTimeout(350)
 await click('sets');await shot('album');await click('close')
 await click('settings');await shot('settings');await click('close')
 console.log('First sale, upgrade, sets, settings OK')
 await wait(()=>!!navigator.serviceWorker.controller)
 if(process.env.URL)await context.setOffline(true)
 else offline=true
 await page.reload()
 await wait(()=>document.getElementById('money').textContent==='$8')
 console.log('Offline resume OK')
 await page.mouse.move(195,554);await page.mouse.down()
 await wait(()=>document.querySelector('#count').textContent.startsWith('20 /'))
 await page.mouse.up()
 await click('sell')
 await wait(()=>document.querySelector('#money').textContent==='$64')
 await click('upgrades');await buy(1);await tab(1);await buy(4)
 await click('close')
 await wait(()=>document.querySelector('#count').textContent==='0 / 26'&&document.querySelector('#pace').textContent.includes('$1.10'))
 await page.touchscreen.tap(195,554)
 await wait(()=>document.querySelector('#sale').innerText.includes('$3.30'))
 await click('sell')
 await wait(()=>document.querySelector('#money').textContent==='$24.30')
 console.log('Carry capacity, set discovery and per-piece price OK')
 offline=false;if(process.env.URL)await context.setOffline(false);await page.waitForTimeout(1800)
 await page.evaluate(()=>{
   const key='twenty-billion-lego-v1'
   const save=JSON.parse(localStorage.getItem(key))
   localStorage.setItem(key,JSON.stringify({...save,money:0,tray:20,work:239,mods:[0,0,0],perks:save.perks.map(()=>0)}))
 })
 await page.reload()
 await wait(()=>document.querySelector('#count').textContent.startsWith('20 /'))
 await click('sell')
 await wait(()=>document.querySelector('#message').textContent.includes('on next sale'))
 await wait(()=>document.querySelector('#notice').textContent.includes('Free upgrade'))
 await shot('award')
 assert.equal(await page.textContent('#money'),'$20')
 assert.match(await page.textContent('#pace'),/^3 per grab/)
 console.log('Saved timer, free gear and payout OK')
 await page.evaluate(()=>{
    const key='twenty-billion-lego-v1'
    const save=JSON.parse(localStorage.getItem(key))
    delete save.work;delete save.overdrive;delete save.workingUntil
    localStorage.setItem(key,JSON.stringify({...save,money:2012023000,sold:19875000000,tray:0,rig:14,mods:[3,3,3]}))
 })
 await page.reload()
 await wait(()=>document.getElementById('money').textContent==='$2.01B')
 await page.waitForTimeout(1200)
 await shot('vac')
 await wait(()=>document.querySelector('#panelTitle').textContent==='Unit cleared!')
 await shot('win')
 console.log('Vacuum, automatic sort and end OK')
 await click('close')
 await click('settings');await click('reset');await click('confirm')
 await wait(()=>document.querySelector('#left').textContent==='20,000,000,000')
 console.log('Reset OK')
 for(const [width,height] of [[320,568],[844,390],[768,1024],[1366,820]]){
   await page.setViewportSize({width,height})
   if(width===320)await page.evaluate(()=>document.documentElement.style.cssText='--top:47px;--bottom:34px')
   else await page.evaluate(()=>document.documentElement.style.cssText='')
   await page.waitForTimeout(500)
   await shot(width)
   if(width===1366&&process.env.BACKDROP){
     await page.addStyleTag({content:'header,#bar,#shine,#effects,#notice,#play:after{display:none!important}'})
     await page.screenshot({path:'src/warehouse.jpg',quality:92})
   }
 }
 assert.deepEqual(errors,[])
}finally{server.close();await browser.close()}
