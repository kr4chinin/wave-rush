import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Run} from './src/physics.js';
import {phoneLayout} from './src/layout.js';
import {reefPixels} from './src/reef.js';
import {openBoard,verifyRide} from './server.mjs';

const portraits=[
  [320,480,0,0],[320,568,0,0],[360,640,0,0],[375,600,44,34],
  [390,744,0,0],[393,852,59,34],[430,932,59,34],[768,1024,24,20]
];
test('Portrait controls reserve space for the title, rider and home indicator',()=>{
  for(const [w,h,top,bottom] of portraits){
    const m=phoneLayout(w,h,top,bottom);
    const firstButton=h-m.foot-m.play-m.gap-m.ranks;
    assert.ok(m.top>=top+8&&m.box>=48);
    assert.ok(m.logoY-.268*m.logoWidth>m.top+m.box+10);
    assert.ok(m.logoY+.268*m.logoWidth<m.heroY-.72*m.heroWidth);
    assert.ok(m.heroY+.09*m.heroWidth<firstButton-10);
    assert.ok(m.gap>=12&&m.play>=58&&m.ranks>=60);
    assert.ok(m.foot>bottom&&m.padBottom>bottom&&m.padHeight>=60);
  }
});
test('The highest jump clears the HUD and the lowest trough clears the thumb control',()=>{
  for(const [w,h,top,bottom] of portraits){
    const m=phoneLayout(w,h,top,bottom);
    const board=Math.min(w*.215,h*.123,m.field*.19);
    const head=m.baseline-(.722-.182)*m.field-board*.72;
    const trough=m.baseline+(.82-.722)*m.field;
    assert.ok(head>m.top+m.box+78, 'HUD at '+w+' × '+h);
    assert.ok(trough+48<=h-m.padBottom-m.padHeight,'Controls at '+w+' × '+h);
  }
});

test('Social previews point to the shipped PNG without running the game',()=>{
  const head=readFileSync('dist/index.html','utf8').split('<style>',1)[0];
  const tags=Object.fromEntries([...head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)">/g)]
    .map(([,key,value])=>[key,value]));
  assert.equal(tags['og:type'],'website');
  const url=new URL(tags['og:url']);
  assert.equal(url.protocol,'https:');
  assert.ok(head.includes(`<link rel="canonical" href="${url.href}">`));
  assert.equal(tags['og:image'],new URL('share.png',url).href);
  assert.equal(tags['og:image:type'],'image/png');
  const png=readFileSync('dist/share.png');
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(Number(tags['og:image:width']),png.readUInt32BE(16));
  assert.equal(Number(tags['og:image:height']),png.readUInt32BE(20));
  assert.equal(tags['twitter:card'],'summary_large_image');
  for(const key of ['title','description','image','image:alt']){
    assert.ok(tags['og:'+key]);
    assert.equal(tags['twitter:'+key],tags['og:'+key]);
  }
});

test('Offline and hosted builds include the license, artwork and complete announcer pack',()=>{
  const offline=readFileSync('index.html','utf8');
  const license=readFileSync('LICENSE','utf8');
  assert.ok(offline.includes(license));
  assert.ok(offline.includes('https://github.com/kr4chinin/wave-rush'));
  assert.doesNotMatch(offline,/<meta name="wave-board"/);
  for(const key of ['start','turbo','flip','over','best','ouch','again','cool','crest','clean']){
    assert.ok(offline.includes(readFileSync('audio/'+key+'.mp3').toString('base64')),key);
  }
  for(const key of ['ocean','surfer','wave']){
    assert.ok(offline.includes(readFileSync('assets/'+key+'.webp').toString('base64')),key);
  }
  assert.equal(readFileSync('dist/index.html','utf8').replace('<meta name="wave-board" content="/api/scores">',''),offline);
});

