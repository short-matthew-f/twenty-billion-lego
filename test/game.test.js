import test from 'node:test'
import assert from 'node:assert/strict'
import {loadGame,uncovered,clearedSet,reachable,duration,bonus,sparkDelay,perks,options,available,value,throughput,TOTAL,initial,gear,collect,full,startSort,price,buy,advance,rigs,sets,remaining} from '../src/game.js'
test('cash requires sorting, partial trays are allowed and bonuses pay once',()=>{
  const s=initial()
  assert.equal(collect(s),2)
  assert.equal(s.money,0)
  assert.equal(buy(s,0),false)
  assert.equal(remaining(s),TOTAL-2)
  startSort(s)
  assert.equal(collect(s),0)
  assert.equal(advance(s,3).earn,2)
  for(let i=0;i<2;i++){
    while(!full(s))collect(s,{x:0,y:0})
    startSort(s)
    assert.equal(advance(s,4).found.length,i)
  }
  assert.equal(s.money,42+sets[0].bonus)
  assert.ok(buy(s,0))
  assert.equal(s.money,42+sets[0].bonus-12)
})
test('all 15 tools increase output and every purchase is attainable',()=>{
  const s=initial()
  s.money=TOTAL+sets.reduce((a,i)=>a+i.bonus,0)
  const props=['batch','capacity','rate']
  for(let t=0;t<rigs.length;t++){
    assert.equal(s.rig,t)
    assert.equal(buy(s,3),false)
    for(let i=0;i<3;i++){
      for(let j=0;j<3;j++){
        const before=gear(s)[props[i]]
        assert.ok(buy(s,i))
        assert.ok(gear(s)[props[i]]>before)
      }
      assert.equal(buy(s,i),false)
    }
    const max=gear(s)
    if(t<rigs.length-1){
      assert.ok(buy(s,3))
      for(const p of props)assert.ok(gear(s)[p]>max[p])
    }
  }
  assert.equal(price(s,3),Infinity)
})
test('the final tray auto-sorts exactly the remaining pieces',()=>{
  const s={...initial(),rig:14,sold:TOTAL-78,boost:8}
  assert.equal(collect(s),78)
  assert.ok(s.sort>0)
  advance(s,5)
  assert.equal(s.sold,TOTAL)
  assert.equal(collect(s),0)
  assert.equal(remaining(s),0)
})
test('sets appear in order before the last sale',()=>{
  assert.equal(sets.length,45)
  sets.forEach((set,i)=>assert.ok(set.at<TOTAL&&set.at>(sets[i-1]?.at??0)&&set.bonus>0))
})
test('piece price, bulk orders and set appraisal stack with exact cents',()=>{
  const s=initial()
  s.money=500
  for(const i of [4,5,6])assert.ok(buy(s,i))
  s.tray=3
  assert.equal(value(s),3.3)
  s.tray=20
  assert.equal(value(s),22.66)
  startSort(s)
  const before=s.money
  assert.equal(advance(s,6).earn,22.66)
  assert.equal(s.money,before+22.66)
  s.tray=10
  s.exposed=0xfff // A fully uncovered kit in the second tray
  startSort(s)
  assert.equal(advance(s,6).earn,11+45)
})
test('permanent upgrades survive a tool change and are capped',()=>{
  const s=initial()
  s.money=1e12
  assert.equal(buy(s,11),false)
  const before=gear(s)
  for(let i=4;i<11;i++)assert.ok(buy(s,i))
  assert.ok(gear(s).period<before.period)
  s.mods=[3,3,3]
  assert.ok(buy(s,3))
  assert.deepEqual(s.perks,[1,1,1,1,1,1,1,0,0,0,0])
  s.rig=5
  const idle=gear(s).idle
  for(let i=4;i<12;i++){
    while(available(s,i))buy(s,i)
    assert.equal(s.perks[i-4],perks[i-4].tiers.length)
    assert.equal(buy(s,i),false)
  }
  assert.ok(gear(s).idle<idle)
})
test('every gear upgrade raises sustained output in every purchase order',()=>{
  for(let rig=0;rig<15;rig++)for(let m=0;m<64;m++)for(const speed of [0,6])for(const shoes of [0,1]){
    const s={...initial(),rig,mods:[m%4,(m>>2)%4,m>>4],money:1e12}
    s.perks[3]=speed
    s.perks[8]=shoes
    for(let i=0;i<=3;i++){
      const after=structuredClone(s)
      if(buy(after,i))assert.ok(throughput(after)>throughput(s))
    }
  }
})
test('a complete run can purchase all gear and all permanent upgrades',()=>{
  const s=initial()
  for(let step=0;step<200000&&s.sold<TOTAL;step++){
    for(const i of options)if(available(s,i))buy(s,i)
    collect(s,{x:0,y:0})
    if(full(s))startSort(s)
    advance(s,s.sort||gear(s).period)
  }
  assert.equal(s.sold,TOTAL)
  assert.equal(s.discovered,45)
  assert.equal(s.rig,14)
  assert.deepEqual(s.mods,[3,3,3])
  assert.deepEqual(s.perks,perks.map(p=>p.tiers.length))
})

test('extras work in older saves and can only be bought once',()=>{
  const s={...initial(),money:50000,perks:Array(8).fill(0),tray:20}
  const before=duration(s)
  assert.equal(price(s,12),35)
  assert.ok(buy(s,12))
  assert.ok(Math.abs(before-duration(s)-1.04*.1)<1e-9)
  assert.equal(buy(s,12),false)
  assert.equal(sparkDelay(s),24)
  assert.ok(buy(s,14))
  assert.equal(sparkDelay(s),22)
  assert.ok(buy(s,13))
  assert.ok(buy(s,6))
  assert.equal(bonus(s,{bonus:100}),140)
})

test('a dig opens the nearest part, never pays for digging elsewhere, and survives sale and reload',()=>{
  let s=initial()
  collect(s,{x:-.39,y:0})
  assert.equal(s.exposed,1<<5)
  collect(s,{x:.39,y:0})
  assert.equal(s.exposed,(1<<5)|(1<<9))
  const fraction=uncovered(s)
  for(let tray=0;tray<2;tray++){
    while(!full(s))collect(s,{x:1,y:.9})
    startSort(s)
    assert.deepEqual(advance(s,s.sort).found,[])
  }
  assert.ok(s.sold>sets[0].at)
  s=loadGame(JSON.parse(JSON.stringify(s)))
  assert.equal(uncovered(s),fraction)
  while(!full(s))collect(s,{x:0,y:0})
  assert.equal(clearedSet(s),sets[0])
  startSort(s)
  s=loadGame(JSON.parse(JSON.stringify(s)))
  assert.equal(advance(s,s.sort).earn,20+sets[0].bonus)
  assert.equal(s.discovered,1)
  assert.equal(s.exposed,0)
  assert.equal(reachable(s),null)
  collect(s,{x:0,y:0})
  assert.equal(s.exposed,0)
  startSort(s)
  assert.equal(advance(s,s.sort).earn,2)
})

test('old saves keep paid sets, new saves keep missed sets and no bonus is duplicated',()=>{
  const paid=loadGame({sold:sets[10].at,money:123})
  assert.equal(paid.discovered,11)
  assert.equal(paid.money,123)
  const missed=loadGame({...initial(),sold:sets[10].at})
  assert.equal(missed.discovered,0)
  assert.equal(reachable(missed),sets[0])
  assert.equal(loadGame({sold:TOTAL}).discovered,45)
})
