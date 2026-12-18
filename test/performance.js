import {chromium} from 'playwright'
import {serve} from './server.js'
import assert from 'node:assert/strict'

// Count submitted geometry and actual game callbacks. The probe itself never
// requests a frame, so a sleeping game really can return zero.
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const {url,server}=await serve()
try{
 for(const rig of [0,10]){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:Number(process.env.DPR||2),hasTouch:true,isMobile:true,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e))
  await page.addInitScript(rig=>{
   if(rig)localStorage.setItem('twenty-billion-lego-v1',JSON.stringify({rig,mods:[2,3,2],sold:301334424}))
   let calls,triangles,callbacks,frames,time,stamp
   window.resetCounts=()=>{calls=triangles=callbacks=frames=stamp=0;time=performance.now()}
   resetCounts()
   window.readCounts=()=>({ms:Math.round(performance.now()-time),callbacks,frames,calls,triangles:Math.round(triangles),perFrame:Math.round(triangles/(frames||1))})
   const raf=window.requestAnimationFrame
   window.requestAnimationFrame=fn=>raf.call(window,t=>{
    callbacks++
    const prev=calls
    fn(t)
    if(prev!==calls&&stamp!==t){frames++;stamp=t}
   })
   const proto=WebGL2RenderingContext.prototype
   for(const name of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']){
    const original=proto[name]
    proto[name]=function(...args){
     calls++
     if(args[0]===this.TRIANGLES)triangles+=args[name.includes('Arrays')?2:1]/3*(name.includes('Instanced')?args.at(-1):1)
     return original.apply(this,args)
    }
   }
  },rig)
  await page.addInitScript(()=>localStorage['twenty-billion-lego-view']='overhead')
  await page.goto(url)
  await page.locator('.backdrop').waitFor()
  await page.waitForTimeout(1400)
  const sample=async(name,ms)=>{
   const data=await page.evaluate(async ms=>{
    resetCounts()
    await new Promise(done=>setTimeout(done,ms))
    return readCounts()
   },ms)
   console.log(name,data)
   return data
  }
  console.log('Canvas',await page.locator('#room').evaluate(c=>[c.width,c.height]),await page.evaluate(()=>readCounts()))
  const signature=()=>page.locator('.backdrop').evaluate(c=>{
    const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    let hash=0
    for(let i=0;i<data.length;i++)hash=(Math.imul(hash,31)+data[i])|0
    return hash
  })
  let original
  if(!rig){
    original=await signature()
    const idle=await sample('Idle',1200)
    assert.equal(idle.callbacks+idle.calls,0)
  }
  await page.mouse.move(190,515)
  await page.mouse.down()
  const result=await sample(rig?'Vacuum':'Hands',3800)
  assert.ok(result.frames>0&&result.triangles>0)
  assert.ok(result.perFrame<(rig?25000:3000),'Unexpected stationary geometry in active frames')
  await page.mouse.up()
  await page.evaluate(()=>document.querySelector('#upgrades').click())
  const pieces=()=>page.textContent('#left')
  const paused=await pieces()
  const menu=await sample('Menu',1600)
  assert.equal(menu.callbacks+menu.calls,0)
  assert.equal(await pieces(),paused)
  if(!rig)assert.notEqual(await signature(),original,'A pickup should expose a gap')
  await page.evaluate(()=>document.querySelector('#close').click())
  await page.waitForTimeout(rig?2800:1900)
  if(!rig){
    assert.notEqual(await signature(),original,'Digging should remain visible after loose pieces settle')
    const quiet=await sample('Settled',500)
    assert.equal(quiet.callbacks+quiet.calls,0)
  }else{
    assert.notEqual(await pieces(),paused,'Vacuum must resume')
    // Model a visibility event without relying on a headless browser's
    // own throttling. No animation or timer should advance a hidden run.
    const hide=hidden=>page.evaluate(hidden=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:hidden})
      document.dispatchEvent(new Event('visibilitychange'))
    },hidden)
    await hide(true)
    const before=await pieces()
    const hidden=await sample('Hidden',1250)
    assert.equal(hidden.callbacks+hidden.calls,0)
    assert.equal(await pieces(),before)
    await hide(false)
    await page.waitForTimeout(2700)
    assert.notEqual(await pieces(),before)
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{server.close();await browser.close()}
