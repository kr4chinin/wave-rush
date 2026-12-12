import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {networkInterfaces} from 'node:os';
import {createBoard,maxBody} from './leaderboard.mjs';
export {verifyRide} from './leaderboard.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const index=readFileSync(resolve(here,'index.html'),'utf8')
  .replace('<head>','<head><meta name="wave-board" content="/api/scores">');

export function openBoard(path=resolve(here,'data','scores.db')){
  if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});
  const db=new DatabaseSync(path);
  const handle=createBoard((query,...params)=>db.prepare(query).all(...params));
  const server=createServer(async(req,res)=>{
    function json(code,value){
      res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify(value));
    }
    try{
      const path=new URL(req.url,'http://localhost').pathname;
      if(req.method==='GET'&&(path==='/'||path==='/index.html')){
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'});
        res.end(index);return;
      }
      let body='';
      req.setEncoding('utf8');
      for await(const chunk of req){
        body+=chunk;
        if(body.length>maxBody)return json(413,{error:'Replay is too long'});
      }
      json(...handle({method:req.method,path,id:req.headers['x-rider'],contentType:req.headers['content-type'],body}));
    }catch{json(500,{error:'Could not process this ride'})}
  });
  server.once('close',()=>db.close());
  return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const host=process.env.HOST||'127.0.0.1';
  const server=openBoard(process.env.SCORE_DB);
  server.listen(Number(process.env.PORT||8787),host,()=>{
    const port=server.address().port;
    console.log('Wave Rush at http://127.0.0.1:'+port);
    if(host==='0.0.0.0')for(const iface of Object.values(networkInterfaces()).flat()){
      if(iface.family==='IPv4'&&!iface.internal)console.log('Same network: http://'+iface.address+':'+port);
    }
    console.log('Press Ctrl+C to stop. Scores stay on disk.');
  });
}
