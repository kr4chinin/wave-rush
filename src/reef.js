// Basalt, sunlit edges, wet stone and tufts of sea lettuce. One character per pixel.
const reefColors={
  '#':'#041635',a:'#102551',b:'#1f396a',c:'#34558a',d:'#5379a2',
  e:'#88afc1',f:'#d0e6de',g:'#105568',h:'#168679',i:'#70bf57',j:'#d4ee74',
  r:'#ec593f',s:'#ffb54f'
};
const basalt=[
  '         #######',
  '       ##cdeeeff##',
  '      #bcdeeedddef#',
  '     #bcccdddccddde#',
  '     #abbccccccbced#',
  '    #aabbbcbbaabbdde#',
  '    #abbbaaa##abbccde#',
  '   #abadcb##aabbbccde#',
  '   #bbcda#aabbbaccbdd#',
  '  #abccba#abbbabcccbc#',
  '  #abcbbaaabbabccbbacd#',
  ' #aabbbaaaabbacbbbaacd#',
  ' #ababaaa#abaabbbaabbd#',
  '#aabbbaa##aaaabbaabccc#',
  '#abbaaa#aaabbbaaaabcbb#',
  '#aaaaa#aababcbaaaabbaa#',
  '#aa##aaabbccbaa##abaaa#',
  '#a#aaaabccbba##aaaaaab#',
  '#aaaaabbbbaa#aaaabbcbb#',
  '#aaabbaaaaaaaaabbbcbaa#',
  '#aaaaaaaaaaaabbbbaaaaa#',
  '#######################'
];
const ledge=[
  '     ######',
  '   ##cdeeff#',
  '  #bcddccdee#',
  ' #bbbbaabccdd#',
  ' #abaabbabccd#',
  '#aabbbbaaabbd#',
  '#abbaaa##abcc#',
  '#aaa##aaabcba#',
  '#a#aaaabbcbaa#',
  '#aaaabbbaaaaa#',
  '##############'
];
const moss=[
  '    ijj  j',
  '  iiijjijii',
  ' hhihhiiihhg',
  'ggghgghhgg g',
  ' g   g  g'
];
const starfish=['   s','s rs  s',' rsssr','  rrr',' r  r',' s   r'];
const chips=[
  ['  ###',' #def#','#abce#','#abb#',' #a#','  #'],
  ['  ##',' #ijh#','#bcdd#','#aab#',' ###'],
  ['   #','  #e#',' #cd#','#abc#',' #b#',' ##']
];
const reefWidth=36;
const reefCache=new Map();

