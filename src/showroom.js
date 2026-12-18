import * as T from 'three'
import {design} from './art.js'
import {sets,editions} from './game.js'

// Split the hall into short sections so the camera frustum can discard
// distant rows. All the bricks within a section share two instanced draws.
function exhibits(scene,count,open){
  const plastic=new T.MeshPhongMaterial({shininess:38})
  const light=new T.MeshBasicMaterial()
  const cube=new T.BoxGeometry(),stud=new T.CylinderGeometry(.29,.3,.23,8)
  const pose=new T.Object3D(),color=new T.Color()
  const batches=[[],[],[]]
  function box(x,y,z,w,h,d,c,batch=0){
    pose.position.set(x,y,z)
    pose.scale.set(w,h,d)
    pose.updateMatrix()
    batches[batch].push([pose.matrix.clone(),c])
  }
  function flush(parent=scene){
    batches.forEach((list,k)=>{
      if(!list.length)return
      const mesh=new T.InstancedMesh(k===2?stud:cube,k===1?light:plastic,list.length)
      list.forEach(([m,c],i)=>{
        mesh.setMatrixAt(i,m)
        mesh.setColorAt(i,color.set(c))
      })
      parent.add(mesh)
      list.length=0
    })
  }
  const ink=0x101f39,edge=0x3c5070
  const tones=[0x52e5ff,0xc6baff,0xffc343]
  const stops=[],cars=[]
  box(0,2,4,9,5,.2,ink)
  box(0,2,open?-81:-73,9,5,.2,ink)
  for(let row=0;row<(open?28:25);row++){
    const z=-row*3,tone=tones[Math.min(2,Math.floor(row/8))]
    box(0,-.11,z,9,.2,2.98,0x283753)
    box(0,4.3,z,9,.19,3,ink)
    box(0,4.16,z,2,.1,.58,0xe9fbff,1)
    for(const sign of [-1,1]){
      box(sign*4.2,2,z,.2,4.5,3,ink)
      box(sign*1.92,0,z,.046,.01,2.96,tone,1)
      box(sign*4,2,z+1.46,.15,4,.08,edge)
      box(sign*3.97,3.65,z,.14,.042,3,tone,1)
      const id=Math.floor(row/8)*15+row%8*2+(sign===1?1:0)
      if(row>=24||row%8===7&&sign===1)continue
      stops[id]={x:sign*3.26,z}
      const owned=id<count
      box(sign*3.4,.41,z,1.31,.82,2.18,ink)
      box(sign*3.4,.82,z,1.45,.1,2.3,owned?tone:edge,1)
      box(sign*3.4,.92,z,1.46,.12,2.3,edge)
      box(sign*3.4,3.47,z,1.46,.14,2.3,edge)
      box(sign*3.4,3.38,z,.8,.05,1.86,owned?0xf6fcff:ink,1)
      box(sign*4,2.17,z,.14,2.4,2.34,owned?edge:0x202d49)
      for(const k of [-1,1])box(sign*3.89,2.16,z+k*1.14,.06,2.4,.036,owned?tone:edge,1)
      if(!owned)continue
      const rows=design(sets[id]),width=Math.max(...rows.map(r=>r.length))
      const u=Math.min(1.87/width,1.95/rows.length)
      rows.forEach((r,j)=>r.forEach((c,i)=>{
        if(!c)return
        const x=sign*3.26,y=1.01+(rows.length-j-.5)*u,a=z+sign*(i-(width-1)/2)*u
        box(x,y,a,u*1.55,u*.98,u*.97,c)
        if(!rows[j-1]?.[i])box(x,y+.54*u,a,u,u,u,c,2)
      }))
    }
    if(row%3===2)flush()
  }
  if(open){
    // The wedding layout behind the shutter, lit for the night service.
    const z=-76
    stops.push({x:0,z})
    box(0,.42,z,5.1,.85,3.7,ink)
    box(0,.88,z,5.2,.07,3.75,0x49eaff,1)
    box(0,.96,z,5.23,.11,3.8,0x328365)
    box(0,1.02,z+.61,5.2,.08,.6,0x1687c4)
    // A heart of red bricks under the stars.
    const heart=[' rr rr ','rrrrrrr','rrrrrrr',' rrrrr ','  rrr  ','   r   ']
    heart.forEach((r,j)=>[...r].forEach((c,i)=>{
      if(c==='r')box((i-3)*.115,3.98-j*.115,-80.72,.11,.11,.13,0xff4165,1)
    }))
    for(let i=0;i<12;i++){
      const x=(i-5.5)*.413,h=.39+(i*7%11)*.122
      const c=[0x2967b3,0x7c48aa,0xf06638,0x13a6a9][i%4]
      box(x,1+h/2,z-1.27,.38,h,.6,c)
      box(x,1+h,z-1.27,.4,.09,.63,0xf4e5c9)
      for(let j=0;j<Math.floor(h/.15);j++)
        for(const dx of [-.09,.09])box(x+dx,1.1+j*.15,z-.957,.09,.07,.02,(j+i)%3?0xffdf74:ink,1)
      if(i%3){
        box(x,1.19,z+1.35,.06,.36,.07,0x7d4420)
        box(x,1.38,z+1.35,.21,.34,.23,0x1dbc63)
      }
    }
    for(const x of [-1.63,1.63]){
      box(x,1.13,z+.6,.37,.08,1.05,edge)
      for(const d of [-.2,.2])box(x+d,1.21,z+.6,.05,.14,1.1,0xff4336)
    }
    for(const side of [-1,1]){
      box(0,1.08,z-.32+side*.39,3.96,.11,.33,ink)
      for(const k of [-1,1])box(0,1.14,z-.32+side*.39+k*.092,3.96,.03,.027,0xbbd1de)
      for(let j=0;j<=12;j++){
        const a=j*Math.PI/12
        box(side*(1.98+.39*Math.sin(a)),1.08,z-.32+.39*Math.cos(a),.34,.11,.34,ink)
      }
    }
    for(let i=0;i<120;i++)box((i*7.1%8)-4,(i*1.43%3.9)+.26,-80.85,.034,.034,.034,0xb4eaff,1)
    flush()
    for(let i=0;i<5;i++){
      const car=new T.Group()
      scene.add(car);cars.push(car)
      box(0,.19,0,.51,.25,.23,i===4?0xf8ae22:0xe62d35)
      box(0,.34,0,.52,.05,.26,0xffedd0)
      for(const side of [-1,1]){
        box(side*.16,.06,0,.12,.11,.25,ink)
        for(let j=-1;j<=1;j++)box(j*.15,.23,side*.119,.11,.08,.02,0xffed92,1)
      }
      if(i===4)box(.26,.15,0,.04,.07,.14,0xffffbe,1)
      flush(car)
    }
  }
  flush()
  function runTrain(progress){
    const length=3.96,r=.39,half=length+Math.PI*r
    cars.forEach((car,i)=>{
      const distance=(length/2+(i-2)*.62+progress*half*2)%(2*half)
      const along=distance%half,dir=distance>=half?-1:1
      const angle=Math.max(0,along-length)/r
      const x=dir*(Math.min(length,along)-length/2+r*Math.sin(angle))
      car.position.set(x,1.15,-76.32+dir*r*Math.cos(angle))
      car.rotation.y=angle+(dir===1?0:Math.PI)
    })
  }
  runTrain(0)
  return {stops,runTrain}
}

