import {pickupDelay,canCollect,gathered,VAC,hunt,keepFind,TOTAL,initial,gear,collect,full,startSort,price,available,buy,advance,options,perkValue,sparkDelay} from '../src/game.js'

export const profiles=[
  {name:'Focused',active:1,sellDelay:.3,shopping:15,boostRate:.85},
  {name:'Regular',active:.8,sellDelay:.8,shopping:45,boostRate:.45},
  {name:'Relaxed',active:.60,sellDelay:1.2,shopping:80,boostRate:.22},
  {name:'Hands-free vacuum',active:.6,sellDelay:1.2,shopping:80,boostRate:0,handsFree:true}
]

// Only real purchases and fitted upgrades end a gap. Multiple purchases at
// one visit are a single event. Include both the opening and the final stretch.
export function simulate({active,sellDelay,shopping,boostRate,handsFree=false},strategy='all',mode=0){
  const s=initial(),gaps=[],stages=[]
  let pickup=0,nextShop=0,boost=0,last=0,free=0,paid=0
  const choices=strategy==='gear'?[0,1,2,3]:strategy==='none'?[]:options
  function mark(){
    if(s.elapsed>last)gaps.push(s.elapsed-last)
    last=s.elapsed
  }
  while(s.sold<TOTAL&&s.elapsed<200000){
    const previous=s.rig
    if(s.elapsed>=nextShop){
      const ready=choices.filter(i=>available(s,i)).sort((a,b)=>price(s,a)-price(s,b))
      for(const i of ready)if(buy(s,i)){paid++;mark()}
      nextShop=s.elapsed+shopping
    }
    if(s.elapsed>boost&&boostRate){s.boost=perkValue(s,9);boost=s.elapsed+sparkDelay(s)/boostRate}
    if(s.rig>=VAC)s.mode=mode
    const g=gear(s)
    const item=hunt(s)
    // Unattended vacuums steer to the exposed model. Manual players
    // follow the hint at different points in the search interval.
    const unattended=handsFree&&g.vac
    const search=item&&(mode===2||(item.pattern?!unattended:
      gathered(s)>=item.at-(unattended?1:active)*(item.at-item.buriedUntil)))
    const hold=g.vac&&handsFree?0:active
    if(pickup<=0&&canCollect(s)){
      const n=collect(s,search?{x:0,y:0}:null)
      keepFind(s)
      const fast=pickupDelay(g,n),slow=pickupDelay(g,n,false)
      pickup=g.vac?1/(hold/fast+(1-hold)/slow):fast/hold
    }
    if(!s.sort&&full(s)){advance(s,sellDelay);startSort(s)}
    const dt=Math.min(s.sort||Infinity,canCollect(s)?pickup:Infinity)
    const sale=advance(s,dt)
    pickup=Math.max(0,pickup-dt)
    if(sale?.upgrade){free++;mark()}
    if(s.rig!==previous)stages.push({rig:s.rig,minutes:Math.round(s.elapsed/60),sold:s.sold})
  }
  if(s.sold!==TOTAL)throw Error('Incomplete simulation')
  mark()
  gaps.sort((a,b)=>a-b)
  return {objects:s.lost,found:s.discovered,hours:s.elapsed/3600,paid,free,stages,median:gaps[Math.floor(gaps.length/2)],longest:gaps.at(-1)}
}
