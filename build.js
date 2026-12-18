import {build} from 'esbuild'
import {copyFileSync as copy,mkdirSync} from 'node:fs'
mkdirSync('docs',{recursive:true})
await build({entryPoints:['src/main.js'],bundle:true,minify:true,loader:{'.svg':'text'},format:'esm',outfile:'docs/game.js'})
for(const file of ['index.html','game.css'])copy('src/'+file,'docs/'+file)
copy('node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2','docs/lilita.woff2')
copy('node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2','docs/nunito.woff2')
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {block} from './src/art.js'
const svg=block().replace('<svg ','<svg width="1024" height="1024" ')
const logo=await loadImage(Buffer.from(svg))
for(const size of [180,192,512,'maskable']){
  const n=+size||512
  const canvas=createCanvas(n,n)
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#101c33';ctx.fillRect(0,0,n,n)
  ctx.translate(n/2,n/2);ctx.rotate(-.18)
  const w=n*(size==='maskable'?.8:1)
  ctx.drawImage(logo,-w/2,-w/2,w,w)
  writeFileSync('docs/'+(size==='maskable'?size:'icon-'+n)+'.png',canvas.toBuffer('image/png'))
}
copy('src/manifest.webmanifest','docs/manifest.webmanifest')
if(existsSync('src/warehouse.jpg'))copy('src/warehouse.jpg','docs/warehouse.jpg')
const assets=['index.html','game.css','game.js','lilita.woff2','nunito.woff2','icon-180.png','icon-192.png','icon-512.png','maskable.png','manifest.webmanifest','warehouse.jpg'].filter(name=>existsSync('docs/'+name))
const hash=createHash('sha256')
for(const file of assets)hash.update(readFileSync('docs/'+file))
writeFileSync('docs/sw.js',readFileSync('src/sw.js','utf8').replace('VERSION',hash.digest('hex').slice(0,12)).replace('ASSETS',JSON.stringify(['./',...assets])))
writeFileSync('docs/.nojekyll','')
writeFileSync('docs/licenses.txt',['three','lucide-static','@fontsource/lilita-one','@fontsource-variable/nunito'].map(name=>name+'\n'+readFileSync('node_modules/'+name+'/LICENSE','utf8')).join('\n\n'))
