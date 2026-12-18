import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {reserves} from './depth.js'
import {room} from './room.js'
import positions from './pile.json'

const palette=[0xff3025,0xff2317,0x0785ff,0x1260ee,0xffcb02,0xffda09,0x05bf58,0x00aa47,0xff7410,0xf9f4e6,0xf7fbff,0x922ce4,0x08c8cb,0xff3548,0x20314a]
const shapes={}
function brick(l,w){
  const key=l+','+w
  if(!shapes[key]){
    const body=mergeVertices(new RoundedBoxGeometry(.38*l-.012,.419,.38*w-.012,1,.022).translate(0,-.034,0))
    const parts=[body]
    const stud=new T.LatheGeometry([[.114,0],[.114,.084],[.107,.095],[0,.095]].map(([x,y])=>new T.Vector2(x,y)),16)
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
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false})
  if(!gl)return fallback(canvas)
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true})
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
  let seed=78
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const loose=[]
  for(let i=0;i<150;i++){
    const x=(random()-.5)*16,z=2.7+random()*4.35
    if([...positions,...loose].some(p=>p[3]<.9&&Math.hypot(x-p[2],z-p[4])<1.46))continue
    const a=random()*Math.PI
    loose.push([random()<.5?4:2,2,x,.245,z,0,Math.sin(a),0,Math.cos(a)])
  }
  for(const [i,[l,w,x,y,z,a,b,c,d]] of [...positions,...loose].entries()){
    const key=l+','+w
    if(!groups[key]){
      const mesh=new T.InstancedMesh(brick(l,w),mat,positions.length+loose.length)
      mesh.castShadow=mesh.receiveShadow=true
      mesh.frustumCulled=false
      scene.add(mesh);groups[key]=mesh
    }
    const obj=new T.Object3D()
    obj.position.set(x,y,z);obj.quaternion.set(a,b,c,d).normalize();obj.updateMatrix()
    const order=i<positions.length?i:Math.floor(random()*positions.length)
    bricks.push({mesh:groups[key],obj,order,color:palette[Math.floor(random()*palette.length)]})
  }
  let visible=[],level=-1,width=1,height=1
  function render(){
    for(const mesh of Object.values(groups))mesh.count=0
    visible=[]
    for(const b of bricks){
      if(b.order>=level)continue
      const {mesh,obj}=b,i=mesh.count++
      mesh.setMatrixAt(i,obj.matrix)
      mesh.setColorAt(i,new T.Color(b.color))
      const p=obj.position.clone().project(camera)
      b.x=(p.x+1)*width/2;b.y=(1-p.y)*height/2
      if(p.x>-.99&&p.x<.99&&p.y>-.99&&p.y<.99)visible.push(b)
    }
    for(const mesh of Object.values(groups)){
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
    renderer.setRenderTarget(source)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(post,ortho)
    ctx.drawImage(canvas,0,0)
    renderer.clear()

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
  // Render only moving pieces while the much denser playfield stays cached.
  const front=new T.Scene(),flying=[],pool=[]
  const sun=new T.DirectionalLight(0xfff3dd,2.5)
  sun.position.set(-6,12,8)
  front.add(sun,new T.HemisphereLight(0xffffff,0xb7ccff,1.96))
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
  let animating=false
  function place(mesh,x,y,size){
    mesh.position.set(2*x/width-1,1-2*y/height,.82).unproject(camera)
    mesh.scale.setScalar(size*shader.uniforms.frustum.value.y*mesh.position.distanceTo(camera.position)/height)
  }
  function frame(now){
    for(let i=flying.length-1;i>=0;i--){
      const {mesh,x,y,toX,toY,start,vac,spin,arc,size}=flying[i]
      mesh.visible=now>=start
      if(!mesh.visible)continue
      const t=Math.max(0,(now-start)/(vac?275:480))
      if(t>=1){front.remove(mesh);pool.push(mesh);flying.splice(i,1);continue}
      const u=vac?t*t:t*t*(3-2*t)
      const bend=Math.sin(t*Math.PI)
      place(mesh,x+(toX-x)*u+bend*arc,y+(toY-y)*u-bend*(vac?21:79+arc*.4),size*(1-u*.88))
      mesh.quaternion.copy(flying[i].initial);mesh.rotateY(spin*t*1.6);mesh.rotateX(t*1.27)
    }
    renderer.render(front,camera)
    animating=flying.length>0
    if(animating)requestAnimationFrame(frame)
  }
  new ResizeObserver(resize).observe(canvas)
  canvas.addEventListener('webglcontextrestored',resize)
  return {
    update(progress){
      // Preserve the sense of an immense reserve while the foreground thins.
      const cleared=.4*Math.log1p(progress*1000000)/Math.log1p(1000000)+.6*progress
      const step=Math.floor(cleared*40)
      const next=progress>=1?0:Math.max(18,Math.round(positions.length*(1-step/40)))
      if(level!==next){level=next;fillReserves(Math.max(0,1-step/34));if(width>1)render();return true}
    },
    fly(b,x,y,toX,toY,vac,offset,rig){
      if(!b)return
      if(vac){
        nozzle.visible=true
        place(nozzle,toX,toY,34+(rig-5)*1.8)
        nozzle.rotation.set(-.25,-.28,-.54)
      }
      const mesh=pool.pop()||new T.Mesh(b.mesh.geometry,new T.MeshPhongMaterial({shininess:30}))
      mesh.geometry=b.mesh.geometry
      mesh.material.color.setHex(b.color)
      mesh.quaternion.copy(b.obj.quaternion)
      front.add(mesh)
      flying.push({mesh,initial:mesh.quaternion.clone(),x,y,toX,toY,start:performance.now()+offset*(vac?84:116),arc:(offset-.45)*(vac?35:106),size:Math.max(19,39-rig*1.75),vac,spin:Math.random()>.5?1:-1})
      if(!animating){animating=true;requestAnimationFrame(frame)}
    },
    hideTool(){
      if(nozzle.visible){nozzle.visible=false;renderer.render(front,camera)}
    },
    nearest(x,y,exclude){
      let nearest,dist=Infinity
      for(const b of visible){
        if(exclude?.has(b))continue
        const d=(x-b.x)**2+(y-b.y)**2+(9-b.obj.position.z)*60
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
