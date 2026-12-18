import {TOTAL,initial,gear,collect,full,startSort,price,available,buy,advance,rigs,sets,options,perkValue} from '../src/game.js'
function simulate(active,sellDelay,shopping,boostRate){
  const s=initial()
  let nextShop=0,boost=0
  const stages=[]
  while(s.sold<TOTAL&&s.elapsed<200000){
    if(s.elapsed>=nextShop){
      const choices=options.filter(i=>available(s,i)).sort((a,b)=>price(s,a)-price(s,b))
      for(const i of choices)if(buy(s,i)&&i===3)stages.push([rigs[s.rig],Math.round(s.elapsed/60),s.sold])
      nextShop=s.elapsed+shopping
    }
    if(s.elapsed>boost&&boostRate){s.boost=perkValue(s,9);boost=s.elapsed+24/boostRate}
    const g=gear(s)
    if(!s.sort)collect(s)
    let t=g.vac?1/(active/g.period+(1-active)/g.idle):g.period/active
    if(!s.sort&&full(s)){advance(s,sellDelay);startSort(s)}
    advance(s,s.sort||t)
  }
  if(active===.8)console.table(stages)
  return +(s.elapsed/3600).toFixed(2)
}
console.log('Final pickup',gear({mods:[3,3,3],rig:14}),sets.at(-1))
console.log('Focused',simulate(1,.3,15,.85),'Regular',simulate(.8,.8,45,.45),'Relaxed',simulate(.60,1.2,80,.22))
