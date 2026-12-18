import {depthFor,finds} from './expedition.js'
export const TOTAL=20_000_000_000
export const rigs=['Bare hands','Grip gloves','Brick scoop','Wide shovel','Brick roller','Hand vacuum','Shop vacuum','Cyclone vacuum','Turbo vacuum','Conveyor vacuum','Industrial vacuum','Vortex vacuum','Mega vacuum','Fusion vacuum','Quantum vacuum']
export const branches=['Pickup','Carry capacity','Sorter']
export const AUTO=2, ROLLER=4, VAC=5
export const FREE_AFTER=4*60
export const editions=['Classic','Chrome','Gold']
export const names=['Red Racer','Pine Cabin','Moon Rocket','Harbor Tug','Sky Hopper','Fort Ember','Desert Bloom','Night Express','Sea Beacon','Retro Arcade','Rescue Copter','Polar Penguin','Dragon Peak','Grand Piano','Orbital Rover']
// Permanent upgrades carry across tools. Costs follow inventory milestones, not
// the equipped tool, so players can save for later levels whenever they want.
export const perks=[
  {name:'Piece price',key:'price',base:100,step:10,tiers:[0,1,3,5,7,9,11,13],weight:1.15,info:'Every brick sold'},
  {name:'Bulk orders',key:'bulk',base:0,step:3,tiers:[0,2,5,8,11,13],weight:.52,info:'Extra on full trays'},
  {name:'Appraisal',key:'premium',base:0,step:25,tiers:[0,2,4,6,8,10,12,13],weight:.6,info:'Extra on collector sets'},
  {name:'Quick hands',key:'speed',base:100,step:4,tiers:[0,2,4,6,9,12],weight:.72,info:'Faster manual grabs'},
  {name:'Spark power',key:'power',base:175,step:15,tiers:[0,1,4,7,10,13],weight:.42,info:'Pieces per boosted grab'},
  {name:'Spark time',key:'length',base:8,step:1,tiers:[0,2,5,8,11,13],weight:.42,info:'Longer pickup boosts'},
  {name:'Spark reach',key:'reach',base:100,step:15,tiers:[0,3,6,9,12],weight:.26,info:'Wider sparkle radius'},
  {name:'Vacuum motor',key:'motor',base:100,step:9,tiers:[5,6,8,10,12,13],weight:.65,info:'Faster hands-free pickup'},
  {name:'LEGO-proof shoes',key:'shoes',base:0,step:10,tiers:[0],weight:.64,info:'Run to the sorter without doing the one-foot hop.',effect:'10% less tray handling time'},
  {name:'Box inspector',key:'cat',base:0,step:15,tiers:[2],weight:.28,info:'If it fits, the cat certifies it.',effect:'+15% of base set value'},
  {name:'Emergency pizza',key:'pizza',base:0,step:2,tiers:[4],weight:.37,info:'One slice per shift. The box never empties.',effect:'Sparkles return 2s sooner'}
]
export const options=Array.from({length:4+perks.length},(_,i)=>i)
export function level(s,i){return s.perks?.[i-4]??0}
export function perkValue(s,i){
  const p=perks[i-4]
  return p.base+level(s,i)*p.step
}
export const sparkDelay=s=>24-perkValue(s,14)
export const initial=()=>({money:0,sold:0,tray:0,trayId:1,job:null,queued:false,mode:0,lost:0,trace:0,bayOpen:false,slides:0,discovered:0,exposed:0,digs:{},rig:0,mods:[0,0,0],perks:perks.map(()=>0),sort:0,elapsed:0,work:0,workingUntil:0,overdrive:0,boost:0,muted:false,motion:true,haptics:true})
const scale=r=>2.865**r
const costs=[55,200,355,500,655,760,845,906,960,985,998,1008,1024,1040,1050]
const inflation=t=>1+t*.07
export function price(s,i){
  if(i>=4){
    const p=perks[i-4],tier=p?.tiers[level(s,i)]
    if(tier===undefined)return Infinity
    if(i===4&&tier===0)return 18
    return Math.round(scale(tier)*costs[tier]*inflation(tier)*p.weight)
  }
  if(i===3&&s.rig===rigs.length-1||i!==3&&s.mods[i]===3)return Infinity
  if(!s.rig){
    if(i===3)return 310
    return [[12,65,155],[25,80,180],[40,105,205]][i][s.mods[i]]
  }
  return Math.round(scale(s.rig)*inflation(s.rig)*([.78,.55,.05][s.rig-12]??.99)*costs[s.rig]*(i===3?2.9:[.72,1,1.33][s.mods[i]])*(i===0?1.1:1))
}
export function available(s,i){
  return (i!==11||s.rig>=VAC)&&price(s,i)<=s.money&&(i!==3||s.mods.every(m=>m===3))
}
export function buy(s,i){
  if(!available(s,i))return false
  s.money=Math.round(100*(s.money-price(s,i)))/100
  install(s,i)
  return true
}
function install(s,i){
  s.work=0
  if(i>=4)s.perks[i-4]=level(s,i)+1
  else if(i===3){
    s.rig++;s.mods=[0,0,0]
    if(s.rig===AUTO&&s.job)s.trayId=2
  }else s.mods[i]++
}
// Pick an improvement to the least developed part of the current tool.
// Completing the tool makes its successor the next free upgrade.
export function nextFree(s){
  const rank=Math.min(...s.mods)
  if(rank<3)return s.mods.indexOf(rank)
  return s.rig<rigs.length-1?3:-1
}
function freeUpgrade(s){
  const i=nextFree(s)
  const before=throughput(s)
  if(i===-1){
    s.overdrive++
    s.work=0
  }else install(s,i)
  const name=i===-1?'Overdrive '+s.overdrive:i===3?rigs[s.rig]:branches[i]+' '+s.mods[i]+'/3'
  return {name,gain:Math.round(100*(throughput(s)/before-1))}
}
export function gear(s){
  const f=scale(s.rig)
  const speed=1+(s.overdrive||0)*.15
  const [a,b,c]=s.mods
  const interval=.36-s.rig*.011
  const effort=s.rig>=VAC?[1,1.04,1.08][s.mode]:1
  return {batch:s.rig===0?2+a:Math.round(2*f*1.25**a),capacity:s.rig===0?[20,26,34,46][b]:Math.round(20*f*1.31**b),
    rate:Math.round((s.rig===0?[9,13,18,25][c]:12*f*1.34**c)*speed),auto:s.rig>=AUTO,vac:s.rig>=VAC,
    handling:(1.04-.31*b)*(1-perkValue(s,12)/100)/speed,
    period:(s.rig===0?.54-.045*a-.015*b:interval)*100/perkValue(s,7)/speed*effort,
    idle:interval*1.75*100/perkValue(s,11)/speed*effort}
}
// The loose pile excludes both the collecting tray and the one in the sorter.
export function gathered(s){return s.sold+s.tray+(s.job?.pieces??0)}
// With two trays, spread handling and sorter feed time over the grabs.
// A full batch still takes (grabs - 1) pickup intervals plus one sort,
// but the player keeps digging during that sort. The second tray also
// absorbs most of the vacuum's extra hands-free delay.
export function pickupDelay(g,n,active=true){
  const pace=active?g.period:g.period+(g.idle-g.period)*.25
  if(!g.auto)return pace
  const fraction=n/g.capacity
  return pace*(1-fraction)+(g.handling+g.capacity/g.rate)*fraction
}
export function remaining(s){return TOTAL-gathered(s)}
export function full(s){return s.queued||s.tray>=gear(s).capacity||!remaining(s)}
export function canCollect(s){return (!s.sort||s.rig>=AUTO)&&!full(s)}
export function collect(s,aim){
  if(!canCollect(s))return 0
  const g=gear(s)
  const n=Math.min(remaining(s),g.capacity-s.tray,Math.ceil(g.batch*(s.boost?perkValue(s,8)/100:1)))
  if(n)s.workingUntil=s.elapsed+5
  s.tray+=n
  if(n&&aim)excavate(s,aim)
  if(full(s)&&g.auto){
    if(s.sort)s.queued=true
    else startSort(s)
  }
  return n
}
export function duration(s){
  const g=gear(s)
  return g.handling+(s.job?.pieces??s.tray)/g.rate
}
// Sustained output with full trays, continuous input, immediate sales and no boosts.
export function throughput(s){
  const g=gear(s)
  const fill=(Math.ceil(g.capacity/g.batch)-1)*g.period
  const sort=g.handling+g.capacity/g.rate
  return g.capacity/(fill+sort)
}
// Only the sorter owns these pieces until it pays. A collector model
// completed in the other tray must wait for that tray's sale.
function handoff(s){
  s.job={pieces:s.tray,bulk:full(s),setId:clearedSet(s)?.id??null}
  s.tray=0
  s.queued=false
  if(s.rig>=AUTO)s.trayId=3-s.trayId
}
export function startSort(s){
  if(!s.tray||s.sort)return false
  s.sort=duration(s)
  handoff(s)
  return true
}
export const sets=[]
for(let i=0;i<45;i++){
  const stage=Math.floor(i/3),part=i%3
  const begin=stage===0?0:Math.round(scale(stage-1)*costs[stage-1]*16)
  const end=stage===14?TOTAL:Math.round(scale(stage)*costs[stage]*16)
  const at=stage===0?[30,230,780][part]:Math.round(begin+(end-begin)*[.12,.48,.89][part])
  // The leading edge of a kit appears just above its old sales depth.
  // The first car is within reach immediately.
  const previous=sets.at(-1)?.at||0
  const buriedUntil=i===0?0:Math.round(at-(at-previous)*.04)
  sets.push({at,buriedUntil,bonus:Math.round((end-begin)*[.041,.057,.072][part]),name:names[i%15],edition:Math.floor(i/15),id:i})
}
export function loadGame(saved){
  const s=Object.assign(initial(),saved)
  s.perks=perks.map((_,i)=>level(s,i+4))
  // Old versions sold every set at its milestone. Credit just those sales
  // once, without awarding their bonuses a second time.
  if(saved?.discovered==null)s.discovered=sets.filter(t=>t.at<=s.sold).length
  // Legacy saves kept the batch in s.tray until its timer expired.
  if(s.sort&&!s.job)handoff(s)
  return s
}
export function reachable(s){
  const item=sets[s.discovered]
  return item&&(s.exposed||gathered(s)>=depthFor(s,item))?item:null
}
export function hunt(s){
  const kit=reachable(s),lost=finds[s.lost]
  // One target at a time. Keep both masks so a newly reachable set can
  // interrupt a search without erasing any progress.
  if(lost&&(s.trace||gathered(s)>=depthFor(s,lost))&&
    (!kit||(!s.exposed&&s.mode===2)))return lost
  return kit
}
export function peekingSet(s){
  const item=hunt(s)
  if(item?.id===0&&!s.exposed&&gathered(s)<8)return null
  return item
}
// The fifteen sections belong to the model, so rotation and resizing
// preserve which side is uncovered. A hold works outwards from the finger.
export function sections(mask){
  let n=0
  for(let m=mask;m;m&=m-1)n++
  return n
}
export function uncovered(s,item=sets[s.discovered]){
  if(item?.pattern)return sections(s.trace)/15
  return Math.min(1,sections(s.exposed)/(12+(item?.edition||0)))
}
export function clearedSet(s){
  return uncovered(s)===1?reachable(s):null
}
export function site(item,w,h){
  const id=item.id
  const x=id===0?0:(((id*7)%11)-5)/5
  const y=id===0 ? .60 : .46+((id*3)%7)*.023
  const size=Math.min(w*.41,h*.195,196)*(item===finds.at(-1)?1.22:1)
  // Keep the centre above the tray even on compact standalone screens.
  const dock=w<=700&&(h>=w||h>540)?258:143
  return {x:w/2+x*Math.min(w*.25,h*.32),y:Math.max(h>=w?186:83,Math.min(h*y,h-dock-size*.44)),size}
}
export function sectionAt(x,y){
  const clamp=(n,max)=>Math.max(0,Math.min(max,Math.floor(n)))
  return clamp(x*5+2.5,4)+5*clamp(y*4+1.5,2)
}
export function excavate(s,{x,y,id}){
  const item=hunt(s)
  if(!item||(id!=null&&item.id!==id)||uncovered(s,item)===1)return
  const mode=s.rig>=VAC?s.mode:0
  const radius=mode===2 ? 1.04 : item.pattern ? .46 : .73
  if(Math.hypot(x,y)>radius)return
  const mask=item.pattern?'trace':'exposed'
  const cuts=s.rig<VAC?1:[2,4,2][mode]
  for(let k=0;k<cuts;k++){
    let nearest,dist=Infinity
    for(let i=0;i<15;i++){
      if(s[mask]&(1<<i))continue
      const d=((i%5-2)/5-x)**2+((Math.floor(i/5)-1)/4-y)**2
      if(d<dist){nearest=i;dist=d}
    }
    s[mask]|=1<<nearest
    if(uncovered(s,item)===1){
      // A landslide can finish a model on the very grab that filled the tray.
      if(!item.pattern&&s.job&&!s.tray)s.job.setId=item.id
      break
    }
  }
}
export function keepFind(s){
  if(s.trace!==0x7fff||!finds[s.lost])return null
  s.trace=0
  return finds[s.lost++]
}
// After the last sale players can still finish their collections, without
// creating extra inventory or repeatedly paying out a recovered model.
export function sweep(s,aim){
  if(s.sold!==TOTAL)return
  excavate(s,aim)
  const object=keepFind(s)
  if(object)return object
  const item=clearedSet(s)
  if(item){s.discovered++;s.exposed=0;s.money+=bonus(s,item);return item}
}
export function bonus(s,item){
  return Math.round(item.bonus*(100+perkValue(s,6)+perkValue(s,13))/100)
}
export function value(s,job=null){
  const cents=(job?.pieces??s.tray)*perkValue(s,4)
  const bulk=job?.bulk??full(s)
  return Math.round(cents*(bulk?100+perkValue(s,5):100)/100)/100
}
export function sortValue(s){
  const item=sets[s.job.setId]
  return value(s,s.job)+(item?bonus(s,item):0)
}
export function advance(s,dt){
  if(s.sold===TOTAL)return
  // Count continuous vacuum work, sorting and short pauses between grabs.
  // Paused menus and hidden tabs never call advance.
  const work=s.sort||s.rig>=VAC?dt:Math.min(dt,Math.max(0,s.workingUntil-s.elapsed))
  s.work+=work
  s.elapsed+=dt;s.boost=Math.max(0,s.boost-dt)
  if(!s.sort)return
  s.sort=Math.max(0,s.sort-dt)
  if(s.sort)return
  const {pieces,setId}=s.job
  const item=sets[setId]
  const earn=sortValue(s)
  const found=item?[item]:[]
  if(item){s.discovered++;s.exposed=0}
  s.money=Math.round(100*(s.money+earn))/100
  s.sold+=pieces
  s.job=null
  const upgrade=s.work>=FREE_AFTER&&s.sold<TOTAL?freeUpgrade(s):null
  if(s.queued)startSort(s)
  return {found,earn,pieces,upgrade}
}