function simulate(actions=[],seconds=35){
  const events=[];
  const ride=new Run(name=>events.push(name));
  const inputs=[];
  for(let tick=0;tick<seconds*120&&!ride.ended;tick++){
    for(const [index,t] of actions.entries()){
      if(Math.round(t*120)===tick){
        inputs.push(tick*3+index%2);
        ride.input(index%2);
      }
    }
    ride.update();
    assert.ok(ride.y>=.18&&ride.y<.82);
  }
  return {ride,events,post:{rules:2,name:'Kai',inputs,ticks:ride.tick,score:ride.score}};
}
test('All reef silhouettes reach the collision height and continue below the water',()=>{
  const ride=new Run();
  ride.x=140;
  ride.spawn();
  const heights=new Set(ride.items.filter(item=>item.type==='rock').map(item=>item.h));
  assert.equal(heights.size,4);
  for(const height of heights){
    const outlines=new Set();
    for(let variant=0;variant<3;variant++){
      const {grid,rows}=reefPixels(height,variant);
      assert.ok(grid.every(row=>row.length===36));
      assert.ok(grid[0].slice(14,22).includes('#'));
      assert.ok(grid.length>=rows+12);
      const outline=grid[0].map((_,x)=>grid.findIndex(row=>row[x]!==' '));
      outlines.add(outline.join(','));
      for(const [x,top] of outline.entries()){
        if(top<0)continue;
        assert.ok(grid.slice(top).every(row=>row[x]!==' '),'gap below the ledge at '+x);
      }
    }
    assert.equal(outlines.size,3);
  }
});
test('A turbo impact awards the displayed 40 points once and preserves all hearts',()=>{
  const events=[];
  const ride=new Run((event,item)=>events.push([event,item]));
  const rock=ride.items.find(item=>item.type==='rock');
  ride.turbo=1;
  ride.collide(rock);
  ride.collide(rock);
  assert.deepEqual(events,[['smash',rock]]);
  assert.equal(ride.score,40);
  assert.equal(ride.lives,3);
  assert.equal(rock.gone,true);
});
test('An idle rider loses three hearts without charging turbo',()=>{
  const {events,ride}=simulate();
  assert.equal(ride.lives,0);
  assert.equal(ride.boosts,0);
  assert.equal(events.filter(e=>e==='hit').length,3);
  assert.equal(events.filter(e=>e==='end').length,1);
  const score=ride.score;
  ride.input(0);ride.input(1);ride.update();
  assert.equal(ride.score,score);
});
test('Carving at the lip gives more airtime than tapping at the same point',()=>{
  const lip=simulate([1.02,1.55],2).ride;
  const tap=simulate([1.54,1.55],2).ride;
  assert.equal(lip.crests,1);
  assert.equal(tap.crests,0);
  assert.ok(lip.y<tap.y-.075);
  assert.ok(lip.speed>tap.speed);
  assert.equal(simulate([.2,.66],1).ride.crests,0);
});
test('An air hold dives onto the downhill face and scores a clean landing',()=>{
  const {ride,events}=simulate([1.02,1.55,1.66],2.48);
  assert.equal(ride.landings,1);
  assert.ok(ride.down&&ride.loaded);
  assert.ok(events.includes('clean')&&!events.includes('spin'));
  assert.equal(ride.flips,0);
  assert.equal(ride.lives,3);
});
test('An air tap flips once and scores on landing after clearing a reef',()=>{
  const {ride,events}=simulate([1.61,1.67,1.90,1.93,2.05,2.09],3.35);
  assert.equal(events.filter(e=>e==='spin').length,1);
  assert.equal(ride.flips,1);
});
test('Canceling the control does not jump. A hit resets the meter and protects against simultaneous hits',()=>{
  const {ride}=simulate([.38],1.42);
  assert.ok(ride.ready);
  ride.input(2);
  assert.ok(ride.down&&!ride.held);
  ride.collide({});ride.collide({});
  assert.equal(ride.charge,0);assert.equal(ride.lives,2);
});
test('Rings sustain speed and reward a fast rider with double points',()=>{
  const {ride,events}=simulate([1.02,1.55],1.99);
  assert.equal(ride.rings,1);
  assert.ok(events.includes('ring'));
  assert.equal(ride.ringBonus,100);
  assert.ok(ride.knots>=24&&ride.momentum>.9);
  assert.equal(ride.multiplier,2);
  const slow=new Run();
  slow.take({type:'ring'});
  assert.equal(slow.ringBonus,50);
  assert.equal(slow.charge,1);
  assert.equal(slow.momentum,1);
});
test('Six pickups stack turbo with speed and let a rider break through hazards',()=>{
  const {ride,events}=simulate([1.02,1.55,1.66],6.5);
  assert.equal(ride.boosts,1);
  assert.ok(ride.fast);
  assert.equal(ride.multiplier,3);
  assert.ok(events.includes('smash'));
  assert.equal(ride.lives,3);
});
test('The late tiers reward crest timing and stay playable through the speed cap',()=>{
  const timed=new Run(),late=new Run();
  for(let tick=0;tick<155*120;tick++){
    for(const r of [timed,late]){
      const rock=r.items.find(o=>o.type==='rock'&&o.x>r.x+.1);
      if(r.down&&rock){
        const dx=rock.x-r.x;
        if(r===timed&&rock.h>.26){
          if(dx<1.08&&!r.held)r.input(0);
          if(dx<.54&&r.held)r.input(1);
        }else if(dx<.47){r.input(0);r.input(1)}
      }
      r.update();assert.ok(r.items.length<40);
    }
  }
  assert.ok(late.ended&&late.time>40);
  assert.ok(timed.lives>0&&timed.crests>8);
  assert.equal(timed.time,155);
  assert.ok(timed.maxKnots>=30);
});
test('A 160 ms air tap still flips, and the next long hold dives',()=>{
  const {ride,events}=simulate([1.61,1.67,1.9,2.06,2.2,2.55],3.4);
  assert.equal(events.filter(e=>e==='spin').length,1);
  assert.equal(ride.flips,1);
});
test('Previous rides still verify using the rules they were recorded with',()=>{
  const original={name:'Finn',ticks:1024,inputs:[],score:93};
  assert.ok(verifyRide(original));
  assert.equal(verifyRide({...original,rules:2}),false);
  assert.equal(verifyRide({...original,rules:10}),false);
});
test('Server accepts completed runs only when simulation matches',()=>{
  const {post}=simulate([1.02,1.55,1.66]);
  assert.ok(verifyRide(post));
  assert.equal(verifyRide({...post,score:post.score+10}),false);
  assert.equal(verifyRide({...post,ticks:post.ticks-1}),false);
  assert.equal(verifyRide({...post,inputs:[97,0]}),false);
});
test('Two independent players share one durable ranking and personal bests never drop',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'wave-rush-'));
  const filename=join(dir,'scores.db');
  let server,url;
  const start=async()=>{
    server=openBoard(filename).listen(0,'127.0.0.1');
    await once(server,'listening');
    url='http://127.0.0.1:'+server.address().port;
  };
  const stop=async()=>{server.close();await once(server,'close')};
  t.after(async()=>{if(server?.listening)await stop();rmSync(dir,{recursive:true,force:true})});
  const api=async(n,body,status=200)=>{
    const response=await fetch(url+'/api/scores',{method:body?'POST':'GET',
      headers:{'Content-Type':'application/json','X-Rider':n.toString(16).padStart(32,'0')},
      body:body&&JSON.stringify(body)});
    assert.equal(response.status,status);
    return response.json();
  };
  await start();
  assert.match(await (await fetch(url+'/?utm_source=test')).text(),/meta name="wave-board"/);
  assert.doesNotMatch(readFileSync('index.html','utf8'),/<meta name="wave-board"/);
  assert.deepEqual((await api(1)).top,[]);
  const fast=simulate([1.02,1.55,1.66]).post,slow=simulate().post;
  await api(1,slow);await api(2,{...slow,name:'Brook'});await api(1,fast);await api(1,slow);
  await api(2,{...fast,score:99999},422);
  await stop();await start();
  const data=await api(2);
  assert.deepEqual(data.top.map(e=>e.name),['Kai','Brook']);
  assert.deepEqual(data.own,{place:2,score:slow.score});
  assert.equal(data.top[0].score,fast.score);
  assert.equal(data.top[1].mine,true);
  assert.deepEqual(data.ahead,{name:'Kai',score:fast.score});
  const headers={'X-Rider':'1'.padStart(32,'0'),'Content-Type':'application/json; charset=utf-8'};
  const rename=await fetch(url+'/api/scores?source=game',{method:'PATCH',headers,body:JSON.stringify({name:'OceanCat'})});
  const renamed=await rename.json();
  assert.equal(renamed.top.length,2);
  assert.deepEqual(renamed.top[0],{name:'OceanCat',score:fast.score,mine:true});
  const archive=await (await fetch(url+'/api/standings')).json();
  assert.deepEqual(archive.top[0],{name:'OceanCat',score:fast.score});
  const ghost=await (await fetch(url+'/api/ghost')).json();
  assert.equal(ghost.trace.length,Math.ceil(fast.ticks/12)*3);
  for(let i=3;i<=12;i++)await api(i,{...slow,name:'Fin'+i});
  const last=await api(12);
  assert.equal(last.top.length,10);
  assert.equal(last.own.place,12);
});
