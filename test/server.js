import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'

export async function serve(){
  let offline=false
  const server=createServer((req,res)=>{
    if(offline){req.socket.destroy();return}
    const path=req.url==='/'?'index.html':req.url.slice(1)
    const mime={html:'text/html',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json',woff2:'font/woff2',jpg:'image/jpeg',png:'image/png'}
    try{
      if(!/^[a-z0-9.-]+$/.test(path))throw Error()
      res.setHeader('Content-Type',mime[path.split('.').at(-1)])
      res.end(readFileSync('docs/'+path))
    }catch{res.writeHead(404);res.end()}
  })
  if(!process.env.URL)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))

  return {url:process.env.URL||'http://127.0.0.1:'+server.address().port+'/',server,setOffline(v){offline=v}}
}
