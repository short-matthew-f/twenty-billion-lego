// A separate trail of objects tells the story of the warehouse. The depth
// is in collected bricks, independent of the speed of the current tool.
export const finds=[
  [120,'Wedding ring','A tiny inscription reads “M + J, Bay 20”. Someone spent a lot of time back here.',
    ['   awa   ','  awwwa  ','   aaa   ','  yyyyy  ',' y     y ',' y     y ','  yyyyy  ']],
  [3600,'Fossilized sandwich','The lunch bag is dated 1987. The pickle is apparently structural.',
    ['  ooooo ',' owwwwwo','owwwwwwo','gggggggg',' rrrrrr ','yyyyyyyy',' oooooo ']],
  [180000,'Car keys','The tag says “FORKLIFT”. That explains the parking space.',
    ['  www   ',' w   w  ','  www   ','   kkk  ','   kyk  ','   kkk  ','    w   ','    ww  ','    w   ','    ww  ']],
  [3200000,'Time clock','Two cards are punched in. Neither builder ever clocked out.',
    ['  rrr  ',' kkkkk ','kwwwwwk','kwwrwwk','kwwrrwk',' kwwwk ','  kkk  ',' k   k ']],
  [45000000,'Order book','A coffee stain hides the decimal point. The order went out for twenty billion bricks.',
    [' kkkkkk ',' rwwwwwk',' rbbwwwk',' rwwwwwk',' rbbbbwk',' rwwwwwk',' rbbbwwk',' rwwwwwk',' kkkkkk ']],
  [300000000,'Signal lamp','A switch labelled “Night service” still works. Somewhere behind the wall, a train whistles.',
    [' kkk ',' krk ',' kkk ',' kyk ',' kkk ',' kgk ',' kkk ','  w  ',' kkk ']],
  [950000000,'City plans','A folded blueprint shows a station, a river and a skyline. The whole city fits behind the loading door.',
    ['wwwwwwwww','wbbbbbbbw','wbwbbwbbw','wbwbwwwbw','wbwbwbwbw','wbbbbbbbw','waaabbabw','wwwwwwwww']],
  [2500000000,'Crane hook','A note on the cable says “Lift the roof off last”. The dust on it smells like a model railway.',
    ['  kk   ',' oyoyo ',' yoyoy ','  kkk  ','   k   ','  ww   ',' w   w ','  www  ']],
  [5500000000,'Backup battery','The lights beyond the shutter flicker on. The last job is to move a very heavy pallet.',
    [' kk  kk ','wwwwwwww','kggggggk','kgggyggk','kggyyggk','kgggyggk','kggggggk','kkkkkkkk']],
  [11200000000,'The entire forklift','The keys fit. Behind the pallet is a brass button marked “Open Bay 20”.',
    ['  kkkk k   ','  ka k k   ','  ka k k   ','yykkkk k   ','yyyyyyyy   ','oyyyyyok   ',' kk  kkwwww',' kk  kk    ']]
].map(([buriedUntil,name,story,pattern],i)=>({id:45+i,edition:0,index:i,buriedUntil,name,story,pattern}))

export const modes=[
  ['Wide','Full speed · broad sweep'],
  ['Deep','Narrow cut · faster digs and landslides'],
  ['Scan','Finds sets early · tracks lost objects']
]
export const chapters=[
  [0,'Intake bay','A wall of bricks fills the unit.'],
  [15000,'Dispatch shelves','Every crate has the same destination. Bay 20.'],
  [4000000,'Night workshop','Two workstations, a blueprint and a lamp someone forgot to turn off.'],
  [400000000,'The shutter','A locked loading door emerges from the far pile.'],
  [12000000000,'Bay 20','Recover every lost object to move the pallet and open the door.']
]
export function chapter(s){return chapters.findLastIndex(([at])=>s.sold>=at)}
export function canOpen(s){return s.lost===finds.length&&s.sold>=chapters.at(-1)[0]}
export function depthFor(s,item){
  if(!item)return Infinity
  return s.mode===2&&s.rig>=5?Math.ceil(item.buriedUntil*.92):item.buriedUntil
}
