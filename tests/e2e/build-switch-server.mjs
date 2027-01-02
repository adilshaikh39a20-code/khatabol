import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const roots={v113:process.env.BUILD_V113_DIR,v114:process.env.BUILD_V114_DIR};
if(!roots.v113||!roots.v114)throw new Error('BUILD_V113_DIR and BUILD_V114_DIR are required');
let active='v113';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
http.createServer((req,res)=>{
 if(req.method==='POST'&&req.url==='/__switch'){let body='';req.on('data',c=>body+=c);req.on('end',()=>{const target=body.trim();if(!Object.hasOwn(roots,target)){res.writeHead(400);res.end('unknown build');return;}active=target;res.writeHead(204,{'Cache-Control':'no-store'});res.end();});return;}
 const url=new URL(req.url||'/','http://127.0.0.1:4176');const root=path.resolve(roots[active]);let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
 if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 if(!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(root,'index.html');
 if(!fs.existsSync(file)){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':path.basename(file)==='sw.js'?'no-cache':'no-store'});fs.createReadStream(file).pipe(res);
}).listen(4176,'127.0.0.1',()=>console.log('Build switch server on 4176'));