export function showroom(root,state,start,back){
  const city=state.bayOpen
  root.innerHTML=`<canvas aria-label="Showroom. Drag to look around and use the arrows to walk."></canvas>
    <nav><button id="return">‹ Sets</button><span id="exhibit"></span>${city?'<button id="visit">Bay 20</button>':''}</nav>
    <button id="train" hidden>Run train</button>
    <div id="walkPad">
      <button data-step="0" aria-label="Forward">↑</button>
      <button data-step="1" aria-label="Left">←</button>
      <button data-step="2" aria-label="Back">↓</button>
      <button data-step="3" aria-label="Right">→</button>
    </div>
    <div id="tour"><button id="prev" aria-label="Previous exhibit">‹</button><span>Drag to look</span><button id="next" aria-label="Next exhibit">›</button></div>`
  const get=id=>root.querySelector('#'+id)
  get('return').onclick=back
  const canvas=root.querySelector('canvas')
  const context=canvas.getContext('webgl2',{antialias:true})
  if(!context){
    root.innerHTML='<p>This walk needs WebGL 2. Your sets are available in the album.</p><button>Back to sets</button>'
    root.querySelector('button').onclick=back
    return
  }
  const renderer=new T.WebGLRenderer({canvas,context})

  const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.045,17)
  scene.background=new T.Color(0x101c33)
  scene.fog=new T.Fog(0x101c33,5,16)
  const sun=new T.DirectionalLight(0xffefd9,2.22)
  sun.position.set(4,9,6)
  scene.add(sun,new T.HemisphereLight(0xfcfdff,0xb6caff,2.08))
  const {stops,runTrain}=exhibits(scene,state.discovered,city)
  let index=start,yaw=0,pitch=0,frame=0,last=0,drag
  const keys=new Set()
  const clamp=T.MathUtils.clamp
  const end=city?-80:-72
  function draw(){
    camera.rotation.set(pitch,yaw,0,'YXZ')
    renderer.render(scene,camera)
    const p=camera.position
    const near=stops.map(({x,z},i)=>{
      const dx=x-p.x,dz=z-p.z
      return {i,d:Math.hypot(dx,dz),dot:-dx*Math.sin(yaw)-dz*Math.cos(yaw)}
    }).filter(t=>t.dot>t.d*.76).sort((a,b)=>a.d-b.d)[0]
    if(near)index=near.i
    get('train').hidden=!city||p.z>-68||!state.motion
    const kit=sets[index]
    get('exhibit').textContent=!near||near.d>(kit?6:9)?'Showroom · '+state.discovered+'/45':kit?
      editions[kit.edition]+' · '+(index<state.discovered?kit.name:'Stand '+(index+1)):'Mira & Jules · Night train'
  }
  function jump(i){
    index=i
    const cityView=i===sets.length
    camera.position.set(cityView?0:-Math.sign(stops[i].x)*.55,cityView?3.28:1.91,stops[i].z+(cityView?7:1.03))
    yaw=cityView?0:-Math.sign(stops[i].x)*1.31
    pitch=cityView?-.258:-.035
    draw()
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    camera.aspect=w/h
    camera.fov=clamp(2*Math.atan(.36/camera.aspect)*180/Math.PI,59,86)
    camera.updateProjectionMatrix()
    renderer.setDrawingBufferSize(w,h,Math.min(1.6,devicePixelRatio,Math.sqrt(1100000/(w*h))))
    draw()
  }
  jump(index)
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  function next(dir){
    const order=Array.from({length:Math.max(1,state.discovered)},(_,i)=>i)
    if(city)order.push(sets.length)
    jump(order[(Math.max(0,order.indexOf(index))+dir+order.length)%order.length])
  }
  get('prev').onclick=()=>next(-1)
  get('next').onclick=()=>next(1)
  if(city)get('visit').onclick=()=>jump(sets.length)
  let trainFrame=0
  get('train').onclick=()=>{
    const start=performance.now()
    const train=get('train')
    train.disabled=true
    train.textContent='Night service'
    function travel(now){
      const t=train.hidden||document.hidden?1:clamp((now-start)/6500,0,1)
      runTrain(t*t*(3-2*t))
      draw()
      if(t<1)trainFrame=requestAnimationFrame(travel)
      else{train.disabled=false;train.textContent='Run train'}
    }
    trainFrame=requestAnimationFrame(travel)
  }
  function walk(now){
    frame=0
    if(!keys.size)return
    const delta=Math.min(.06,(now-last)/1000)*3.65
    last=now
    const f=Number(keys.has(0))-Number(keys.has(2)),r=Number(keys.has(3))-Number(keys.has(1))
    const p=camera.position
    let x=clamp(p.x+delta*(r*Math.cos(yaw)-f*Math.sin(yaw)),-3.52,3.52)
    let z=clamp(p.z-delta*(r*Math.sin(yaw)+f*Math.cos(yaw)),end,3.26)
    if(z>-71.4)x=clamp(x,-2.1,2.1)
    if(city&&Math.abs(x)<2.93&&Math.abs(z+76)<2.28){
      if(Math.abs(p.x)>=2.93)x=p.x
      else z=p.z
    }
    p.set(x,1.91+clamp((-z-64)*.274,0,1.37),z)
    draw()
    frame=requestAnimationFrame(walk)
  }
  function go(i){
    keys.add(i)
    if(!frame){last=performance.now()-20;frame=requestAnimationFrame(walk)}
  }
  for(const b of root.querySelectorAll('[data-step]')){
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);go(+b.dataset.step)}
    b.onlostpointercapture=()=>keys.delete(+b.dataset.step)
    b.onclick=e=>{
      if(e.detail||frame)return
      keys.add(+b.dataset.step)
      last=performance.now()-60
      walk(performance.now())
      keys.clear()
    }
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,yaw,pitch}
  }
  canvas.onpointermove=e=>{
    if(!drag||!canvas.hasPointerCapture(e.pointerId))return
    yaw=drag.yaw+(e.clientX-drag.x)*.008
    pitch=clamp(drag.pitch+(e.clientY-drag.y)*.006,-1.15,.96)
    draw()
  }
  const events=new AbortController(),opts={signal:events.signal}
  for(const event of ['keydown','keyup'])window.addEventListener(event,e=>{
    const i=['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyW','KeyA','KeyS','KeyD'].indexOf(e.code)
    if(i<0)return
    e.preventDefault()
    if(event==='keydown')go(i%4)
    else keys.delete(i%4)
  },opts)
  window.addEventListener('blur',()=>keys.clear(),opts)
  return ()=>{
    observer.disconnect();events.abort()
    cancelAnimationFrame(frame)
    cancelAnimationFrame(trainFrame)
    const resources=new Set()
    scene.traverse(o=>{if(o.isMesh){o.dispose();resources.add(o.geometry);resources.add(o.material)}})
    for(const r of resources)r.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    root.replaceChildren()
  }
}
