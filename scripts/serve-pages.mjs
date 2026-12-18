// Test-only static file server: mount the export at its deployed project path.
import {createServer} from "node:http";
import {createReadStream,statSync} from "node:fs";
import {resolve,sep,extname} from "node:path";
const root=resolve("out"),base=process.env.ATLAS_PAGES_BASE_PATH??"/atlas",port=Number(process.env.ATLAS_PAGES_PORT??4173);
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".json":"application/json",".geojson":"application/geo+json",".txt":"text/plain; charset=utf-8",".woff2":"font/woff2"};
createServer((req,res)=>{
  try{
    if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405).end();return;}
    const url=new URL(req.url,"http://localhost");
    if(!url.pathname.startsWith(base+"/")){res.writeHead(404).end();return;}
    let file=resolve(root,"."+decodeURIComponent(url.pathname.slice(base.length)));
    if(file!==root&&!file.startsWith(root+sep)){res.writeHead(404).end();return;}
    if(statSync(file).isDirectory())file=resolve(file,"index.html");
    if(!statSync(file).isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{"Content-Type":mime[extname(file)]||"application/octet-stream"});
    if(req.method==="HEAD"){res.end();return;}
    createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end();}
}).listen(port,"127.0.0.1",()=>console.log("Static export preview listening on "+port));
