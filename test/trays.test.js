import test from 'node:test'
import assert from 'node:assert/strict'
import {AUTO,VAC,TOTAL,initial,loadGame,buy,collect,gear,gathered,canCollect,startSort,advance,remaining,sets,bonus,pickupDelay,throughput} from '../src/game.js'

test('buying the scoop during a glove sale opens tray 2 immediately',()=>{
  const s={...initial(),rig:AUTO-1,mods:[3,3,3],money:10000}
  const first=collect(s)
  assert.ok(startSort(s))
  assert.equal(collect(s),0)
  assert.ok(buy(s,3))
  assert.equal(s.trayId,2)
  assert.equal(collect(s),gear(s).batch)
  assert.equal(gathered(s),first+s.tray)
  assert.equal(advance(s,s.sort).pieces,first)
  assert.equal(s.tray,gear(s).batch)
})

test('a pre-update sort restores its remaining timer, switches once and pays once',()=>{
  const s=loadGame({rig:AUTO,tray:123,sort:.75,sold:1000})
  assert.equal(remaining(s),TOTAL-1123)
  assert.equal(s.trayId,2)
  const n=collect(s)
  advance(s,.25)
  const restored=loadGame(JSON.parse(JSON.stringify(s)))
  assert.equal(restored.sort,.5)
  assert.equal(restored.trayId,2)
  assert.equal(advance(restored,.5).pieces,123)
  assert.equal(restored.tray,n)
  advance(restored,2)
  assert.equal(restored.sold,1123)
  assert.equal(restored.money,123)
})

test('a set exposed while sorting pays only with the tray that freed it',()=>{
  const s={...initial(),rig:AUTO,money:10000}
  const cap=gear(s).capacity
  s.tray=cap-1
  collect(s)
  assert.equal(s.trayId,2)
  assert.equal(s.job.pieces,cap)
  assert.equal(s.tray,0)
  s.exposed=0x7ff
  collect(s,{x:0,y:0})
  while(canCollect(s))collect(s)
  assert.equal(collect(s),0)
  assert.equal(s.queued,true)
  assert.equal(gathered(s),2*cap)
  assert.ok(buy(s,1))
  const restored=loadGame(JSON.parse(JSON.stringify(s)))
  assert.equal(canCollect(restored),false)
  const first=advance(restored,restored.sort)
  assert.equal(first.earn,cap)
  assert.deepEqual(first.found,[])
  assert.equal(restored.trayId,1)
  assert.equal(restored.job.pieces,cap)
  assert.ok(restored.job.bulk)
  assert.ok(collect(restored))
  const second=advance(restored,restored.sort)
  assert.deepEqual(second.found,[sets[0]])
  assert.equal(second.earn,cap+bonus(restored,sets[0]))
  assert.equal(restored.discovered,1)
  assert.equal(restored.sold,2*cap)
})

test('the last partial tray queues behind a vacuum sale and finishes exactly once',()=>{
  const s={...initial(),rig:VAC,discovered:45}
  const cap=gear(s).capacity
  s.sold=TOTAL-cap-7
  s.tray=cap-1
  assert.equal(collect(s),1)
  assert.equal(collect(s),7)
  assert.equal(remaining(s),0)
  assert.equal(advance(s,s.sort).pieces,cap)
  assert.equal(collect(s),0)
  assert.equal(advance(s,s.sort).pieces,7)
  assert.equal(s.sold,TOTAL)
  assert.equal(s.money,cap+7)
  assert.equal(s.job,null)
  assert.equal(advance(s,10),undefined)
})

test('a held scoop starts gathering again before the sorter finishes',()=>{
  const s={...initial(),rig:AUTO}
  const g=gear(s)
  let seconds=0
  while(!s.job){
    const n=collect(s),delay=pickupDelay(g,n)
    advance(s,delay)
    seconds+=delay
  }
  assert.ok(Math.abs(g.capacity/seconds-throughput(s))<1e-6)
  assert.ok(collect(s))
  assert.equal(s.sold,0)
})
