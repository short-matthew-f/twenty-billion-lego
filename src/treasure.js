import * as T from 'three'
import {design} from './art.js'
import {peekingSet,site,uncovered,sectionAt} from './game.js'

// Use the album's building instructions for a studded miniature. This uses
// the existing context for one small draw per find, even on a 120 Hz phone.
function miniature(renderer,geometry,item,ctx){
  const rows=design(item),width=Math.max(...rows.map(row=>row.length))
  const span=Math.max(width+1.2,rows.length*1.42)
  const dimension=ctx.canvas.width
  if(!renderer){
    const unit=dimension/span
    rows.forEach((row,y)=>row.forEach((color,x)=>{
      if(!color)return
      ctx.fillStyle=color
      ctx.fillRect(dimension/2+(x-width/2)*unit,dimension/2+(y-rows.length/2)*unit,unit-1,unit-1)
    }))
    return
  }
  const scene=new T.Scene()
  const lens=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.1,80)
  lens.position.set(4,7,22)
  lens.lookAt(0,0,0)
  const material=new T.MeshPhongMaterial({shininess:48,specular:0x9c9075})
  const kit=new T.InstancedMesh(geometry,material,width*rows.length)
  const pose=new T.Object3D(),tint=new T.Color()
  kit.count=0
  rows.forEach((row,y)=>row.forEach((color,x)=>{
    if(!color)return
    pose.position.set(x-(width-1)/2,((rows.length-1)/2-y)*1.08-.08,0)
    pose.scale.set(2.62,2.56,2.62)
    pose.updateMatrix()
    kit.setMatrixAt(kit.count,pose.matrix)
    kit.setColorAt(kit.count++,tint.set(color))
  }))
  kit.rotation.z=item.id%2 ? .12 : -.12
  const sun=new T.DirectionalLight(0xfff6ca,2.45)
  sun.position.set(-5,8,4)
  scene.add(kit,sun,new T.HemisphereLight(0xffffff,0x8eafff,1.85))
  const {width:w,height:h}=renderer.domElement
  const side=Math.min(dimension,w,h)
  renderer.setViewport(0,0,side,side)
  renderer.render(scene,lens)
  ctx.drawImage(renderer.domElement,0,h-side,side,side,0,0,dimension,dimension)
  renderer.setViewport(0,0,w,h)
  renderer.clear()
  kit.dispose()
  material.dispose()
}

// The miniature sits between the stationary heap and the moving pieces.
// Surface brick silhouettes mask it until the player clears their sections.
export function treasure(canvas,renderer,geometry,cover){
  const sprite=document.createElement('canvas')
  const layer=document.createElement('canvas')
  layer.className='treasure'
  layer.setAttribute('aria-hidden','true')
  if(renderer)canvas.before(layer)
  else canvas.after(layer)
  const arrow=document.createElement('div')
  arrow.className='findArrow'
  arrow.setAttribute('aria-hidden','true')
  arrow.innerHTML='<svg viewBox="0 0 44 32"><path d="M4 5 22 13 40 5 40 14 22 29 4 14Z" fill="#ffbd09" stroke="#402500" stroke-width="3" stroke-linejoin="round"/><path d="M6 8 22 15 38 8" fill="none" stroke="#fff7a5" stroke-width="3"/></svg>'
  layer.after(arrow)
  arrow.hidden=layer.hidden=true
  const ctx=layer.getContext('2d'),image=sprite.getContext('2d')
  let last='',cached=-1
  return function paint(state,force=false,floor=null){
    const item=peekingSet(state)
    const mask=item?.pattern?state.trace:state.exposed
    if(!item){arrow.hidden=layer.hidden=true;last='';return}
    const {clientWidth:w,clientHeight:h}=canvas.parentElement
    if(!w||!h)return
    const {x,y,size,hidden}=floor?floor.target(item):site(item,w,h)
    if(hidden){arrow.hidden=layer.hidden=true;return}
    const ready=uncovered(state,item)===1
    layer.hidden=false
    arrow.hidden=ready
    Object.assign(layer.style,{left:(x-size/2)+'px',top:(y-size/2)+'px',width:size+'px',height:size+'px'})
    arrow.style.left=x+'px'
    arrow.style.top=y-size*(mask ? .39 : .20)+'px'
    // Walking only moves the cached sprite. Rebuild its mask on excavation.
    const key=[item.id,mask,w,h,state.mode,!!floor].join()
    if(last===key&&!force)return
    last=key
    const d=Math.ceil((floor?196:size)*Math.min(devicePixelRatio,2))
    if(cached!==item.id||sprite.width!==d){
      sprite.width=sprite.height=d
      miniature(renderer,geometry,item,image)
      cached=item.id
    }
    layer.width=layer.height=d
    arrow.classList.toggle('lost',!!item.pattern)
    layer.classList.toggle('scan',state.mode===2)
    const open=mask|(1<<7)
    ctx.save()
    if(!ready){
      // Rounded overlaps fill the gaps between adjacent patches. The
      // projected outlines below preserve the edges of the covering bricks.
      ctx.beginPath()
      for(let i=0;i<15;i++)if(open&(1<<i)){
        const u=d*((i%5-2)/5+.5),v=d*((Math.floor(i/5)-1)/4+.5)
        const radius=d*((mask&(1<<i)) ? .166 : .085)
        ctx.moveTo(u+radius,v)
        ctx.arc(u,v,radius,0,Math.PI*2)
      }
      ctx.clip()
    }
    ctx.shadowColor='#070f23'
    ctx.shadowBlur=d*.055
    ctx.shadowOffsetY=d*.045
    ctx.drawImage(sprite,0,0)
    ctx.shadowOffsetY=0
    ctx.shadowBlur=d*(ready ? .07 : .027)
    ctx.shadowColor='#ffb600'
    ctx.drawImage(sprite,0,0)
    ctx.shadowBlur=d*.012
    ctx.shadowColor='#fff2ac'
    ctx.drawImage(sprite,0,0)
    ctx.restore()
    if(!ready&&cover&&!floor){
      ctx.globalCompositeOperation='destination-out'
      cover(ctx,x,y,size,(u,v)=>!(open&(1<<sectionAt(u,v))))
      ctx.globalCompositeOperation='source-over'
    }
    layer.dataset.set=item.name
    layer.dataset.exposed=String(Math.round(uncovered(state,item)*100))
  }
}
