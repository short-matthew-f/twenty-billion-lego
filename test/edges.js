import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {serve} from './server.js'
import {initial,site,sets} from '../src/game.js'

const engine=process.env.WEBKIT?webkit:chromium
const browser=await engine.launch({executablePath:process.env.BROWSER_PATH,args:engine===chromium?['--enable-unsafe-swiftshader']:[]})
const {url,server}=await serve()
try{
  // Desktop headless browsers don't supply iOS Home Screen metrics. Emulate
  // those inputs while letting the browser lay out and render the actual game.
  for(const [name,width,height,top,bottom,vh,dvh] of [
    ['overlay',393,852,59,34,852,793],
    ['reserved',393,793,0,34,852,793],
    ['expanded',402,874,62,34,874,874],
    ['landscape',852,393,0,21,393,393]
  ]){
    const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e))
    await page.route('**/game.css',async route=>{
      const response=await route.fetch()
      const body=(await response.text())
        .replace('(-webkit-touch-callout:none)','(display:block)')
        .replace('(display-mode:standalone)','screen')
        .replaceAll('100dvh',dvh+'px').replaceAll('100vh',vh+'px')
        .replace('env(safe-area-inset-top,0px)',top+'px')
        .replace('env(safe-area-inset-bottom,0px)',bottom+'px')
      await route.fulfill({response,body})
    })
    await page.addInitScript(s=>{localStorage['twenty-billion-lego-v1']=JSON.stringify(s)},
      {...initial(),tray:8,exposed:7,muted:true,motion:false})
    await page.addInitScript(()=>localStorage['twenty-billion-lego-view']='overhead')
    await page.goto(url)
    await page.waitForSelector('.treasure')
    await page.evaluate(()=>document.fonts.ready)
    const rect=sel=>page.locator(sel).boundingBox()
    const header=await rect('header'),dock=await rect('#dock'),room=await rect('#room')
    const play=await rect('#play'),kit=await rect('.treasure')
    const target=site(sets[0],play.width,play.height)
    await page.screenshot({path:'/tmp/edges-'+engine.name()+'-'+name+'.png'})
    assert.equal(await page.locator('meta[name="apple-mobile-web-app-status-bar-style"]').count(),0)
    assert.equal(header.y,0)
    assert.equal(header.width,width)
    assert.equal(await page.locator('header').evaluate(e=>getComputedStyle(e).position),'fixed')
    for(const sel of ['h1','#wallet','#settings','#sound']){
      const {y}=await rect(sel)
      assert.ok(y>=top+(top?44:0),sel+' intersects blur band')
      if(!top)assert.ok(y<30,sel+' has redundant top spacing')
    }
    assert.equal(room.y+room.height,height)
    assert.equal(dock.y+dock.height,height-bottom-(width>height?8:13))
    assert.ok(Math.abs(kit.y+kit.height/2-play.y-target.y)<1)
    assert.ok(kit.y+kit.height/2<(await rect('#message')).y)
    await page.touchscreen.tap(target.x,play.y+target.y)
    await page.waitForFunction(()=>document.querySelector('#left').textContent==='19,999,999,990')
    await page.locator('#settings').tap()
    const panel=await rect('#panel')
    assert.ok(panel.y>=top&&panel.y+panel.height<=height-bottom)
    await page.locator('#close').tap()
    await page.locator('#viewToggle').tap()
    await page.waitForSelector('#floorMap')
    assert.equal((await rect('#dock')).y+(await rect('#dock')).height,height-bottom-(width>height?8:13))
    for(const id of ['#floorMap','#moveStick','#facePile','#viewToggle']){
      const box=await rect(id)
      assert.ok(box.y>=header.height&&box.y+box.height<=height-bottom,id+' outside safe area')
    }
    assert.deepEqual(errors,[])
    console.log(name,'OK', {height,header:header.height,dockBottom:dock.y+dock.height})
    await page.close()
  }
}finally{server.close();await browser.close()}
