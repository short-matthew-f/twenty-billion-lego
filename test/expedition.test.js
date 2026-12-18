import assert from 'node:assert/strict'
import test from 'node:test'
import {finds,chapter,canOpen,depthFor} from '../src/expedition.js'
import {initial,TOTAL,loadGame,gear,sets,ROLLER,VAC,rigs,sections,excavate,hunt,keepFind,sweep,bonus} from '../src/game.js'
import {simulate,profiles} from './simulate.js'
const center={x:0,y:0}

test('old roller saves keep progress, and vacuum modes change speed, aim and depth',()=>{
  const s=loadGame({rig:ROLLER,mods:[2,1,0],money:1700})
  assert.equal(rigs[s.rig],'Brick roller')
  assert.deepEqual(s.mods,[2,1,0])
  assert.equal(s.mode,0)
  assert.equal(s.lost,0)
  s.rig=VAC
  const wide=gear(s)
  excavate(s,center)
  assert.equal(sections(s.exposed),2)
  s.mode=1
  assert.ok(gear(s).period>wide.period)
  excavate(s,center)
  assert.equal(sections(s.exposed),6)
  s.mode=2
  excavate(s,{x:.88,y:0})
  assert.equal(sections(s.exposed),8)
})

test('objects keep their own partial dig across mode changes and save reloads',()=>{
  const s=loadGame({...initial(),sold:112,rig:VAC,discovered:1})
  assert.equal(hunt(s),null)
  s.mode=2
  assert.equal(depthFor(s,finds[0]),111)
  assert.equal(hunt(s),finds[0])
  excavate(s,center)
  s.sold=235;s.mode=0
  assert.equal(hunt(s),sets[1])
  excavate(s,{...center,id:finds[0].id})
  assert.equal(s.exposed,0)
  const copy=loadGame(JSON.parse(JSON.stringify(s)))
  copy.mode=2
  assert.equal(hunt(copy),finds[0])
  assert.equal(sections(copy.trace),2)
  for(let i=0;i<7;i++)excavate(copy,center)
  assert.equal(keepFind(copy),finds[0])
  assert.equal(copy.trace,0)
  assert.equal(keepFind(copy),null)
  assert.equal(hunt(copy),sets[1])
})
test('Bay 20 needs the forklift and 12 billion sold, and the final sweep cannot duplicate a sale',()=>{
  const s={...initial(),rig:14,sold:12e9-1,lost:10,discovered:44}
  assert.equal(chapter(s),3)
  assert.equal(canOpen(s),false)
  s.sold++;s.lost=9
  assert.equal(chapter(s),4)
  assert.equal(canOpen(s),false)
  assert.equal(sweep(s,center),undefined)
  s.sold=TOTAL
  const prizes=[]
  for(let i=0;i<60;i++){
    const item=sweep(s,center)
    if(item)prizes.push(item)
  }
  assert.deepEqual(prizes,[sets[44],finds[9]])
  assert.equal(s.money,bonus(s,sets[44]))
  assert.equal(s.sold,TOTAL)
  assert.equal(s.tray,0)
  assert.equal(canOpen(s),true)
  assert.equal(hunt(s),null)
})
test('regular play with every vacuum mode recovers all sets and lost objects within the planned duration',()=>{
  for(const mode of [0,1,2]){
    const run=simulate(profiles[1],'all',mode)
    assert.equal(run.found,45)
    assert.equal(run.objects,10)
    assert.ok(run.hours>=4&&run.hours<=6)
    assert.ok(run.longest<=300)
  }
})
