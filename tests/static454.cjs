'use strict';
// Firefox may load importScripts directly rather than through Playwright's page route.
// Serve the same unmodified local resources on a fresh loopback origin for each test.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
module.exports=async function serve454(dir='chrome'){
  const root=fs.realpathSync(dir);
  const server=http.createServer((req,res)=>{
    const name=req.url.split('?')[0];
    if(req.method==='GET'&&/^\/(?:data\/)?[\w.-]+\.(js|json)$/.test(name)){
      const file=path.join(root,name);
      if(fs.existsSync(file)&&fs.realpathSync(file)===file&&fs.statSync(file).isFile()){
        res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript':'application/json','Cache-Control':'no-store'});
        return res.end(fs.readFileSync(file));
      }
    }
    res.writeHead(404);res.end();
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  server.unref();
  return 'http://127.0.0.1:'+server.address().port;
};
