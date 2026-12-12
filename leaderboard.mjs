import {Run} from './src/physics.js';
import {Run as FirstEdition} from './legacy-physics.mjs';

const validName=name=>typeof name==='string'&&/^[a-zA-Z0-9_]{2,12}$/.test(name);
const byScore='ORDER BY score DESC, achieved ASC, rowid ASC';
export const maxBody=400000;
export function verifyRide(data,trace){
  if(!validName(data?.name))return false;
  const {ticks,inputs,score}=data;
  if(!Number.isSafeInteger(ticks)||ticks<1||ticks>432000||!Number.isSafeInteger(score)||
    !Array.isArray(inputs)||inputs.length>48000)return false;
  let previous=0;
  for(const value of inputs){
    if(!Number.isSafeInteger(value)||value<previous||value>=ticks*3)return false;
    previous=value-value%3;
  }
  if(data.rules!==undefined&&data.rules!==2)return false;
  const ride=data.rules===2?new Run():new FirstEdition();
  let i=0;
  while(!ride.ended&&ride.tick<ticks){
    // Keep only a position sample every 100ms, never publish a rider ID or raw inputs.
    if(trace&&ride.tick%12===0)trace.push(Math.round(ride.x*1000),Math.round(ride.y*1000),Math.round(ride.tilt*100));
    while(i<inputs.length&&Math.floor(inputs[i]/3)===ride.tick)ride.input(inputs[i++]%3);
    ride.update();
  }
  return ride.ended&&ride.tick===ticks&&ride.score===score&&i===inputs.length;
}

// Both hosting targets use the same statements, order of ties and replay verifier.
export function createBoard(sql){
  sql('CREATE TABLE IF NOT EXISTS riders (id TEXT PRIMARY KEY,name TEXT NOT NULL,score INTEGER NOT NULL,achieved INTEGER NOT NULL)');
  sql('CREATE INDEX IF NOT EXISTS best_first ON riders(score DESC, achieved ASC)');
  sql('CREATE TABLE IF NOT EXISTS ghost (slot INTEGER PRIMARY KEY, trace TEXT NOT NULL)');
  const leader=()=>sql('SELECT id,name,score FROM riders '+byScore+' LIMIT 1')[0];
  function standings(id){
    const top=sql('SELECT id,name,score FROM riders '+byScore+' LIMIT 10')
      .map(row=>({name:row.name,score:row.score,mine:row.id===id}));
    const own=sql('SELECT score,place FROM (SELECT id,score,row_number() OVER ('+byScore+') AS place FROM riders) WHERE id=?',id)[0]??null;
    const ahead=own?.place>1?sql('SELECT name,score FROM riders '+byScore+' LIMIT 1 OFFSET ?',own.place-2)[0]:null;
    return {top,own,ahead};
  }
  return function handle({method,path,id,contentType,body}){
    if(method==='GET'&&path==='/api/standings'){
      return [200,{top:sql('SELECT name,score FROM riders '+byScore+' LIMIT 10')}];
    }
    if(method==='GET'&&path==='/api/ghost'){
      return [200,{trace:JSON.parse(sql('SELECT trace FROM ghost WHERE slot=1')[0]?.trace||'[]')}];
    }
    if(path!=='/api/scores')return [404,{error:'Not found'}];
    if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id))return [400,{error:'Choose a rider'}];
    if(method==='GET')return [200,standings(id)];
    if(!['POST','PATCH'].includes(method))return [405,{error:'Use GET, PATCH or POST'}];
    if(!/^application\/json(?:\s*;|$)/i.test(contentType||''))return [415,{error:'JSON expected'}];
    if(body.length>maxBody)return [413,{error:'Replay is too long'}];
    let data;
    try{data=JSON.parse(body)}catch{return [400,{error:'Invalid request'}]}
    if(method==='PATCH'){
      if(!validName(data?.name))return [400,{error:'Invalid name'}];
      sql('UPDATE riders SET name=? WHERE id=?',data.name,id);
    }else{
      const trace=[];
      if(!verifyRide(data,trace))return [422,{error:'Ride did not match replay'}];
      const high=leader()?.score??0;
      sql(`INSERT INTO riders(id,name,score,achieved) VALUES (?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET name=excluded.name,score=excluded.score,achieved=excluded.achieved
        WHERE excluded.score>riders.score`,id,data.name,data.score,Date.now());
      if(data.score>high)sql('INSERT OR REPLACE INTO ghost(slot,trace) VALUES(1,?)',JSON.stringify(trace));
    }
    return [200,standings(id)];
  };
}
