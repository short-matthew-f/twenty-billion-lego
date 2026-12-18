import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// A single draw call covers the distant heaps. Only model the visible shell.
// Rows are ordered so that clearing the unit uncovers the far floor first.
export function reserves(scene,palette){
  const body=new T.BoxGeometry(1.12,.42,.73)
  const stud=new T.CylinderGeometry(.11,.11,.1,6,1,true)
  const parts=[body]
  for(const x of [-.38,0,.38])for(const z of [-.19,.19])parts.push(stud.clone().translate(x,.25,z))
  const near=mergeGeometries(parts)
  const material=new T.MeshLambertMaterial()
  const dummy=new T.Object3D(),tint=new T.Color()
  let seed=183
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  const heaps=[]
  for(let row=0;row<7;row++){
    const points=[]
    const depth=7.8+row*6.5
    const step=row===0?.237:.226
    for(let z=depth;z<depth+6.5;z+=step){
      const span=z<10?8:Math.min(19,z*.54+4.1)
      for(let x=-span;x<span;x+=step){
        const ripple=Math.sin(x*.64+row*3.3)*.66+Math.sin(x*.94+row*2.8)*.44
        const ridge=1-Math.abs(z-depth-4)/4
        const h=3.3+Math.min(2,row*.65)+ripple+ridge*2.25+Math.sin(x*.31+z*.39)*.57
        const y=Math.min(h,(z-6.4)*1.15+.85)
        points.push([x+rand()*.19,y+rand()*.42,-z-rand()*.16])
      }
    }
    const mesh=new T.InstancedMesh(row<2?near:body,material,points.length)
    for(let i=0;i<points.length;i++){
      dummy.position.set(...points[i])
      dummy.rotation.set(rand()*2-1,rand()*6,rand()*2-1)
      const scale=(row?.35:.39)*(.8+rand()*.43)
      dummy.scale.set(scale*(.72+rand()*.45),scale,scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(i,dummy.matrix)
      mesh.setColorAt(i,tint.setHex(palette[Math.floor(rand()*palette.length)]).multiplyScalar(.48+rand()*.44))
    }
    scene.add(mesh)
    heaps.push(mesh)
  }
  return fraction=>{
    heaps.forEach((mesh,i)=>{
      const filled=T.MathUtils.clamp(fraction*heaps.length-i,0,1)
      mesh.visible=filled>0
      mesh.position.y=-8.6*(1-filled)
    })
  }
}