// Lengthen the seams down a tall stack. Keep the crown at the collision height.
export function reefPixels(height,variant){
  const rows=Math.round(height*180);
  const grid=Array.from({length:rows+14},()=>Array(reefWidth).fill(' '));
  function stamp(shape,x,y,flip=false){
    for(const [j,line] of shape.entries()){
      if(!grid[y+j])continue;
      for(let i=0;i<line.length;i++){
        if(line[i]!==' ')grid[y+j][x+(flip?13-i:i)]=line[i];
      }
    }
  }
  function pillar(x,y,depth,lean){
    for(let j=0;j<depth;j++){
      const f=j/depth;
      const row=j<5?j:5+Math.floor(16*(j-5)/(depth-5));
      stamp([basalt[row]],x+Math.round(lean*f),y+j);
    }
  }
  const offset=[5,8,7][variant];
  pillar(offset,0,rows+3,6-offset);
  if(variant!==1)stamp(moss,offset+8,1);
  if(rows>40){
    pillar(3,16,rows-4,-1);
    pillar(11,28,rows-16,1);
    stamp(moss,12,17);
  }
  if(rows>24)stamp(ledge,4,rows-19,true);
  const base=rows-[10,15,12][variant];
  stamp(ledge,1,base);
  if(variant===1)stamp(moss,2,base+1);
  stamp(ledge,2,rows-6,true);
  stamp(ledge,20,rows-6);
  stamp(ledge,21,rows+1);
  stamp(ledge,21,rows-[11,8,16][variant]);
  if(variant===0)stamp(moss,23,rows-10);
  stamp(ledge,10,rows-7,true);
  if(variant===2)stamp(starfish,15,rows-12);
  // Carry the dark side of the ledges down into the water on steep slopes.
  for(let x=0;x<reefWidth;x++){
    let solid=false;
    for(const row of grid){
      if(row[x]!==' ')solid=true;
      else if(solid)row[x]=x%4?'a':'#';
    }
  }
  return {grid,rows};
}
function paintStone(grid,width){
  const img=canvas(width,grid.length),ctx=img.getContext('2d');
  grid.forEach((line,y)=>{
    for(let x=0;x<line.length;x++){
      if(line[x]!==' ')dot(ctx,reefColors[line[x]],x,y);
    }
  });
  return img;
}
function reefSprite(height,variant){
  const key=height+'-'+variant;
  if(!reefCache.has(key)){
    const {grid,rows}=reefPixels(height,variant);
    reefCache.set(key,{img:paintStone(grid,reefWidth),rows});
  }
  return reefCache.get(key);
}
function reefShape(rock){
  const wave=round((rock.x-FIRST-.55)/PERIOD);
  const {img,rows}=reefSprite(rock.h,(wave+Math.floor(wave/3))%3);
  const height=rock.h*field,width=round(Math.min(unit*(narrow?.404:.374),height*1.7));
  return {wave,img,rows,height,width};
}
function drawReef(rock,x,t){
  const {wave,img,rows,height,width}=reefShape(rock);
  const left=round(x-width/2),top=round(surfY(rock.y-rock.h));
  const phase=reduced?0:t*5+wave;
  // Crop each stone column against the same moving surface as the board.
  for(let i=0;i<reefWidth;i++){
    const x0=left+round(width*i/reefWidth),x1=left+round(width*(i+1)/reefWidth);
    const span=x1-x0;
    if(!span)continue;
    const u=rock.x+((x0+x1)/2-x)/unit;
    const water=round(surfY(swell(u)));
    const surge=sin(phase-i*.32)+.6*sin(phase*1.7+i*.84);
    const line=water-round(H*.006+px*(2.4+surge*1.7));
    if(line<=top)continue;
    // Fractional source rows keep the rock still as foam rises and recedes.
    const visible=Math.min((line-top)*rows/height,img.height);
    g.drawImage(img,i,0,1,visible,x0,top,span,line-top);
    const edge=Math.min(i,reefWidth-1-i);
    if(edge<1)continue;
    // Broken reflections beneath the whitewater give the base depth.
    const depth=round(Math.min(1,edge/8)*field*(.035+.007*sin(i*.61+phase)));
    dot(g,'#036db452',x0,water,span,depth);
    dot(g,'#14c9db',x0,line,span,px*6);
    dot(g,'#6efff0',x0,line,span,px*4);
    dot(g,'#f7ffef',x0,line-px,span,px*(3+surge*.72));
  }
  if(reduced)return;
  for(let i=0;i<38;i++){
    const {u,v,w}=pools[49+i],side=i%3?-1:1;
    const f=(u+t*1.8)%1,dx=side*width*(.29+f*w*.32);
    const y=surfY(swell(rock.x+dx/unit))-H*.006;
    dot(g,i%4?paper:mint,x+dx,y-width*(v*.85*f*(1-f)+.03),px*(1+2*w),px*(3-2*f));
  }
}

// The closest two reefs are more than a second apart, even at full speed.
// Use simulation time so fragments freeze on pause and vanish with the run.
const impacts=new WeakMap();
let fragments;
function shatterReef(ride,rock){
  if(!reduced&&!fragments)fragments=chips.map(chip=>paintStone(chip,6));
  impacts.set(ride,{rock,start:ride.time});
}
function drawImpact(ride){
  const impact=impacts.get(ride);
  if(!impact)return;
  const {rock,start}=impact,age=ride.time-start;
  if(age>.64)return;
  const {width}=reefShape(rock);
  const x=playerX+(rock.x-ride.x)*unit;
  if(!reduced){
    for(let i=0;i<13;i++){
      const {u,v,p}=pools[80+i],w=pools[25+i*7].w;
      const dx=(u-.5)*width+age*unit*(u*2.2-.16);
      const y=rock.y-rock.h*(.2+.72*v)-age*(.22+w*.65)+1.48*age*age;
      if(y>swell(rock.x+dx/unit))continue;
      const size=round(width*(.11+.13*p));
      g.save();
      g.translate(round(x+dx),round(surfY(y)));
      g.rotate((p-.5)*age*24);
      g.drawImage(fragments[i%3],-size/2,-size/2,size,size);
      g.restore();
    }
  }
  g.globalAlpha=clamp((.64-age)*6,0,1);
  sprite(smashPoints,playerX+board*.72,surfY(rock.y-rock.h-.052-(reduced?0:age*.15)),board*.55);
  g.globalAlpha=1;
}
