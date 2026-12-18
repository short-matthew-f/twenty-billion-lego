import {createCanvas,loadImage} from '@napi-rs/canvas'
import {chromium,webkit} from 'playwright'
import {serve} from './server.js'
import {initial} from '../src/game.js'
import assert from 'node:assert/strict'
const engine=process.env.WEBKIT?webkit:chromium
const browser=await engine.launch({executablePath:process.env.BROWSER_PATH,args:engine===chromium?['--enable-unsafe-swiftshader']:[]})
const {url,server}=await serve()
try{
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addInitScript(s=>{if(!sessionStorage.late)localStorage['twenty-billion-lego-v1']=JSON.stringify(s)},{...initial(),tray:8,exposed:7,muted:true})
  await page.addInitScript(()=>{
    window.cost={frames:0,calls:0,triangles:0}
    const gl=WebGL2RenderingContext.prototype
    const draw=gl.drawElementsInstanced
    gl.drawElementsInstanced=function(...args){
      cost.calls++;cost.triangles+=args[1]*args[4]/3
      return draw.apply(this,args)
    }
    const clear=gl.clear
    gl.clear=function(...args){cost.frames++;return clear.apply(this,args)}
  })
  await page.goto(url)
  const shot=async name=>{
    const png=await page.screenshot({path:'/tmp/move-'+name+'.png'})
    if(!['forward','face','hill'].includes(name))return
    // Check the composited screen. A stale opaque tool layer can hide
    // the room even though the backing image and map are correct.
    const image=await loadImage(png)
    const ctx=createCanvas(image.width,image.height).getContext('2d')
    ctx.drawImage(image,0,0)
    const pixels=ctx.getImageData(0,315,image.width,210).data
    const colors=new Set()
    for(let i=0;i<pixels.length;i+=16)colors.add((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4))
    assert.ok(colors.size>110,name+' should contain visible bricks')
  }
  const tap=sel=>page.locator(sel).tap()
  const pos=()=>page.locator('#mapPlayer').getAttribute('transform')
  const key=async (code,ms)=>{
    await page.keyboard.down(code)
    await page.waitForTimeout(ms)
    await page.keyboard.up(code)
    await page.waitForTimeout(140)
  }
  await page.waitForSelector('.backdrop')
  await page.waitForSelector('#moveStick')
  await page.waitForTimeout(700)
  console.log('View',await pos())
  await shot('walk')
  assert.ok(await page.locator('#moveStick').isVisible())
  for(let i=0;i<2;i++){
    await page.mouse.move(85,385)
    await page.mouse.down()
    await page.mouse.move(294,385)
    await page.mouse.up()
    await page.waitForTimeout(320)
  }
  await page.keyboard.down('KeyW')
  await page.waitForSelector('#useStation',{timeout:5000})
  await page.keyboard.up('KeyW')
  await shot('door')
  const atDoor=await pos()
  await tap('#useStation')
  await tap('#walk')
  await page.waitForSelector('.gallery canvas')
  await tap('#close')
  assert.equal(await pos(),atDoor)
  await tap('#facePile')
  await page.waitForTimeout(300)
  const box=await page.locator('.treasure').boundingBox()
  console.log(box)
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
  await page.waitForTimeout(680)
  await shot('dug')
  assert.equal(await page.locator('.treasure').getAttribute('data-exposed'),'33')
  await page.waitForFunction(()=>Object.keys(JSON.parse(localStorage['twenty-billion-lego-v1']).walkCuts||{}).length>0)
  const start=await pos()
  await page.evaluate(()=>window.cost={calls:0,triangles:0,frames:0})
  await key('KeyW',1250)
  console.log('Moving draws',await page.evaluate(()=>window.cost))
  console.log('Forward',await pos())
  assert.notEqual(await pos(),start)
  await shot('forward')
  await key('KeyD',950)
  await shot('right')
  const before=await page.textContent('#count')
  await page.mouse.move(88,375)
  await page.mouse.down()
  await page.mouse.move(292,329,{steps:10})
  await page.mouse.up()
  await page.waitForTimeout(200)
  await shot('turn')
  assert.equal(await page.textContent('#count'),before)
  await key('ArrowLeft',840)
  await shot('dispatch')
  await tap('#facePile')
  await shot('face')
  const stick=await page.locator('#moveStick').boundingBox()
  const previous=await pos()
  await page.mouse.move(stick.x+stick.width*.5,stick.y+stick.height*.15)
  await page.mouse.down()
  await page.waitForTimeout(1700)
  await page.mouse.up()
  await page.waitForTimeout(150)
  await shot('hill')
  console.log('Stick',previous,await pos())
  assert.notEqual(await pos(),previous)
  await tap('#floorMap')
  const paused=await pos()
  await key('KeyW',300)
  assert.equal(await pos(),paused)
  await tap('#close')
  await tap('#viewToggle')
  await page.waitForTimeout(500)
  await shot('back')
  assert.equal(await page.locator('.treasure').getAttribute('data-exposed'),'33')
  await page.keyboard.press('KeyV')
  await page.waitForTimeout(500)
  const still=await page.evaluate(()=>window.cost.calls)
  await page.waitForTimeout(320)
  assert.equal(await page.evaluate(()=>window.cost.calls),still,'idle walking view sleeps')
  await page.setViewportSize({width:852,height:393})
  await page.waitForTimeout(400)
  await shot('wide')
  await tap('#facePile')
  await shot('wide-focus')
  await page.setViewportSize({width:393,height:852})
  await page.evaluate(()=>{sessionStorage.late='yes'})
  await page.addInitScript(s=>{localStorage['twenty-billion-lego-v1']=JSON.stringify(s)},{
    ...initial(),rig:10,sold:12300000000,lost:10,discovered:44,muted:true})
  await page.reload()
  await page.waitForSelector('.backdrop')
  await page.waitForSelector('#moveStick')
  const remaining=await page.textContent('#left')
  await key('KeyA',1100)
  await page.waitForTimeout(1600)
  await shot('vacuum')
  assert.notEqual(await page.textContent('#left'),remaining)
  await tap('#facePile')
  await shot('late')
  assert.deepEqual(errors,[])
  console.log('Walk, turn, dig, pause, return OK')
}finally{server.close();await browser.close()}
