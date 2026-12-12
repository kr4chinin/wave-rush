// All sound starts from a gesture. The short voice clips decode once, even offline.
class Soundtrack {
  constructor(enabled){
    this.enabled=enabled;
    this.voices={};this.nextBeat=0;this.step=0;this.pending='';
  }
  unlock(){
    if(!this.enabled)return;
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return;
    if(!this.ac){
      const ac=this.ac=new Context();
      this.bus=ac.createGain();this.bus.gain.value=.62;
      this.bus.connect(ac.destination);
      this.noise=ac.createBuffer(1,Math.floor(ac.sampleRate*2),ac.sampleRate);
      const data=this.noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      for(const [key,b64] of Object.entries(clips)){
        const bytes=Uint8Array.from(atob(b64.split(',')[1]),x=>x.charCodeAt(0));
        ac.decodeAudioData(bytes.buffer,buffer=>{
          this.voices[key]=buffer;
          if(this.pending===key)this.speak(key);
        },()=>{});
      }
    }
    if(this.ac.state!=='running')this.ac.resume().catch(()=>{});
  }
  mute(off){
    this.enabled=!off;
    if(!off)this.unlock();
    this.pending='';
    if(!this.ac)return;
    this.bus.gain.setTargetAtTime(off?0:.62,this.ac.currentTime,.014);
    if(!off)this.fx('button');
  }
  hush(){
    this.pending='';
    if(this.voice){this.voice.stop();this.voice=null}
    if(this.ac)this.ac.suspend().catch(()=>{});
  }
  speak(key){
    if(!this.enabled||!this.ac)return;
    this.pending=key;
    if(!this.voices[key])return;
    this.pending='';
    if(this.voice)this.voice.stop();
    const s=this.voice=this.ac.createBufferSource();
    s.buffer=this.voices[key];
    s.connect(this.bus);s.start(this.ac.currentTime+.045);
  }
  tone(freq,end,duration,gain,kind='square',delay=0) {
    if(!this.enabled||!this.ac)return;
    const a=this.ac,t=a.currentTime+delay,g=a.createGain(),o=a.createOscillator();
    o.type=kind;o.frequency.setValueAtTime(freq,t);
    o.frequency.exponentialRampToValueAtTime(end,t+duration);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+.006);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g).connect(this.bus);o.start(t);o.stop(t+duration+.01);
  }
  splash(volume,duration,frequency=1300,delay=0){
    if(!this.enabled||!this.ac)return;
    const a=this.ac,t=a.currentTime+delay,n=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter();
    n.buffer=this.noise;f.type='bandpass';f.frequency.value=frequency;f.Q.value=.65;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+duration*.09);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    n.connect(f).connect(g).connect(this.bus);n.start(t,Math.random()*.6);n.stop(t+duration);
  }
  fx(event){
    const notes=(freqs,len,vol=.11)=>freqs.forEach((n,i)=>this.tone(n,n,len*2,vol,'square',len*i));
    switch(event){
      case 'button':notes([520,784],.05);break;
      case 'jump':this.tone(250,720,.18,.13,'triangle');this.splash(.08,.28,2300);break;
      case 'spin':this.tone(440,1100,.25,.09,'square');this.tone(600,1250,.29,.06,'triangle',.045);break;
      case 'flap':this.tone(350,750,.15,.065);break;
      case 'coin':notes([988,1318],.058,.09);break;
      case 'ring':notes([659,988,1318,1976],.058,.105);this.splash(.10,.2,2800);break;
      case 'land':this.splash(.17,.32,1450);break;
      case 'trick':notes([523,659,784,1047],.065);break;
      case 'crest':this.splash(.22,.55,1750);notes([494,740,988],.055);break;
      case 'clean':this.splash(.15,.37,880);notes([587,880],.069,.08);break;
      case 'turbo':notes([392,523,659,784,1047,1318,1568],.065);this.splash(.24,1.1,540);break;
      case 'hit':this.tone(192,41,.42,.21,'sawtooth');this.splash(.36,.55,740);break;
      case 'smash':this.tone(109,35,.2,.12,'square');this.splash(.18,.27);break;
      case 'over':notes([523,494,392,330,262],.13,.105);break;
      case 'best':notes([523,659,784,1047,784,1047],.1,.12);break;
    }
  }
  music(boost,drive=0){
    if(!this.ac||!this.enabled||this.ac.state!=='running')return;
    const now=this.ac.currentTime;
    if(this.nextBeat<now-.12)this.nextBeat=now;
    const note=m=>440*2**((m-69)/12);
    const riff=[76,0,79,81,0,79,76,0,72,0,74,0,76,0,0,0,74,0,76,79,0,76,74,0,71,0,67,0,69,0,0,0,
                69,0,72,76,0,74,72,0,69,0,67,69,0,72,0,0,71,0,74,0,76,0,79,81,0,79,0,76,74,0,0,0];
    while(this.nextBeat<now+.09){
      const delay=Math.max(0,this.nextBeat-now),i=this.step%64,k=i%16,b=[41,43,45,43][i>>4];
      const play=(m,v,d,kind)=>this.tone(note(m),note(m),d,v,kind,delay);
      if(k%4===0)this.tone(138,40,.2,.19,'sine',delay);
      if(k%8===4)this.splash(.065,.17,1700,delay);
      if(k%2===0)this.splash(k%4?.037:.018,.08,7400,delay);
      if([0,3,6,8,11,14].includes(k))play(b+(k===6||k===14?7:0),.105,.32,'triangle');
      if(k%4===2){play(b+12,.021,.12,'square');play(b+19,.019,.135,'square')}
      if(riff[i]){play(riff[i],.049,.31,'triangle');play(riff[i]+12,.014,.17,'square')}
      if(boost)play(b+[24,31,36,31][i%4],.027,.11,'square');
      if(k===0)this.splash(.032,1.3,600,delay);
      if(drive>.65&&k%2)this.splash(.027,.10,5100,delay);
      this.step++;this.nextBeat+=boost?.096:.122-.014*drive;
    }
  }
}
