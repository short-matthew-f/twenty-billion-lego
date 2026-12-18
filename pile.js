// Offline rigid body simulation. Freeze each settled layer to keep regeneration cheap.
import R from '@dimforge/rapier3d-compat'
import {writeFileSync} from 'node:fs'
await R.init()
const world=new R.World({x:0,y:-22,z:0})
const size=.36
let seed=17
function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
function wall(x,y,z,w,h,d){
  world.createCollider(R.ColliderDesc.cuboid(w,h,d).setTranslation(x,y,z).setFriction(1))
}
wall(0,-1,0,30,1,30)
wall(0,4,-8,12,6,.5)
wall(0,4,7.9,12,6,.5)
for(const x of [-10,10])wall(x,4,0,.7,6,15)
// Solid spacers for the boxes and storage tubs flanking the loading bay.
for(const sign of [-1,1]){
  wall(sign*8.37,1.9,-4.42,2.04,1.9,1.38)
  wall(sign*8.96,1.6,-1.63,1.58,1.6,1.1)
}
wall(-9,.8,1.56,1.2,.8,1.3)
const pile=[]
for(let layer=0;layer<21;layer++){
  const moving=[]
  for(let i=0;i<520;i++){
    const len=[2,2,3,3,4,4,4,4][Math.floor(rand()*8)]
    const width=rand()<.13?1:2
    const x=(rand()-.5)*(14-layer*.31),z=(rand()-.5)*(9-layer*.16)-1.89
    let y=2+layer*.32
    while(moving.some(b=>Math.abs(x-b.x)<1.52*size&&Math.abs(z-b.z)<1.52*size&&Math.abs(y-b.y)<1.2*size))y+=1.21*size
    const a=rand()*Math.PI
    const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation({x:(rand()-.5)*.62,y:Math.sin(a),z:(rand()-.5)*.62,w:Math.cos(a)}).setLinearDamping(.45).setAngularDamping(.8))
    world.createCollider(R.ColliderDesc.cuboid(len*.19*size,.249*size,width*.19*size).setFriction(.85),body)
    moving.push({body,len,width,x,y,z})
  }
  for(let i=0;i<140;i++)world.step()
  for(const {body,len,width} of moving){
    const {x,y,z}=body.translation(),q=body.rotation()
    if(y>0&&y<20)pile.push([len,width,x,y,z,q.x,q.y,q.z,q.w].map(n=>+n.toFixed(4)))
    body.setBodyType(R.RigidBodyType.Fixed,false)
  }
  console.log(layer,pile.length,Math.max(...pile.map(p=>p[3])))
}
// Pack the initial poses to keep the mobile bundle small.
writeFileSync('src/pile.json',JSON.stringify({size,poses:pile.map(([l,w,...p])=>[l,w,...p.map(v=>Math.round(v*1000))])}))
