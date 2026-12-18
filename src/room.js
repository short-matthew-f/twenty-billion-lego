import * as T from 'three'

function paint(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
function floorTexture(){
  return paint(1024,1024,(c,w,h)=>{
    c.fillStyle='#8492a2';c.fillRect(0,0,w,h)
    for(let i=0;i<55000;i++){
      c.fillStyle=i%2?'#20324319':'#ffffff14'
      c.fillRect(Math.random()*w,Math.random()*h,Math.random()*5,Math.random()*4)
    }
    c.strokeStyle='#27324677';c.lineWidth=4;c.strokeRect(0,0,w,h)
    c.strokeStyle='#ffffff45';c.lineWidth=2;c.strokeRect(4,4,w-8,h-8)
  })
}
export function room(scene){
  let parent=scene
  const cube=new T.BoxGeometry()
  function box(x,y,z,w,h,d,color,cast=true,rot=0){
    const mat=color.isMaterial?color:new T.MeshLambertMaterial({color})
    const b=new T.Mesh(cube,mat)
    b.scale.set(w,h,d);b.position.set(x,y,z);b.rotation.y=rot
    b.castShadow=cast;b.receiveShadow=true
    parent.add(b);return b
  }
  const floor=floorTexture()
  floor.wrapS=floor.wrapT=T.RepeatWrapping; floor.repeat.set(12,16)
  const slab=box(0,-.1,-23,72,.2,96,new T.MeshLambertMaterial({map:floor}),false)
  const steel='#314761',dark='#1a293f',edge='#51677e',yellow='#ffb322'
  const stripes=new T.MeshLambertMaterial({map:paint(128,1024,(c,w,h)=>{
    c.fillStyle='#202638';c.fillRect(0,0,w,h)
    c.fillStyle='#ffb918'
    for(let i=-1;i<=8;i++){
      c.beginPath();c.moveTo(0,i*128);c.lineTo(128,i*128+80)
      c.lineTo(128,i*128+144);c.lineTo(0,i*128+64);c.fill()
    }
  })})
  const label=new T.MeshLambertMaterial({map:paint(256,154,(c,w,h)=>{
    c.fillStyle='#f9e1b4';c.fillRect(0,0,w,h)
    c.fillStyle='#55362c'
    for(let i=0;i<29;i++)c.fillRect(15+i*6,20,Math.random()*5+1,71)
    c.fillRect(15,103,127,10);c.fillRect(15,121,88,7)
  })})
  function carton(x,y,z,w,h,d,r=0){
    function part(dx,dy,dz,a,b,e,color){
      box(x+dx*Math.cos(r)+dz*Math.sin(r),y+dy,z-dx*Math.sin(r)+dz*Math.cos(r),a,b,e,color,true,r)
    }
    part(0,h/2,0,w,h,d,'#bd783f')
    part(0,h/2,0,w*.17,h+.017,d+.016,'#e8aa66')
    part(0,h+.012,0,.016,.007,d,'#935532')
    part(w*.28,h*.65,d/2+.007,w*.24,w*.145,.018,label)
    for(const dir of [-1,1]){
      part(-w*.35+dir*.093,h*.25,d/2+.016,.038,.24,.01,'#603521')
      part(-w*.35+dir*.093,h*.25+.12,d/2+.016,.095,.05,.01,'#603521')
    }
    part(-w*.35,h*.25-.15,d/2+.016,.34,.03,.01,'#603521')
  }
  function tub(x,y,z,w,h,d,color){
    box(x,y+h/2,z,w,h,d,color)
    box(x,y+h*.94,z,w+.11,.15,d+.11,edge)
    box(x,y+h*.7,z+d/2,w*.28,.16,.045,dark)
    for(let i=-2;i<=2;i++)box(x+i*w*.18,y+h*.35,z+d/2,.055,h*.64,.06,color)
  }
  // The loading door opens into a much longer warehouse.
  box(0,7,-53,70,20,.8,steel,false)
  const lamp=new T.MeshBasicMaterial({color:'#fff4ce'})
  for(let i=0;i<9;i++){
    const z=-8.4-i*5.5
    box(0,11.9,z,40,.4,.6,dark,false)
    for(const s of [-1,1]){
      const x=s*(i?11.5:8.2)
      box(x,5.86,z,.55,11.72,.55,steel,false)
      box(x,4,z+.32,.5,8,.11,stripes,false)
      box(s*6.4,10.65,z,3.8,.21,.53,lamp,false)
      box(s*15,6,z,9,.3,4.9,edge,false)
      for(const h of [1,4.2,7.4,10.6]){
        box(s*16,h,z,8,.27,5.4,'#e08233',false)
        box(s*16,h+1.52,z,7.4,2.56,5,i%2?steel:'#876342',false)
      }
    }
  }
  box(0,12.5,-31,46,.6,48,steel,false)
  for(const s of [-1,1]){
    const x=s*8.25
    box(x,6,-7.4,.92,12,1,steel)
    box(x,6,-6.85,.64,12,.24,dark)
    box(x,3.6,-6.68,.58,7.2,.18,stripes)
    box(x,.3,-6.74,.94,.6,.56,dark)
    for(const k of [-1,1])box(x+.39*k,6,-6.9,.08,12,.12,edge)
    // Storage racks and stacked inventory along both walls
    for(let bay=0;bay<3;bay++){
      const z=-5+bay*4.8
      for(let n=0;n<4;n++){
        const y=.22+n*2.92
        box(s*11.6,y,z,3.9,.18,4.68,'#c36b30')
        box(s*11.6,y-.11,z,3.86,.12,4.66,dark)
        if((n+bay+s)%3===0){
          tub(s*11.6,y+.1,z,3.44,1.89,4.1,'#416482')
        }else{
          for(let k=0;k<2;k++)carton(s*11.6,y+.1,z-1+k*2.13,3.2,k?1.73:2.2,1.88)
        }
      }
      for(const k of [-1,1]){
        box(s*9.69,5,z+2.34*k,.18,11,.16,steel)
        box(s*9.62,5,z+2.34*k,.08,11,.09,edge)
      }
    }
    box(s*8.96,.008,2,.12,.015,18,yellow,false)
    for(let i=0;i<6;i++)box(s*8.69,.009,3.5+i*1.27,.16,.015,.77,yellow,false)
    for(let i=0;i<3;i++)box(s*(6.2+i),.007,5.88,.92,.012,.12,yellow,false)
    carton(s*7.83,0,-4.43,2.75,2.14,2.42,s*.05)
    if(s===-1){
      carton(-7.9,2.14,-4.3,2.18,1.85,1.96,.22)
      tub(-8.8,0,-1.8,2.7,1.5,1.92,'#26588b')
      carton(-8.9,0,1.58,1.82,1.48,1.48,.32)
    }else{
      tub(7.93,2.14,-4.35,2.36,1.35,1.98,'#2d5a86')
      carton(8.67,0,-1.57,1.97,1.6,2,-.16)
      carton(8.68,1.6,-1.62,1.69,1.43,1.7,.12)
    }
    for(const dx of [-1.42,1.42])box(s*6.4+dx,10.45,-7.48,.065,3.7,.065,dark,false)
    box(s*6.4,8.59,-7.48,3.83,.47,.35,dark,false)
    box(s*6.4,8.55,-7.28,3.43,.215,.1,lamp,false)
    const bulb=new T.PointLight(0xffde9a,11,6)
    bulb.position.set(s*6.4,8.48,-6.99);scene.add(bulb)
  }
  const ambient=new T.HemisphereLight(0xfffaff,0xb8caff,1.78)
  scene.add(ambient)
  const sun=new T.DirectionalLight(0xffedd2,2.12)
  sun.position.set(-7,14,6);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:44})
  sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.018;sun.shadow.bias=-.00017;sun.shadow.radius=2
  scene.add(sun)
  const rim=new T.DirectionalLight(0xd7eeff,1.54)
  rim.position.set(1,4,-6);scene.add(rim)
  scene.add(new T.AmbientLight(0xffe9df,.16))
  scene.fog=new T.Fog(0x405c87,22,53)
  // Dress the back wall in stages. The existing pile occludes the lower
  // shelves until enough material has been sold.
  function group(){
    parent=new T.Group()
    scene.add(parent)
    return parent
  }
  const shelves=group()
  for(const x of [-6,-2.32])box(x,3.78,-5.3,.16,7.56,.18,steel)
  for(let i=0;i<4;i++){
    const y=.28+i*1.89
    box(-4.16,y,-6,3.88,.16,1.53,'#f58423')
    if(i%2)tub(-4.14,y+.08,-6,3.37,1.33,1.26,'#20859f')
    else for(const x of [-5,-3.28])carton(x,y+.08,-6,1.55,1.32,1.19)
  }
  const workshop=group()
  box(4.24,3.2,-6.63,3.99,6.4,.16,steel)
  for(const x of [2.6,5.9])box(x,1.38,-5,.21,2.76,.24,steel)
  box(4.25,2.8,-5.65,4.05,.22,2.13,'#bb6b33')
  box(4.25,6.5,-5.99,4.04,.22,1.68,dark)
  box(4.25,6.36,-5.28,3.8,.11,.15,lamp)
  box(3.5,4.87,-6.5,2,2.03,.08,new T.MeshBasicMaterial({map:paint(256,256,c=>{
    c.fillStyle='#1768ae';c.fillRect(0,0,256,256)
    c.strokeStyle='#b6ebff';c.lineWidth=4
    for(let i=0;i<5;i++)c.strokeRect(24+i*42,212,38,-[80,140,174,67,98][i])
    c.fillStyle='#fff';c.font='bold 23px sans-serif';c.fillText('M + J',21,36)
  })}))
  for(const x of [4.9,5.55]){
    box(x,4.52,-6.43,.15,1.32,.13,yellow)
    box(x,5.18,-6.42,.53,.24,.15,edge)
  }
  tub(3.13,2.92,-5.58,1.14,.54,1.22,'#df512f')
  const door=group()
  for(const x of [-2.06,2.06])box(x,3.35,-6.1,.32,6.7,.6,stripes)
  box(0,6.93,-6.17,4.48,.99,.72,dark)
  box(0,6.94,-5.78,3.46,.77,.09,new T.MeshBasicMaterial({map:paint(512,128,c=>{
    c.fillStyle='#ffbe21';c.fillRect(0,0,512,128)
    c.fillStyle='#131d2c';c.font='bold 104px sans-serif';c.textAlign='center';c.fillText('BAY 20',256,102)
  })}))
  const locked=group()
  for(let i=0;i<16;i++)box(0,.2+i*.4,-6.28,3.95,.39,.19,i%2?edge:'#415572')
  for(let i=0;i<4;i++)box(0,.15,-5.74+i*.43,3,.3,.34,'#905137')
  carton(0,.3,-5.17,2.88,1.84,1.57)
  const inside=group()
  box(0,3.26,-7.2,4.55,6.52,.2,new T.MeshBasicMaterial({color:0x0c1d50}))
  for(let i=-3;i<=3;i++){
    const h=2+[1,2,0,3,1,2,0][i+3]
    box(i*.55,h/2,-6.45,.51,h,.56,i%2?steel:'#236abc')
    for(let j=1;j<h*2;j++)box(i*.55,j*.49,-6.15,.28,.21,.05,lamp,false)
  }
  return {slab,update(phase,opened){
    shelves.visible=phase>=1
    workshop.visible=phase>=2
    door.visible=phase>=3
    locked.visible=phase>=3&&!opened
    inside.visible=opened
  }}
}
