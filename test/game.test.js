import test from 'node:test'
import assert from 'node:assert/strict'
import {TOTAL,initial,gear,collect,full,startSort,price,buy,advance,rigs,sets,remaining} from '../src/game.js'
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
    while(!full(s))collect(s)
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
