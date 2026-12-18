import * as T from 'three'
import {site} from './game.js'

const clamp=T.MathUtils.clamp
const ink=0x182943,steel=0x465e77,amber=0xffb225

// The walk camera can see the entrance, ceiling and outside of the racks.
// Keep these surfaces out of the overhead camera's line of sight.
function entrance(group){
  const cube=new T.BoxGeometry()
  function box(x,y,z,w,h,d,color){
    const material=color.isMaterial?color:new T.MeshLambertMaterial({color})
    const part=new T.Mesh(cube,material)
    part.scale.set(w,h,d)
    part.position.set(x,y,z)
    group.add(part)
    return part
  }
  const lamp=new T.MeshBasicMaterial({color:0xfff4ce})
  box(0,12.8,2,29,.45,23,steel)
  box(0,6.3,13,29,13,.3,steel)
  for(const dir of [-1,1]){
    box(13.9*dir,6,2,.3,14,23,ink)
    box(11.1*dir,6,10,5.7,12,6.2,steel)
    box(8.22*dir,5.9,9.9,.24,11.8,6.4,ink)
    for(let n=0;n<20;n++)box(8.05*dir,.25+n*.51,9.9,.12,.46,6,steel)
    box(dir*4,4.2,12.6,.4,8.4,.45,amber)
    box(dir*4,.012,9.8,.095,.02,6,amber)
    for(let i=0;i<7;i++)box(dir*4.45,.012,7.1+i*.75,.42,.02,.3,amber)
    for(let i=0;i<5;i++){
      const z=10.5-i*4
      box(0,12.1,z,28,.36,.28,ink)
      box(dir*4,11.81,z,4,.22,.6,lamp)
    }
  }
  for(let n=0;n<17;n++)box(0,.24+n*.48,12.68,7.6,.46,.25,n%2?0x2d638e:0x27577d)
  box(0,8.88,12.52,8.5,1.6,.28,ink)
  const sign=document.createElement('canvas')
  sign.width=768;sign.height=144
  const c=sign.getContext('2d')
  c.fillStyle='#ffb91c';c.fillRect(0,0,768,144)
  c.fillStyle='#15243a';c.font='bold 93px sans-serif';c.textAlign='center'
  c.fillText('DISPATCH  01',384,106)
  const map=new T.CanvasTexture(sign)
  map.colorSpace=T.SRGBColorSpace
  box(0,8.88,12.33,7.8,1.38,.05,new T.MeshBasicMaterial({map})).rotation.y=Math.PI
  box(0,7.84,12.3,5.5,.13,.13,lamp)
  // Entrance to the display hall is behind the player's starting point.
  box(0,1.97,12.39,4.48,3.94,.32,ink)
  const strip=new T.MeshBasicMaterial({color:0x50eaff})
  for(const s of [-1,1]){
    box(s*2.08,1.67,12.19,.075,3.34,.07,strip)
    box(s*.99,1.61,12.17,1.92,3.18,.09,0x327d9e)
    box(s*.99,2.17,12.11,1.52,1.52,.05,ink)
    box(s*.99,2.22,12.06,1.39,1.29,.05,0x173765)
    box(s*.99,2.71,12.02,1.28,.058,.04,strip)
    box(s*.18,1.31,12,.095,.72,.1,amber)
  }
  const text=document.createElement('canvas')
  text.width=640;text.height=96
  const pen=text.getContext('2d')
  pen.fillStyle='#0e1834';pen.fillRect(0,0,640,96)
  pen.fillStyle='#8afaff';pen.font='bold 79px sans-serif';pen.textAlign='center'
  pen.fillText('SHOWROOM',320,77)
  const name=new T.CanvasTexture(text)
  name.colorSpace=T.SRGBColorSpace
  box(0,3.42,12.13,2.21,.35,.09,new T.MeshBasicMaterial({map:name})).rotation.y=Math.PI
  box(0,.02,11.6,4.13,.036,.78,0x1c415d)
  box(0,.04,11.25,4.13,.015,.055,strip)
  for(let i=-6;i<=6;i++)box(i*.6,.013,10.8,.36,.02,.46,amber).rotation.y=-.45
}

