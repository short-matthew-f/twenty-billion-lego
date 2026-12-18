import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {reserves} from './depth.js'
import {room} from './room.js'
import pile from './pile.json'
const {size,poses:positions}=pile

const palette=[0xff3025,0xff2317,0x0785ff,0x1260ee,0xffcb02,0xffda09,0x05bf58,0x00aa47,0xff7410,0xf9f4e6,0xf7fbff,0x922ce4,0x08c8cb,0xff3548,0x20314a]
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
        for(int i=0;i<36;i++){
          float r=(float(i)+.5)/36.;
          vec3 dp=positionAt(v+dir*(.018+r*r*1.24)/(-p.z*frustum))-p;
          occ+=max(0.,dot(n,dp)*inversesqrt(.00001+dot(dp,dp))-.075)/(1.+1.65*dot(dp,dp));
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        }
        vec3 col=texture2D(colorMap,v).rgb;
        col*=max(.155,1.-occ*.076);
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
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,1,105)
  scene.background=new T.Color('#344665')
  room(scene)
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
  const front=new T.Scene(),flying=[],pool=[]
  const layer=new T.Group()
  front.add(layer)
  const color=new T.Color(),hidden=new T.Matrix4().makeScale(0,0,0)
  const surfaceMat=mat.clone()
  surfaceMat.onBeforeCompile=mat.onBeforeCompile
  // Draw the surface into the shadow map but leave its colour out of the cache.
  const shadeOnly=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
  // Loose floor pieces need moving contact shadows. A baked one would stay
  // behind on the empty floor after the vacuum lifted its brick.
  const contact=new T.InstancedMesh(new T.PlaneGeometry(.56,.29).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
    color:0x071122,transparent:true,opacity:.28,depthWrite:false}),positions.length)
  contact.frustumCulled=false
  front.add(contact)
  const contactPose=new T.Object3D()
  function setContact(b,lifted){
    if(b.contact<0)return
    contact.setMatrixAt(b.contact,lifted?hidden:b.contactMatrix)
    contact.instanceMatrix.addUpdateRange(b.contact*16,16)
    contact.instanceMatrix.needsUpdate=true
  }
  let seed=78
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const dummy=new T.Object3D()
  for(const [order,[l,w,x,y,z,a,b,c,d]] of positions.entries()){
    const key=l+','+w
    const group=groups[key]??={geometry:brick(l,w),count:0}
    group.count++
    dummy.position.set(x/1000,y/1000,z/1000)
    dummy.quaternion.set(a,b,c,d).normalize()
    dummy.scale.setScalar(size)
    dummy.updateMatrix()
    bricks.push({group,position:dummy.position.clone(),rotation:dummy.quaternion.clone(),
      matrix:dummy.matrix.clone(),order,color:palette[Math.floor(random()*palette.length)]})
  }
  const batches=Object.values(groups)
  for(const g of batches){
    const batch=material=>{
      const mesh=new T.InstancedMesh(g.geometry,material,g.count)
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
    layer.add(g.shell)
  }
  let visible=[],level=-1,width=1,height=1
  const projected=new T.Vector3()
  function render(){
    resetParticles()
    for(const g of batches)g.base.count=g.shadow.count=g.shell.count=0
    visible=[]
    contact.count=0
    contact.instanceMatrix.clearUpdateRanges()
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
      const mesh=exposed?g.shell:g.base
      b.index=mesh.count++
      mesh.setMatrixAt(b.index,b.matrix)
      mesh.setColorAt(b.index,color.setHex(b.color).multiplyScalar(exposed?.83:.72))
      if(exposed){
        b.contact=-1
        if(b.position.y<.28){
          b.contact=contact.count++
          contactPose.position.copy(b.position)
          contactPose.position.y=.008
          contactPose.position.x+=.044
          contactPose.rotation.setFromQuaternion(b.rotation,'YXZ')
          contactPose.rotation.x=contactPose.rotation.z=0
          contactPose.updateMatrix()
          b.contactMatrix=contactPose.matrix.clone()
          contact.setMatrixAt(b.contact,b.contactMatrix)
        }else g.shadow.setMatrixAt(g.shadow.count++,b.matrix)
        b.busy=false
        if(b.x>0&&b.x<width&&b.y>0&&b.y<height)visible.push(b)
      }
    }
    contact.instanceMatrix.needsUpdate=true
    for(const g of batches)for(const mesh of [g.base,g.shadow,g.shell]){
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
    renderer.setRenderTarget(source)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(post,ortho)
    ctx.drawImage(canvas,0,0)
    renderer.render(front,camera)
  }
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight
    const ratio=Math.min(Math.max(1.28,devicePixelRatio),2.5,Math.sqrt(3200000/(width*height)))
    renderer.setSize(width*ratio,height*ratio,false)
    backdrop.width=canvas.width;backdrop.height=canvas.height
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
  front.add(sun,new T.HemisphereLight(0xffffff,0xb7ccff,1.65))
  const nozzle=new T.Group()
  function part(w,h,d,y,z,color){
    const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,1,.06),new T.MeshPhongMaterial({color}))
    mesh.position.set(0,y,z);nozzle.add(mesh)
  }
  part(1.62,.57,.68,0,0,0x192b45)
  part(1.41,.38,.06,0,.34,0x31dfff)
  part(1.7,.21,.76,.28,0,0xffbc0c)
  part(.83,.62,.89,.52,-.24,0x1174ff)
  part(.56,1.05,.56,1.12,-.24,0x223655)
  for(let i=0;i<4;i++)part(.65,.09,.65,.85+i*.24,-.24,0x6086ac)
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
  let lastPull=-Infinity
  function moveTool(x,y,rig){
    aim.set(x,y)
    if(!nozzle.visible)intake.copy(aim)
    nozzle.visible=true
    nozzle.userData.rig=rig
    if(!animating){animating=true;requestAnimationFrame(frame)}
  }
  let animating=false
  function resetParticles(){
    refill.length=0
    for(const {mesh} of flying){front.remove(mesh);pool.push(mesh)}
    flying.length=0
    nozzle.visible=flow.visible=false
  }
  function lift(b,start,rig){
    b.busy=true
    const mesh=b.group.shell
    mesh.setMatrixAt(b.index,hidden)
    setContact(b,true)
    mesh.instanceMatrix.addUpdateRange(b.index*16,16)
    mesh.instanceMatrix.needsUpdate=true
    // Leave a short-lived hollow. Loose pieces roll down from the uphill side.
    refill.push({b,start:start+490+random()*440+rig*18,drift:(random()-.5)*.65,spin:random()-.5})
  }
  function settle(now){
    for(let i=refill.length-1;i>=0;i--){
      const {b,start,drift,spin}=refill[i]
      if(now<start)continue
      const mesh=b.group.shell
      const t=Math.min(1,(now-start)/380)
      if(t===1){
        b.busy=false
        setContact(b,false)
        mesh.setMatrixAt(b.index,b.matrix)
        refill.splice(i,1)
      }else{
        const u=1-t*t
        fall.position.copy(b.position)
        fall.position.x+=drift*u
        fall.position.z-=.54*u
        fall.position.y+=.32*u+Math.abs(Math.sin(t*4.5*Math.PI))*.08*(1-t)
        fall.quaternion.copy(b.rotation)
        fall.rotateX(-u*2);fall.rotateY(spin*u*2)
        fall.scale.setScalar(size*Math.min(1,t*4))
        fall.updateMatrix()
        mesh.setMatrixAt(b.index,fall.matrix)
      }
      mesh.instanceMatrix.addUpdateRange(b.index*16,16)
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  function place(mesh,x,y,size,z=.82){
    mesh.position.set(2*x/width-1,1-2*y/height,z).unproject(camera)
    const depth=camera.near*camera.far/(camera.far-(z+1)*.5*(camera.far-camera.near))
    mesh.scale.setScalar(size*shader.uniforms.frustum.value.y*depth/height)
  }
  function frame(now){
    settle(now)
    if(nozzle.visible){
      intake.lerp(aim,.38)
      place(nozzle,intake.x,intake.y,29+(nozzle.userData.rig-5)*1.8)
      nozzle.rotation.set(-.25,-.28,-.54)
      flow.visible=now-lastPull<650
      if(flow.visible){
        place(flow,intake.x,intake.y,150+nozzle.userData.rig*14,.89)
        flow.quaternion.copy(camera.quaternion)
        flow.material.uniforms.time.value=now*.001
        flow.material.uniforms.power.value=1-T.MathUtils.smoothstep(now-lastPull,290,650)
      }
    }
    for(let i=flying.length-1;i>=0;i--){
      const {mesh,x,y,toX,toY,start,vac,spin,arc,size,source,rig}=flying[i]
      mesh.visible=now>=start
      if(!mesh.visible)continue
      if(source){lift(source,now,rig);flying[i].source=null}
      const t=Math.max(0,(now-start)/(vac?335:480))
      if(t>=1){front.remove(mesh);pool.push(mesh);flying.splice(i,1);continue}
      const u=vac?t*t:t*t*(3-2*t)
      const bend=Math.sin(t*Math.PI)
      const endX=vac?intake.x:toX,endY=vac?intake.y:toY
      const curl=vac?bend*.22:0
      place(mesh,x+(endX-x)*u+bend*arc-(endY-y)*curl,
        y+(endY-y)*u-bend*(vac?12:79+arc*.4)+(endX-x)*curl,
        size*(1-u*.88+bend*.25))
      mesh.quaternion.copy(flying[i].initial);mesh.rotateY(spin*t*1.6);mesh.rotateX(t*1.27)
    }
    renderer.render(front,camera)
    animating=flying.length>0||refill.length>0||(nozzle.visible&&intake.distanceToSquared(aim)>.25)
    if(animating)requestAnimationFrame(frame)
  }
  new ResizeObserver(resize).observe(canvas)
  canvas.addEventListener('webglcontextrestored',resize)
  return {
    update(progress){
      // Preserve the sense of an immense reserve while the foreground thins.
      const cleared=.4*Math.log1p(progress*1000000)/Math.log1p(1000000)+.6*progress
      const step=Math.floor(cleared*40)
      const next=progress>=1?0:Math.round(positions.length*(1-step/40))
      if(level!==next){level=next;fillReserves(Math.max(0,1-step/34));if(width>1)render();return true}
    },
    moveTool,
    fly(b,x,y,toX,toY,vac,offset,rig){
      if(!b)return
      if(vac){lastPull=performance.now();moveTool(toX,toY,rig)}
      const mesh=pool.pop()||new T.Mesh(b.group.geometry,new T.MeshPhongMaterial({shininess:30,emissive:0x1b1b1b}))
      mesh.geometry=b.group.geometry
      mesh.material.color.setHex(b.color)
      mesh.quaternion.copy(b.rotation)
      front.add(mesh)
      b.busy=true
      flying.push({mesh,source:b,rig,initial:mesh.quaternion.clone(),x,y,toX,toY,start:performance.now()+offset*(vac?144:116),arc:(offset-.45)*(vac?35:106),size:size*height/(b.depth*shader.uniforms.frustum.value.y),vac,spin:Math.random()>.5?1:-1})
      if(!animating){animating=true;requestAnimationFrame(frame)}
    },
    hideTool(){
      if(nozzle.visible){nozzle.visible=flow.visible=false;renderer.render(front,camera)}
    },
    nearest(x,y,exclude){
      let nearest,dist=Infinity
      for(const b of visible){
        if(b.busy||exclude?.has(b))continue
        const d=(x-b.x)**2+(y-b.y)**2
        if(d<dist){nearest=b;dist=d}
      }
      return nearest
    }
  }
}
function fallback(canvas){
  canvas.classList.add('fallback')
  return {update:p=>canvas.style.opacity=p===1?0:1,nearest:()=>({color:palette[Math.floor(Math.random()*palette.length)]})}
}
