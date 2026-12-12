const sea=$('sea'), g=sea.getContext('2d',{alpha:false});
const world=canvas(2,2), back=world.getContext('2d',{alpha:false});
const images={}, reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const crestLayer=canvas(1,1);
const {sin,cos,round,abs}=Math;
let W=0,H=0,A=0,narrow=false,px=1,sunX=0,horizon=0,heroX=0,heroY=0,heroWidth=0;
let playerX=0, unit=0,board=0;
let field=0,baseline=0;
const surfY=v=>baseline+(v-.722)*field;
let redraw=true;
const pools=Array.from({length:250},(_,i)=>({
  u:(.1733*i+.17)%1,v:(.62811*i+.365)%1,
  w:(.38201*i+.614)%1,p:(.1253*i+.751)%1
}));
function resizeScene(){
  redraw=true;
  const w=$('game').clientWidth,h=$('game').clientHeight;
  if(!w||!h)return;
  A=w/h;narrow=A<=.96;
  const style=getComputedStyle($('game'));
  const mob=narrow?phoneLayout(w,h,parseFloat(style.getPropertyValue('--safe-top'))||0,
    parseFloat(style.getPropertyValue('--safe-bottom'))||0):null;
  if(mob){
    for(const key of ['top','edge','box','foot','play','ranks','gap','padBottom','padHeight']){
      $('game').style.setProperty('--mob-'+key,mob[key]+'px');
    }
  }
  const holder=$(mob?'leaderboard':'records');
  if($('leader').parentNode!==holder)holder.append($('leader'));
  H=clamp(round(h*Math.min(1.35,devicePixelRatio||1)),430,narrow?960:750);
  W=round(H*A);px=Math.max(1,round(Math.min(H/396,W/242)));
  sea.width=world.width=W;sea.height=world.height=H;
  g.imageSmoothingEnabled=false;
  // Keep the sun and the island in view as the aspect ratio changes.
  const sceneW=Math.max(W,H*clamp(A*1.07,narrow?.955:1.34,1.61));
  const sceneH=narrow?sceneW*images.ocean.height/images.ocean.width:clamp(sceneW/1.777,.963*H,1.09*H);
  sunX=round(W*(narrow?.704:.734));
  const left=Math.min(0,round(sunX-.723*sceneW));
  sunX=round(left+.723*sceneW);
  horizon=round(H*(mob?mob.heroY/h-.035:.656));
  const top=round(horizon-.683*sceneH);
  const grad=back.createLinearGradient(0,0,0,Math.max(20,top));
  grad.addColorStop(0,'#0343af');grad.addColorStop(1,'#075dec');
  back.fillStyle=grad;back.fillRect(0,0,W,H);
  back.drawImage(images.ocean,left,top,sceneW,sceneH);
  if(top>0){
    const transition=back.createLinearGradient(0,top,0,top+H*.034);
    transition.addColorStop(0,'#075dec');transition.addColorStop(1,'#075dec00');
    back.fillStyle=transition;back.fillRect(0,top,W,H*.034);
  }
  if(top+sceneH<H){
    back.save();back.translate(left,Math.floor(top+sceneH-1));back.scale(1,-1);
    back.drawImage(images.ocean,0,-sceneH,sceneW,sceneH);back.restore();
  }
  crestLayer.width=round(Math.min(W*.87,H*.72));
  crestLayer.height=round(Math.min(crestLayer.width*.73,H*.45));
  const lip=crestLayer.getContext('2d');
  lip.imageSmoothingEnabled=false;
  lip.drawImage(images.wave,0,0,crestLayer.width,crestLayer.height);
  const falloff=lip.createLinearGradient(.48*crestLayer.width,0,.74*crestLayer.width,0);
  falloff.addColorStop(0,'white');falloff.addColorStop(1,'transparent');
  lip.globalCompositeOperation='destination-in';lip.fillStyle=falloff;
  lip.fillRect(0,0,crestLayer.width,crestLayer.height);
  // Leave room for the HUD above the highest flip, including on short phones.
  field=mob?mob.field*H/h:H;
  baseline=mob?mob.baseline*H/h:.722*H;
  playerX=round(W*(narrow?.20:.213));
  unit=W/(narrow?2.82:clamp(2.85+A*.48,3.27,4));
  board=round(narrow?Math.min(W*.215,H*.123,field*.19):Math.min(W*.215,field*.157));
  const titleW=mob?mob.logoWidth:Math.min(w*.646,h*.805);
  const titleY=mob?mob.logoY:.302*h;
  $('title').style.cssText='width:'+titleW+'px;left:'+(narrow?'50%':'50.6%')+';top:'+round(titleY)+'px';
  heroX=round(W*(narrow?.38:clamp(.223-(1.545-A)*.16,.164,.258)));
  heroWidth=round(mob?mob.heroWidth*W/w:Math.min(H*.344,W*.245));
  heroY=round(mob?mob.heroY*H/h:H*.795);
}
function sprite(img,x,y,w,h=w*img.height/img.width){
  g.drawImage(img,round(x-w/2),round(y-h/2),round(w),round(h));
}
function glint(x,y,r,color=paper){
  x=round(x);y=round(y);
  dot(g,color,x-r,y,r*2+px,px);
  dot(g,color,x,y-r,px,r*2+px);
  if(r>=px*3)dot(g,color,x-px,y-px,3*px,3*px);
}
function sky(t,menu){
  g.drawImage(world,0,0);
  const n=narrow?16:31;
  for(let i=0;i<n;i++){
    const {u,v,w}=pools[i],a=sin(t*1.44+w*47);
    if(a<-.44)continue;
    g.globalAlpha=.40+a*.30;
    glint(W*u,H*v*(narrow?.31:.267),a>.89?2*px:0);
  }
  g.globalAlpha=1;
  // Gliding silhouettes, spaced like a small flock.
  for(let i=0;i<4;i++){
    const s=px*(i===0?1.13:.84);
    const x=(W*(narrow?.828:.791)+sin(t*.18)*H*.019+[0,-17,19,-36][i]*s);
    const y=H*(narrow?.425:.402)+[0,-12,-9,3][i]*s+sin(t*.73+i*1.7)*s*2.1;
    const wing=sin(t*2.5+i*1.8)*1.15;
    for(let j=-5;j<=5;j++){
      const k=abs(j),dy=k===0?0:k<4?-k*.85:-2.9+(k-3)*.55;
      dot(g,'#133454',x+j*s,y+(round(dy+wing*k*.31))*s,s+.4,k===5?1:1.6*s);
    }
  }
  for(let i=0;i<90;i++){
    const {u,v,p,w}=pools[i];
    const a=sin(t*(2+p*2)+u*71);
    if(a<.16)continue;
    const x=sunX+H*(u-.5)*(.14+v*.25)+sin(t+w*14)*px*3;
    const y=horizon+(.006+v*.201)*H;
    g.globalAlpha=.76*a;
    dot(g,i%2?'#ffef95':'#fff4c9',x,y,(1+w*8)*px,px);
    if(i%9===0&&a>.8)glint(x,y,round(2.1*px*a));
  }
  g.globalAlpha=1;
  if(!menu){
    g.fillStyle='rgba(1,62,110,0.052)';g.fillRect(0,0,W,H);
  }
}
function ghostSprite(){
  if(images.ghost)return images.ghost;
  const width=256,height=round(width*images.surfer.height/images.surfer.width);
  const layer=canvas(width,height),ctx=layer.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  ctx.filter='grayscale(1) contrast(1.4) brightness(1.25)';
  ctx.drawImage(images.surfer,0,0,width,height);
  ctx.filter='none';
  ctx.globalCompositeOperation='source-atop';
  ctx.fillStyle='#03dcff88';ctx.fillRect(0,0,width,height);
  return images.ghost=layer;
}
function rider(x,y,size,angle,img=images.surfer){
  const height=size*img.height/img.width;
  g.save();g.translate(round(x),round(y));g.rotate(angle);
  g.drawImage(img,-round(size/2),-round(height*.878),size,round(height));
  g.restore();
}
function surfSpray(x,y,size,t,count){
  for(let i=0;i<count;i++){
    const {u,v,p,w}=pools[i],phase=(t*(1.35+p*.71)+u)%1;
    const speed=.36+w*.51,up=(.22+v*.82);
    const dx=-size*(.10+w*.28+phase*speed);
    const dy=size*(.028-phase*up*speed+phase*phase*.74);
    const r=round(px*(.65+2.3*p)*(1.2-phase*.68));
    if(dy<size*.15)dot(g,i%4===0?'#55eeff':i%4===1?'#bcffff':'#fffde6',x+dx,y+dy,r*1.47,r);
  }
}
// A fast foam line in front of the board conceals the fin on contact.
function wake(x,y,s,t,a=0){
  g.save();g.translate(round(x),round(y));g.rotate(a);
  for(let i=0;i<62;i++){
    const {u,v,w}=pools[i];
    const f=(u+t*1.56)%1;
    dot(g,i%3===0?'#68f8fc':'#effff7',s*(.24-.82*f),s*(.021+.072*(v-.4)*f),s*(.02+w*.11),px*(1+w*1.5));
  }
  g.restore();
}
function menuArt(t){
  sky(t,true);
  const breathe=sin(t*1.95),shift=sin(t*.83);
  const wh=narrow?heroWidth*1.32:H*.774;
  const ww=narrow?wh*images.wave.width/images.wave.height:Math.max(wh*1.31,W*.673);
  const wx=Math.min(-px,round(heroX-.491*ww+shift*px*3)),wy=round(heroY-.694*wh+breathe*px*2.6);
  // A reflected strip continues the waterline at the right of the breaking wave.
  g.drawImage(images.wave,wx,wy,round(ww),round(wh));
  if(wx+ww<W){
    const end=wx+round(ww), span=Math.max(W-end,round(ww*.38)),portion=.395;
    g.save();g.translate(end+span,wy);g.scale(-1,1);
    g.drawImage(images.wave,images.wave.width*(1-portion),0,images.wave.width*portion,images.wave.height,0,0,span,round(wh));
    g.restore();
  }
  const baseline=wy+wh;
  if(baseline<H){
    const grad=g.createLinearGradient(0,baseline-.048*H,0,H);
    grad.addColorStop(0,'#0920a000');grad.addColorStop(.19,'#082290');grad.addColorStop(1,'#190f5c');
    g.fillStyle=grad;g.fillRect(0,baseline-.048*H,W,H-baseline+.05*H);
    for(let i=0;i<6;i++){
      for(let xx=0;xx<W;xx+=2*px){
        const f=xx/H*14+t*.84+2*i;
        const d=H*(sin(f)*.011+cos(f*2.03)*.005);
        dot(g,['#0a41b9','#0c2fa1','#082e9e','#102087','#161878','#150f59'][i],xx,baseline+H*(.043*i-.014)+d,2*px,H*.057);
      }
    }
  }
  for(let i=0;i<125;i++){
    const {u,v,w,p}=pools[i];
    const y=(narrow?.729:.914)+(.998-(narrow?.729:.914))*v+sin(t*1.5+u*19+v*17)*.009;
    const x=((u+8-t*(.07+p*.03)%1)%1)*W;
    dot(g,i%3===1?'#0da6df66':'#345af680',x,y*H,px*(2+w*18),px*(1+v));
  }
  for(let i=0;i<64;i++){
    const {u,v,w}=pools[i],k=(t*.85+w)%1;
    const x=wx+ww*(.08+.27*u+.123*k),y=wy+wh*(.106+.077*u+.11*u*u-.42*v*k+.40*k*k);
    dot(g,i%3?'#fffde9':'#9cfff6',x,y,px*(1+v),px*(1+v));
  }
  const x=heroX+sin(t*1.22)*heroWidth*.026,y=heroY+breathe*heroWidth*.021;
  surfSpray(x,y,heroWidth,t,150);
  const lean=-.054+.044*sin(t*1.95-.63);
  rider(x,y,heroWidth,lean);wake(x,y,heroWidth,t,lean);
  for(const [xx,yy,phase] of [[.135,.74,0],[.32,.815,1.2],[.81,.765,2.1],[.095,.465,1.6],[.93,.9,2.8],[.155,.883,4.2]]){
    const r=sin(t*2.9+phase);
    if(r>0)glint(W*xx,H*yy,round(px*(1+3*r)));
  }
}
const seaColors=['#edfef9','#8bfff6','#39eaf2','#0fcae5','#0694d4','#0768cb','#1742b3','#1c2289','#151669'];
function ocean(run,t){
  const U=run.x,dx=unit;
  // Each column shares the exact water curve used by the simulation.
  for(let x=0;x<W;x+=px){
    const u=U+(x-playerX)/dx, y=round(surfY(swell(u))),noise=sin(79*u+t*12)+sin(167*u-t*7)+sin(43*u);
    const edges=[-.01+noise*.002,.001+noise*.0015,.011,.025+.005*sin(u*21),.043+.009*sin(u*17),.073+.014*sin(u*12),.114+.022*sin(u*9),.179+.022*sin(u*7),.232+.024*sin(u*9)];
    for(let i=0;i<edges.length;i++){
      const top=round(H*edges[i]),bottom=i===8?H:round(H*edges[i+1]);
      const lip=i<2&&atLip(u)&&u>=FIRST-.22;
      dot(g,lip?(i===0?'#fffbc2':'#ffc63e'):seaColors[i],x,y+top,px,bottom-top);
    }
  }
  for(let i=0;i<225;i++){
    const {u,v,w,p}=pools[i];
    const x=W*((u+1-(U*(.8+.6*v)*dx/W)%1)%1);
    const surface=surfY(swell(U+(x-playerX)/dx));
    const y=surface+H*(v*v*.293+.004*sin(u*27+t*2));
    dot(g,v<.3?'#f2fff6':v<.58?'#29d7ee':'#0a72d6',x,y,(.5+w*w*12)*px,px*(.67+p));
  }
}
function drawRock(x,y,height,t){
  const scale=height/26;
  g.save();g.translate(round(x),round(y));g.scale(Math.min(1,unit*.32/height),1);
  const poly=(color,points)=>{
    g.fillStyle=color;g.beginPath();points.forEach(([a,b])=>g.lineTo(round(a*scale),round(b*scale)));g.closePath();g.fill();
  };
  poly(ink,[[-19,3],[-17,-9],[-13,-11],[-11,-8],[-8,-19],[0,-27],[4,-27],[9,-16],[10,-9],[13,-13],[16,-12],[20,3]]);
  poly('#294767',[[-15,-2],[-6,-17],[2,-25],[5,-20],[7,-2]]);
  poly('#60829a',[[-8,-12],[-6,-18],[2,-25],[0,-16],[-3,-16],[-6,-8]]);
  poly('#122e47',[[-9,0],[-3,-10],[2,-8],[2,-20],[8,-5],[15,-10],[17,2]]);
  poly('#b5dde0',[[-8,-13],[-6,-18],[2,-25],[-1,-19],[-3,-19]]);
  poly('#648b94',[[-16,-6],[-13,-10],[-10,-5],[-13,-6],[-16,0]]);
  for(let i=0;i<31;i++){
    const {u,v,w}=pools[i];
    dot(g,i%2?'#a6ffff':'#fffcef',height*(u-.5)*1.83,height*(v*.093-.12+sin(t*6+w*11)*.035),px*(1+4*v),px*2);
  }
  g.restore();
}
function rollingCrest(run,t){
  const w=crestLayer.width,h=crestLayer.height;
  const x=Math.min(0,round(playerX-w*.48-board*.37+px*2*sin(t*2.48)));
  const y=round(surfY(swell(run.x-.29))-h*.65+px*2*sin(t*3.6));
  g.drawImage(crestLayer,x,y);
  for(let i=0;i<47;i++){
    const {w:s,u,v}=pools[i],f=(t*(.94+s*.44)+u)%1;
    dot(g,i%3?'#fffff1':'#95fff4',x+w*(.21+.22*v+.14*f),
      y+h*(.072+.18*v-.42*s*f+.54*f*f),px*(1.1+s),px*(1+v));
  }
}
function dusk(t){
  const strength=clamp((t%60-18)/6,0,1)*clamp((53-t%60)/7,0,1);
  if(!strength)return;
  const night=g.createLinearGradient(0,0,0,H);
  night.addColorStop(0,'#011c38fa');night.addColorStop(.5,'#033769cf');
  night.addColorStop(.71,'#00446a9e');night.addColorStop(.9,'#03395918');
  g.globalAlpha=strength;g.fillStyle=night;g.fillRect(0,0,W,H);
  for(let i=0;i<90;i++){
    const {u,v,w}=pools[i];
    g.globalAlpha=strength*(.50+.39*sin(13*u+t*1.5));
    glint(u*W,v*H*.515,w>.833?px*2:0);
  }
  const f=(t%4.8)/.85;
  if(f<1){
    for(let i=0;i<22;i++){
      const k=f-i*.011;
      g.globalAlpha=strength*sin(f*Math.PI)*(1-i/22);
      dot(g,i<3?paper:mint,W*(.72-.42*k),H*(.12+.21*k),px*2,px);
    }
  }
  g.globalAlpha=1;
}
const cues=Object.fromEntries(['RELEASE','CARVING','DIVE','HOLD'].map(k=>[k,typeSprite(k,k==='RELEASE'?gold:paper,true,true)]));
function waveMarkers(run,t){
  const nearest=FIRST+Math.max(0,Math.ceil((run.x-.23-FIRST)/PERIOD))*PERIOD;
  for(let c=nearest;c<run.x+(W-playerX)/unit+.2;c+=PERIOD){
    if(c<run.x-.23)continue;
    const x=round(playerX+(c-run.x)*unit),y=round(surfY(swell(c))+px*13+sin(t*6)*px);
    // Two arrows embedded in the water point to the launch window.
    const size=Math.max(1,Math.min(px*1.7,board*.027));
    for(let i=-4;i<=4;i++)for(const dy of [0,4]){
      dot(g,'#07547f',x+i*size,y+(dy+abs(i))*size,size+1,3*size);
      dot(g,run.ready?'#ffffff':gold,x+i*size,y+(dy+abs(i)-1)*size,size+1,2*size);
    }
  }
  let cue=run.ready?'RELEASE':run.loaded?'CARVING':run.held&&!run.down&&run.time-run.startPress>=AIR_TAP?'DIVE':'';
  if(cue&&!lesson){
    const img=cues[cue],w=Math.min(W*.34,H*.172)*img.width/cues.RELEASE.width;
    sprite(img,clamp(playerX,w/2+3,W-w/2-3),surfY(run.y)-board*.89,w);
  }
}
function runArt(run,t){
  // Zoom out progressively at speed so the next crest stays in sight.
  if(narrow)unit=W/(reduced?3.08:2.82+run.glide*.31+Math.min(1,run.time/90)*.04);
  sky(t,false);
  seaLife(run,t);
  rollingCrest(run,t);
  ocean(run,t);
  dusk(run.time);
  if(!lesson)drawGhost(run);
  const x=playerX,y=surfY(run.y);
  for(const o of run.items){
    const ox=playerX+(o.x-run.x)*unit,oy=surfY(o.y+(o.bob||0));
    if(ox>W+board||ox<-board||o.gone)continue;
    if(o.type==='rock')drawRock(ox,oy,o.h*field,t);
    if(o.type==='ring')drawRing(ox,oy,run.fast,t);
    if(o.type==='fish'){
      const fw=Math.min(board*.77,field*.11,unit*.45);
      sprite(sprites.fish,ox,oy,fw,fw*(.865+.034*sin(t*5+o.x)));
    }
    if(o.type==='coin'){
      const cw=Math.min(board*.48,field*.061,unit*.205),s=sin(t*4.4+o.x*1.5);
      sprite(sprites.coin,ox,oy,cw*(.28+.72*abs(s)),cw);
      if(s>.68)glint(ox-cw*.31,oy-cw*.36,px*2);
    }
  }
  if(!run.ended)waveMarkers(run,t);
  if(run.fast&&!reduced){
    for(let j=0;j<28;j++){
      const {u,v,p}=pools[j],f=(u+t*(1.44+p*1.9))%1;
      const yy=H*(.12+.78*v);
      if(Math.abs(yy-y)<board*.54)continue;
      dot(g,'#e3ffff77',W*(1-f),yy,px*(4+p*(run.turbo?36:14)),px);
    }
  }
  if(run.turbo||run.momentum>.4){
    const count=run.turbo?85:36;
    for(let j=0;j<count;j++){
      const {u,v,w}=pools[j],z=(u+t*(1.72+w))%1;
      dot(g,['#cffbff','#49e8fa','#faffff','#13c1ec'][j%4],x-board*(.2+z*(run.turbo?1.6:.86)),y+board*(-.08+z*(v-.58)*.38+sin(t*12-z*6)*.065*z),px*(1+4*w),px*(1.7-z));
    }
  }
  if(run.down)surfSpray(x,y,board,t,run.loaded?104:48);
  if(run.safe>0&&Math.floor(run.safe*10)%2===1)g.globalAlpha=.48;
  if(!run.ended)rider(x,y,board,run.tilt);
  g.globalAlpha=1;
  if(run.down)wake(x,y,board,t,run.tilt);
}

