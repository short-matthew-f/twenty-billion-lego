export const TOTAL=20_000_000_000
export const rigs=['Bare hands','Grip gloves','Brick scoop','Wide shovel','Intake rake','Hand vacuum','Shop vacuum','Cyclone vacuum','Turbo vacuum','Conveyor vacuum','Industrial vacuum','Vortex vacuum','Mega vacuum','Fusion vacuum','Quantum vacuum']
export const branches=['Pickup','Tray','Sorter']
export const AUTO=2, VAC=5
export const editions=['Classic','Chrome','Gold']
export const names=['Red Racer','Pine Cabin','Moon Rocket','Harbor Tug','Sky Hopper','Fort Ember','Desert Bloom','Night Express','Sea Beacon','Retro Arcade','Rescue Copter','Polar Penguin','Dragon Peak','Grand Piano','Orbital Rover']
export const initial=()=>({money:0,sold:0,tray:0,rig:0,mods:[0,0,0],sort:0,elapsed:0,boost:0,muted:false,motion:true,haptics:true})
const scale=r=>2.865**r
const costs=[55,200,355,500,655,760,845,906,960,985,998,1008,1024,1040,1050]
export function price(s,i){
  if(i===3&&s.rig===rigs.length-1||i!==3&&s.mods[i]===3)return Infinity
  if(!s.rig){
    if(i===3)return 310
    return [[12,65,155],[25,80,180],[40,105,205]][i][s.mods[i]]
  }
  return Math.round(scale(s.rig)*(s.rig===14?.16:1)*costs[s.rig]*(i===3?2.9:[.72,1,1.33][s.mods[i]])*(i===0?1.1:1))
}
export function available(s,i){
  return price(s,i)<=s.money&&(i!==3||s.mods.every(m=>m===3))
}
export function buy(s,i){
  if(!available(s,i))return false
  s.money-=price(s,i)
  if(i===3){
    s.rig++;s.mods=[0,0,0]
  }else s.mods[i]++
  return true
}
export function gear(s){
  const f=scale(s.rig)
  const [a,b,c]=s.mods
  return {batch:s.rig===0?2+a:Math.round(2*f*1.25**a),capacity:Math.round(20*f*1.31**b),
    rate:Math.round(12*f*1.34**c),auto:s.rig>=AUTO,vac:s.rig>=VAC,
    period:.36-s.rig*.011, idle:.96-(s.rig-VAC)*.057}
}
export function remaining(s){return TOTAL-s.sold-s.tray}
export function full(s){return s.tray>=gear(s).capacity||!remaining(s)}
export function collect(s){
  if(s.sort)return 0
  const g=gear(s)
  const n=Math.min(remaining(s),g.capacity-s.tray,Math.ceil(g.batch*(s.boost?1.75:1)))
  s.tray+=n
  if(full(s)&&g.auto)startSort(s)
  return n
}
export function duration(s){return .23+s.tray/gear(s).rate}
export function startSort(s){
  if(!s.tray||s.sort)return false
  s.sort=duration(s)
  return true
}
export const sets=[]
for(let i=0;i<45;i++){
  const stage=Math.floor(i/3),part=i%3
  const begin=stage===0?0:Math.round(scale(stage-1)*costs[stage-1]*16)
  const end=stage===14?TOTAL:Math.round(scale(stage)*costs[stage]*16)
  const at=stage===0?[30,230,780][part]:Math.round(begin+(end-begin)*[.12,.48,.89][part])
  sets.push({at,bonus:Math.round((end-begin)*[.041,.057,.072][part]),name:names[i%15],edition:Math.floor(i/15),id:i})
}
export function advance(s,dt){
  if(s.sold===TOTAL)return
  s.elapsed+=dt;s.boost=Math.max(0,s.boost-dt)
  if(!s.sort)return
  s.sort=Math.max(0,s.sort-dt)
  if(s.sort)return
  const found=sets.filter(item=>item.at>s.sold&&item.at<=s.sold+s.tray)
  const pieces=s.tray,earn=found.reduce((sum,item)=>sum+item.bonus,pieces)
  s.money+=earn;s.sold+=pieces;s.tray=0
  return {found,earn,pieces}
}
