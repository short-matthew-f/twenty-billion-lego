import {serve} from './server.js'
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {AUTO,initial,gear,price} from '../src/game.js'

const engine=process.env.WEBKIT?webkit:chromium
const browser=await engine.launch({executablePath:process.env.BROWSER_PATH,args:engine===chromium?['--enable-unsafe-swiftshader']:[]})
const {url,server}=await serve()
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e))
  const gloves={...initial(),sold:10000,rig:AUTO-1,mods:[3,3,3],muted:true,discovered:7}
  gloves.money=price(gloves,3)
  gloves.tray=gear(gloves).capacity
  const scoop=gear({...initial(),rig:AUTO})
  await page.addInitScript(state=>{
    localStorage['twenty-billion-lego-v1']??=JSON.stringify(state)
  },gloves)
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['twenty-billion-lego-v1']))
  const tap=id=>page.locator(id).tap()
  await page.addInitScript(()=>localStorage['twenty-billion-lego-view']='overhead')
  await page.goto(url)
  await tap('#upgrades')
  await tap('[data-buy="3"]')
  await tap('#close')
  await page.waitForFunction(()=>document.querySelector('#trayLabel').textContent==='Tray 1')
  assert.equal((await saved()).money,0)

  // A single uninterrupted hold fills a tray and starts filling the other.
  await page.mouse.move(180,420)
  await page.mouse.down()
  await page.waitForFunction(()=>document.querySelector('#sale').textContent.includes('Sorting tray 1')&&
    parseInt(document.querySelector('#count').textContent)>0)
  await page.mouse.up()
  assert.equal(await page.textContent('#trayLabel'),'Tray 2')
  await page.screenshot({path:'/tmp/trays-'+engine.name()+'.png'})
  await tap('#settings')
  const before=await saved()
  assert.equal(before.job.pieces,scoop.capacity)
  assert.ok(before.tray>0&&before.tray<scoop.capacity)
  assert.equal(before.sold,gloves.sold)
  await page.reload()
  await page.waitForFunction(cap=>document.querySelector('#money').textContent==='$'+cap,scoop.capacity)
  const after=await saved()
  assert.equal(after.sold,gloves.sold+scoop.capacity)
  assert.equal(after.tray,before.tray)
  assert.equal(after.job,null)
  await tap('#sell')
  await page.waitForFunction(()=>document.querySelector('#sale').textContent.includes('Sorting tray 2'))
  assert.equal(await page.textContent('#trayLabel'),'Tray 1')
  await page.waitForFunction(total=>document.querySelector('#money').textContent==='$'+total,scoop.capacity+before.tray)
  assert.deepEqual(errors,[])
  console.log(engine.name(),url,'Brick scoop purchase, continuous pickup, resume and both tray payouts OK')
}finally{server.close();await browser.close()}