// Thick, shaded pixel hoops read distinctly from the small spinning coins.
function drawRing(x,y,fast,t){
  const step=Math.max(1,round(narrow?Math.min(field*.0074,W*.0081):Math.min(board*.055,unit*.034)));
  const phase=t*3.5;
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
    const r=i*i+j*j;
    if(r>67||r<20)continue;
    const tint=(r>53||r<26)?ink:
      (i+j<-4?'#fffbd0':i+j<3?gold:'#ee8315');
    dot(g,tint,x+i*step,y+j*step,step,step);
  }
  for(let i=0;i<2;i++){
    const angle=phase+Math.PI*i;
    glint(x+7*step*cos(angle),y+7*step*sin(angle),step*(fast?2:1));
  }
  for(let k=-2;k<=2;k++){
    dot(g,ink,x+(1-abs(k))*step,y+k*step,3*step,step);
    dot(g,fast?mint:gold,x+(1-abs(k))*step,y+k*step,2*step,step);
  }
}
const dolphin=[
 '..........nnn...............',
 '...........nbnn.............',
 '........nnnnbbbnnnnn........',
 '......nnbbbbbbbbblbbnn......',
 '.....nbbllllllbbbbbblbn.....',
 '....nbbbbbbbbbbbbbnbbbnnnnn.',
 '...nbbbbbbbsssssssssssssnnnn',
 '...nbbsssbbbnssssssssnn.....',
 '..nbbsnn..nbbn..nnnn........',
 '..nbn......nbbn.............',
 '.nbn........nnn.............',
 'nnbnn.......................',
 'nbbbbn......................',
 'nn..nnn.....................'
];
const dolphinSprite=canvas(28,14);
dolphin.forEach((row,j)=>[...row].forEach((v,i)=>{
  if(v!=='.')dot(dolphinSprite.getContext('2d'),{n:'#123861',b:'#3289ab',s:'#d8ffff',l:'#86dcf1'}[v],i,j);
}));
function seaLife(run,t){
  // A slower second layer of rolling water behind the playable break.
  const offset=.07*run.x;
  for(let i=0;i<66;i++){
    const {u,v,w}=pools[i];
    const xx=W*((u+1-(offset*(1+v))%1)%1),yy=horizon+H*(.012+v*.11);
    dot(g,i%4?'#95ffff7c':'#fffdeeba',xx,yy+sin(xx*.03+t*2)*px,px*(4+w*15),px);
  }
  if(reduced||lesson)return;
  const cycle=run.time%13;
  if(!run.fast&&cycle<8)return;
  for(let k=0;k<2;k++){
    const f=((run.time+1.7)%6.2-.45*k)/1.42;
    if(f<0||f>1)continue;
    const w=board*(k?.52:.68),x=W*(.34+.49*f)-w*k,y=horizon+H*.046-Math.sin(f*Math.PI)*w*1.18+w*.36*k;
    if(Math.abs(x-playerX)<board)continue;
    g.save();g.translate(x,y);g.rotate((f-.5)*1.76);g.globalAlpha=.84;
    sprite(dolphinSprite,0,0,w);g.restore();
    if(f<.19||f>.81){
      const age=f<.19?f:f-.81;
      for(let i=0;i<12;i++){
        const {u,v}=pools[i];
        dot(g,'#ebffff',x+w*(u-.5),horizon+.055*H-age*w*(1-age*5)*v*7,px*2,px*2);
      }
    }
  }
}