// Compact the warehouse's static boxes into a handful of draws. Rebuild on
// chapter changes only. Textured surfaces retain their original UVs.
function architecture(world,parts){
  const walls=new T.Group(),extra=new T.Group()
  entrance(extra)
  world.add(walls)
  const material=new T.MeshLambertMaterial(),glow=new T.MeshBasicMaterial()
  let key=''
  return (phase,opened)=>{
    const next=phase+'-'+opened
    if(next===key)return
    key=next
    for(const child of walls.children)child.dispose()
    walls.clear()
    const groups=new Map()
    for(const root of [...parts,extra]){
      root.updateMatrixWorld()
      root.traverseVisible(b=>{
        if(!b.isMesh)return
        const m=b.material
        const mat=m.map?m:m.isMeshBasicMaterial?glow:material
        if(!groups.has(mat))groups.set(mat,[])
        groups.get(mat).push(b)
      })
    }
    for(const [mat,list] of groups){
      const mesh=new T.InstancedMesh(list[0].geometry,mat,list.length)
      list.forEach((part,i)=>{
        mesh.setMatrixAt(i,part.matrixWorld)
        mesh.setColorAt(i,part.material.color)
      })
      walls.add(mesh)
    }
  }
}

function distantPiles(world,palette){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),2200)
  const pose=new T.Object3D(),color=new T.Color()
  let seed=51
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  mesh.count=0
  for(let z=-8;z>-48;z-=.84)for(let x=-16;x<16;x+=.78){
    const h=Math.min((-z-6)*1.25,5.6+1.15*Math.sin(x+z*.27)+Math.cos(z*.86))
    pose.position.set(x,h+random()*.38,z)
    pose.scale.set(1.56,.78,1.16)
    pose.rotation.set(random(),random()*6,random())
    pose.updateMatrix()
    mesh.setMatrixAt(mesh.count,pose.matrix)
    mesh.setColorAt(mesh.count++,color.setHex(palette[Math.floor(random()*palette.length)]).multiplyScalar(.61))
  }
  world.add(mesh)
  const count=mesh.count
  return stage=>{
    mesh.count=Math.ceil(count*clamp(1-stage/34,0,1))
    mesh.position.y=-Math.max(0,stage-29)*.96
  }
}

