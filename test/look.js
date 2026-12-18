import {chromium} from 'playwright'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage()
page.on('console',msg=>console.log(msg.text()))
page.on('pageerror',console.error)
await page.goto(process.env.URL||'http://localhost:4173/')
for(const [width,height] of [[1366,820],[390,844]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(1250)
  await page.screenshot({path:'/tmp/look'+width+'.png'})
}
await browser.close()
