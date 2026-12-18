import {navigation} from './navigation.js'
import {finds,chapter,chapters,canOpen,depthFor,modes} from './expedition.js'
import {canCollect,gathered,pickupDelay,hunt,keepFind,sweep,ROLLER,excavate} from './game.js'
import {showroom} from './showroom.js'
import wideIcon from 'lucide-static/icons/move-horizontal.svg'
import deepIcon from 'lucide-static/icons/arrow-down.svg'
import scanIcon from 'lucide-static/icons/scan-line.svg'
import {warehouse} from './scene.js'
import {block,coin,tray,arrows,trophy,hand,model,shoes,inspector,pizza} from './art.js'
import {loadGame,reachable,peekingSet,site,uncovered,clearedSet,FREE_AFTER,nextFree,sparkDelay,perks,level,perkValue,options,bonus,value,sortValue,TOTAL,initial,gear,collect,full,startSort,duration,price,available,buy,advance,rigs,sets,remaining,throughput,branches,editions,AUTO,VAC} from './game.js'
import speaker from 'lucide-static/icons/volume-2.svg'
import muted from 'lucide-static/icons/volume-x.svg'
import timerIcon from 'lucide-static/icons/timer.svg'
import magnet from 'lucide-static/icons/magnet.svg'
import spark from 'lucide-static/icons/sparkles.svg'
import motor from 'lucide-static/icons/fan.svg'
import cog from 'lucide-static/icons/settings.svg'
import close from 'lucide-static/icons/x.svg'

