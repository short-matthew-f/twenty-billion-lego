import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// One draw per visible row. Generate only what fits in the current view.
// Rows are ordered so that clearing the unit uncovers the far floor first.
export function reserves(scene,palette){
  const body=new T.BoxGeometry(1.12,.42,.73)
  const stud=new T.CylinderGeometry(.11,.11,.1,6,1,true)
  const parts=[body]
  for(const x of [-.38,0,.38])for(const z of [-.19,.19])parts.push(stud.clone().translate(x,.25,z))
  const near=mergeGeometries(parts)
  const material=new T.MeshLambertMaterial()
  const dummy=new T.Object3D(),tint=new T.Color()
  const heaps=new Array(7)
  const bounds=new T.Sphere(new T.Vector3(),.48)
  const frustum=new T.Frustum()
  function makeRow(row){
    let seed=183+row*37
    const rand=()=>((seed=seed*16807%2147483647)/2147483647)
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
        bounds.center.set(x+rand()*.19,y+rand()*.42,-z-rand()*.16)
        // Include the small fringe revealed as a row sinks below the floor.
        if(frustum.intersectsSphere(bounds))points.push(bounds.center.clone())
      }
    }
    const mesh=new T.InstancedMesh(row<2?near:body,material,points.length)
    for(let i=0;i<points.length;i++){
      dummy.position.copy(points[i])
      dummy.rotation.set(rand()*2-1,rand()*6,rand()*2-1)
      const scale=(row?.35:.39)*(.8+rand()*.43)
      dummy.scale.set(scale*(.72+rand()*.45),scale,scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(i,dummy.matrix)
      mesh.setColorAt(i,tint.setHex(palette[Math.floor(rand()*palette.length)]).multiplyScalar(.48+rand()*.44))
    }
    scene.add(mesh)
    return mesh
  }
  let aspect
  return (fraction,camera)=>{
    if(camera.aspect!==aspect){
      for(const mesh of heaps)if(mesh){scene.remove(mesh);mesh.dispose()}
      heaps.fill(null)
      aspect=camera.aspect
      frustum.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    }
    for(let i=0;i<heaps.length;i++){
      const filled=T.MathUtils.clamp(fraction*heaps.length-i,0,1)
      if(!filled){
        if(heaps[i]){scene.remove(heaps[i]);heaps[i].dispose();heaps[i]=null}
        continue
      }
      const mesh=heaps[i]??=makeRow(i)
      mesh.position.y=-8.6*(1-filled)
    }
  }
}
