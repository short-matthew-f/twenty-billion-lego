import feet from 'lucide-static/icons/footprints.svg'
import overview from 'lucide-static/icons/warehouse.svg'
import {walkControls} from './controls.js'
import locate from 'lucide-static/icons/locate-fixed.svg'

const $=id=>document.getElementById(id)
export function navigation(scene,{item,release,shine,hud,notice,footstep,gallery}){
  if(!scene.switchView)return
  const toggle=$('viewToggle'),stick=$('moveStick'),focus=$('facePile'),map=$('floorMap')
  const entry=$('showroomEntry')
  entry.onclick=()=>gallery()
  const keyboard=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
  let paused=false
  toggle.hidden=false
  toggle.innerHTML=feet+'Walk'
  function refresh(){
    if(!scene.walking)return
    const door=scene.entry()
    entry.hidden=!door
    if(door){
      entry.style.setProperty('--door-x',door.x+'px')
      entry.style.top=door.y+'px'
    }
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
    if(scene.step(forward,right,turn,pitch))footstep()
    refresh()
    shine()
  })
  function change(on){
    if(scene.walking===on)return
    controls.stop();release()
    scene.switchView(on)
    toggle.setAttribute('aria-pressed',String(on))
    toggle.innerHTML=on?overview+'Overhead':feet+'Walk'
    stick.hidden=map.hidden=focus.hidden=!on
    entry.hidden=true
    document.body.classList.toggle('walking',on)
    if(on)notice('<span id="walkHint">Left thumb moves · Right thumb looks<br>Tap or hold the pile to dig</span>',2800)
    else notice('')
    hud();shine()
  }
  toggle.onclick=()=>change(!scene.walking)
  focus.onclick=()=>{
    if(paused)return
    scene.focus(item());refresh();shine()
  }
  window.addEventListener('blur',controls.stop)
  new ResizeObserver(refresh).observe($('room'))
  window.addEventListener('keydown',e=>{
    if(paused||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='KeyV'&&!e.repeat){change(!scene.walking);return}
    if(e.code==='KeyF'&&scene.walking){focus.click();return}
    if(!keyboard.includes(e.code)||!scene.walking&&e.code==='KeyS')return
    e.preventDefault()
    if(!scene.walking)change(true)
    controls.key(e.code,true)
  })
  window.addEventListener('keyup',e=>controls.key(e.code,false))
  return {
    refresh,
    pause(value){paused=value;controls.stop()},
    reset(){change(false)},
    startLeft:controls.startLeft,
    look:controls.look
  }
}
