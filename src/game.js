const sound=new Soundtrack(store.get('mute')!=='1');
let mode='loading',run=null, clock=0,previous=0,accum=0,finished=0;
let lastScore=-1,lastHealth=-1,lastCharge=-2,notice=0,shake=0,record=false;
let particles=[],runs=0,overUnlock=0;
let rivals=[];
let lesson=null;
let introduced=store.get('coached')==='1';
function teach(step){
  const touch=narrow||matchMedia('(pointer:coarse)').matches;
  const instructions=[
    ['HOLD TO CARVE',touch?'Hold to gain speed. Jump over rocks and dodge fish.':'Hold Space or the mouse button to gain speed. Jump over rocks and dodge fish.'],
    ['RELEASE NOW',touch?'Let go on the gold crest to hit the ring. A quick tap jumps lower.':'Release on the gold crest to hit the ring. A quick press jumps lower.'],
    ['TAP TO FLIP',touch?'Tap in the air to flip. Hold to dive back into the wave.':'Click or tap Space in the air to flip. Hold to dive back into the wave.'],
    ['NICE ONE!','Reach 24 knots for double points. Your ride starts now!']
  ];
  lesson={step,elapsed:0};
  $('coach').hidden=false;
  $('step').textContent=step===3?'READY':('SURF SCHOOL   '+(step+1)+' / 3');
  $('skipLesson').hidden=step===3;
  icon($('gesture'),['tap','wave','flip','bolt'][step]);
  label($('instruction'),instructions[step][0],step===1?gold:paper,true);
  $('explain').textContent=instructions[step][1];
  $('coach').dataset.step=step;
}
function startLesson(){
  introduced=true;store.set('coached','1');
  run=new Run(e=>{if(['spin','ring','crest','land'].includes(e))sound.fx(e)});
  for(let i=0;i<76;i++)run.update();
  run.score=0;run.charge=0;
  control=null;notice=0;particles=[];rivals=[];
  teach(0);screen('play');
}
function lessonInput(action){
  if(action===2){startLesson();return}
  if(lesson.step===0){
    run.input(action);
    if(action===1){
      startLesson();
      $('explain').textContent='Keep holding until you reach the gold crest.';
    }
  }else if(lesson.step===1&&action===1){
    run.input(1);teach(2);
  }else if(lesson.step===2&&action===0){
    while(run.x<2.08&&!run.ended)run.update();
    run.input(0);run.input(1);teach(3);
  }
}
function lessonFrame(dt){
  lesson.elapsed+=dt;
  if(lesson.step===3&&lesson.elapsed>=1.7){newRun();return}
  accum+=dt;
  while(accum>=STEP){
    accum-=STEP;
    if(lesson.step===0&&run.held){
      run.update();
      if(run.ready&&run.x>=1.49)teach(1);
    }else if(lesson.step===2&&run.x<2.08)run.update();
    else if(lesson.step===3&&lesson.elapsed<1.22)run.update();
  }
}
$('skipLesson').onclick=()=>{if(lesson)newRun()};
function loadRivals(){
  rivals=(latest?.top||[]).map((row,i)=>({...row,place:i+1})).filter(row=>!row.mine);
}
const meter=$('meter'),hearts=[...$('hearts').children];
for(let i=0;i<6;i++)meter.append(document.createElement('i'));
document.querySelectorAll('[data-text]').forEach(el=>label(el,el.dataset.text,el.parentElement.id==='play'?ink:paper,el.parentElement.id==='play'));
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
drawLogo();
const tabIcon=document.createElement('link');
tabIcon.rel='icon';tabIcon.href=sprites.wave.toDataURL();document.head.append(tabIcon);
function setAudioIcon(){
  icon($('sound').firstElementChild,sound.enabled?'on':'off');
  $('sound').setAttribute('aria-label',sound.enabled?'Mute':'Unmute');
}
function updatePad(){
  if(!narrow||lesson)return;
  const pad=$('ridePad');
  const text=run.ready?'Release!':run.down?(run.held?'Carving':'Hold to carve'):
    run.held&&run.time-run.startPress>=AIR_TAP?'Diving':run.stunt?'Hold to dive':'Tap to flip';
  pad.classList.toggle('pressed',run.held);
  if(pad.getAttribute('aria-label')===text&&$('padLabel').firstChild)return;
  pad.setAttribute('aria-label',text);
  pad.classList.toggle('launch',run.ready);
  $('padIcon').hidden=text.length>9;
  icon($('padIcon'),run.ready?'bolt':run.down?'wave':run.held||run.stunt?'tap':'flip');
  label($('padLabel'),text.toUpperCase(),run.ready?ink:paper,true);
}
function updateHUD(){
  updatePad();
  const knots=run.knots;
  if($('speed').dataset.knots!==String(knots)||$('factor').textContent!==run.multiplier+'×'){
    $('speed').dataset.knots=knots;
    $('knots').textContent=knots;
    $('factor').textContent=run.multiplier+'×';
    $('speed').classList.toggle('fast',run.fast);
    $('speed').style.setProperty('--fill',clamp((knots-14)/20*100,0,100)+'%');
  }
  if(run.score!==lastScore){
    const passed=rivals.filter(row=>lastScore<=row.score&&run.score>row.score);
    if(passed.length&&mode==='play'){
      const lead=passed[0];
      toast(lead.place===1?'NEW TOP SCORE!':'PASSED '+escapeName(lead.name)+'!',gold,1.05);
    }
    const target=rivals.findLast(row=>run.score<=row.score);
    $('rival').hidden=!target;
    if(target)$('rival').textContent='#'+target.place+' '+target.name+' '+number(target.score);
    lastScore=run.score;
    label($('score'),run.score,paper,true);
  }
  $('combo').hidden=run.combo<2;
  if(run.combo>1&&$('combo').textContent!=='×'+run.combo)$('combo').textContent='×'+run.combo;
  if(run.lives!==lastHealth){
    lastHealth=run.lives;
    hearts.forEach((el,i)=>el.classList.toggle('empty',run.lives<=i));
    $('hearts').setAttribute('aria-label','Lives remaining '+run.lives);
  }
  const charge=run.turbo>0?-1:run.charge;
  if(charge!==lastCharge){
    meter.classList.toggle('active',charge<0);
    [...meter.children].forEach((el,i)=>el.classList.toggle('full',i<charge));
    lastCharge=charge;
  }
  if(run.turbo>0)meter.style.setProperty('--progress',20*run.turbo+'%');
}
let fromBoard='menu',inputs=[],control=null;
function screen(next){
  if(next==='over'&&mode==='wipeout')overUnlock=performance.now()+300;
  mode=next;
  const boardOpen=mode==='board',menu=mode==='menu',help=mode==='help',over=mode==='over';
  const dialog=help||over||mode==='pause'||boardOpen, backdrop=menu||help||(boardOpen&&fromBoard==='menu');
  $('game').dataset.mode=mode;
  for(const key of ['start','title','records'])$(key).hidden=!backdrop;
  $('stats').hidden=$('charge').hidden=backdrop;
  $('speed').hidden=mode!=='play';
  $('ridePad').hidden=mode!=='play'||!!lesson;
  $('coach').hidden=!lesson||mode!=='play';
  $('shade').hidden=!dialog;
  $('notice').hidden=mode!=='play'||notice<=0;
  $('options').setAttribute('aria-label',backdrop?'How to play':'Pause');
  icon($('options').firstElementChild,backdrop?'help':'pause');
  $('start').inert=dialog;
  document.querySelector('header').inert=dialog;
  if(backdrop){label($('best'),profile.score,gold,true);renderLeader()}
  if(dialog){
    fitDialog();
    $('shade').scrollTop=0;
    $('results').hidden=!over;
    $('standings').hidden=!boardOpen;
    $('rules').hidden=over||boardOpen;
    $('home').hidden=help||boardOpen;
    label($('caption'),over?(record?'NEW BEST!':'WIPEOUT!'):boardOpen?'LEADERBOARD':help?'HOW TO PLAY':'PAUSED',gold,true);
    const action=over?'RETRY':boardOpen?'BACK':help?'GOT IT':'RESUME';
    label($('nextLabel'),action,ink,true);
    $('next').setAttribute('aria-label',action);
    if(boardOpen||over){
      setEditing(false);
      $(over?'editAfter':'editBoard').append($('riderForm'));
      $('riderName').value=profile.name;
      $('shareCopy').hidden=true;
    }
    if(boardOpen)showRanks();
    if(over){
      label($('total'),run.score,paper,true);
      label($('resultBest'),'BEST '+profile.score,mint);
      for(const k of ['crests','flips'])$(k).textContent=run[k];
      $('maxKnots').textContent=run.maxKnots+' kt';
      renderResult();
      $('live').textContent='Ride over. Score '+run.score+'. Best '+profile.score;
    }
  }
  previous=0;accum=0;redraw=true;
}
function toast(text,color=paper,duration=1){
  notice=duration;
  const el=$('notice');
  el.hidden=false;label(el.firstElementChild,text,color,true,true);
}
function burst(x,y,colors,n,force=1){
  for(let i=0;i<n;i++){
    particles.push({x,y,vx:(Math.random()-.62)*force*.34,vy:-Math.random()*.39*force,
      life:.27+Math.random()*.4,col:colors[i%colors.length],r:1+Math.random()*2.5});
  }
}
function fx(event,o){
  const rx=playerX/W;
  const x=o?rx+(o.x-run.x)*unit/W:rx, y=o?o.y:run.y;
  if(event!=='end')sound.fx(event);
  if(event==='coin')burst(x,y,[gold,paper,'#ff9527'],8,.46);
  if(event==='ring'){
    burst(x,y,[gold,paper,'#ffc229'],34,1.22);
    toast('RING +'+run.ringBonus,gold,.75);
  }
  if(event==='land'||event==='jump')burst(x,y,[paper,mint,'#2dbfff'],27,.65);
  if(event==='turbo'){sound.speak('turbo');toast('TURBO ×'+run.multiplier,gold,1.3);burst(rx,run.y,[paper,mint],48,1.4)}
  if(event==='crest'){
    if(run.crests%3===1)sound.speak('crest');
    toast('BIG AIR ×'+run.combo,gold,.94);
    burst(rx,run.y,[mint,paper,'#15b8ff'],40,1.12);
  }
  if(event==='clean'){
    if(!run.stunt&&!run.turbo&&run.landings%3===1)sound.speak('clean');
    toast((run.stunt?'FLIP + CLEAN ':'CLEAN +')+((run.stunt?45:20)*run.multiplier),mint);
  }
  if(event==='trick'){
    if(run.flips%3===1&&!run.turbo)sound.speak(run.flips===1?'flip':'cool');
    toast('FLIP +'+(25*run.multiplier),mint);
  }
  if(event==='smash'){
    if(o.type==='rock'){
      shatterReef(run,o);
      sound.splash(.22,.12,3000);
      sound.splash(.19,.32,650,.06);
    }
    burst(x,y,[paper,'#44bbfb',gold],40);
  }
  if(event==='break'){sound.splash(.14,.24,540);toast('COMBO LOST',paper,.75)}
  if(event==='hit'){
    shake=.22;burst(rx,run.y,[paper,'#ff5736','#c7fffb'],43);
    if(run.lives>0){sound.speak('ouch');toast('OUCH!',paper,.55)}
  }
  if(event==='end'){
    record=saveRide(run,inputs);control=null;
    finished=0;screen('wipeout');burst(rx,run.y,[paper,mint,'#40d5fd'],75,1.65);
  }
}
function newRun(){
  sound.unlock();
  if(!introduced){startLesson();return}
  lesson=null;
  run=new Run(fx);inputs=[];control=null;
  loadRivals();
  lastHealth=lastScore=-1;lastCharge=-2;particles=[];shake=notice=0;
  screen('play');updateHUD();sound.step=0;sound.nextBeat=0;
  sound.speak(runs++%2===0?'start':'again');
}
function input(action){
  if(mode!=='play')return;
  if(lesson){lessonInput(action);return}
  inputs.push(run.tick*3+action);run.input(action);
}
function pause(){
  if(mode!=='play')return;
  if(control!==null)input(2);
  control=null;sound.hush();screen('pause');
}
function advance(){
  if(mode==='over'&&performance.now()<overUnlock)return;
  if(mode==='board'){screen(fromBoard);sound.fx('button')}
  else if(mode==='help'){screen('menu');sound.fx('button')}
  else if(mode==='pause'){sound.unlock();screen('play');sound.fx('button')}
  else if(mode==='over'||mode==='menu')newRun();
}
$('sound').onclick=()=>{
  sound.mute(sound.enabled);setAudioIcon();store.set('mute',sound.enabled?'0':'1');
};
$('options').onclick=()=>{
  if(mode==='play')pause();
  else if(mode==='menu'){sound.unlock();sound.fx('button');screen('help')}
};
$('viewBoard').onclick=$('record').onclick=$('leaderboard').onclick=()=>{
  fromBoard=mode;sound.unlock();sound.fx('button');screen('board');
};
function setEditing(editing){
  $('editAfter').hidden=!editing;
  $('editName').setAttribute('aria-expanded',String(editing));
  $('editName').textContent=editing?'Cancel':'Edit';
  $('editName').setAttribute('aria-label',editing?'Cancel edit':'Edit rider name');
  if(editing){
    $('riderName').value=profile.name;
    $('riderName').focus();$('riderName').select();
  }
}
$('editName').onclick=()=>setEditing($('editAfter').hidden);
$('riderForm').onsubmit=e=>{
  e.preventDefault();
  if(editRider()&&mode==='over')setEditing(false);
};
$('ghostChoice').hidden=!endpoint;
$('ghostEnabled').checked=store.get('ghost')==='1';
$('ghostEnabled').onchange=()=>{store.set('ghost',$('ghostEnabled').checked?'1':'0');loadGhost()};
$('share').onclick=shareRide;
$('shade').addEventListener('click',e=>{
  if(mode==='over'&&performance.now()<overUnlock&&!e.target.closest('form')){e.preventDefault();e.stopPropagation()}
},true);
function fitDialog(){
  const viewport=window.visualViewport;
  if(!viewport)return;
  $('shade').style.setProperty('--view-height',viewport.height+'px');
  $('shade').style.setProperty('--view-top',viewport.offsetTop+'px');
  if(document.activeElement===$('riderName')){
    requestAnimationFrame(()=>{
      if(document.activeElement===$('riderName'))$('riderForm').scrollIntoView({block:'nearest'});
    });
  }
}
window.visualViewport?.addEventListener('resize',fitDialog);
window.visualViewport?.addEventListener('scroll',fitDialog);
$('play').onclick=$('next').onclick=advance;
$('ridePad').onclick=e=>{
  // Assistive clicks can arrive without a preceding pointer or key event.
  if(e.detail===0&&mode==='play'&&!lesson&&control===null){input(0);input(1)}
};
function goHome(){
  lesson=null;run=null;screen('menu');sound.unlock();sound.fx('button');
}
$('home').onclick=goHome;
$('shade').onclick=e=>{
  if(e.target===$('shade')&&(mode==='help'||mode==='board'))advance();
};
const keys=['Space','ArrowUp','KeyW','Enter'];
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||mode==='loading')return;
  if(e.key==='Enter'&&e.target.closest('a'))return;
  if(e.target.matches('input')){
    if(e.code==='Escape'){e.target.blur();if(mode==='over')setEditing(false)}
    return;
  }
  if(e.repeat){if(keys.includes(e.code))e.preventDefault();return}
  if(e.code==='Escape'||e.code==='KeyP'){
    e.preventDefault();
    if(mode==='play')pause();
    else if(mode==='pause'||mode==='help'||mode==='board')advance();
    else if(mode==='over')goHome();
  }else if(keys.includes(e.code)){
    if(mode!=='play'&&e.target.matches('button:focus-visible')&&['Enter','Space'].includes(e.code))return;
    e.preventDefault();
    if(mode!=='play'){advance();return}
    if(control===null){control=e.code;input(0)}
  }else if(e.code==='KeyM')$('sound').click();
});
window.addEventListener('keyup',e=>{
  if(control===e.code){control=null;input(1)}
});
$('game').addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('button:not(#ridePad),#shade')||control!==null)return;
  if(mode!=='menu'&&mode!=='play')return;
  e.preventDefault();
  if(mode==='menu'){
    newRun();
    if(lesson)return;
  }
  control=e.pointerId;
  $('game').setPointerCapture(control);
  input(0);
});
for(const name of ['pointerup','pointercancel','lostpointercapture']){
  $('game').addEventListener(name,e=>{
    if(e.pointerId===control){control=null;input(name==='pointerup'?1:2)}
  });
}
$('game').addEventListener('contextmenu',e=>{if(mode==='play')e.preventDefault()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(mode==='play')pause();else sound.hush();
  }
  previous=0;
});
window.addEventListener('blur',()=>{if(mode==='play')pause()});
function frame(now){
  const dt=previous?clamp((now-previous)/1000,0,.068):0;previous=now;
  if(!redraw&&(mode==='pause'||mode==='over'||mode==='help'||mode==='board')){
    requestAnimationFrame(frame);return;
  }
  redraw=false;
  if(mode==='menu'||mode==='help'||(mode==='board'&&fromBoard==='menu')){
    if(mode==='menu')clock+=dt;
    menuArt(reduced?0:clock);
  }else if(run){
    const playing=mode==='play'||mode==='wipeout';
    if(playing){
      clock+=dt;
      if((notice-=dt)<=0)$('notice').hidden=true;
      shake=Math.max(0,shake-dt);
    }
    if(mode==='play'){
      if(lesson)lessonFrame(dt);
      else{
        accum+=dt;
        while(accum>=STEP){accum-=STEP;run.update()}
        sound.music(run.turbo>0,run.glide);
      }
      updateHUD();
    }else if(mode==='wipeout'){
      finished+=dt;
      if(finished>.73){
        screen('over');
        const key=record?'best':'over';sound.fx(key);sound.speak(key);
      }
    }
    g.save();
    if(!reduced&&shake>0)g.translate(round(sin(clock*113)*shake*24),round(cos(clock*117)*shake*16));
    runArt(run,clock);
    if(run.ended&&mode==='wipeout'){
      const f=finished;
      rider(playerX+W*f*.061,surfY(run.y-.78*f+2*f*f),board,f*10);
    }
    for(const p of particles){
      if(playing){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=1.03*dt;p.life-=dt}
      if(p.life>0)dot(g,p.col,p.x*W,surfY(p.y),px*p.r,px*p.r);
    }
    particles=particles.filter(p=>p.life>0);
    g.restore();
  }
  requestAnimationFrame(frame);
}
Promise.all(Object.entries(artwork).map(([name,url])=>new Promise((resolve,reject)=>{
  const img=images[name]=new Image();
  img.onload=resolve;img.onerror=reject;img.src=url;
}))).then(()=>{
  setAudioIcon();resizeScene();screen('menu');menuArt(0);
  if(endpoint)syncBoard();
  if(window.ResizeObserver)new ResizeObserver(resizeScene).observe($('game'));
  else window.addEventListener('resize',resizeScene);
  $('game').classList.add('ready');requestAnimationFrame(frame);
}).catch(()=>{
  document.body.textContent='Could not load Wave Rush. Reopen the game in your browser.';
});
