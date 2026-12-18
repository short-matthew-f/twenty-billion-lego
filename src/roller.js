import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The shell and axle each use one draw, even while the paddles turn.
export function brickRoller(){
  const parts=[]
  const rubber=0x142439,orange=0xff5720,steel=0x98b5d8
  function add(shape,x,y,z,tint){
    shape.translate(x,y,z)
    const color=new T.Color(tint)
    const a=new Float32Array(shape.attributes.position.count*3)
    for(let i=0;i<a.length;i+=3)color.toArray(a,i)
    shape.setAttribute('color',new T.BufferAttribute(a,3))
    parts.push(shape)
  }
  function box(x,y,z,w,h,d,c){add(new T.BoxGeometry(w,h,d),x,y,z,c)}
  function wheel(x,r,w,c){add(new T.CylinderGeometry(r,r,w,16).rotateZ(Math.PI/2),x,0,0,c)}
  function join(){
    const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshPhongMaterial({vertexColors:true}))
    parts.length=0
    return mesh
  }
  box(0,.42,-.25,2.45,1,.5,orange)
  box(0,.5,.01,2.17,.62,.05,rubber)
  box(0,.94,0,2.45,.16,.69,0xffbc16)
  for(const k of [-1,1]){
    box(k*1.15,.41,.05,.16,1.08,.54,orange)
    box(k*.83,1.6,-.1,.11,1.4,.12,steel)
    wheel(k*1.36,.48,.3,rubber)
    wheel(k*1.53,.27,.08,0x38c7ff)
  }
  box(0,2.27,-.1,1.91,.23,.26,rubber)
  const body=join()
  wheel(0,.245,2.15,0x0e79df)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    add(new T.BoxGeometry(2.12,.18,.1).translate(0,.31,0).rotateX(a),0,0,0,i%2?0xffce10:0x38eafa)
  }
  const drum=join()
  drum.position.z=.34
  body.add(drum)
  return {body,drum}
}
