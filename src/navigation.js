import feet from 'lucide-static/icons/footprints.svg'
import overview from 'lucide-static/icons/warehouse.svg'
import move from 'lucide-static/icons/move.svg'
import locate from 'lucide-static/icons/locate-fixed.svg'

const $=id=>document.getElementById(id)
export function navigation(scene,{item,release,shine,hud,notice,footstep,gallery}){
  if(!scene.switchView)return
  const toggle=$('viewToggle'),stick=$('moveStick'),focus=$('facePile'),map=$('floorMap')
  const knob=stick.querySelector('span'),entry=$('showroomEntry')
  entry.onclick=()=>gallery()
  const keys=new Set()
  const keyboard=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
  let finger,dx=0,dy=0,pan=0,tilt=0,id=0,last=0,paused=false
  toggle.hidden=false
  toggle.innerHTML=feet+'Walk'
  knob.innerHTML=move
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
  function request(){
    if(!paused&&!id&&scene.walking)id=requestAnimationFrame(frame)
  }
  function frame(now){
    id=0
    if(last&&now-last<31){request();return}
    const dt=last?Math.min((now-last)*.001,.085):.033
    last=now
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
    const f=axis('KeyW','KeyS')-dy,r=axis('KeyD','KeyA')+dx
    const distance=4.55*dt/Math.max(1,Math.hypot(f,r))
    const turn=axis('ArrowLeft','ArrowRight')*dt*1.97+pan
    const pitch=axis('ArrowUp','ArrowDown')*dt*1.45+tilt
    pan=tilt=0
    if(f||r||turn||pitch){
      if($('walkHint'))notice('')
      if(scene.step(f*distance,r*distance,turn,pitch))footstep()
      refresh()
      shine()
    }
    if(dx||dy||keys.size)request()
    else last=0
  }
  function resetStick(){
    finger=null
    dx=dy=0
    knob.style.transform=''
  }
  function stop(){
    keys.clear();resetStick()
    cancelAnimationFrame(id)
    id=last=pan=tilt=0
  }
  function change(on){
    if(scene.walking===on)return
    stop();release()
    scene.switchView(on)
    toggle.setAttribute('aria-pressed',String(on))
    toggle.innerHTML=on?overview+'Overhead':feet+'Walk'
    stick.hidden=map.hidden=focus.hidden=!on
    entry.hidden=true
    document.body.classList.toggle('walking',on)
    if(on)notice('<span id="walkHint">Move with the stick · Swipe to look<br>Tap or hold the pile to dig</span>',2800)
    else notice('')
    hud();shine()
  }
  toggle.onclick=()=>change(!scene.walking)
  focus.onclick=()=>{
    if(paused)return
    scene.focus(item());refresh();shine()
  }
  function push(e){
    const rect=stick.getBoundingClientRect()
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
    const d=Math.hypot(x,y),limit=rect.width*.31
    dx=d<4?0:x/Math.max(d,limit)
    dy=d<4?0:y/Math.max(d,limit)
    knob.style.transform=`translate(${dx*limit}px,${dy*limit}px)`
    request()
  }
  stick.onpointerdown=e=>{
    if(finger!=null||paused)return
    finger=e.pointerId
    stick.setPointerCapture(finger)
    push(e)
  }
  stick.onpointermove=e=>{if(e.pointerId===finger)push(e)}
  stick.onlostpointercapture=e=>{if(e.pointerId===finger)resetStick()}
  window.addEventListener('blur',stop)
  new ResizeObserver(refresh).observe($('room'))
  window.addEventListener('keydown',e=>{
    if(paused||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='KeyV'&&!e.repeat){change(!scene.walking);return}
    if(e.code==='KeyF'&&scene.walking){focus.click();return}
    if(!keyboard.includes(e.code)||!scene.walking&&e.code==='KeyS')return
    e.preventDefault()
    if(!scene.walking)change(true)
    keys.add(e.code);request()
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  return {
    refresh,
    pause(value){paused=value;stop()},
    reset(){change(false)},
    look(x,y){
      pan+=x*.0075;tilt+=y*.0058
      request()
    }
  }
}
