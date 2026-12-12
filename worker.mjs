import {DurableObject} from 'cloudflare:workers';
import {createBoard,maxBody} from './leaderboard.mjs';

const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
export class SurfBoard extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    this.handle=createBoard((query,...params)=>ctx.storage.sql.exec(query,...params).toArray());
  }
  async fetch(request){
    let body='';
    if(request.body){
      const reader=request.body.getReader();
      const decoder=new TextDecoder();
      let bytes=0;
      while(true){
        const {value,done}=await reader.read();
        if(done)break;
        bytes+=value.byteLength;
        if(bytes>maxBody){await reader.cancel();return json({error:'Replay too long'},413)}
        body+=decoder.decode(value,{stream:true});
      }
      body+=decoder.decode();
    }
    const info={method:request.method,path:new URL(request.url).pathname,
      id:request.headers.get('X-Rider'),contentType:request.headers.get('Content-Type'),body};
    const [status,data]=this.handle(info);
    return json(data,status);
  }
}
export default {
  fetch(request,env){
    const url=new URL(request.url);
    if(!['/api/scores','/api/standings','/api/ghost'].includes(url.pathname))return json({error:'Not found'},404);
    const league=url.searchParams.get('crew')==='practice'?'practice':'ocean';
    return env.BOARDS.getByName(league).fetch(request);
  }
};
