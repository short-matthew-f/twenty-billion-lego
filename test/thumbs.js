import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {serve} from './server.js'
import {initial} from '../src/game.js'

const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const {url,server}=await serve()
try{
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e))
  await page.addInitScript(save=>localStorage['twenty-billion-lego-v1']=JSON.stringify(save),{...initial(),tray:8,exposed:7,muted:true})
  const session=await page.context().newCDPSession(page)
  const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
  const map=async()=>(await page.getAttribute('#mapPlayer','transform')).match(/[-.\d]+/g).map(Number)
  const count=()=>page.textContent('#count')
  const face=()=>page.locator('#facePile').tap()
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000})
  await page.waitForSelector('#moveStick')
  await face()
  const start=await map()
  const target=()=>page.locator('.treasure').boundingBox()
  const before=await target()
  const left={id:1,x:138,y:500},right={id:2,x:243,y:389}
  await touch('Start',right)
  const look={...right,x:270,y:351}
  await touch('Move',look)
  await page.waitForTimeout(340)
  assert.ok((await map())[2]>start[2]+6,'swipe right turns right')
  const after=await target()
  assert.ok(after.x<before.x-15&&after.y>before.y+30,'swipe up looks up and moves target down')

  // Start walking while still looking, then release only the camera thumb.
  await touch('Start',look,left)
  const walk={...left,y:441}
  await touch('Move',look,walk)
  await page.waitForTimeout(320)
  const a=await map()
  assert.ok(a[1]<start[1]-.1&&a[0]>start[0],'moving forward follows the new heading')
  await touch('Move',{...look,x:313},walk)
  await page.waitForTimeout(280)
  const b=await map()
  assert.ok(b[2]>a[2]+10&&b[0]>a[0],'both thumbs active')
  await touch('End',walk)
  await page.waitForTimeout(400)
  const c=await map()
  assert.ok(c[0]>b[0]&&c[2]===b[2],'movement continues after releasing look')
  await touch('End')
  await page.waitForTimeout(250)
  const stopped=await map()
  await page.waitForTimeout(300)
  assert.deepEqual(await map(),stopped,'release stops movement')
  assert.equal(await count(),'8 / 20','no accidental pickup during steering')

  // Reverse the order of the touches, cancel both, then dig while stationary.
  await face()
  const stick=await page.locator('#moveStick').boundingBox()
  const center={id:1,x:stick.x+stick.width/2,y:stick.y+stick.height/2}
  const strafe={...center,x:center.x+42}
  await touch('Start',center)
  await touch('Move',strafe)
  await touch('Start',strafe,right)
  const facing=await map()
  await touch('Move',strafe,{...right,x:200})
  await page.waitForTimeout(400)
  await touch('Cancel')
  await page.waitForTimeout(250)
  const end=await map()
  assert.ok(end[2]<facing[2]-10&&end[0]>facing[0],'look left while strafing right')
  await page.waitForTimeout(300)
  assert.deepEqual(await map(),end)
  assert.equal(await count(),'8 / 20')
  await face()
  const box=await target()
  await touch('Start',{id:1,x:box.x+box.width/2,y:box.y+box.height/2})
  await page.waitForTimeout(1100)
  await touch('End')
  assert.ok(parseInt(await count())>=12,'holding on the pile still digs repeatedly')
  assert.deepEqual(errors,[])
  console.log('Two-thumb walking, strafing, look axes, independent release, cancellation and hold-to-dig OK')
}finally{server.close();await browser.close()}
