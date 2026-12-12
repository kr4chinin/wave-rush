const practice=new URLSearchParams(location.search).get('crew')==='practice';
const prefix=practice?'wave-rush.practice.':'wave-rush.';
const store={
  get(key){try{return localStorage.getItem(prefix+key)}catch{return null}},
  set(key,value){try{localStorage.setItem(prefix+key,value);return true}catch{return false}},
  read(key,fallback){try{return JSON.parse(this.get(key))??fallback}catch{return fallback}}
};
const endpoint=document.querySelector('meta[name="wave-board"]')?.content;
const boardURL=path=>path+(practice?'?crew=practice':'');
const riders=store.read('riders',[]);
let profile,latest=null,refreshId=0,storageOK=true,ghost=[],ghostScore=0;
const escapeName=name=>name.toUpperCase().replaceAll('_','-');
const number=n=>n.toLocaleString('en-US');
function persist(){
  storageOK=store.set('riders',JSON.stringify(riders))&&store.set('current',profile.name);
}
function chooseRider(name){
  profile=riders.find(p=>p.name.toLowerCase()===name.toLowerCase());
  if(!profile){
    const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    profile={name,id,score:0};
    riders.push(profile);
  }
  persist();latest=null;
}
chooseRider(store.get('current')||['Reef','Bay','Tide','Fin','Cove','Kai'][Math.floor(Math.random()*6)]+(Math.floor(Math.random()*900)+100));
function deviceBoard(){
  const rows=riders.filter(p=>p.score>0).sort((a,b)=>b.score-a.score||a.date-b.date);
  const rank=rows.indexOf(profile)+1;
  return {top:rows.slice(0,10).map(row=>({name:row.name,score:row.score,mine:row===profile})),
    own:rank?{score:profile.score,place:rank}:null,ahead:rank>1?rows[rank-2]:null};
}
function renderRanks(data,scope){
  $('boardInfo').textContent=scope;
  $('ranking').replaceChildren();
  $('noRides').hidden=data.top.length>0;
  data.top.forEach((row,index)=>{
    const li=document.createElement('li');
    if(row.mine)li.className='mine';
    for(const text of ['#'+(index+1),row.name,number(row.score)]){
      const b=document.createElement('b');b.textContent=text;li.append(b);
    }
    $('ranking').append(li);
  });
  $('myRank').textContent=data.own?'Your rank #'+data.own.place+'  ·  Best '+number(data.own.score):'Ride as '+profile.name+' to set a score';
}
function renderLeader(){
  const lead=latest?.top[0];
  $('record').classList.toggle('longScore',profile.score>=100000);
  $('record').setAttribute('aria-label','Best '+number(profile.score)+'. Open leaderboard');
  $('leader').hidden=!lead;
  if(lead)$('leader').textContent='#1 '+lead.name+' '+number(lead.score);
  if(mode==='menu')label($('best'),profile.score,gold,true);
}
function renderResult(){
  const rank=latest?.own?.place,ahead=latest?.ahead;
  label($('resultBest'),'BEST '+profile.score,mint);
  if(rank&&endpoint)$('saved').textContent=profile.name+'  ·  Rank #'+rank;
  const gap=ahead?ahead.score+1-latest.own.score:0;
  $('gap').textContent=ahead?number(gap)+(gap===1?' point':' points')+' to pass '+ahead.name:
    rank===1&&endpoint?'You lead the pack!':'';
}
function editRider(){
  const name=$('riderName').value.trim();
  if(!/^[A-Za-z0-9_]{2,12}$/.test(name))return;
  $('riderName').blur();
  if(!endpoint&&mode==='board'){
    chooseRider(name);latest=deviceBoard();
    if(fromBoard==='over')fromBoard='menu';
  }else{
    const old=riders.find(p=>p!==profile&&p.name.toLowerCase()===name.toLowerCase());
    if(old){$('saved').textContent='That rider already exists on this device.';return}
    profile.name=name;persist();
    if(endpoint){
      const key='pending.'+profile.id,pending=store.read(key,null);
      if(pending)store.set(key,JSON.stringify({...pending,name}));
      store.set('rename.'+profile.id,name);
      syncBoard();
    }else{
      latest=deviceBoard();$('saved').textContent='Saved on device as '+name;
    }
  }
  if(mode==='board')renderRanks(latest||deviceBoard(),'Rider saved · '+profile.name);
  if(mode==='over')renderResult();
  renderLeader();sound.fx('button');
  return true;
}
async function loadGhost(){
  const lead=latest?.top[0];
  if(!endpoint||!lead||!$('ghostEnabled').checked){ghost=[];ghostScore=0;return}
  if(ghostScore===lead.score)return;
  try{
    const r=await fetch(boardURL('/api/ghost'));
    if(!r.ok)return;
    const data=await r.json();
    if(lead.score===latest?.top[0]?.score&&$('ghostEnabled').checked){
      ghost=data.trace;ghostScore=lead.score;
    }
  }catch{ghost=[];ghostScore=0}
}
function drawGhost(ride){
  if(!ghost.length||ride.ended)return;
  const pos=ride.tick/12,i=Math.floor(pos)*3;
  if(i+5>=ghost.length)return;
  const lerp=j=>ghost[i+j]+(ghost[i+j+3]-ghost[i+j])*(pos%1);
  const x=playerX+(lerp(0)/1000-ride.x)*unit,y=surfY(lerp(1)/1000);
  if(x<-board||x>W+board||Math.hypot(x-playerX,y-surfY(ride.y))<board*.36)return;
  // Interpolate across the angle wrap without adding a spurious full rotation.
  const angle=ghost[i+2]/100,delta=ghost[i+5]/100-angle;
  g.save();g.globalAlpha=.61;
  rider(x,y,board,angle+Math.atan2(Math.sin(delta),Math.cos(delta))*(pos%1),ghostSprite());
  g.restore();
}
async function syncBoard(){
  if(!endpoint)return;
  const rider=profile,key='pending.'+rider.id,renameKey='rename.'+rider.id;
  const rename=store.get(renameKey),payload=rider.pending||store.read(key,null);
  const token=++refreshId;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8500);
  try{
    const request=async(method,data)=>{
      const response=await fetch(boardURL(endpoint),{method,signal:controller.signal,
        headers:{'X-Rider':rider.id,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
      if(!response.ok)throw new Error('Board unavailable');
      return response.json();
    };
    let data;
    if(payload){
      data=await request('POST',{...payload,name:rider.name});
      if(store.read(key,null)?.score===payload.score)store.set(key,'null');
      if(rider.pending===payload)delete rider.pending;
    }
    if(rename){
      data=await request('PATCH',{name:rename});
      if(store.get(renameKey)===rename)store.set(renameKey,'');
    }
    if(!data)data=await request('GET');
    if(rider!==profile||token!==refreshId)return;
    latest=data;
    if(data.own&&data.own.score>rider.score)rider.score=data.own.score;
    persist();
    renderLeader();loadGhost();
    if(mode==='play'&&!lesson&&!rivals.length)loadRivals();
    if(mode==='board')renderRanks(data,practice?'Practice · Top 10':'Shared leaderboard · Top 10');
    if(mode==='over'||mode==='wipeout')renderResult();
  }catch{
    if(rider!==profile||token!==refreshId)return;
    if(mode==='board')renderRanks(deviceBoard(),'Shared board offline · Device scores');
    $('saved').textContent=storageOK?(payload||rename?'Saved on device · Sync pending':'Shared board offline · Saved locally'):'Score could not be saved';
  }finally{clearTimeout(timer)}
}
function saveRide(ride,inputs){
  const improved=ride.score>profile.score;
  if(improved){
    profile.score=ride.score;profile.date=Date.now();persist();
  }
  $('saved').textContent=storageOK?'Saved on device as '+profile.name:'Session only · Storage unavailable';
  if(endpoint){
    const key='pending.'+profile.id;
    const high=Math.max(latest?.own?.score||0,store.read(key,null)?.score||0);
    if(ride.score>high){
      const post={rules:2,name:profile.name,score:ride.score,ticks:ride.tick,inputs};
      if(!store.set(key,JSON.stringify(post)))profile.pending=post;
    }
    $('saved').textContent='Checking rank…';syncBoard();
  }else latest=deviceBoard();
  return improved;
}
function showRanks(){
  $('boardList').scrollTop=0;
  if(!endpoint)renderRanks(deviceBoard(),storageOK?'This device · Top 10':'This session · Top 10');
  else{
    renderRanks(latest||deviceBoard(),latest?(practice?'Practice · Top 10':'Shared leaderboard · Top 10'):'Loading shared scores…');
    syncBoard();
  }
}
async function shareRide(){
  const place=latest?.own?.score===run.score?' (#'+latest.own.place+')':'';
  const text='I scored '+number(run.score)+place+' in Wave Rush. Can you beat my wave?';
  const url=endpoint?new URL(practice?'/?crew=practice':'/',location.href).href:'';
  const message=[text,url].filter(Boolean).join(' ');
  try{
    if(navigator.share){await navigator.share({title:'Wave Rush',text,...(url?{url}:{})});return}
  }catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(message);$('saved').textContent='Challenge copied!'}
  catch{
    const field=$('shareCopy');field.hidden=false;field.value=message;field.focus();field.select();
  }
}