const $=id=>document.getElementById(id)
const html=(id,str)=>{if($(id)._last!==str){$(id).innerHTML=str;$(id)._last=str}}
const exact=n=>n.toLocaleString('en-US')
function fmt(n){
  if(n<10000)return exact(n)
  const i=Math.floor(Math.log10(n)/3)
  return Number((n/1000**i).toPrecision(3))+['','K','M','B'][i]
}
const money=n=>'$'+(n<10000&&!Number.isInteger(n)?n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):fmt(n))
const baseline=throughput(initial())
function rate(n){return n<100?Number(n.toFixed(2)).toLocaleString('en-US'):fmt(Math.round(n))}
function timeSpan(seconds){
  const [unit,size]=[['year',31557600],['day',86400],['hour',3600],['minute',60],['second',1]].find(([,size])=>seconds>=size)||['second',1]
  const count=Number((seconds/size).toPrecision(3))
  return count+' '+unit+(count===1?'':'s')
}
const key='twenty-billion-lego-v1'
let s=initial()
try{s=loadGame(JSON.parse(localStorage.getItem(key)))}catch{}
let dirty=false,pointer=null,noticeTimer,saveTimer
function changed(){
  dirty=true
  saveTimer??=setTimeout(save,1500)
}
const play=$('play'),panel=$('panel')
html('logo',block());html('coin',coin);html('bin',tray)
html('upgrades',arrows+'Upgrades');html('sets',trophy+'Sets')
html('settings',cog);html('close',close)
html('modes',modes.map(([name,info],i)=>`<button data-mode="${i}" title="${info}">${[wideIcon,deepIcon,scanIcon][i]}${name}</button>`).join(''))
for(const b of $('modes').children)b.onclick=()=>{
  sync()
  s.mode=Number(b.dataset.mode)
  scene.hideTool?.()
  notice(modes[s.mode][1],1700)
  sound(520+s.mode*175)
  hud();save();schedule()
}
const scene=warehouse($('room'))
const nav=navigation(scene,{item:()=>peekingSet(s),release,shine,hud,notice,openPanel,
  needsSale:()=>!!s.tray&&!s.sort&&full(s),
  viewChanged(on){
    $(on?'walkStatus':'sell').prepend($('sortFill'))
    sortBar?.cancel();sortBar=null
    schedule()
  },
  footstep(){sound(128,.075,0,.034,'triangle');sound(460,.06,.025,.019,'triangle')}
})
const targetSite=item=>scene.walking?scene.target(item):site(item,play.clientWidth,play.clientHeight)
const spots=[[.32,.41],[.68,.56],[.53,.32]]
let targets=spots
function shine(){
  const w=play.clientWidth,h=play.clientHeight
  targets=scene.walking?scene.sparkles(spots):spots.map(([u,v])=>{
    const brick=scene.nearest(u*w,v*h)
    return brick?.x!=null?[brick.x/w,brick.y/h]:[u,v]
  })
  // Move existing glints during camera motion so their animations continue.
  if(scene.walking&&!cooldown&&s.sold!==TOTAL&&$('shine').childElementCount===targets.length){
    targets.forEach(([x,y],i)=>{
      const star=$('shine').children[i]
      star.style.left=x*100+'%';star.style.top=y*100+'%'
    })
    $('shine')._last=null
    return
  }
  html('shine',s.sold===TOTAL||cooldown?'':targets.map(([x,y],i)=>`<i class="spark" style="left:${x*100}%;top:${y*100}%;scale:${i===0?1.15:.82}"></i>`).join(''))
}
function freeLabel(){
  const i=nextFree(s)
  const name=i<0?'Overdrive':i===3?rigs[s.rig+1]:branches[i]
  const t=Math.ceil(FREE_AFTER-s.work)
  const when=t<=0?'on next sale':'in '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
  return `<span>Free <b>${name}</b> ${when}</span>`
}
function nextGoal(){
  // Show a concrete short-term goal during longer runs between purchases.
  if(s.work<30)return ''
  const candidate=options.filter(i=>Number.isFinite(price(s,i))&&
    (i!==3||s.mods.every(m=>m===3))&&(i!==11||s.rig>=VAC))
    .sort((a,b)=>price(s,a)-price(s,b))[0]
  if(candidate===undefined)return ''
  const name=candidate===3?rigs[s.rig+1]:candidate<3?branches[candidate]:perks[candidate-4].name
  const left=Math.round((price(s,candidate)-s.money)*100)/100
  return left>0?`<span><b>${money(left)}</b> to ${name}</span>`:`<span><b>${name}</b> ready in Upgrades</span>`
}
function hud(){
  const g=gear(s)
  html('left',exact(remaining(s)))
  const bare=!s.rig&&!s.mods.some(Boolean)&&!s.perks.some(Boolean)
  const pace=!s.sold?'1 billion trays':perkText(4,perkValue(s,4))+' per piece'
  html('pace',s.sold===TOTAL?'All 20 billion sold':`<em>${fmt(g.batch)}</em> per grab <span>·</span> ${pace}`)
  html('money',money(s.money))
  $('wallet').classList.toggle('wide',$('money').textContent.length>7)
  html('sound',s.muted?muted:speaker)
  $('sound').setAttribute('aria-label',s.muted?'Enable sound':'Mute sound')
  const held=!g.auto&&s.job?s.job.pieces:s.tray
  html('trayLabel',g.auto?'Tray '+s.trayId:'Tray')
  $('storage').classList.toggle('second',s.trayId===2)
  html('count',fmt(held)+' <span>/ '+fmt(g.capacity)+'</span>')
  $('bin').style.setProperty('--load',Math.min(1,held/g.capacity*2))
  $('fill').style.width=held/g.capacity*100+'%'
  $('sell').disabled=!s.tray||!!s.sort||s.sold===TOTAL
  const target=peekingSet(s),ready=clearedSet(s)
  const amount=s.tray?'<small>'+money(value(s)+(ready?bonus(s,ready):0))+(full(s)&&level(s,5)?' · Bulk':'')+'</small>':''
  const sorting=s.job&&g.auto
    ?`<span class="sorting">Sorting tray ${3-s.trayId}<small>${fmt(s.job.pieces)} pcs · ${money(sortValue(s))}</small></span>`
    :'Sorting…'
  html('sale',s.sort?sorting:s.sold===TOTAL?'Sold out':coin+'<span>Sort &amp; Sell'+amount+'</span>')
  if(scene.walking){
    const price=s.job?money(sortValue(s)):money(value(s)+(ready?bonus(s,ready):0))
    const label=s.sold===TOTAL?'Sold out':s.job?g.auto?'Sorting tray '+(3-s.trayId):'Sorting…':g.auto?'Auto-sort':'Tray value'
    html('statusText','<span class="label">'+label+'</span><strong>'+price+'</strong>')
  }
  $('upgrades').classList.toggle('ready',options.some(i=>available(s,i))&&s.sold!==TOTAL)
  $('modes').hidden=!g.vac||s.sold===TOTAL
  for(const b of $('modes').children)b.setAttribute('aria-pressed',String(+b.dataset.mode===s.mode))
  $('bay').hidden=scene.walking||!canOpen(s)||s.bayOpen
  let message=''
  if(s.sold===TOTAL)message=target?`<span>Final sweep · Dig out <b>${target.name}</b> ${Math.round(uncovered(s,target)*100)}%</span>`:'Storage unit cleared!'
  else if(scene.walking&&s.sort&&!g.auto)message='Sorting · Keep exploring'
  else if(scene.walking&&full(s)&&!s.sort)message='Tray full · Walk to the <b>sorter</b>'
  else if(s.queued)message=remaining(s)?'Both trays full · Keep holding':'Last tray queued'
  else if(ready)message=`<span>${target.name} · <b>+${money(bonus(s,target))} on sale</b></span>`
  else if(full(s)&&!s.sort)message='Tray full · <b>Sort &amp; Sell</b>'
  else if(s.work>=FREE_AFTER-60)message=freeLabel()
  else if(target&&uncovered(s,target))message=`<span>Dig out <b>${target.name}</b> · ${Math.round(uncovered(s,target)*100)}%</span>`
  else if(target?.pattern)message='<span>Lost object · Dig under the <b>blue arrow</b></span>'
  else if(target)message='<span>Dig under the <b>gold arrow</b></span>'
  else if(s.mode===2&&(sets[s.discovered]||finds[s.lost]))message='Next signal in '+fmt(Math.max(0,Math.min(depthFor(s,sets[s.discovered]),depthFor(s,finds[s.lost]))-gathered(s)))+' pieces'
  else if(s.boost)message='⚡ '+perkValue(s,8)/100+'× pickup · '+Math.ceil(s.boost)+'s'
  else if(scene.walking&&!gathered(s))message='Swipe to look · Hold to dig'
  else if(!gathered(s))message=hand+'<span><b>Hold or drag</b> to collect bricks</span>'
  else if(!s.sold)message='<span>At 2 per grab, that’s <b>10 billion grabs</b></span>'
  else if(bare&&s.money>=12)message=scene.walking?'Map → <b>Upgrades</b> for better gear':'Spend your cash in <b>Upgrades</b>'
  else message=nextGoal()||(g.vac?'Auto vacuum · Hold to speed up':s.sold<200&&!cooldown?'Tap sparkles for a boost':'')
  html('message',message)
  if(scene.update(s.sold/TOTAL,s.digs,s))shine()
  nav?.refresh()
  changed()
}
let cooldown=0
new ResizeObserver(shine).observe(play)
shine()
hud()
let audio,saveFailed=false
function save(){
  clearTimeout(saveTimer)
  saveTimer=null
  if(!dirty)return
  try{localStorage.setItem(key,JSON.stringify(s));dirty=false}
  catch{if(!saveFailed)notice('Storage is unavailable. This run cannot be saved.',6000);saveFailed=true}
}
window.addEventListener('pagehide',save)
function sound(freq,length=.085,delay=0,gain=.04,type='sine'){
  if(s.muted||!audio||audio.state!=='running')return
  const t=audio.currentTime+delay,o=audio.createOscillator(),v=audio.createGain()
  o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.79,t+length)
  v.gain.setValueAtTime(gain,t);v.gain.exponentialRampToValueAtTime(.0001,t+length)
  o.connect(v);v.connect(audio.destination);o.start(t);o.stop(t+length)
}
function unlock(){
  if(s.muted)return
  try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
document.addEventListener('pointerdown',unlock)
function chime(base=640){[1,1.25,1.5,2].forEach((n,i)=>sound(n*base,.24,i*.074,.062))}
function buzz(n){if(s.haptics)navigator.vibrate?.(n)}
function notice(text,ms=2400){
  clearTimeout(noticeTimer)
  $('notice').innerHTML=text
  noticeTimer=setTimeout(()=>$('notice').replaceChildren(),ms)
}
function float(content,x,y,dx,dy,color='#fff',ms=690){
  if(!s.motion)return
  const el=document.createElement('div')
  el.className='float';el.innerHTML=content
  Object.assign(el.style,{left:x+'px',top:y+'px',color})
  $('effects').append(el)
  el.animate([{transform:'translate(-50%,-50%) scale(.75)'},{transform:`translate(calc(-50% + ${dx*.46}px),calc(-50% + ${dy*.46}px)) scale(1.13)`,opacity:1,offset:.45},
    {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.85)`,opacity:0}],{duration:ms,easing:'ease-out'}).onfinish=()=>el.remove()
}
function pop(id){
  if(s.motion)$(id).animate([{scale:1},{scale:1.14},{scale:1}],{duration:240})
}
function burst(x,y){
  for(let i=0;i<11;i++){
    const a=Math.PI*2*i/11
    float('✦',x,y,Math.cos(a)*80,Math.sin(a)*76,i%2?'#ffdc40':'#fff',460)
  }
}
let untilPickup=0,last=performance.now(),timer,sortBar,paused=false
function celebrate(item,target){
  if(!item)return
  $('sets').classList.add('ready')
  chime(810);buzz([12,35,12])
  if(!target.hidden)burst(target.x,target.y+play.getBoundingClientRect().top)
  notice(`<div class="gift">${model(item)}<div><div class="label">${item.pattern?'Lost &amp; found · '+s.lost+'/'+finds.length:'Collector set'}</div>${item.name}<br><em>${item.pattern?'Read the clue in Sets':'+'+money(bonus(s,item))}</em></div></div>`,2700)
  changed();save()
}
function pick(active){
  const rect=play.getBoundingClientRect(),g=gear(s)
  if(!active&&!g.vac||!canCollect(s))return
  let x=active?pointer.x:rect.width*(.5+.2*Math.sin(s.elapsed*1.2))
  let y=active?pointer.y:rect.height*(.5+.093*Math.cos(s.elapsed*2))
  const item=hunt(s)||sets[s.discovered]
  const target=item&&targetSite(item)
  const seek=target&&hunt(s)&&!clearedSet(s)&&(pointer?.id==='key'||(!active&&(!item.pattern||s.mode===2)))
  const remote=seek&&target.hidden
  if(seek&&!remote){x=target.x;y=target.y}
  if(scene.walking&&active&&pointer?.id!=='key'){
    const near=scene.nearest(x,y,true)
    const onTarget=target&&!target.hidden&&Math.hypot(x-target.x,y-target.y)<=target.size
    if(!onTarget&&(!near||Math.hypot(x-near.x,y-near.y)>Math.max(52,near.pixelSize))){
      untilPickup=g.period
      return
    }
  }
  const spark=active&&targets.some(([u,v])=>Math.hypot(x-u*rect.width,y-v*rect.height)<Math.max(37,rect.height*.064)*perkValue(s,10)/100)
  if(spark&&!cooldown&&!s.boost){
    s.boost=perkValue(s,9);cooldown=sparkDelay(s);shine();burst(x,y+rect.top);chime(800)
  }
  const wasReady=clearedSet(s)
  const aim=remote?{id:item.id,x:0,y:0}:target&&!target.hidden&&(active||!item.pattern||s.mode===2)&&
    {id:item.id,x:(x-target.x)/target.size,y:(y-target.y)/target.size}
  const n=collect(s,aim)
  if(!n)return
  const slides=s.slides
  const lifted=!remote&&scene.dig?.(x,y,n,s.rig,active)
  if(s.slides!==slides){
    if(aim)excavate(s,aim)
    float('Landslide!',x,y+rect.top-38,0,-90,'#ffdc40',990)
    for(let i=0;i<8;i++)sound(220+i*42,.18,i*.055,.04,'triangle')
    buzz([18,40,20])
  }
  celebrate(keepFind(s),target)
  if(!wasReady&&clearedSet(s)){
    chime(890);buzz([12,35,12])
    if(!target.hidden)burst(target.x,target.y+rect.top)
  }
  const intake=s.rig>=ROLLER
  const trayRect=$('bin').getBoundingClientRect()
  const tx=trayRect.left+trayRect.width/2,ty=trayRect.top+trayRect.height/2-rect.top
  if(s.motion&&!remote){
    // One visible brick per piece at first, then a growing stream of samples.
    const max=Math.min(n,g.vac?12+2*s.rig:6+2*s.rig)
    const count=scene.samples?scene.samples(max):Math.min(n,4)
    const radius=Math.min(rect.width*.39,19+s.rig*7+s.mods[0]*5)*(g.vac&&s.mode===1 ? .45 : 1)
    for(let i=0;i<count;i++){
      const a=i*2.4+s.elapsed
      const r=i===0&&!g.vac?0:radius*Math.sqrt((i+1)/count)
      const px=x+r*Math.cos(a),py=y+(s.rig===ROLLER?24+r*Math.sin(a)*.35:r*Math.sin(a)+(g.vac?28:0))
      const b=lifted?.[i]??scene.nearest(px,py)
      if(scene.fly)scene.fly(b,b?.x??px,b?.y??py,intake?x:tx,intake?y:ty,intake,i/count,s.rig)
      else if(i<4)float(block(),px,py+rect.top,tx-px,ty-py)
    }
    float('+'+fmt(n),x+12,y+rect.top-(g.vac?49:25),12,-66,s.boost?'#ffe252':'#fff',g.vac?330:600)
    pop('bin')
  }
  if(active){
    sound(510+Math.random()*180,.065,0,.048,'triangle')
    for(let i=1;i<Math.min(5,n);i++)sound(825+i*145,.051,i*.039,.025,'triangle')
  }
  if(full(s)&&!g.auto){buzz(12);pop(scene.walking?'bin':'sell');sound(920,.16,.09)}
  untilPickup=pickupDelay(g,n,active)
  hud()
}
let sweepTimer
function finalSweep(){
  const item=hunt(s)
  if(!pointer||!item)return
  const target=targetSite(item)
  if(target.hidden&&pointer.id!=='key')return
  const {x,y}=pointer.id==='key'?target:pointer
  const found=sweep(s,{id:item.id,x:(x-target.x)/target.size,y:(y-target.y)/target.size})
  celebrate(found,target)
  hud()
  if(!found)sweepTimer=setTimeout(finalSweep,185)
}
function startPick(x,y,id){
  if(panel.open||pointer)return
  sync()
  if(panel.open)return
  pointer={x,y,id}
  if(s.sold===TOTAL)return finalSweep()
  if(full(s)&&!s.sort)pop(scene.walking?'bin':'sell')
  else if(canCollect(s)&&untilPickup<=0)pick(true)
  schedule()
}
let gesture,holdTimer
function release(){
  pointer=gesture=null
  clearTimeout(holdTimer);clearTimeout(sweepTimer)
}
play.onpointerdown=e=>{
  if(e.button!==0||panel.open)return
  const x=e.clientX,y=e.clientY-play.getBoundingClientRect().top,id=e.pointerId
  // The movement thumb can land before or after the look thumb.
  if(scene.walking&&nav.startLeft(e,()=>{
    if(pointer||gesture||panel.open)return
    startPick(x,y,id)
    release()
  }))return
  if(pointer||gesture)return
  play.setPointerCapture(id)
  if(!scene.walking)return startPick(x,y,id)
  gesture={id,x,y,lastX:e.clientX,lastY:e.clientY}
  holdTimer=setTimeout(()=>startPick(x,y,id),300)
}
play.onpointermove=e=>{
  if(gesture?.id===e.pointerId){
    const dx=e.clientX-gesture.lastX,dy=e.clientY-gesture.lastY
    if(!gesture.looking&&Math.hypot(dx,dy)<5)return
    if(pointer?.id===gesture.id){pointer=null;clearTimeout(sweepTimer);schedule()}
    clearTimeout(holdTimer)
    gesture.looking=true
    nav.look(dx,dy)
    gesture.lastX=e.clientX;gesture.lastY=e.clientY
    return
  }
  if(pointer?.id===e.pointerId){
    pointer.x=e.clientX;pointer.y=e.clientY-play.getBoundingClientRect().top
    if(s.sold<TOTAL&&s.rig>=ROLLER&&s.motion&&canCollect(s))scene.moveTool?.(pointer.x,pointer.y,s.rig)
  }
}
play.onpointerup=e=>{
  if(!pointer&&gesture?.id===e.pointerId&&!gesture.looking)startPick(gesture.x,gesture.y,gesture.id)
  if(gesture?.id===e.pointerId||pointer?.id===e.pointerId)release()
}
play.onpointercancel=play.onlostpointercapture=e=>{if(pointer?.id===e.pointerId||gesture?.id===e.pointerId)release()}
window.addEventListener('blur',release)
window.addEventListener('keydown',e=>{
  if(panel.open||e.repeat||e.target.closest('button')&&e.code==='Space'&&e.target!==$('viewToggle')&&e.target!==$('facePile'))return
  unlock()
  if(e.code==='Space'){e.preventDefault();startPick(play.clientWidth/2,play.clientHeight/2,'key')}
  if(!scene.walking&&e.code==='KeyS')$('sell').click()
})
window.addEventListener('keyup',e=>{if(e.code==='Space')release()})
document.addEventListener('visibilitychange',pauseGame)
$('sell').onclick=()=>{
  sync()
  if(startSort(s)){sound(355,.15);buzz(8);hud();save()}
  schedule()
}
function sold({found,earn,upgrade},previous){
  if(s.rig<AUTO)untilPickup=0
  if(pointer||!gear(s).vac||found.length||upgrade)chime(found.length||upgrade?720:480)
  pop('wallet')
  const rect=$(scene.walking?'walkStatus':'sell').getBoundingClientRect()
  float('+'+money(earn),rect.left+rect.width/2,rect.top-(scene.walking?78:0),0,-92,'#ffdd42',1050)
  let gift=''
  if(found.length){
    const item=found[0]
    $('sets').classList.add('ready')
    gift=`<div class="gift">${model(item)}<div><div class="label">Collector set sold</div>${editions[item.edition]} ${item.name}<br><em>+$${fmt(bonus(s,item))} bonus</em></div></div>`
    burst(play.clientWidth/2,play.clientHeight*.33)
    buzz([15,50,18])
  }
  if(upgrade){
    pop(scene.walking?'floorMap':'upgrades')
    gift+=`<div class="gift">${arrows}<div><div class="label">Free upgrade</div>${upgrade.name}<br><em>+${upgrade.gain}% overall speed</em></div></div>`
  }
  if(chapter(s)!==previous){
    const [,name,clue]=chapters[chapter(s)]
    gift+=`<div><em>${name}</em><br>${clue}</div>`
    $('sets').classList.add('ready')
  }
  if(gift)notice(gift,upgrade?4200:3600)
  hud();save()
  if(s.sold===TOTAL){scene.hideTool?.();shine();finish()}
}
// Time passes between events. Only wake for an actual pickup, sale or
// visible countdown change. The browser animates the sorting bar itself.
function sync(){
  const now=performance.now(),dt=Math.max(0,(now-last)/1000)
  last=now
  if(paused||s.sold===TOTAL)return
  const oldBoost=Math.ceil(s.boost),oldWork=Math.floor(s.work)
  const previous=chapter(s)
  const sale=advance(s,dt)
  untilPickup-=dt
  if(oldWork!==Math.floor(s.work)||oldBoost!==Math.ceil(s.boost))changed()
  if(cooldown){
    cooldown=Math.max(0,cooldown-dt)
    if(!cooldown){
      for(const spot of spots){
        spot[0]=.28+Math.random()*.44;spot[1]=.38+Math.random()*.2
      }
      shine()
    }
  }
  if(sale){
    sortBar?.cancel();sortBar=null
    sold(sale,previous)
  }else if(oldBoost!==Math.ceil(s.boost)||(s.work>=FREE_AFTER-60&&oldWork!==Math.floor(s.work)))hud()
}
function schedule(){
  clearTimeout(timer)
  if(paused||s.sold===TOTAL)return
  let delay=Infinity
  if(s.sort){
    delay=s.sort
    if(!sortBar){
      if(!gear(s).vac||pointer)for(let i=0;i<4;i++)sound(290+i*90,.12,i*.09,.04,'triangle')
      const fraction=Math.max(0,1-s.sort/duration(s))
      sortBar=$('sortFill').animate([{transform:'scaleX('+fraction+')'},{transform:'scaleX(1)'}],{duration:s.sort*1000,fill:'forwards'})
    }
  }
  if((pointer||s.rig>=VAC)&&canCollect(s))delay=Math.min(delay,untilPickup)
  if(s.boost)delay=Math.min(delay,s.boost%1||1)
  if(cooldown)delay=Math.min(delay,cooldown)
  if(s.workingUntil>s.elapsed&&s.rig<VAC&&!s.sort)delay=Math.min(delay,s.workingUntil-s.elapsed)
  if(s.work>=FREE_AFTER-60&&s.work<FREE_AFTER&&(s.sort||s.rig>=VAC||s.workingUntil>s.elapsed))delay=Math.min(delay,1-s.work%1)
  if(Number.isFinite(delay))timer=setTimeout(tick,Math.max(1,Math.ceil(delay*1000-(performance.now()-last))))
}
function tick(){
  sync()
  if(!paused&&untilPickup<=0&&(pointer||s.rig>=VAC)&&canCollect(s)){
    // Carry timer jitter into the next grab, without catch-up bursts on resume.
    const late=Math.max(-.05,untilPickup)
    pick(!!pointer)
    untilPickup+=late
  }
  schedule()
}
function pauseGame(){
  if(document.hidden&&!paused)sync()
  const stop=panel.open||document.hidden
  if(stop===paused)return
  release()
  paused=stop
  nav?.pause(paused)
  scene.pause?.(paused)
  document.body.classList.toggle('paused',paused)
  if(stop){
    clearTimeout(timer)
    sortBar?.cancel();sortBar=null
    save()
  }else{
    last=performance.now()
    schedule()
  }
}
pauseGame()
schedule()

let disposeGallery
function leaveGallery(){
  disposeGallery?.()
  disposeGallery=null
  panel.classList.remove('gallery')
}
function openPanel(title,content){
  leaveGallery()
  release()
  panel.classList.toggle('shop',title==='Upgrades')
  $('panelTitle').textContent=title
  $('content').innerHTML=content
  if(!panel.open){panel.showModal();pauseGame();$('content').scrollTop=0}
}
$('close').onclick=()=>panel.close()
panel.onclose=()=>{leaveGallery();save();pauseGame()}
panel.onclick=e=>{if(e.target===panel&&!(e.clientX>=panel.offsetLeft&&e.clientX<=panel.offsetLeft+panel.offsetWidth&&e.clientY>=panel.offsetTop&&e.clientY<=panel.offsetTop+panel.offsetHeight))panel.close()}
function stats(g){return [g.batch,g.capacity,g.rate]}
function perkText(i,n){
  if(i===4)return '$'+(n/100).toFixed(2)
  if(i===8)return n/100+'×'
  if(i===9)return n+'s'
  return (i===5||i===6?'+':'')+n+'%'
}
const categories=['Gear','Sales','Boosts','Extras']
const groups=[[0,1,2,3],[4,5,6],[7,8,9,10,11],[12,13,14]]
const icons=[coin,tray,trophy,hand,spark,timerIcon,magnet,motor,shoes,inspector,pizza]
function perkRow(i){
  const p=perks[i-4],n=level(s,i),v=perkValue(s,i)
  const max=n===p.tiers.length
  if(p.effect)return `<div class="item perk extra"><div class="perkIcon">${icons[i-4]}</div>
    <div><h3>${p.name}</h3><p>${p.info}</p><small>${p.effect}</small></div>
    <button data-buy="${i}" class="buy green" ${available(s,i)?'':'disabled'}>${max?'Owned':money(price(s,i))}</button></div>`
  const locked=i===11&&s.rig<VAC
  return `<div class="item perk"><div class="perkIcon">${icons[i-4]}</div>
    <div><h3>${p.name} <small>${n}/${p.tiers.length}</small></h3>
      <p>${p.info}</p><small>${perkText(i,v)}${max?'':' → '+perkText(i,v+p.step)}</small></div>
    <button data-buy="${i}" class="buy green" ${available(s,i)?'':'disabled'}>${max?'Max':locked?'Tool 6':money(price(s,i))}</button></div>`
}
function shop(tab=0,previous=0){
  const tabs=categories.map((name,k)=>`<button data-tab="${k}" aria-pressed="${tab===k}" class="${groups[k].some(i=>available(s,i))?'canBuy':''}">${name}</button>`).join('')
  const g=gear(s),next=s.rig+1
  const rows=branches.map((name,i)=>{
    const cost=price(s,i),level=s.mods[i]
    const after={...s,mods:[...s.mods]}
    after.mods[i]++
    const gain=level===3?'':Math.round(100*(throughput(after)/throughput(s)-1))
    const jump=level===3?'':' → '+fmt(stats(gear(after))[i])
    return `<div class="item gear">
      ${[hand,tray,arrows][i]}
      <div><h3>${name} <span class="dots">${'●'.repeat(level)}<span>${'●'.repeat(3-level)}</span></span></h3>
      <p>${fmt(stats(g)[i])}${jump} ${['per grab','pieces','/ sec'][i]}</p>
      ${gain?`<small>+${gain}% overall speed</small>`:''}</div>
      <button class="buy green" data-buy="${i}" ${available(s,i)?'':'disabled'}>${level===3?'Max':'$'+fmt(cost)}</button>
    </div>`
  }).join('')
  const done=s.mods.every(n=>n===3)
  const step=next<rigs.length?`<div class="item next"><div><div class="label">Next tool</div><h3>${rigs[next]}</h3>
    <p>${next===AUTO?'Auto-sort + a second tray':next===ROLLER?'Roll a wide path into a bin':next===VAC?'Hands-free · Wide, Deep &amp; Scan':'Collect '+fmt(gear({...initial(),rig:next}).batch)+' per grab'}</p></div>
    <button data-buy="3" class="buy blue" ${available(s,3)?'':'disabled'}>$${fmt(price(s,3))}</button></div>
    <p class="center">${done?'Your next tool is unlocked.':'Max all three gear upgrades for the next tool.'}</p>`:`<p class="center">Final tool equipped${s.overdrive?' · Overdrive '+s.overdrive:''}</p>`
  const speed=throughput(s),unsold=TOTAL-s.sold
  const faster=previous&&speed>previous
  const forecast=`<section id="forecast">
    <div>${rate(speed)} sold/sec <strong>${timeSpan(unsold/speed)}</strong></div>
    ${faster?`<p>${Math.round((speed/previous-1)*100)}% faster · ${timeSpan(unsold/previous-unsold/speed)} saved</p>`:'<p>Time to clear with no more upgrades</p>'}
  </section>`
  const upcoming=sets[s.discovered]
  const preview=upcoming?`<div class="item featured">${model(upcoming)}
    <div><div class="label">Next collector bonus</div><h3>${editions[upcoming.edition]} ${upcoming.name}</h3>
    <p><em>+${money(bonus(s,upcoming))}</em> when you uncover and sell it</p></div></div>`:''
  const details=[
    forecast+rows+step+`<p class="center">${s.work>=FREE_AFTER-60?freeLabel()+'<br>':''}${g.auto?'Keep collecting while trays switch and sort automatically.':'Tool 3 adds a second tray and auto-sort.'} ${g.vac?'Hands-free vacuum active.':'Hands-free vacuum at tool 6.'}</p>`,
    `<div class="summary">Full tray <em>${money(value({...s,tray:g.capacity}))}</em></div>`+groups[1].map(perkRow).join('')+preview,
    `<div class="summary">Manual speed <em>${rate(speed/baseline)}× starting pace</em></div>`+groups[2].map(perkRow).join(''),
    `<div class="summary">Extras equipped <em>${groups[3].filter(i=>level(s,i)).length} / 3</em></div>`+groups[3].map(perkRow).join('')
  ]
  openPanel('Upgrades',`<div class="row"><div><div class="label">Tool ${s.rig+1} of ${rigs.length}</div><h3>${rigs[s.rig]}</h3></div><em class="stat" title="${money(s.money)}">${money(s.money)}</em></div>
    <div class="tabs">${tabs}</div>${details[tab]}
    ${tab?'<p class="center">These upgrades stay with you across all tools.</p>':''}`)
  for(const btn of panel.querySelectorAll('[data-tab]'))btn.onclick=()=>{shop(Number(btn.dataset.tab));$('content').scrollTop=0}
  for(const btn of panel.querySelectorAll('[data-buy]')){
    btn.onclick=()=>{
      const i=Number(btn.dataset.buy)
      const previous=throughput(s)
      const oldDuration=duration(s)
      if(!buy(s,i))return
      if(i===14&&cooldown){cooldown=Math.max(0,cooldown-perks[i-4].step);if(!cooldown)shine()}
      if(s.sort)s.sort*=Math.min(1,duration(s)/oldDuration)
      if(s.rig>=AUTO&&full(s))startSort(s)
      chime(620);buzz(12);hud();save()
      shop(tab,previous)
      if(s.motion){
        const row=panel.querySelector('[data-buy="'+i+'"]')?.closest('.item')
        row?.animate([{background:'#2a765c'},{background:'#0e1b33'}],{duration:450})
      }
    }
  }
}
$('upgrades').onclick=()=>{sync();if(!panel.open)shop()}
function gallery(index=Math.max(0,s.discovered-1)){
  openPanel('Showroom','')
  panel.classList.add('gallery')
  $('content').scrollTop=0
  disposeGallery=showroom($('content'),s,index,album)
}
function enterBay(){
  if(!canOpen(s))return
  if(!s.bayOpen){
    s.bayOpen=true;chime();hud();save()
  }
  gallery(sets.length)
}
$('bay').onclick=enterBay
function journal(){
  const next=finds[s.lost]
  const depth=depthFor(s,next)-gathered(s)
  const hint=!next?'The forklift is ready.':depth>0&&!s.trace?`Next object in ${fmt(depth)} pieces.`:hunt(s)?.pattern?'Follow the blue arrow on the pile.':'Finish the current set to see the next object.'
  openPanel('Lost & found',`<div class="row"><button class="link" id="back">‹ Sets</button><em>${s.lost} / ${finds.length} recovered</em></div>
    <div class="summary">Bay 20 <em>${s.slides} landslides</em></div>
    <p>${s.bayOpen?'Mira &amp; Jules built an entire miniature city for their wedding. You found the night train home.':hint+' Open the shutter with all ten objects and 12 billion pieces sold.'}</p>
    ${canOpen(s)?`<button class="buy green" id="door">${s.bayOpen?'Visit the city':'Open Bay 20'}</button>`:''}
    <h3 class="section">Warehouse log</h3>
    ${chapters.slice(0,chapter(s)+1).reverse().map(([,title,story])=>`<p><em>${title}</em> · ${story}</p>`).join('')}
    <h3 class="section">Recovered objects</h3>
    ${finds.slice(0,s.lost).reverse().map(item=>`<div class="item featured">${model(item)}<div><h3>${item.name}</h3><p>${item.story}</p></div></div>`).join('')||'<p>Look for a blue arrow. Keep digging there to see what was left behind.</p>'}`)
  $('content').scrollTop=0
  $('back').onclick=album
  if($('door'))$('door').onclick=enterBay
}
function album(){
  $('sets').classList.remove('ready')
  const count=s.discovered
  const item=sets[count],percent=Math.round(uncovered(s)*100)
  let hint=''
  if(s.sold===TOTAL)hint='Close this panel and dig in the final sweep'
  else if(clearedSet(s))hint=s.job?.setId===item.id?'Selling with the current batch':'Ready to sell with this tray'
  else if(peekingSet(s)===item&&item)hint=percent+'% uncovered · Dig under the gold arrow'
  else if(reachable(s))hint=hunt(s)?.pattern?'Recover the blue object or use Wide mode':'Start digging near the middle of the pile'
  else if(item)hint='Dig '+fmt(depthFor(s,item)-gathered(s))+' more pieces to reach this layer'
  const headline=item?`<div class="item featured">${model(item)}
      <div><div class="label">Next discovery · +${money(bonus(s,item))}</div><h3>${editions[item.edition]} ${item.name}</h3><p>${hint}</p>
      <div class="track"><div style="width:${percent}%"></div></div></div></div>`:''
  openPanel('Collector sets',`<div class="row"><h3>${count} / ${sets.length} found</h3>${trophy}</div>
    <div class="explore"><button id="walk">Walk showroom</button><button id="journal">Lost &amp; found · ${s.lost}/10</button></div>
    ${headline}<p>${!item?'All 45 recovered! Tap any model to visit its display.':s.sold===TOTAL?'Follow the arrow in the empty unit. Each recovered model pays its bonus immediately.':'Free each model to reach the next one. Selling the tray adds it to your album and pays its bonus. The hands-free vacuum can help dig it out.'}</p>
    ${editions.map((ed,k)=>`<h3 class="section">${ed} edition</h3><div class="album">${sets.slice(k*15,k*15+15).map(t=>`<button data-exhibit="${t.id}" ${t.id>=count?'disabled':''} class="card ${t.id>=count?'locked':''}">${model(t)}${t.name}<br><em>+$${fmt(bonus(s,t))}</em></button>`).join('')}</div>`).join('')}`)
  $('content').scrollTop=0
  $('walk').onclick=()=>gallery()
  $('journal').onclick=journal
  for(const b of panel.querySelectorAll('[data-exhibit]'))b.onclick=()=>gallery(Number(b.dataset.exhibit))
}
$('sets').onclick=()=>{sync();if(!panel.open)album()}
function clock(){
  return Math.floor(s.elapsed/3600)+'h '+Math.floor(s.elapsed%3600/60)+'m'
}
function finish(){
  openPanel('Unit cleared!',`<div class="center finish">${trophy}<div class="big">20,000,000,000</div><h3>Every last piece sold</h3><p>${clock()} played · ${s.discovered} of ${sets.length} sets found</p><p>Final balance <em>$${exact(s.money)}</em></p><p>${s.lost} of 10 lost objects · ${s.slides} landslides</p><p>${hunt(s)?'Close to dig for missed finds in the final sweep.':'Visit Bay 20 in Lost &amp; found.'}</p><button class="green buy" id="album">See your collection</button></div>`)
  $('album').onclick=album
}
function toggle(name){
  s[name]=!s[name];hud();save()
  if(name==='muted'&&!s.muted)unlock()
  if(!s.motion)scene.hideTool?.()
  document.body.classList.toggle('still',!s.motion)
  sound(684)
}
$('sound').onclick=()=>toggle('muted')
document.body.classList.toggle('still',!s.motion)
function settings(){
  openPanel('Settings',`<div class="row"><h3>${rigs[s.rig]}</h3><em>${clock()} played</em></div>
    <p>${exact(s.sold)} pieces sold · $${exact(s.money)} available</p>
    <div class="options">${[['muted','Sound',!s.muted],['motion','Animation',s.motion],['haptics','Vibration',s.haptics]].map(([id,name,on])=>`<button data-toggle="${id}">${name}<em>${on?'On':'Off'}</em></button>`).join('')}</div>
    <h3>How to play</h3>
    <p>Hold or drag over the pile to fill your tray. Keep digging in one spot to expose the lower layers. The game saves your digging marks. Grab a sparkle for ${perkValue(s,9)} seconds of faster collecting. Sort &amp; Sell pays ${perkText(4,perkValue(s,4))} per piece, plus any full-tray and collector bonuses.</p>
    <p>Watch for a gold arrow. Dig around the exposed set to uncover it, then sell the tray for a bonus. Check Sets to see your progress. Let go to give a hands-free vacuum a chance to seek it out.</p>
    <p>Tool 5 is a push roller. Drag across the pile to scoop a wide strip into the bin. Dig repeatedly below a steep patch to trigger a landslide.</p>
    <p>From tool 6, Wide is fastest. Deep cuts twice as many sections per grab. Scan reaches items 8% earlier and steers the vacuum toward lost objects. Follow blue arrows to recover them or check Sets → Lost &amp; found.</p>
    <p>Use Gear to increase carrying capacity, pickup size and sorting speed. Sales, Boosts and Extras improve every tool. The Brick scoop (tool 3) adds a second tray. Keep holding to fill it while the first one sorts. Full trays switch and sell automatically. Vacuums start at tool 6 and keep gathering while you play. Hold to speed them up.</p>
    <p>Work for four minutes without an upgrade and your next sale fits a free one. It improves your lowest gear level, unlocks the next tool when all three are maxed, or adds Overdrive to a fully upgraded Quantum vacuum. Each upgrade restarts the timer.</p>
    <p>Workshop estimates assume continuous collecting, immediate sales and no temporary boosts or future upgrades. Each tray upgrade also cuts handling time.</p>
    <p>Tap a recovered model in Sets to visit the showroom. Use the same stick and swipe controls in the showroom.</p>
    <p>Choose Walk to explore the unit. Drag with your left thumb near the stick to walk. Swipe with your right thumb to look in that direction. Tap bricks or hold still on them to dig. Find turns toward the next discovery. Tap Map to face a station and follow the arrow. Walk onto the green pad to sell, use the blue workbench to upgrade and visit the purple doorway for Sets and the showroom. You can leave the sorter running. Overhead takes you back to the original view.</p>
    <p>Press V to switch views. Walk with WASD, look with the arrows, and press F to face a find. Hold Space to pick up. In Walk, press M for the map and E to use a nearby station. In Overhead, press S to sell.</p>
    <h3>Play offline</h3>
    <p>${saveFailed?'Saving is unavailable in this browser.':'Progress saves on this device.'} To install, use Install app in your browser menu or Share → Add to Home Screen on iPhone. The game pauses in menus and in the background.</p>
    <button class="reset" id="reset">Reset progress</button>
    <p class="fine">An independent fan game. LEGO is a trademark of the LEGO Group, which does not sponsor, authorize or endorse this game.</p>`)
  for(const b of panel.querySelectorAll('[data-toggle]'))b.onclick=()=>{toggle(b.dataset.toggle);settings()}
  $('reset').onclick=()=>{
    openPanel('Reset progress?',`<p>This deletes your cash, upgrades, sets and progress on this device.</p><div class="row"><button class="buy blue" id="cancel">Cancel</button><button class="reset" id="confirm">Delete save</button></div>`)
    $('cancel').onclick=settings
    $('confirm').onclick=()=>{
      s={...initial(),motion:s.motion,muted:s.muted,haptics:s.haptics}
      nav?.reset()
      cooldown=untilPickup=0;scene.hideTool?.();notice('');$('sets').classList.remove('ready')
      $('sortFill').style.transform='scaleX(0)'
      hud();shine();save();panel.close()
    }
  }
}
$('settings').onclick=()=>{sync();if(!panel.open)settings()}
nav?.start()
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>notice('Offline mode unavailable'))
