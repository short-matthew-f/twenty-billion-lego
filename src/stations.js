import * as T from 'three'

// The same pad centres drive the warehouse markings, map and proximity checks.
export const stations=[
  {id:'sell',name:'Sorter',x:-4.65,z:9.45,color:'#74f385',symbol:'$',title:'Sort & sell'},
  {id:'upgrades',name:'Upgrades',x:4.65,z:9.45,color:'#60caff',symbol:'↑',title:'Use workbench'},
  {id:'sets',name:'Sets',x:0,z:11.3,color:'#d6a0ff',symbol:'★',title:'View collector sets'}
]
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const nearby=pos=>stations.find(place=>distance(pos,place)<=1.38)

// All the small details use the room's batched cube geometry. Only the
// three enamel signs need separate textures.
export function fitOut(group){
  const cube=new T.BoxGeometry()
  const dark=0x10213a,edge=0x405471,steel=0xa9c2d8,yellow=0xffb522
  const light=color=>new T.MeshBasicMaterial({color})
  const lamp=light(0xfff8cf)
  for(const place of stations){
    const sort=place.id==='sell',sets=place.id==='sets'
    const shell=sets?0x7d37c4:sort?0x098a5b:0x1264ca
    const neon=light(place.color)
    const base=new T.Group()
    base.position.set(place.x,0,place.z)
    base.rotation.y=sets?Math.PI:sort?Math.PI/2:-Math.PI/2
    group.add(base)
    function box(x,y,z,w,h,d,color){
      const b=new T.Mesh(cube,color.isMaterial?color:new T.MeshLambertMaterial({color}))
      b.position.set(x,y,z);b.scale.set(w,h,d);base.add(b)
      return b
    }
    // Contrasting floor pads and runway lights point toward the station.
    const padZ=sets?.35:0
    box(0,.038,padZ,2.55,.03,1.68,dark)
    for(const s of [-1,1]){
      box(1.23*s,.06,padZ,.08,.025,1.65,neon)
      box(0,.06,padZ+s*.8,2.52,.025,.08,neon)
      for(let j=0;j<2;j++)box(s*.22,.065,padZ+j*.4-.22,.52,.02,.12,neon).rotation.y=-s*.52
    }
    const sign=document.createElement('canvas')
    sign.width=640;sign.height=128
    const ctx=sign.getContext('2d')
    ctx.fillStyle='#0e1932';ctx.fillRect(0,0,640,128)
    ctx.fillStyle=place.color;ctx.fillRect(8,8,106,112)
    ctx.fillStyle='#10213a';ctx.font='bold 86px sans-serif';ctx.textAlign='center'
    ctx.fillText(place.symbol,61,94)
    ctx.fillStyle='white';ctx.font='900 80px sans-serif'
    ctx.fillText(sets?'SETS':sort?'SORTER':'UPGRADES',378,93,480)
    const map=new T.CanvasTexture(sign)
    map.colorSpace=T.SRGBColorSpace
    const y=sets?3.64:2.93,z=sets?-.67:-2.32
    const width=sets?2.3:2.75
    box(0,y,z,3.53,.77,.16,shell)
    box(0,y,z+.091,width,width*.2,.04,new T.MeshBasicMaterial({map}))
    box(0,y+.39,z,3.55,.052,.14,neon)
    if(sets){
      // Gold cups on violet plinths at the gallery entrance.
      for(const s of [-1,1]){
        const x=s*1.75
        box(x,.56,-.48,.58,1.12,.52,shell)
        box(x,1.15,-.48,.66,.1,.6,neon)
        box(x,1.26,-.48,.4,.12,.38,dark)
        box(x,1.48,-.48,.11,.34,.14,yellow)
        for(let i=0;i<4;i++)box(x,1.65+.105*i,-.48,.22+i*.09,.11,.22+i*.09,yellow)
        box(x,2.05,-.48,.59,.07,.59,lamp)
        for(const dir of [-1,1]){
          box(x+dir*.31,1.89,-.48,.18,.06,.07,yellow)
          box(x+dir*.38,1.79,-.48,.06,.24,.07,yellow)
          box(x+dir*.28,1.69,-.48,.21,.06,.07,yellow)
        }
      }
      continue
    }
    box(0,1.36,-2.59,3.46,2.66,.33,dark)
    box(0,1.75,-2.39,3.19,1.52,.1,edge)
    box(0,2.49,-2.27,3.04,.06,.27,lamp)
    box(0,.54,-1.97,3.42,1.06,1.28,dark)
    for(const s of [-1,1])box(1.64*s,1.4,-2.27,.14,2.76,.32,shell)
    if(sort){
      // Three chutes feed colour-coded bins behind the intake belt.
      for(let i=-1;i<=1;i++){
        const c=[0xf24830,0xffb900,0x1675e5][i+1]
        box(i*1.06,.57,-1.3,.94,.86,.16,shell)
        box(i*1.06,.62,-1.2,.77,.52,.12,c)
        box(i*1.06,.77,-1.12,.34,.08,.05,dark)
        box(i*.94,1.87,-2.17,.81,.91,.38,shell)
        box(i*.94,1.73,-1.95,.66,.43,.09,dark)
        box(i*.94,2.13,-1.95,.59,.095,.09,light(c))
        box(i*.94,1.29,-1.67,.39,.2,.26,c)
        for(const side of [-1,1])box(i*.94+side*.1,1.41,-1.67,.09,.05,.1,c)
      }
      for(let i=-8;i<=8;i++)box(i*.19,1.1,-1.68,.15,.14,.85,steel)
      box(0,1.07,-1.24,3.43,.15,.09,neon)
    }else{
      box(0,1.1,-1.86,3.58,.18,1.45,0xd69a56)
      for(const s of [-1,1])for(let i=0;i<3;i++){
        box(s*.82,.26+i*.29,-1.31,1.55,.25,.12,shell)
        box(s*.82,.3+i*.29,-1.22,.61,.044,.065,steel)
      }
      // Pegboard, spanners, hammer, stacked parts boxes and a lit terminal.
      for(let i=-7;i<=7;i++)for(let j=0;j<5;j++)box(.19*i,1.51+.18*j,-2.33,.044,.045,.03,dark)
      for(let i=-2;i<1;i++){
        const x=i*.35
        box(x,1.86,-2.24,.09,.57,.06,steel)
        box(x,1.58,-2.24,.13,.3,.09,i?yellow:0xff4a26)
        box(x,2.13,-2.24,i?.22:.4,.12,.1,steel)
        if(i)for(const s of [-1,1])box(x+s*.085,2.21,-2.24,.052,.13,.09,steel)
      }
      for(let i=0;i<2;i++)box(-1.12,1.3+i*.18,-1.72,.68,.16,.44,i?shell:yellow)
      box(.91,1.36,-1.83,.17,.42,.15,steel)
      box(.91,1.76,-1.83,1.08,.68,.1,dark)
      box(.91,1.76,-1.76,.96,.56,.04,0x0b3876)
      for(let i=0;i<5;i++)box(.6+i*.15,1.61+.035*i,-1.72,.09,.13+.07*i,.03,neon)
      box(.91,1.22,-1.4,.82,.06,.26,steel)
    }
  }
}
