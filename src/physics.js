// The browser and leaderboard replay the same fixed-step simulation.
const STEP=1/120, PERIOD=2.24, FIRST=1.58, AIR_TAP=.18;
const wavePhase=x=>x-FIRST-PERIOD*Math.round((x-FIRST)/PERIOD);
function swell(x){
  const q=(x-FIRST)*2*Math.PI/PERIOD;
  const shape=(1+Math.cos(q+.11*Math.sin(q)))/2;
  return .804-(.156+.027*Math.cos(.91*x))*shape+.009*Math.sin(5.61*x);
}
const slope=x=>(swell(x+.012)-swell(x-.012))/.024;
const atLip=x=>Math.abs(wavePhase(x))<.215;
export class Run {
  constructor(event=()=>{}){
    this.event=event;this.x=0;this.time=0;this.y=swell(0);this.v=0;
    this.lives=3;this.coins=0;this.charge=0;this.flips=0;this.boosts=0;this.turbo=0;
    this.safe=0;this.score=0;this.down=true;this.rot=0;this.stunt=false;this.cleared=false;
    this.held=false;this.startPress=0;this.carving=false;this.lastJump=-1;
    this.momentum=0;this.crests=0;this.landings=0;this.combo=0;this.peakCombo=0;
    this.glide=0;this.rings=0;this.ringBonus=0;this.maxKnots=19;this.pitch=0;
    this.tick=0;this.items=[];this.index=0;this.ended=false;
    this.coin(.49,.003);this.coin(.92,.004);this.coin(1.30,.01);
    this.spawn();
  }
  coin(x,lift){this.items.push({type:'coin',x,y:swell(x)-.046-lift})}
  spawn(){
    while(FIRST+this.index*PERIOD-this.x<5.4){
      const i=this.index++,lip=FIRST+i*PERIOD;
      const x=lip+.55;
      const tier=i<24?0:i<48?1:2;
      const pattern=[
        ['reef','ride','big','gate','ride','reef','arch','big','ride','gate','reef','arch'],
        ['arch','big','gate','ride','big','reef','gate','arch','big','ride','reef','gate'],
        ['gate','big','arch','reef','gate','big','ride','arch','gate','big','arch','reef']
      ][tier][i%12];
      const rock=h=>this.items.push({type:'rock',x,y:swell(x),h});
      const fish=y=>this.items.push({type:'fish',x,y});
      if(pattern==='ride'){
        fish(.365);fish(.524);
        for(const d of [-.29,0,.32])this.coin(x+d,.002);
      }else{
        // Late tall reefs reward a charged crest jump instead of a repeated late tap.
        rock(pattern==='big'?[.174,.302,.328][tier]:.117);
        if(pattern==='arch'||pattern==='gate')fish((pattern==='arch'?.215:.27)+tier*.023);
        const ring=pattern==='big'||pattern==='reef';
        const line=ring?[.402,.315,.405]:[.455,.417,.48];
        for(let j=0;j<3;j++){
          if(j===1&&ring)this.items.push({type:'ring',x,y:line[j]});
          else this.items.push({type:'coin',x:x+(j-1)*.28,y:line[j]});
        }
      }
    }
  }
  get speed(){
    const pace=Math.min(.19,this.time*.0021);
    return (1+pace+this.glide*.36)*(this.turbo>0?1.16:1);
  }
  get tilt(){
    if(this.down)return this.pitch;
    const t=1-this.rot/.47;
    return this.pitch-Math.PI*2*t*t*(3-2*t);
  }
  get knots(){return Math.round(this.speed*19)}
  get fast(){return this.knots>=24}
  get multiplier(){return 1+Number(this.fast)+Number(this.turbo>0)}
  get loaded(){return this.down&&this.held&&this.time-this.startPress>=.13}
  get ready(){return this.loaded&&atLip(this.x)}
  // A short press jumps or flips. A hold engages the face or dives in the air.
  input(action){
    if(this.ended)return;
    if(action===0){
      if(this.held)return;
      this.held=true;this.startPress=this.time;this.carving=this.down;
      return;
    }
    if(!this.held)return;
    const launch=this.down&&this.carving&&action===1,perfect=this.ready;
    this.held=false;this.carving=false;
    if(action===1&&!this.down&&!this.stunt&&this.time-this.startPress<AIR_TAP&&this.time-this.lastJump>.09&&this.y>.23){
      this.stunt=true;this.rot=.47;this.v=-.8;
      this.event('spin');
    }
    if(!launch)return;
    this.down=false;this.lastJump=this.time;this.cleared=false;this.stunt=false;
    const tangent=Math.max(-.125,Math.min(.115,slope(this.x)*.53*this.speed));
    this.v=perfect?-1.285-.06*this.glide+tangent*.28:-.985+tangent-.054*this.glide;
    if(perfect){
      this.crests++;this.combo=Math.min(5,this.combo+1);
      this.peakCombo=Math.max(this.combo,this.peakCombo);
      this.momentum=1;
      this.score+=30*this.combo*this.multiplier;
      this.event('crest');
    }else this.event('jump');
  }
  take(item){
    item.gone=true;
    this.coins++;
    if(item.type==='ring'){
      this.rings++;this.ringBonus=50*this.multiplier;
      this.score+=this.ringBonus;this.momentum=1;
      this.event('ring',item);
    }else{this.score+=5*this.multiplier;this.event('coin',item)}
    if(this.turbo<=0&&++this.charge===6){
      this.turbo=5;this.charge=0;this.boosts++;
      this.event('turbo');
    }
  }
  collide(item){
    if(item.gone||item.hit||this.ended)return;
    item.hit=true;
    if(this.turbo>0){
      item.gone=true;this.score+=40;this.event('smash',item);return;
    }
    if(this.safe>0)return;
    this.lives--;this.safe=1.6;this.charge=0;this.combo=0;this.momentum=0;this.glide*=.18;
    this.stunt=false;this.cleared=false;this.rot=0;this.carving=false;
    this.v=-.57;this.down=false;
    this.event('hit',item);
    if(this.lives===0){this.ended=true;this.event('end')}
  }
  update(){
    if(this.ended)return;
    const dt=STEP;
    this.tick++;this.time=this.tick*dt;
    this.turbo=Math.max(0,this.turbo-dt);this.safe=Math.max(0,this.safe-dt);
    const before=this.x;
    this.x+=dt*this.speed;
    this.score+=(Math.floor(this.x*5)-Math.floor(before*5))*this.multiplier;
    this.rot=Math.max(0,this.rot-dt);
    const floor=swell(this.x),face=slope(this.x);
    // Pump down the face to carry speed into the next lip.
    const pumping=this.loaded&&face>.055;
    const drag=this.down?(this.loaded?.12:.43):.125;
    this.momentum=Math.max(0,Math.min(1,this.momentum+dt*(pumping?face*8.1:-drag)));
    this.glide+=(this.momentum-this.glide)*dt*(this.glide<this.momentum?8.5:4);
    this.maxKnots=Math.max(this.maxKnots,this.knots);
    // Lean into the face, then let the nose follow the ballistic arc.
    const aim=this.down?Math.atan(face*2.35)*.82:Math.max(-.51,Math.min(.55,this.v*.4));
    this.pitch+=(aim-this.pitch)*dt*(this.down?21:12);
    if(!this.down){
      const diving=this.held&&this.time-this.startPress>=AIR_TAP&&this.v>-.83;
      this.v=Math.min(this.v+(diving?9:2.31)*dt,1.9);
      this.y+=this.v*dt;
      if(this.y<.182){this.v=Math.max(.06,this.v);this.y=.182}
      if(this.y>=floor){
        this.down=true;this.rot=0;this.v=0;
        this.carving=this.held;
        this.event('land');
        if(this.stunt&&this.cleared){
          this.score+=25*this.multiplier;this.flips++;this.event('trick');
        }
        if(face>.045&&this.safe<=0&&this.time-this.lastJump>.4){
          this.landings++;this.score+=20*this.multiplier;this.momentum=1;
          this.event('clean');
        }else if(face<-.10){
          this.momentum*=.35;
          if(this.combo){this.combo=0;this.event('break')}
        }
        this.stunt=false;this.cleared=false;
      }
    }
    if(this.down)this.y=floor;
    this.spawn();
    for(const o of this.items){
      if(o.gone)continue;
      const dx=o.x-this.x;
      if(o.type==='fish')o.bob=.018*Math.sin(4.3*this.time+o.x);
      if(o.type==='ring'){
        if(Math.abs(dx)<.115&&Math.abs(o.y-this.y+.047)<.097)this.take(o);
        continue;
      }
      if(o.type==='coin'){
        if(this.turbo>0&&dx<.77&&dx>-.2){
          o.x+=(this.x-o.x)*dt*6;
          o.y+=(this.y-.045-o.y)*dt*10;
        }
        if(Math.abs(dx)<.156&&Math.abs(o.y-this.y+.049)<.092)this.take(o);
        continue;
      }
      const impact=o.type==='rock'?
        Math.abs(dx)<.153&&this.y>o.y-o.h+.014+Math.abs(dx)*.22:
        (dx/.154)**2+((this.y-.046-o.y-o.bob)/.078)**2<1;
      if(impact)this.collide(o);
      if(this.ended)return;
      if(!o.passed&&dx<-.09){
        o.passed=true;
        if(!o.hit){
          this.score+=10*this.multiplier;
          if(!this.down)this.cleared=true;
        }
      }
    }
    this.items=this.items.filter(o=>!o.gone&&o.x>this.x-1.55);
  }
}
