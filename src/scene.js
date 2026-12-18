import {walkingFloor} from './floor.js'
import {brickRoller} from './roller.js'
import {chapter} from './expedition.js'
import {ROLLER,VAC} from './game.js'
import {treasure} from './treasure.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {reserves} from './depth.js'
import {room} from './room.js'
import pile from './pile.json'
const {size,poses:positions}=pile

const palette=[0xff3025,0xff2317,0x0785ff,0x1260ee,0xffcb02,0xffda09,0x05bf58,0x00aa47,0xff7410,0xf9f4e6,0xf7fbff,0x922ce4,0x08c8cb,0xff3548,0x20314a]
// Patch keys use the reference projection, with 58 cells per view height.
const patchKey=(x,y)=>Math.floor((y+1)*29)*128+Math.floor((x+2)*29)
const shapes={}
function brick(l,w){
  const key=l+','+w
  if(!shapes[key]){
    const body=new T.BoxGeometry(.38*l-.012,.419,.38*w-.012).translate(0,-.034,0)
    const parts=[body]
    const stud=new T.CylinderGeometry(.109,.114,.095,7,1,false,0,Math.PI*2).translate(0,.0475,0)
    // The hidden bottom cap never contributes to the surface.
    stud.setIndex(new T.BufferAttribute(stud.index.array.slice(0,7*9),1))
    for(let i=0;i<l;i++)for(let j=0;j<w;j++)parts.push(stud.clone().translate((i-(l-1)/2)*.38,.174,(j-(w-1)/2)*.38))
    shapes[key]=mergeGeometries(parts)
    const sizes=new Float32Array(shapes[key].attributes.position.count*2)
    for(let i=0;i<sizes.length;i+=2){sizes[i]=l;sizes[i+1]=w}
    shapes[key].setAttribute('studs',new T.BufferAttribute(sizes,2))
  }
  return shapes[key]
}
// Screen-space contact shading only needs recalculating when the pile changes.
function shade(source){
  return new T.ShaderMaterial({
    uniforms:{colorMap:{value:source.texture},depthMap:{value:source.depthTexture},frustum:{value:new T.Vector2()}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D colorMap,depthMap;
      uniform vec2 frustum;
      varying vec2 v;
      vec3 positionAt(vec2 u){
        float z=105./(105.-texture2D(depthMap,u).x*104.);
        return vec3((u-.5)*frustum,-1.)*z;
      }
      void main(){
        vec3 p=positionAt(v);
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        float occ=0.;
        float da=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*6.283;
        vec2 dir=vec2(cos(da),sin(da));
        for(int i=0;i<20;i++){
          float r=(float(i)+.5)/20.;
          vec3 dp=positionAt(v+dir*(.018+r*r*1.24)/(-p.z*frustum))-p;
          occ+=max(0.,dot(n,dp)*inversesqrt(.00001+dot(dp,dp))-.075)/(1.+1.65*dot(dp,dp));
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        }
        vec3 col=texture2D(colorMap,v).rgb;
        col*=max(.155,1.-occ*.1368);
        col*=1.-smoothstep(24.,51.,-p.z)*.30;
        col*=1.-.77*dot(v-.5,v-.5);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
}
export function warehouse(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!gl)return fallback(canvas)
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  const backdrop=document.createElement('canvas')
  canvas.before(backdrop)
  backdrop.className='backdrop'
  const ctx=backdrop.getContext('2d',{alpha:false})
  // Snapshots are taken only when the view or inventory stage changes.
  // Each moving brick uncovers its own pixels of the interior.
  const inside=document.createElement('canvas'),rest=document.createElement('canvas')
  const interior=inside.getContext('2d',{alpha:false}),still=rest.getContext('2d',{alpha:false})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,1,105)
  scene.background=new T.Color('#344665')
  const building=room(scene)
  const fixtures=scene.children.slice()
  let floor,walking=false,dirtyFloor=false
  const slab=building.slab.clone()
  let phase=-1,opened=false
  slab.receiveShadow=false
  slab.visible=false
  const bed=document.createElement('canvas')
  const lower=bed.getContext('2d',{alpha:false})
  const fillReserves=reserves(scene,palette)
  const source=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples: 2})
  const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const shader=shade(source)
  post.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
  const mat=new T.MeshPhongMaterial({shininess:25,specular:0x696369})
  // Recessed sockets on the underside of a brick.
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 studs; varying vec2 dimensions; varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPos=position; dimensions=studs;')
    shader.fragmentShader='varying vec2 dimensions; varying vec3 localPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // Shade the little lip below each stud and the bottom of the sidewall.
      diffuseColor.rgb*=mix(.67,1.,smoothstep(-.24,.19,localPos.y));
      if(localPos.y>.17 && localPos.y<.18){
        vec2 studPos=fract(localPos.xz/.38+dimensions*.5)-.5;
        diffuseColor.rgb*=mix(.54,1.,smoothstep(.275,.419,length(studPos)));
      }
      if(localPos.y < -.243){
        vec2 grid=localPos.xz/.38+dimensions*.5;
        vec2 rim=min(grid,dimensions-grid);
        float edge=min(rim.x,rim.y);
        float d=length(fract(grid+.5)-.5);
        float ring=(smoothstep(.29,.33,d)-smoothstep(.39,.44,d))*step(.5,edge);
        float inset=smoothstep(.13,.17,edge);
        diffuseColor.rgb*=mix(1.,.30+ring*.65,inset);
      }`)
  }
  const groups={},bricks=[]
  const front=new T.Scene(),flying=[]
  const surface=new T.Scene()
  surface.add(slab)
  const color=new T.Color()
  const flightMat=new T.MeshPhongMaterial({shininess:30,emissive:0x1b1b1b})
  const surfaceMat=mat.clone()
  surfaceMat.onBeforeCompile=mat.onBeforeCompile
  // Draw the surface into the shadow map but leave its colour out of the cache.
  const shadeOnly=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
  // Loose floor pieces need moving contact shadows. A baked one would stay
  // behind on the empty floor after the vacuum lifted its brick.
  const contact=new T.InstancedMesh(new T.PlaneGeometry(.56,.29).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
    color:0x071122,transparent:true,opacity:.28,depthWrite:false}),positions.length)
  contact.frustumCulled=false
  surface.add(contact)
  const contactPose=new T.Object3D()
  let seed=78
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const dummy=new T.Object3D()
  // Each 3D pose belongs to a permanent patch, measured in one fixed
  // projection. Changing phone orientation never moves the saved patches.
  const reference=new T.PerspectiveCamera(45,1,1,105)
  reference.position.set(0,15.55,22.4)
  reference.lookAt(0,4.72,0)
  reference.updateMatrixWorld()
  for(const [order,[l,w,x,y,z]] of positions.entries()){
    const key=l+','+w
    const group=groups[key]??={geometry:brick(l,w),count:0}
    group.count++
    const position=new T.Vector3(x/1000,y/1000,z/1000)
    const p=position.clone().project(reference)
    const patch=patchKey(p.x,p.y)
    bricks.push({group,position,patch,
      order,color:palette[Math.floor(random()*palette.length)]})
  }
  dummy.scale.setScalar(size)
  const batches=Object.values(groups)
  for(const g of batches){
    const batch=(material,capacity=g.count)=>{
      const mesh=new T.InstancedMesh(g.geometry,material,capacity)
      mesh.count=0
      mesh.frustumCulled=false
      return mesh
    }
    g.base=batch(mat)
    g.base.castShadow=g.base.receiveShadow=true
    g.shadow=batch(shadeOnly)
    g.shadow.castShadow=true
    g.shell=batch(surfaceMat)
    scene.add(g.base,g.shadow)
    surface.add(g.shell)
    g.stream=batch(flightMat,256)
    front.add(g.stream)
  }
  let stage=-1,level=-1,width=0,height=0,cols,rows,grid
  const patches=new Map()
  let digs
  const tile=40
  const clamp=T.MathUtils.clamp
  const col=x=>clamp(Math.floor(x/tile),0,cols-1)
  const row=y=>clamp(Math.floor(y/tile),0,rows-1)
  function addSurface(b,matrix){
    const mesh=b.group.shell
    b.index=mesh.count
    mesh.setMatrixAt(mesh.count,matrix)
    mesh.setColorAt(mesh.count++,color.setHex(b.color).multiplyScalar(.83))
    if(b.contactMatrix&&matrix===b.matrix){
      b.contact=contact.count
      contact.setMatrixAt(contact.count++,b.contactMatrix)
    }
  }
  function upload(mesh){
    for(const [attribute,n] of [[mesh.instanceMatrix,16],[mesh.instanceColor,3]]){
      if(!attribute||!mesh.count)continue
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0,mesh.count*n)
      attribute.needsUpdate=true
    }
    mesh.visible=!!mesh.count
  }
  function drawSurface(){
    for(const g of batches)upload(g.shell)
    upload(contact)
    renderer.render(surface,camera)
  }
  // One flat-colour pass assigns each visible pixel to the brick that owns
  // it. Tiny horizontal spans let a pickup erase just that silhouette without
  // drawing its neighbours or reading back the GPU during animation.
  const ids=new T.MeshBasicMaterial()
  function indexSurface(){
    const {width:w,height:h}=canvas
    const target=new T.WebGLRenderTarget(w,h)
    const byId=[null]
    for(const cell of grid)for(const b of cell){
      const id=byId.push(b)-1
      b.path=null
      color.setRGB((id&255)/255,(id>>8)/255,0)
      b.group.shell.setColorAt(b.index,color)
      if(b.contactMatrix)contact.setColorAt(b.contact,color)
    }
    surface.overrideMaterial=ids
    renderer.setRenderTarget(target)
    drawSurface()
    const pixels=new Uint8Array(w*h*4)
    renderer.readRenderTargetPixels(target,0,0,w,h,pixels)
    renderer.setRenderTarget(null)
    target.dispose()
    surface.overrideMaterial=null
    // The colour pass has antialiasing, the ID buffer deliberately does
    // not. Include the one-pixel fringe so no coloured specks stay behind.
    const at=i=>pixels[i]|(pixels[i+1]<<8)
    const stride=w*4
    for(let y=0;y<h;y++){
      let start=0,prev=0
      for(let x=0,i=(h-1-y)*w*4;x<=w;x++,i+=4){
        const id=x===w?0:at(i)||(x&&at(i-4))||(x+1<w&&at(i+4))||at(i-stride)||at(i+stride)
        if(id===prev)continue
        if(byId[prev]){
          const b=byId[prev]
          b.path??=new Path2D()
          b.path.rect(start,y,x-start,1)
        }
        prev=id;start=x
      }
    }
    for(const cell of grid){
      for(let i=cell.length-1;i>=0;i--)if(!cell[i].path)cell.splice(i,1)
    }
  }
  function reveal(b,layer){
    ctx.save()
    ctx.clip(b.path)
    ctx.drawImage(layer,0,0)
    ctx.restore()
  }
  function pose(b){
    if(b.matrix)return
    dummy.position.copy(b.position)
    dummy.quaternion.fromArray(positions[b.order],5).normalize()
    dummy.updateMatrix()
    b.matrix=dummy.matrix.clone()
    b.rotation=dummy.quaternion.clone()
  }
  // Bake a second, much deeper cross section. Use only the foreground
  // lighting, the floor and a sparse layer of the original settled poses.
  function bakeBed(sorted){
    slab.visible=true
    for(const g of batches)g.shell.count=0
    contact.count=0
    for(const b of sorted){
      if(b.order>=Math.min(300,level*.18))continue
      pose(b)
      const mesh=b.group.shell
      mesh.setMatrixAt(mesh.count,b.matrix)
      mesh.setColorAt(mesh.count++,color.setHex(b.color).multiplyScalar(.62))
    }
    drawSurface()
    lower.drawImage(canvas,0,0)
    slab.visible=false
  }
  function uncover(id,refresh=true,selected){
    if(walking){floor.cut(id,selected);dirtyFloor=true;return}
    const patch=patches.get(id)
    if(!patch)return
    const depth=digs[id]
    // Reveal real lower bricks along the irregular outlines of lifted
    // pieces. The exposed lip casts a deeper shadow as the hole grows.
    for(const b of patch){
      still.save()
      still.clip(b.path)
      // Expose each silhouette at a different depth, with no fading
      // between unrelated pieces in the two layers.
      const deep=depth>=2.5+(b.order%13)*.25
      still.drawImage(deep?bed:inside,0,0)
      still.globalAlpha=deep ? .37 : Math.min(.54,.27+depth*.08)
      still.fillStyle='#08142b'
      still.fillRect(0,0,rest.width,rest.height)
      still.restore()
      if(refresh&&!b.lifted)reveal(b,rest)
    }
  }
  // Only inspect the uphill lip of a worked pocket. Shifting the same
  // patches that pickups use keeps the slide visible across reloads.
  function collapse(x,y,depth,lifted){
    if(depth<2.5||current.elapsed-(current.lastSlide??-10)<24)return
    const r=height*.14,donors=[]
    for(let j=row(y-r*1.5);j<=row(y-r*.45);j++){
      for(let i=col(x-r);i<=col(x+r);i++){
        for(const b of grid[j*cols+i]){
          if(b.busy||digs[b.patch]||lifted.includes(b)||b.y>y-r*.4||
            b.y<y-r*1.45||Math.abs(b.x-x)>r||b.x<0||b.x>width)continue
          donors.push(b)
        }
      }
    }
    if(donors.length<6)return
    current.lastSlide=current.elapsed
    current.slides++
    const now=performance.now()
    donors.sort((a,b)=>b.y-a.y)
    for(const b of donors.slice(0,Math.min(32,256-flying.length))){
      if(!digs[b.patch]){
        digs[b.patch]=1
        uncover(b.patch,true,b)
      }
      if(!current.motion)continue
      b.busy=true
      flying.push({b,x:b.x,y:b.y,toX:x+(random()-.5)*r*.68,toY:y+random()*r*.33,
        start:now+(y-b.y)*220/r+random()*70,slide:true,spin:random()*6-3,
        size:walking?b.pixelSize:size*height/(b.depth*shader.uniforms.frustum.value.y)})
    }
    if(current.motion)animate()
  }
  function dig(x,y,n,rig,active){
    if(!grid)return
    // The first pieces come out individually. Later grabs cut wider paths,
    // while the centre of a sustained sweep gradually reaches the floor.
    const lifted=[]
    const cuts=active?Math.min(n,2+Math.floor(rig/4)):1
    const deep=rig>=VAC&&current.mode===1
    const radius=height*(.016+.004*rig)*(deep ? .38 : 1)
    let steepest=0
    for(let i=0;i<cuts;i++){
      const a=i*2.4+(x+y)*.07
      const r=radius*Math.sqrt(i/cuts)
      const b=rig===ROLLER?nearest(x+55*(i-1),y,true):nearest(x+Math.cos(a)*r,y+Math.sin(a)*r,true)
      if(!b)continue
      const id=b.patch,depth=digs[id]||0
      steepest=Math.max(steepest,depth)
      if(depth>=8)continue
      if(!b.busy&&!depth)lifted.push(b)
      digs[id]=depth ? Math.min(8,depth+(active ? (deep?1.5:.5) : .125)) : 1
      uncover(id,true,b)
    }
    if(active)collapse(x,y,steepest,lifted)
    return lifted
  }
  const projected=new T.Vector3()
  function walkView(){
    dirtyFloor=false
    const visible=floor.paint(renderer,ctx)
    for(const cell of grid)cell.length=0
    for(const b of visible)grid[row(b.y)*cols+col(b.x)].push(b)
    paintSet(current,false,floor)
    if(nozzle.visible||flying.length)animate()
  }
  function render(){
    for(const {b} of [...flying,...refill])b.busy=b.lifted=false
    resetParticles()
    for(const g of batches)g.base.count=g.shadow.count=g.shell.count=0
    cols=Math.ceil(width/tile);rows=Math.ceil(height/tile)
    patches.clear()
    if(grid)for(const cell of grid)for(const b of cell)b.path=null
    grid=Array.from({length:cols*rows},()=>[])
    contact.count=0
    contact.instanceMatrix.clearUpdateRanges()
    if(walking){
      building.update(phase,opened)
      floor.prepare(level,current,stage,phase,opened)
      floor.resize(width,height)
      walkView()
      return
    }
    const sorted=[]
    for(const b of bricks){
      if(b.order>=level)break
      const p=projected.copy(b.position).applyMatrix4(camera.matrixWorldInverse)
      b.depth=-p.z
      p.applyMatrix4(camera.projectionMatrix)
      b.x=(p.x+1)*width/2;b.y=(1-p.y)*height/2
      if(Math.abs(p.x)<1.09&&Math.abs(p.y)<1.1)sorted.push(b)
    }
    // A screen-space depth grid separates exposed pieces from the static
    // interior. Ignore buried pieces that contribute neither colour nor shade.
    const cell=Math.max(2,height*.007)
    const stride=Math.ceil(width/cell)+40
    const depths=new Float32Array(stride*(Math.ceil(height/cell)+40)).fill(Infinity)
    sorted.sort((a,b)=>a.depth-b.depth)
    for(const b of sorted){
      const index=(Math.floor(b.y/cell)+20)*stride+Math.floor(b.x/cell)+20
      const behind=b.depth-depths[index]
      if(behind>1.45)continue
      const exposed=behind<.095 && (Math.abs(b.position.x)<6.25||b.position.z>-.48)
      for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
        const id=index+j*stride+k
        depths[id]=Math.min(depths[id],b.depth)
      }
      const g=b.group
      pose(b)
      if(exposed){
        b.contactMatrix=null
        if(b.position.y<.28){
          contactPose.position.copy(b.position)
          contactPose.position.y=.008
          contactPose.position.x+=.044
          contactPose.rotation.setFromQuaternion(b.rotation,'YXZ')
          contactPose.rotation.x=contactPose.rotation.z=0
          contactPose.updateMatrix()
          b.contactMatrix=contactPose.matrix.clone()
        }else g.shadow.setMatrixAt(g.shadow.count++,b.matrix)
        b.busy=b.lifted=false
        grid[row(b.y)*cols+col(b.x)].push(b)
        addSurface(b,b.matrix)
      }else{
        g.base.setMatrixAt(g.base.count,b.matrix)
        g.base.setColorAt(g.base.count++,color.setHex(b.color).multiplyScalar(.72))
      }
    }
    for(const g of batches){upload(g.base);upload(g.shadow)}
    building.update(phase,opened)
    fillReserves(Math.max(0,1-stage/34),camera)
    renderer.setRenderTarget(source)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(post,ortho)
    interior.drawImage(canvas,0,0)
    source.dispose()
    if(contact.instanceColor)contact.instanceColor.array.fill(1,0,contact.count*3)
    drawSurface()
    still.drawImage(inside,0,0)
    still.drawImage(canvas,0,0)
    if(level){
      indexSurface()
      for(const cell of grid)for(const b of cell){
        if(!patches.has(b.patch))patches.set(b.patch,[])
        patches.get(b.patch).push(b)
      }
      if(contact.instanceColor)contact.instanceColor.array.fill(1,0,contact.count*3)
      bakeBed(sorted)
      for(const id of patches.keys())if(digs[id])uncover(id,false)
    }
    ctx.drawImage(rest,0,0)
    renderer.clear()
    if(current)paintSet(current,true)
  }
  function resize(force=false){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h||(!force&&width===w&&height===h))return
    width=w;height=h
    const ratio=Math.min(Math.max(1,devicePixelRatio),2,Math.sqrt((walking?490000:1100000)/(width*height)))
    renderer.setSize(width*ratio,height*ratio,false)
    for(const layer of [backdrop,inside,rest,bed]){
      layer.width=canvas.width;layer.height=canvas.height
    }
    source.setSize(canvas.width,canvas.height)
    const aspect=width/height
    camera.aspect=aspect
    const portrait=T.MathUtils.clamp((1.25-aspect)/.82,0,1)
    camera.position.set(0,14.7+portrait*.85,21+portrait*1.4)
    camera.fov=41+portrait*4
    camera.lookAt(0,4.72,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
    const f=2*Math.tan(camera.fov*Math.PI/360)
    shader.uniforms.frustum.value.set(f*aspect,f)
    render()
  }
  // Only exposed pieces and active streams move during play.
  const sun=new T.DirectionalLight(0xfff3dd,2.23)
  sun.position.set(-6,12,8)
  const sky=new T.HemisphereLight(0xffffff,0xb7ccff,1.65)
  front.add(sun,sky)
  surface.add(sun.clone(),sky.clone())
  const parts=[]
  function part(w,h,d,y,z,color){
    const geometry=new RoundedBoxGeometry(w,h,d,1,.06).translate(0,y,z)
    const tint=new T.Color(color),count=geometry.attributes.position.count
    const colors=new Float32Array(3*count)
    for(let i=0;i<count;i++)tint.toArray(colors,3*i)
    geometry.setAttribute('color',new T.BufferAttribute(colors,3))
    parts.push(geometry)
  }
  part(1.62,.57,.68,0,0,0x192b45)
  part(1.41,.38,.06,0,.34,0x31dfff)
  part(1.7,.21,.76,.28,0,0xffbc0c)
  part(.83,.62,.89,.52,-.24,0x1174ff)
  part(.56,1.05,.56,1.12,-.24,0x223655)
  for(let i=0;i<4;i++)part(.65,.09,.65,.85+i*.24,-.24,0x6086ac)
  const head=new T.Mesh(mergeGeometries(parts),new T.MeshPhongMaterial({vertexColors:true}))
  const {body,drum}=brickRoller()
  const nozzle=new T.Group()
  nozzle.add(head,body)
  nozzle.visible=false;front.add(nozzle)
  const refill=[]
  const fall=new T.Object3D()
  // Camera-facing airflow between the resting surface and lifted particles.
  const flow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{time:{value:0},power:{value:0}},
    vertexShader:`varying vec2 pos;void main(){
      pos=(uv-.5)*2.;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 pos;uniform float time,power;
      void main(){
        float r=length(pos);
        float angle=atan(pos.y,pos.x);
        float fade=1.-smoothstep(.1,1.,r);
        float streak=pow(max(0.,cos(angle*11.+r*6.+time*4.)),18.);
        float gust=pow(max(0.,cos(r*21.+time*19.+sin(angle*3.))),3.);
        float light=streak*gust*smoothstep(.12,.33,r);
        gl_FragColor=vec4(mix(vec3(.01,.055,.14),vec3(.48,.92,1.),light),
          fade*(.75+light*.23)*power);
      }`
  }))
  flow.visible=false
  front.add(flow)
  const intake=new T.Vector2(),aim=new T.Vector2()
  let lastPull=-Infinity,frameId=0,pausedAt=null,lastFrame=0,wakeTimer
  let frameCost=17,deadline=0
  function animate(){
    clearTimeout(wakeTimer)
    if(!frameId&&pausedAt===null)frameId=requestAnimationFrame(frame)
  }
  function moveTool(x,y,rig){
    aim.set(x,y)
    if(!nozzle.visible)intake.copy(aim)
    nozzle.visible=true
    nozzle.userData.rig=rig
    animate()
  }
  function resetParticles(){
    cancelAnimationFrame(frameId)
    clearTimeout(wakeTimer)
    frameId=0
    refill.length=flying.length=0
    nozzle.visible=flow.visible=false
    for(const g of batches)g.stream.visible=false
  }
  function lift(b,start,rig){
    b.lifted=true
    // Loose neighbours roll back into the rim. Excavated pieces stay gone.
    if(!walking&&!digs[b.patch])reveal(b,inside)
    refill.push({b,start:start+490+random()*440+rig*18,drift:(random()-.5)*.65,spin:random()-.5})
  }
  function settle(now){
    for(const g of batches)g.shell.count=0
    contact.count=0
    let rolling=false
    for(let i=refill.length-1;i>=0;i--){
      const {b,start,drift,spin}=refill[i]
      if(now<start)continue
      if(walking){b.busy=b.lifted=false;refill.splice(i,1);continue}
      if(digs[b.patch]||now>=start+380){
        b.busy=b.lifted=false
        reveal(b,rest)
        refill.splice(i,1)
        continue
      }
      rolling=true
      const t=(now-start)/380,u=1-t*t
      fall.position.copy(b.position)
      fall.position.x+=drift*u
      fall.position.z-=.54*u
      fall.position.y+=.32*u+Math.abs(Math.sin(t*4.5*Math.PI))*.08*(1-t)
      fall.quaternion.copy(b.rotation)
      fall.rotateX(-u*2);fall.rotateY(spin*u*2)
      fall.scale.setScalar(size*Math.min(1,t*4))
      fall.updateMatrix()
      addSurface(b,fall.matrix)
    }
    if(rolling)drawSurface()
  }
  function place(mesh,x,y,size,z=.82){
    mesh.position.set(2*x/width-1,1-2*y/height,z).unproject(camera)
    const depth=camera.near*camera.far/(camera.far-(z+1)*.5*(camera.far-camera.near))
    mesh.scale.setScalar(size*shader.uniforms.frustum.value.y*depth/height)
  }
  const particle=new T.Object3D()
  function frame(now){
    frameId=0
    // Avoid extra GPU passes on 90/120 Hz screens. Sample only continuous
    // motion, excluding the pauses between grabs and cache rebuilds.
    if(now<deadline-1){animate();return}
    deadline=Math.max(now,deadline)+1000/60
    const dt=now-lastFrame
    lastFrame=now
    if(dt>0&&dt<120)frameCost+=.08*(dt-frameCost)
    for(const g of batches)g.stream.count=0
    if(nozzle.visible){
      intake.lerp(aim,1-Math.pow(.62,dt/16.67))
      const rolling=nozzle.userData.rig===ROLLER
      body.visible=rolling
      head.visible=!rolling
      if(rolling){
        place(nozzle,intake.x,intake.y,37)
        nozzle.quaternion.copy(camera.quaternion)
        nozzle.rotateY(-.24);nozzle.rotateX(-.28)
        drum.rotation.x=now*.013
      }else{
        place(nozzle,intake.x,intake.y,29+(nozzle.userData.rig-VAC)*1.8)
        nozzle.rotation.set(-.25,-.28,-.54)
        head.scale.x=[1.16,.62,1][current.mode]
        head.material.color.setHex([0xffffff,0xffad83,0x72ffff][current.mode])
      }
      flow.visible=!rolling&&now-lastPull<650
      if(flow.visible){
        place(flow,intake.x,intake.y,(150+nozzle.userData.rig*14)*(current.mode===1 ? .55 : 1),.89)
        flow.quaternion.copy(camera.quaternion)
        flow.material.uniforms.time.value=now*.001
        flow.material.uniforms.power.value=1-T.MathUtils.smoothstep(now-lastPull,290,650)
      }
    }
    for(let i=flying.length-1;i>=0;i--){
      const {b,x,y,toX,toY,start,vac,spin,arc,size,rig}=flying[i]
      if(now<start)continue
      if(flying[i].slide){
        const t=(now-start)/550
        if(t>=1){b.busy=false;flying.splice(i,1);continue}
        const bounce=Math.abs(Math.sin(t*9.425))*(1-t)*18
        place(particle,x+(toX-x)*t,y+(toY-y)*t*t-bounce,size*Math.min(1,(1-t)*6))
        particle.quaternion.copy(b.rotation);particle.rotateX(-5*t);particle.rotateZ(spin*t)
        particle.updateMatrix()
        const stream=b.group.stream
        stream.setMatrixAt(stream.count,particle.matrix)
        stream.setColorAt(stream.count++,color.setHex(b.color))
        continue
      }
      if(!b.lifted)lift(b,now,rig)
      const t=(now-start)/(vac?335:480)
      if(t>=1){flying.splice(i,1);continue}
      const mesh=particle
      const u=vac?t*t:t*t*(3-2*t)
      const bend=Math.sin(t*Math.PI)
      const endX=vac?intake.x:toX,endY=vac?intake.y:toY
      const curl=vac&&rig!==ROLLER?bend*.22:0
      place(mesh,x+(endX-x)*u+bend*arc-(endY-y)*curl,
        y+(endY-y)*u-bend*(vac?12:79+arc*.4)+(endX-x)*curl,
        size*(1-u*.88+bend*.25))
      mesh.quaternion.copy(b.rotation);mesh.rotateY(spin*t*1.6);mesh.rotateX(t*1.27)
      mesh.updateMatrix()
      const stream=b.group.stream
      stream.setMatrixAt(stream.count,mesh.matrix)
      stream.setColorAt(stream.count++,color.setHex(b.color))
    }
    for(const g of batches)upload(g.stream)
    renderer.autoClear=false
    renderer.clear()
    settle(now)
    if(flying.length||nozzle.visible)renderer.render(front,camera)
    renderer.autoClear=true
    if(flying.length||flow.visible||(nozzle.visible&&intake.distanceToSquared(aim)>.25))animate()
    else if(refill.length){
      let next=Infinity
      for(const p of refill)next=Math.min(next,p.start)
      if(next-now<17)animate()
      else wakeTimer=setTimeout(animate,next-now-12)
    }
  }
  function nearest(x,y,cut=false){
    if(!grid)return
    let nearest,dist=Infinity
    const cx=col(x),cy=row(y)
    // Expand one ring at a time until no unvisited cell can beat the hit.
    for(let k=0;k<Math.max(cols,rows);k++){
      for(let r=Math.max(0,cy-k);r<=Math.min(rows-1,cy+k);r++){
        for(let c=Math.max(0,cx-k);c<=Math.min(cols-1,cx+k);c++){
          if(Math.max(Math.abs(c-cx),Math.abs(r-cy))!==k)continue
          for(const b of grid[r*cols+c]){
            if((b.busy&&!cut)||b.x<0||b.x>=width||b.y<0||b.y>=height)continue
            const depth=digs[b.patch]||0
            // Keep opening the rim as the middle empties.
            const penalty=cut ? (depth>=8 ? .135 : Math.sqrt(depth)*.038) : Math.min(.145,depth*.023)
            const d=(x-b.x)**2+(y-b.y)**2+(height*penalty)**2
            if(d<dist){nearest=b;dist=d}
          }
        }
      }
      if(dist<=(k*tile)**2)break
    }
    return nearest
  }
  const paintSet=treasure(canvas,renderer,brick(1,1),(ctx,x,y,size,covered)=>{
    if(!grid)return
    const radius=size*.68
    const scale=ctx.canvas.width/size
    ctx.save()
    ctx.setTransform(scale*width/canvas.width,0,0,scale*height/canvas.height,
      (.5*size-x)*scale,(.5*size-y)*scale)
    for(let r=row(y-radius);r<=row(y+radius);r++){
      for(let c=col(x-radius);c<=col(x+radius);c++){
        for(const b of grid[r*cols+c]){
          if(covered((b.x-x)/size,(b.y-y)/size))ctx.fill(b.path)
        }
      }
    }
    ctx.restore()
  })
  let current
  new ResizeObserver(()=>resize()).observe(canvas)
  canvas.addEventListener('webglcontextrestored',()=>resize(true))
  return {
    dig,
    nearest,
    get walking(){return walking},
    switchView(on){
      if(on===walking)return
      if(on)floor??=walkingFloor({bricks,batches,pose,parts:fixtures,palette,reference,size,plastic:surfaceMat})
      walking=on
      resize(true)
    },
    step(forward,right,turn,tilt){
      const step=floor.move(forward,right,turn,tilt,current.motion)
      walkView()
      return step
    },
    focus(item){
      floor.face(item)
      walkView()
      return floor.at
    },
    target(item){return floor.target(item)},
    sparkles(spots){return floor.sparkles(spots)},
    get location(){return floor?.at},
    pointTo(place){floor.pointTo(place);walkView()},
    update(progress,history,state){
      current=state
      // Preserve the sense of an immense reserve while the foreground thins.
      // The first broad shift comes at about 230 pieces sold, then the
      // intervals grow with the player’s tools.
      const cleared=.4*Math.log1p(progress*2e8)/Math.log1p(2e8)+.6*progress
      const step=Math.floor(cleared*40)
      const next=progress>=1?0:Math.round(positions.length*(1-step/40))
      if(level!==next||digs!==history||phase!==chapter(state)||opened!==state.bayOpen){
        phase=chapter(state)
        opened=state.bayOpen
        // As a new layer is exposed some loose pieces settle into old
        // depressions. Concentrated digging leaves the deepest cuts.
        if(digs===history&&step>stage){
          for(const id in digs){
            const d=digs[id]*.65**(step-stage)
            if(d<.5)delete digs[id]
            else digs[id]=Math.round(d*8)/8
          }
        }
        digs=history
        stage=step;level=next
        if(width>1)render()
        return true
      }
      if(walking&&dirtyFloor){walkView();return true}
      if(width>1)paintSet(current,false,walking?floor:null)
    },
    moveTool,
    samples(count){
      // Full throughput is calculated separately. Thin just the visual
      // stream on slower devices, keeping the first few grabs one-to-one.
      return Math.min(count,Math.max(10,Math.round(count*clamp(23/frameCost,.45,1))))
    },
    fly(b,x,y,toX,toY,vac,offset,rig){
      if(!b||flying.length>=256)return
      if(vac){lastPull=performance.now();moveTool(toX,toY,rig)}
      b.busy=true
      flying.push({b,rig,x,y,toX,toY,start:performance.now()+offset*(vac?144:116),arc:(offset-.45)*(vac?35:106),size:walking?b.pixelSize:size*height/(b.depth*shader.uniforms.frustum.value.y),vac,spin:Math.random()>.5?1:-1})
      animate()
    },
    pause(paused){
      if(paused&&pausedAt===null){
        pausedAt=performance.now()
        clearTimeout(wakeTimer)
        cancelAnimationFrame(frameId)
        frameId=0
      }else if(!paused&&pausedAt!==null){
        const gap=performance.now()-pausedAt
        pausedAt=null
        for(const p of [...flying,...refill])p.start+=gap
        lastPull+=gap
        lastFrame+=gap
        if(flying.length||refill.length||nozzle.visible)animate()
      }
    },
    hideTool(){
      if(nozzle.visible||refill.length||flying.length){
        for(const {b} of [...flying,...refill])b.busy=b.lifted=false
        resetParticles()
        if(!walking)ctx.drawImage(rest,0,0)
        renderer.clear()
      }
    }
  }
}
function fallback(canvas){
  canvas.classList.add('fallback')
  // With a static warehouse photo, use the same saved coordinates to
  // shade the worked area. Redraw only on a pickup or a viewport change.
  const ctx=canvas.getContext('2d')
  let digs
  function draw(){
    if(!ctx||!digs)return
    const w=canvas.width=canvas.clientWidth,h=canvas.height=canvas.clientHeight
    const unit=Math.max(h,w*.6)/58
    for(const key in digs){
      const x=w/2+(key%128-57.5)*unit
      const y=h/2+(28.5-Math.floor(key/128))*unit
      const r=unit*(1.5+Math.sqrt(digs[key])*.75)
      const shade=ctx.createRadialGradient(x,y,0,x,y,r)
      shade.addColorStop(0,'#07132877')
      shade.addColorStop(1,'#07132800')
      ctx.fillStyle=shade
      ctx.fillRect(x-r,y-r,2*r,2*r)
    }
  }
  const paintSet=treasure(canvas)
  let state
  new ResizeObserver(()=>{draw();if(state)paintSet(state)}).observe(canvas)
  return {
    update(progress,history,next){
      state=next
      paintSet(state)
      canvas.style.opacity=progress===1?0:1
      if(history!==digs){digs=history;draw();return true}
    },
    dig(x,y){
      const w=canvas.clientWidth,h=canvas.clientHeight
      const scale=Math.max(h,w*.6,1)
      const key=patchKey((x*2-w)/scale,(h-y*2)/scale)
      const depth=digs[key]||0
      if(depth>=8)return
      digs[key]=depth+1
      draw()
    },
    nearest:()=>({color:palette[Math.floor(Math.random()*palette.length)]})
  }
}