export function walkingFloor({bricks,batches,pose,parts,palette,reference,size,plastic}){
  const world=new T.Scene(),lens=new T.PerspectiveCamera(72,1,.08,68)
  world.background=new T.Color(0x4c6688)
  world.fog=new T.Fog(0x52617a,13,45)
  const sun=new T.DirectionalLight(0xffedda,2.16)
  sun.position.set(-7,15,6)
  world.add(sun,new T.HemisphereLight(0xffffff,0x8b99bb,1.83))
  const build=architecture(world,parts),reserve=distantPiles(world,palette)
  // The middle distance uses a shaded stud face instead of cylinders.
  const far=plastic.clone()
  far.onBeforeCompile=shader=>{
    plastic.onBeforeCompile(shader)
    shader.fragmentShader=shader.fragmentShader.replace(
      'diffuseColor.rgb*=mix(.54,1.,smoothstep(.275,.419,length(studPos)));',
      `float r=length(studPos);
       diffuseColor.rgb*=1.-.4*smoothstep(.21,.28,r)*(1.-smoothstep(.31,.38,r));
       diffuseColor.rgb+=vec3(.105)*(1.-smoothstep(.17,.27,r));`)
  }
  const tint=new T.Color(),matrix=new T.Matrix4(),point=new T.Vector3()
  const streams=[]
  function stream(geometry,mat,count){
    const mesh=new T.InstancedMesh(geometry,mat,count)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0
    streams.push(mesh)
    world.add(mesh)
    return mesh
  }
  const shade=document.createElement('canvas')
  shade.width=shade.height=32
  const ctx=shade.getContext('2d')
  const falloff=ctx.createRadialGradient(16,16,4,16,16,16)
  falloff.addColorStop(0,'#060f25cc');falloff.addColorStop(1,'#060f2500')
  ctx.fillStyle=falloff;ctx.fillRect(0,0,32,32)
  const shadow=stream(new T.PlaneGeometry(.89,.74).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}),bricks.length)
  for(const g of batches){
    g.close=stream(g.geometry,plastic,g.count)
    if(!g.geometry.boundingBox)g.geometry.computeBoundingBox()
    const extent=g.geometry.boundingBox.getSize(new T.Vector3())
    const simple=new T.BoxGeometry(extent.x,.419,extent.z).translate(0,-.034,0)
    const dimensions=g.geometry.getAttribute('studs')
    const studs=new T.BufferAttribute(new Float32Array(simple.attributes.position.count*2),2)
    for(let i=0;i<studs.count;i++)studs.setXY(i,dimensions.getX(0),dimensions.getY(0))
    simple.setAttribute('studs',studs)
    g.far=stream(simple,far,g.count)
  }
  const patches=new Map()
  for(const b of bricks){
    pose(b)
    b.distance=b.position.distanceToSquared(reference.position)
    if(!patches.has(b.patch))patches.set(b.patch,[])
    patches.get(b.patch).push(b)
    b.floorShadow=new T.Matrix4().makeTranslation(b.position.x,.012,b.position.z)
  }
  let level=0,digs,picks,phase,opened,width,height,anchor,anchorId
  function cut(id,selected){
    const list=patches.get(id)
    if(!list)return
    // Cutting from the side removes the brick under the finger, even
    // when the overhead view has other bricks in front of it.
    const amount=digs[id]||0
    const count=Math.ceil(amount*1.4)
    if(selected&&!selected.removed){
      const history=picks[id]??=[]
      history.unshift(selected.order)
      if(history.length>count)history.length=count
    }
    // Store only the few individual side picks in this patch. The rest
    // of its depth comes from the same saved excavation as overhead.
    const chosen=picks[id]
    if(chosen){
      const active=chosen.filter(i=>i<level).slice(0,count)
      if(active.length)picks[id]=active
      else delete picks[id]
      for(let i=active.length-1;i>=0;i--){
        const index=list.indexOf(bricks[active[i]])
        if(index>0)list.unshift(...list.splice(index,1))
      }
    }
    let n=0
    for(const b of list){
      if(b.order>=level)continue
      b.removed=n++<count
      b.brightness=amount ? .53 : .92
    }
  }
  // Half-unit height samples cover the heap and the aisles up to the door.
  const heights=new Float32Array(41*45)
  function prepare(count,state,stage,chapter,open){
    if(state.digs!==digs&&digs){
      Object.assign(at,{x:0,z:9.45,yaw:0,pitch:.075})
    }
    level=count;digs=state.digs;phase=chapter;opened=open
    picks=state.walkCuts??={}
    build(phase,opened);reserve(stage)
    anchorId=null
    heights.fill(0)
    for(const [id,list] of patches){
      list.sort((a,b)=>a.distance-b.distance)
      cut(id)
    }
    for(let i=0;i<level;i++){
      const b=bricks[i],p=b.position
      if(b.removed)continue
      const x=Math.round(p.x*2)+20,z=Math.round(p.z*2)+20
      if(x<0||x>40||z<0||z>44)continue
      const k=x+41*z
      heights[k]=Math.max(heights[k],p.y)
    }
    // Limit the slope between adjacent cells once per pile rebuild.
    // A moving window over raw studs made the camera jump at its edges.
    for(let i=0;i<heights.length;i++){
      if(i%41)heights[i]=Math.max(heights[i],heights[i-1]-.56)
      if(i>=41)heights[i]=Math.max(heights[i],heights[i-41]-.56)
    }
    for(let i=heights.length-1;i>=0;i--){
      if(i%41<40)heights[i]=Math.max(heights[i],heights[i+1]-.56)
      if(i+41<heights.length)heights[i]=Math.max(heights[i],heights[i+41]-.56)
    }
  }
  const at={x:0,z:9.45,yaw:0,pitch:.075}
  function ground(x,z){
    const u=x*2+20,v=z*2+20,i=Math.floor(u)+41*Math.floor(v)
    const a=u%1,b=v%1
    return (1-b)*((1-a)*heights[i]+a*heights[i+1])+b*((1-a)*heights[i+41]+a*heights[i+42])
  }
  function free(x,z){
    if(z>11.85||z< -6.7||Math.abs(x)>8.96||z>6.4&&Math.abs(x)>7.56)return false
    if(z< -2.52&&Math.abs(x)>5.94||z<.15&&Math.abs(x)>6.76||x< -7&&z<3.4)return false
    if(phase>=1&&x< -1.91&&z< -4.67||phase>=2&&x>1.85&&z< -4.28)return false
    return !(phase>=3&&Math.abs(x)<=2.47&&z<(opened?-5.4:-3.77))
  }
  let step=0
  function move(forward,right,turn,tilt,motion){
    at.yaw+=turn
    at.pitch=clamp(at.pitch+tilt,-1.39,1.05)
    const cos=Math.cos(at.yaw),sin=Math.sin(at.yaw)
    const x=at.x+right*cos-forward*sin,z=at.z-forward*cos-right*sin
    const startX=at.x,startZ=at.z
    if(free(x,at.z))at.x=x
    if(free(at.x,z))at.z=z
    const before=step
    step+=Math.hypot(at.x-startX,at.z-startZ)*2.26
    position(motion ? .018*Math.sin(step) : 0)
    return Math.floor(before/Math.PI)!==Math.floor(step/Math.PI)
  }
  function position(bob=0){
    if(!free(at.x,at.z))at.z=3.7
    lens.position.set(at.x,2.05+ground(at.x,at.z)+bob,at.z)
    lens.rotation.set(at.pitch,at.yaw,0,'YXZ')
    lens.updateMatrixWorld()
  }
  // Match the overhead portrait view to a real brick on the exposed face.
  // Preserve that location across movement, rotation and changes in zoom.
  function locate(item){
    if(anchorId===item.id)return anchor
    anchorId=item.id
    const ref=site(item,390,800)
    const u=(ref.x-195)/400,v=1-ref.y/400
    let best=Infinity
    anchor=new T.Vector3(u*9,.2,1-v*9)
    for(let i=0;i<level;i++){
      const b=bricks[i]
      point.copy(b.position).project(reference)
      const cost=(point.x-u)**2+(point.y-v)**2+b.distance*.000002
      if(cost<best){best=cost;anchor.copy(b.position)}
    }
    anchor.y+=.24
    return anchor
  }
  function entry(){
    if(at.z<5.5||Math.abs(at.x)>4.9)return
    point.set(0,2,12.1).applyMatrix4(lens.matrixWorldInverse)
    if(point.z>-.12)return
    point.applyMatrix4(lens.projectionMatrix)
    if(Math.abs(point.x)>.73||Math.abs(point.y)>.49)return
    return {x:width*(1+point.x)/2,y:height*(1-point.y)/2}
  }
  function target(item){
    const p=locate(item)
    point.copy(p).applyMatrix4(lens.matrixWorldInverse)
    const depth=-point.z
    point.applyMatrix4(lens.projectionMatrix)
    const x=(1+point.x)*width*.5,y=(1-point.y)*height*.5
    const size=clamp(height*1.5/Math.max(.1,depth),56,Math.min(width*.49,height*.29,224))
    return {x,y,size,worldX:p.x,worldZ:p.z,hidden:depth<.16||x<0||x>width||y<0||y>height}
  }
  function face(item){
    const p=item?locate(item):new T.Vector3(0,ground(0,0),0)
    const dx=p.x-at.x,dz=p.z-at.z
    at.yaw=Math.atan2(-dx,-dz)
    at.pitch=clamp(Math.atan2(p.y-lens.position.y,Math.hypot(dx,dz))-.05,-1.39,1.05)
    position()
  }
  // Each sparkle stays on one brick as the camera moves. Pick replacements
  // only when a marked brick leaves view or gets collected.
  const visible=[],stars=[]
  let view=0
  function sparkles(spots){
    const used=new Set()
    return spots.map(([u,v],i)=>{
      let b=stars[i]
      const onScreen=b=>b?.view===view&&b.x>30&&b.x<width-30&&b.y>height*.24&&b.y<height*.66
      if(!onScreen(b)||used.has(b)){
        let best=Infinity
        b=null
        for(const candidate of visible){
          if(!onScreen(candidate)||used.has(candidate))continue
          const d=(candidate.x-width*u)**2+(candidate.y-height*v)**2
          if(d<best){b=candidate;best=d}
        }
        stars[i]=b
      }
      if(!b)return null
      used.add(b)
      return [b.x/width,b.y/height]
    }).filter(Boolean)
  }
  const buckets=new Uint16Array(96)
  let depths,cols,rows
  function resize(w,h){
    width=w;height=h
    lens.aspect=w/h
    lens.fov=clamp(2*Math.atan(.422/lens.aspect)*180/Math.PI,62,88)
    lens.updateProjectionMatrix()
    cols=Math.ceil(w/10);rows=Math.ceil(h/10)
    depths=new Float32Array(cols*rows)
    position()
  }
  function paint(renderer,ctx){
    for(const mesh of streams)mesh.count=0
    view++
    depths.fill(Infinity)
    visible.length=0
    matrix.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse)
    const m=matrix.elements,focal=height*.5*lens.projectionMatrix.elements[5]
    for(let i=0;i<level;i++){
      const b=bricks[i]
      if(b.removed)continue
      const {x,y,z}=b.position
      const depth=m[3]*x+m[7]*y+m[11]*z+m[15]
      if(depth<.08)continue
      const u=m[0]*x+m[4]*y+m[8]*z+m[12]
      if(Math.abs(u)>depth+.86)continue
      const v=m[1]*x+m[5]*y+m[9]*z+m[13]
      if(Math.abs(v)>depth+.65)continue
      b.depth=depth
      b.x=(1+u/depth)*width*.5
      b.y=(1-v/depth)*height*.5
      b.pixelSize=focal*size/depth
      // Conservative footprint of the solid body. Deep bricks are hidden
      // behind this layer, so we never upload their poses or stud meshes.
      const cx=clamp(Math.floor(b.x/10),0,cols-1),cy=clamp(Math.floor(b.y/10),0,rows-1)
      b.cell=cx+cols*cy
      const reach=Math.min(3,Math.floor(b.pixelSize*.035))
      for(let j=Math.max(cy-reach,0);j<=Math.min(rows-1,cy+reach);j++){
        for(let k=Math.max(cx-reach,0);k<=Math.min(cols-1,cx+reach);k++){
          const index=j*cols+k
          if(depths[index]>depth)depths[index]=depth
        }
      }
      visible.push(b)
    }
    // Cap the number of fully modelled pieces, giving priority to the
    // closest ones. A short histogram avoids sorting the heap each frame.
    buckets.fill(0)
    for(const b of visible)if(b.depth-depths[b.cell]<.37)buckets[Math.min(95,Math.floor(b.depth*6))]++
    let budget=480,threshold=0
    while(threshold<96&&budget>=buckets[threshold])budget-=buckets[threshold++]
    let n=0
    for(const b of visible){
      const behind=b.depth-depths[b.cell]
      if(behind>.99)continue
      const close=b.pixelSize>=14&&behind<.37&&b.depth*6<threshold
      const mesh=close?b.group.close:b.group.far
      mesh.setMatrixAt(mesh.count,b.matrix)
      mesh.setColorAt(mesh.count++,tint.setHex(b.color).multiplyScalar(b.brightness*(1-.53*behind)))
      if(b.position.y<.32)shadow.setMatrixAt(shadow.count++,b.floorShadow)
      if(behind<.35&&b.x>=0&&b.x<width&&b.y>=0&&b.y<height){b.view=view;visible[n++]=b}
    }
    visible.length=n
    for(const mesh of streams){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      for(const a of [mesh.instanceMatrix,mesh.instanceColor])if(a){
        a.clearUpdateRanges();a.addUpdateRange(0,a.itemSize*mesh.count);a.needsUpdate=true
      }
    }
    renderer.render(world,lens)
    ctx.drawImage(renderer.domElement,0,0)
    renderer.setClearColor(0,0)
    renderer.clear()
    return visible
  }
  return {at,resize,move,face,target,prepare,paint,cut,sparkles,entry}
}
