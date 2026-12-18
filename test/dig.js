import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {serve} from './server.js'

const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const {url,server}=await serve()
try{
  const viewport={width:390,height:844}
  const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e))
  await page.addInitScript(()=>{
    if(!localStorage['twenty-billion-lego-v1']){
      // Existing player, before the Extras tab and local excavation history.
      localStorage['twenty-billion-lego-v1']=JSON.stringify({money:50000,perks:Array(8).fill(0),motion:false})
    }
  })
  const loaded=()=>page.waitForFunction(()=>document.querySelector('.backdrop')?.width===390)
  await page.addInitScript(()=>localStorage['twenty-billion-lego-view']='overhead')
  await page.goto(url)
  await loaded()
  const tap=selector=>page.locator(selector).tap()
  const save=()=>page.evaluate(()=>JSON.parse(localStorage['twenty-billion-lego-v1']))
  const shot=name=>page.screenshot({path:'/tmp/dig-'+name+'.png'})
  // Measure pixel changes on the stationary pile only, without the HUD,
  // sparkles, motion overlays or a comparison against a hard-coded screenshot.
  const pixels=()=>page.locator('.backdrop').evaluate(c=>Array.from(c.getContext('2d').getImageData(63,390,260,236).data))
  const before=await pixels()
  function changed(a,b){
    let near=0,far=0
    for(let i=0;i<a.length;i+=4){
      if(Math.max(...[0,1,2].map(j=>Math.abs(a[i+j]-b[i+j])))<20)continue
      const r=Math.hypot(i/4%260+63-190,Math.floor(i/4/260)+390-515)
      if(r<80)near++
      if(r>100)far++
    }
    return {near,far}
  }
  await page.mouse.move(190,515)
  await page.mouse.down()
  await page.waitForFunction(()=>document.getElementById('count').textContent.startsWith('20 /'))
  await page.mouse.up()
  await shot('tray')
  const find=page.locator('.treasure')
  const partial=await find.getAttribute('data-exposed')
  assert.equal(await find.getAttribute('data-set'),'Red Racer')
  assert.ok(Number(partial)>0&&Number(partial)<100)
  const first=await pixels()
  const delta=changed(before,first)
  console.log('First tray changed pixels',delta)
  assert.ok(delta.near>800&&delta.far===0)
  await tap('#sell')
  await page.waitForFunction(()=>document.getElementById('count').textContent.startsWith('0 /'))
  await tap('#upgrades')
  await tap('[data-tab="3"]')
  for(const id of [12,13,14])await tap('[data-buy="'+id+'"]')
  await shot('owned')
  assert.equal(await page.locator('.extra button:disabled').count(),3)
  await tap('#close')
  const saved=await save()
  assert.deepEqual(saved.perks.slice(8),[1,1,1])
  await page.reload()
  await loaded()
  assert.deepEqual((await save()).digs,saved.digs)
  assert.equal(await find.getAttribute('data-exposed'),partial)
  const reload=changed(first,await pixels())
  console.log('Reload drift',reload)
  assert.ok(reload.near<delta.near*.05)
  await page.setViewportSize({width:844,height:390})
  await page.waitForFunction(()=>document.querySelector('.backdrop').width===844)
  assert.equal(await find.getAttribute('data-exposed'),partial)
  await page.setViewportSize(viewport)
  await loaded()
  assert.ok(changed(first,await pixels()).near<delta.near*.05)
  await page.mouse.move(190,515)
  await page.mouse.down()
  await page.waitForFunction(()=>document.getElementById('count').textContent.startsWith('20 /'))
  await page.mouse.up()
  assert.equal(await find.getAttribute('data-exposed'),'100')
  const second=changed(first,await pixels())
  console.log('Second tray additional changes',second)
  assert.ok(second.near>100&&second.far===0)
  await tap('#settings')
  await tap('#reset')
  await tap('#confirm')
  await page.waitForFunction(()=>!document.querySelector('#panel').open)
  assert.deepEqual((await save()).digs,{})
  assert.equal(await find.isVisible(),false)
  assert.ok(changed(before,await pixels()).near<delta.near*.05)
  // The simpler renderer should retain local marks on older phones too.
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:original.call(this,type,...args)
    }
  })
  await page.reload()
  await page.locator('#room.fallback').waitFor()
  const marked=()=>page.locator('#room').evaluate(c=>c.getContext('2d').getImageData(190,515,1,1).data[3])
  assert.equal(await marked(),0)
  await page.touchscreen.tap(190,515)
  assert.ok(await marked()>0)
  assert.equal(await find.isVisible(),true)
  await tap('#settings')
  await page.reload()
  await page.locator('#room.fallback').waitFor()
  assert.ok(await marked()>0)
  assert.deepEqual(errors,[])
  console.log('Local progress, sale, older save, Extras, rotation and reset OK')
}finally{server.close();await browser.close()}
