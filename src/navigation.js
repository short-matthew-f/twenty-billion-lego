import {stations,nearby,distance} from './stations.js'
import feet from 'lucide-static/icons/footprints.svg'
import overview from 'lucide-static/icons/warehouse.svg'
import {walkControls} from './controls.js'
import locate from 'lucide-static/icons/locate-fixed.svg'

const $=id=>document.getElementById(id)
export function navigation(scene,{item,release,shine,hud,notice,footstep,openPanel,needsSale,viewChanged}){
  if(!scene.switchView)return
  const toggle=$('viewToggle'),stick=$('moveStick'),focus=$('facePile'),map=$('floorMap')
  const use=$('useStation'),route=$('route')
  const viewKey='twenty-billion-lego-view'
  let selected,at
  $('mapPins').innerHTML=stations.map(p=>`<g data-stop="${p.id}" transform="translate(${p.x+11} ${p.z+9})">
    <circle r="1.72" fill="${p.color}" stroke="#0b152d" stroke-width=".3"/>
    <text y=".92" fill="#101e38" text-anchor="middle" font-family="sans-serif" font-size="2.6" font-weight="bold">${p.symbol}</text></g>`).join('')
  function activate(){
    if(paused||!scene.walking)return
    const place=nearby(scene.location)
    if(place)$(place.id).click()
  }
  use.onclick=activate
  function guide(){
    return selected||(needsSale()?stations[0]:null)
  }
  function point(place){
    if(!place)return
    selected=place
    // Inside the pad, aim at the actual fixture even after crossing its centre.
    scene.pointTo(at===place?{x:place.x*1.47,z:place.id==='sets'?12.4:place.z}:place)
    notice('')
    refresh();shine()
  }
  route.onclick=()=>point(guide())
  function wayfinding(){
    at=nearby(scene.location)
    if(selected===at)selected=null
    const goal=guide()
    const showRoute=goal&&goal!==at
    route.hidden=!showRoute
    if(showRoute){
      const {x,z,yaw}=scene.location
      const angle=yaw+Math.atan2(goal.x-x,z-goal.z)
      route.style.setProperty('--accent',goal.color)
      route.firstElementChild.style.transform='rotate('+angle+'rad)'
      const text=goal.name+' · '+Math.ceil(distance(goal,scene.location))+' m'
      if(route.lastElementChild.textContent!==text)route.lastElementChild.textContent=text
    }
    const yaw=scene.location.yaw
    const facing=at&&(at.id==='sets'?-Math.cos(yaw):at.id==='sell'?Math.sin(yaw):-Math.sin(yaw))
    use.hidden=!at||!!showRoute||facing<.2||at.id==='sell'&&$('sell').disabled
    if(!use.hidden){
      use.style.setProperty('--accent',at.color)
      if(use.textContent!==at.title)use.textContent=at.title
    }
  }
  map.onclick=()=>{
    if(paused)return
    const floor=map.querySelector('svg').outerHTML.replace(/ id="[^"]+"/g,'')
    openPanel('Warehouse map',`<div class="plan">${floor}
      <p>Choose a station to face it, then walk to its colored pad.</p>
      ${stations.map(p=>`<button data-stop="${p.id}" style="--accent:${p.color}"><b>${p.symbol}</b>${p.name}${$(p.id).classList.contains('ready')?'<em>!</em>':''}<span>${at===p?'Here':Math.ceil(distance(p,scene.location))+' m'}</span></button>`).join('')}
      </div>`)
    for(const b of $('content').querySelectorAll('[data-stop]'))b.onclick=()=>{
      const place=stations.find(p=>p.id===b.dataset.stop)
      $('panel').close()
      point(place)
    }
  }
  const keyboard=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
  let paused=false
  toggle.hidden=false
  toggle.innerHTML=feet+'Walk'
  function refresh(){
    if(!scene.walking)return
    wayfinding()
    const {x,z,yaw}=scene.location
    const goal=item()
    const target=goal&&scene.target(goal)
    const label=goal?'Find':'Pile'
    if(focus.dataset.label!==label){
      focus.dataset.label=label
      focus.innerHTML=locate+label
    }
    const pin=$('mapTarget')
    pin.setAttribute('visibility',target?'visible':'hidden')
    if(target){
      pin.setAttribute('cx',target.worldX+11)
      pin.setAttribute('cy',target.worldZ+9)
      pin.setAttribute('fill',goal.pattern?'#48f2ff':'#ffca28')
    }
    $('mapPlayer').setAttribute('transform',`translate(${x+11} ${z+9}) rotate(${-yaw*180/Math.PI})`)
  }
  const controls=walkControls(stick,4.55,(forward,right,turn,pitch)=>{
    if($('walkHint'))notice('')
    const previous=at
    if(scene.step(forward,right,turn,pitch))footstep()
    refresh()
    if(at!==previous&&at?.id==='sell')activate()
    shine()
  })
  function change(on){
    if(scene.walking===on)return
    controls.stop();release()
    scene.switchView(on)
    toggle.setAttribute('aria-pressed',String(on))
    toggle.innerHTML=on?overview+'Overhead':feet+'Walk'
    stick.hidden=map.hidden=focus.hidden=!on
    selected=at=null
    route.hidden=use.hidden=true
    document.body.classList.toggle('walking',on)
    try{localStorage.setItem(viewKey,on?'walk':'overhead')}catch{}
    viewChanged(on)
    if(on)notice('<span id="walkHint">Left thumb moves · Right thumb looks<br>Tap Map to find stations</span>',2900)
    else notice('')
    hud();shine()
  }
  toggle.onclick=()=>change(!scene.walking)
  focus.onclick=()=>{
    if(paused)return
    selected=null
    scene.focus(item());refresh();shine()
  }
  window.addEventListener('blur',controls.stop)
  new ResizeObserver(refresh).observe($('room'))
  window.addEventListener('keydown',e=>{
    if(paused||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='KeyV'&&!e.repeat){change(!scene.walking);return}
    if(scene.walking&&e.code==='KeyE'&&!e.repeat){activate();return}
    if(scene.walking&&e.code==='KeyM'&&!e.repeat){map.click();return}
    if(e.code==='KeyF'&&scene.walking){focus.click();return}
    if(!keyboard.includes(e.code)||!scene.walking&&e.code==='KeyS')return
    e.preventDefault()
    if(!scene.walking)change(true)
    controls.key(e.code,true)
  })
  window.addEventListener('keyup',e=>controls.key(e.code,false))
  return {
    refresh,
    start(){
      let overhead=false
      try{overhead=localStorage.getItem(viewKey)==='overhead'}catch{}
      if(!overhead)change(true)
    },
    pause(value){paused=value;controls.stop()},
    reset(){selected=at=null},
    startLeft:controls.startLeft,
    look:controls.look
  }
}
