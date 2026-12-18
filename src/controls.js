import move from 'lucide-static/icons/move.svg'

// Both views use the same camera-relative stick and independent look input.
// Keep the stick's own pointer captured even when the other thumb lifts.
export function walkControls(stick,speed,step){
  const knob=stick.querySelector('span')
  knob.innerHTML=move
  const keys=new Set()
  let finger,originX,originY,radius,tap
  let dx=0,dy=0,right=0,forward=0,pan=0,tilt=0,id=0,last=0
  function request(){
    if(!id)id=requestAnimationFrame(frame)
  }
  function frame(now){
    id=0
    // Coalesce touch samples into one render. Stop completely when idle.
    if(last&&now-last<15){request();return}
    const dt=last?Math.min((now-last)*.001,.08):1/60
    last=now
    const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
    const f=axis('KeyW','KeyS')-dy,r=axis('KeyD','KeyA')+dx
    const scale=1/Math.max(1,Math.hypot(f,r))
    // Ease into a stride and direction changes, with no drift on release.
    const blend=f||r?1-Math.exp(-dt/.045):1
    forward+=(f*scale-forward)*blend
    right+=(r*scale-right)*blend
    const turn=axis('ArrowLeft','ArrowRight')*dt*1.97+pan
    const pitch=axis('ArrowUp','ArrowDown')*dt*1.45+tilt
    pan=tilt=0
    if(forward||right||turn||pitch)step(forward*speed*dt,right*speed*dt,turn,pitch)
    if(dx||dy||keys.size)request()
    else last=0
  }
  function push(e){
    const x=e.clientX-originX,y=e.clientY-originY
    const d=Math.hypot(x,y),dead=radius*.16
    const strength=Math.max(0,Math.min(1,(d-dead)/(radius-dead)))
    if(strength)tap=null
    dx=x/Math.max(1,d)*strength
    dy=y/Math.max(1,d)*strength
    knob.style.transform=`translate(${dx*radius}px,${dy*radius}px)`
    request()
  }
  function begin(e,onTap){
    if(finger!=null||e.button!==0)return
    finger=e.pointerId
    const rect=stick.getBoundingClientRect()
    const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2
    radius=rect.width*.34
    // A drag beside the visible control starts a floating stick at the thumb.
    // On the rim, pressing a direction immediately starts walking.
    const floating=e.currentTarget!==stick
    originX=floating?e.clientX:cx
    originY=floating?e.clientY:cy
    tap=onTap
    stick.setPointerCapture(finger)
    stick.style.transform=`translate(${originX-cx}px,${originY-cy}px)`
    stick.classList.add('active')
    push(e)
  }
  function resetStick(){
    finger=tap=null
    dx=dy=0
    stick.classList.remove('active')
    stick.style.transform=knob.style.transform=''
  }
  stick.onpointerdown=e=>begin(e)
  stick.onpointermove=e=>{if(e.pointerId===finger)push(e)}
  stick.onpointerup=e=>{
    if(e.pointerId!==finger)return
    const pick=tap
    resetStick()
    pick?.()
  }
  stick.onpointercancel=stick.onlostpointercapture=e=>{if(e.pointerId===finger)resetStick()}
  return {
    startLeft(e,onTap){
      const rect=e.currentTarget.getBoundingClientRect()
      if(e.pointerType!=='touch'||e.clientX-rect.left>rect.width*.42||e.clientY-rect.top<rect.height*.47)return false
      begin(e,onTap)
      return true
    },
    key(code,down){
      if(down){keys.add(code);request()}
      else keys.delete(code)
    },
    look(x,y){
      // Three.js faces -Z. Right turns decrease yaw and upward swipes
      // decrease screen Y, increasing pitch.
      pan-=x*.0075
      tilt-=y*.0058
      request()
    },
    stop(){
      keys.clear()
      resetStick()
      cancelAnimationFrame(id)
      id=last=forward=right=pan=tilt=0
    }
  }
}
