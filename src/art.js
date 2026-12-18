// Small illustrations shared by the HUD, workshop and install icons.
const svg=(id,body,view='0 0 80 80')=>`<svg class="art ${id}" aria-hidden="true" viewBox="${view}" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round">${body}</svg>`
const grad=(id,a,b)=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
export function block(color='#ff3526'){
  return svg('block',`<g fill="${color}">
    <path d="M5 27 50 12 76 27V54L31 71 5 55Z" stroke="#140e21" stroke-width="4"/>
    <path d="M5 27 31 42V71L5 55" fill="#530016" opacity=".49"/>
    <path d="M31 42 76 27V54L31 71" fill="#81001f" opacity=".22"/>
    <path d="M5 27 50 12 76 27 31 43Z" fill="#fff" opacity=".15"/>
    <path d="M6 27 31 43 75 27M31 43V69" fill="none" stroke="#fff" opacity=".37" stroke-width="2.2"/>
    ${[0,1,2,3,4,5].map(i=>`<g transform="translate(${18+i%3*15+12*Math.floor(i/3)} ${24-i%3*5+7*Math.floor(i/3)})">
      <ellipse rx="7" ry="4" cy="4" fill="#40041d" opacity=".5"/>
      <path d="M-6.4 0V4A6.4 3.7 0 0 0 6.4 4V0Z"/><path d="M-6.4 0V4A6.4 3.7 0 0 0 6.4 4V0Z" fill="#490019" opacity=".37"/>
      <ellipse rx="6.4" ry="3.6" stroke="#fff" stroke-opacity=".38" fill="${color}"/>
      <ellipse rx="6" ry="3" fill="white" opacity=".19"/>
    </g>`).join('')}</g>`)
}
const star='M40 20 46 32 60 34 50 44 52 58 40 51 28 58 30 44 20 34 34 32Z'
export const coin=svg('coin',`${grad('gold','#fff582','#ffad00')}<circle cx="40" cy="42" r="36" fill="#cf6800" stroke="#743207" stroke-width="3"/><circle cx="40" cy="38" r="34" fill="url(#gold)" stroke="#ffdf42" stroke-width="3"/><circle cx="40" cy="38" r="26" fill="#ffb507" stroke="#ed8800" stroke-width="3"/><path d="${star}" fill="#d77100"/><path d="${star}" transform="translate(0 -3)" fill="#fff38c"/>`)
export const tray=svg('tray',`${grad('bin','#41d9ff','#0988f6')}
<path d="M3 21 27 13 77 20 72 63 50 73 10 65Z" fill="#103283" stroke="#09152e" stroke-width="5"/>
<path d="M7 24 27 16 74 22 52 31Z" fill="#092558" stroke="#67e3ff" stroke-width="4"/>
<g style="opacity:var(--load,0)">
<path d="M12 22V13L24 10 37 13 37 24 23 28Z" fill="#ff4929" stroke="#862b1d" stroke-width="2"/>
<path d="M43 26V11L59 8 68 12 68 22 54 29Z" fill="#4de053" stroke="#105734" stroke-width="2"/>
<path d="M28 27V18L45 14 52 17 52 28 46 31Z" fill="#ffd834" stroke="#894309" stroke-width="2"/>
</g>
<path d="M5 24 52 32 50 71 10 64Z" fill="url(#bin)"/><path d="M52 32 76 22 71 62 50 71Z" fill="#0e58bd"/>
<path d="M4 22 52 30 52 39 4 31Z" fill="#41caff" stroke="#0c3883" stroke-width="1.6"/>
<path d="M52 30 77 20 77 29 52 39Z" fill="#1885f5"/><path d="M5 22 52 30 76 20" fill="none" stroke="#b4f8ff" stroke-width="3"/>
<path d="M17 40 19 58M26 42 27 60M36 44 36 61M44 45 44 62M59 43 58 60M67 40 66 56" stroke="#092964" opacity=".42" stroke-width="4" stroke-linecap="round"/>`)
export const arrows=svg('arrows',`${grad('arrow','#fff79b','#ffae00')}${[27,0].map(y=>`<g transform="translate(0 ${y})"><path d="M10 26 40 5 70 26V45L40 25 10 45Z" fill="#eb7b00" stroke="#392037" stroke-width="6"/><path d="M10 22 40 2 70 22V39L40 20 10 39Z" fill="url(#arrow)"/><path d="M11 22 40 3 69 22" fill="none" stroke="#fff8aa" stroke-width="3"/></g>`).join('')}`)
export const trophy=svg('trophy',`${grad('cup','#ffe858','#ff9d00')}
<path d="M22 19H6Q6 44 30 44M59 19H74Q74 44 51 44" fill="none" stroke="#6f2e09" stroke-width="10"/>
<path d="M22 18H6Q6 42 30 42M59 18H74Q74 42 51 42" fill="none" stroke="#ffbd1a" stroke-width="6"/>
<path d="M18 9H62Q62 46 45 49L45 58 56 64V71H24V64L35 58V49Q18 46 18 9Z" fill="url(#cup)" stroke="#813703" stroke-width="3"/>
<path d="M18 10H62" fill="none" stroke="#ffec75" stroke-width="8" stroke-linecap="round"/>
<path d="M24 16Q24 31 30 37" stroke="#ffffbc" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="${star}" transform="translate(16 5) scale(.63)" fill="#df7000"/>
<rect x="19" y="64" width="42" height="11" rx="3" fill="#ad4f1b" stroke="#461c2f" stroke-width="2"/>
<rect x="28" y="65" width="24" height="7" rx="1" fill="#ffd33e"/>`)
export const hand=svg('finger',`<path d="M26 40V13C26 3 39 3 39 13V32C40 23 51 24 51 32 54 25 64 29 63 38 67 33 76 36 74 47L68 66 61 74H30L9 47C4 37 14 32 20 39L26 45Z" stroke="#09132b" stroke-width="5" fill="#fff"/><path d="M39 33V42M51 32V42M63 38V45" stroke="#8597b7" stroke-width="3" stroke-linecap="round"/><path d="M32 67H59L66 55" stroke="#c0d5f2" fill="none" stroke-width="6"/>`)
// Build the album models from rows of coloured bricks.
const models=[
 ['  rr  ',' rwwr ','rrrrrr',' k  k '],
 ['    r   ','   rrr  ','  rrrrr ',' rrrrrrr','  byybb ','  bkkwb ',' ggggggg'],
 ['   r   ','  www  ','  waw  ','  www  ',' rwwwr ',' rkkkr ','  oyo  '],
 ['    k   ','   www  ','   waw  ','wwwwwwww',' rrrrrr ','  kkkk  ',' aaaaaa '],
 ['   b   ','  baw  ','bbbbbbb','   b   ','  rrr  '],
 ['w w   w w','www   www','wwwwwwwww','wwwwkwwww','wwwkkkwww','ggggggggg'],
 ['   p   ','   g  g',' g g  g',' g gggg',' ggg   ','   g   ','  ooo  ','  bbb  '],
 ['  k  rr ','  r  ww ',' rrrrrr ',' kkkkkk ','  w  w  '],
 ['   rr  ','  rrrr ','  kyyk ','   ww  ','   rr  ','  wwww ','  rrrr ',' bbbbbb'],
 [' pppppp ',' kkkkkk ',' kakpak ',' kkkkkk ','  y  r  ',' pppppp ',' pkkkkp '],
 ['kkkkkkkkk','    k    ','  rrrr  r',' raarrrrr','  rrrr   ','  k  k   ',' kkkkkk  '],
 ['  kkkk  ',' kwkkwk ',' kkyykk ','kkwwwwkk','kkwwwwkk',' kkkkkk ',' yy  yy '],
 ['      ggg ','g    ggygg','gg  gg   o','gggggg   y',' gggg     ','  g g     '],
 ['     kk ','   kkkk ',' kkkkkk ',' kkkkkk ',' wwwwww ',' k    k '],
 ['   a   y','   k  k ','  wwwk  ','  awa   ',' wwwwwww',' k  k  k']
]
export function model(item){
  const colors={r:'#ff4538',b:'#237fff',a:'#3be8ff',k:'#273354',w:'#f6fffc',y:'#ffd336',o:'#ff9329',g:'#45dc66',p:'#d550ff'}
  const rows=models[item.id%15],scale=70/Math.max(rows.length,rows[0].length)
  let tiles=''
  rows.forEach((row,y)=>[...row].forEach((c,x)=>{
    if(c===' ')return
    let color=colors[c]
    if(item.edition===1&&'brgp'.includes(c))color='#a3bddc'
    if(item.edition===2&&'brgpw'.includes(c))color='#ffc433'
    tiles+=`<g transform="translate(${x} ${y})"><path d="M0 0 .23 -.22H1.23V.78L1 1H0Z" fill="${color}"/><path d="M0 0 .23 -.22H1.23L1 0Z" fill="white" opacity=".46"/><path d="M1 0 1.23 -.22V.78L1 1Z" opacity=".35"/><rect width="1" height="1" stroke="#101730" fill="none" stroke-width=".06" opacity=".3"/></g>`
  }))
  return svg('model',`<g transform="translate(${39-rows[0].length*scale/2} ${42-rows.length*scale/2}) scale(${scale})">${tiles}</g>`)
}
