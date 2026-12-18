import {rigs} from '../src/game.js'
import {profiles,simulate} from './simulate.js'

function clock(t){
  const seconds=Math.ceil(t)
  return Math.floor(seconds/60)+'m '+String(seconds%60).padStart(2,'0')+'s'
}
const rows=[]
for(const strategy of ['all','gear','none'])for(const profile of profiles){
  const {stages,hours,paid,free,found,median,longest}=simulate(profile,strategy)
  if(strategy==='all'&&profile.name==='Regular'){
    console.table(stages.map(({rig,minutes,sold})=>({tool:rigs[rig],minutes,sold})))
  }
  rows.push({play:profile.name,shop:strategy,hours:+hours.toFixed(2),paid,free,found,median:clock(median),longest:clock(longest)})
}
console.table(rows)
