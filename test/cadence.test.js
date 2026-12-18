import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,advance,collect,startSort,gear,buy,FREE_AFTER,throughput,rigs,TOTAL} from '../src/game.js'
import {simulate,profiles} from './simulate.js'

test('free upgrades count work, survive reload, and never charge for gear',()=>{
  let s=initial()
  advance(s,1000)
  assert.equal(s.work,0)
  collect(s)
  advance(s,1000)
  assert.equal(s.work,5)
  s.work=FREE_AFTER-1
  s.money=45
  assert.ok(startSort(s))
  advance(s,.5)
  s=JSON.parse(JSON.stringify(s))
  assert.equal(s.work,FREE_AFTER-.5)
  assert.equal(buy(s,3),false)
  const sale=advance(s,s.sort)
  assert.equal(s.money,47)
  assert.equal(sale.upgrade.name,'Pickup 1/3')
  assert.equal(gear(s).batch,3)
  assert.equal(s.work,0)
  assert.ok(sale.upgrade.gain>0)
  assert.equal(advance(s,.1),undefined)
})
test('a paid upgrade restarts the clock, with no bonus just before the boundary',()=>{
  const s={...initial(),tray:15,money:200}
  startSort(s)
  s.work=FREE_AFTER-s.sort-.01
  assert.equal(advance(s,s.sort).upgrade,null)
  assert.ok(buy(s,4))
  assert.equal(s.work,0)
})
test('the award improves the lowest level, then tools, then Overdrive',()=>{
  const s={...initial(),mods:[3,2,3]}
  function award(){
    const previous=throughput(s)
    s.work=FREE_AFTER
    collect(s)
    startSort(s)
    const {upgrade}=advance(s,s.sort)
    assert.ok(throughput(s)>previous)
    return upgrade.name
  }
  assert.equal(award(),'Carry capacity 3/3')
  assert.equal(award(),rigs[1])
  s.rig=14
  s.mods=[3,3,3]
  assert.equal(award(),'Overdrive 1')
  assert.equal(award(),'Overdrive 2')
  s.work=FREE_AFTER
  s.sold=TOTAL-1
  collect(s)
  assert.equal(advance(s,s.sort).upgrade,null)
  assert.equal(s.sold,TOTAL)
})
test('no simulated run has five minutes between upgrades, even without shopping',()=>{
  for(const profile of profiles)for(const strategy of ['all','gear','none']){
    const run=simulate(profile,strategy)
    const id=profile.name+' / '+strategy
    assert.ok(run.longest<=300,id+' gap '+run.longest+'s')
    if(strategy==='none')assert.equal(run.paid,0)
    if(strategy==='all')assert.equal(run.found,45,id+' collection')
    if(strategy==='all'&&!profile.handsFree)assert.ok(run.hours>=4&&run.hours<=6,id+' duration '+run.hours+'h')
  }
})
