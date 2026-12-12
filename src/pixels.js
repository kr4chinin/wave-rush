const $=id=>document.getElementById(id);
const ink='#041c34', paper='#f6fcff', gold='#ffdb38', mint='#6ffff7';
const clamp=(a,min,max)=>Math.min(max,Math.max(min,a));
const tau=Math.PI*2;
function canvas(w,h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c;
}
function dot(c,color,x,y,w=1,h=1){
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
const letters={
  0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',4:'02060a121f0202',5:'1f101e0101011e',6:'0e10101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01010e',
  A:'0e1111111f1111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',
  G:'0f10101311110f',H:'1111111f111111',I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
  M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',
  S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
  '+':'0004041f040400','!':'04040404040004','?':'0e110102040004','-':'0000001f000000', '×':'00110a040a1100', ' ':'00000000000000'
};
function typeSprite(str,color=paper,thick=false,stroke=false) {
  const step=thick?15:13, pad=stroke?2:0;
  const c=canvas(str.length*step-3+2*pad,14+2*pad+(stroke?2:0)),ctx=c.getContext('2d');
  const paint=(x0,y0,tint)=>{
    for(let j=0;j<str.length;j++){
      const code=letters[str[j]]||letters['?'];
      for(let r=0;r<7;r++){
        const row=parseInt(code.slice(r*2,r*2+2),16);
        for(let k=0;k<5;k++)if(row&(16>>k))
          dot(ctx,tint,pad+x0+j*step+2*k,pad+y0+r*2,thick?('MNW'.includes(str[j])?3:4):2,2);
      }
    }
  };
  if(stroke)for(let y=-pad;y<=pad+2;y++)for(let x=-pad;x<=pad;x++)paint(x,y,ink);
  paint(0,0,color);
  return c;
}
function label(el,str,color=paper,thick=false,stroke=false){
  str=String(str);
  el.replaceChildren(typeSprite(str,color,thick,stroke));
  el.setAttribute('aria-label',str);
}
const palette={'#':ink,w:paper,y:'#ffda32',o:'#ef8115',r:'#ed224b',a:'#ff7663',d:'#a1224f',t:'#31e1f8',p:'#663282',b:'#3474d6',l:'#bdfaf1',g:'#ffe69d'};
const icons={
  wave:['......wwwww....','....wwllwwww...','...wwtttttlww..','..wtttttll..w..','..wttbtl.......','.wttbtl........','.ltbbtl........','wttbbttl.....lw','ttbbbtttll..wwt','bbbbbbttttttttb','bbbbbbbbttttbbb'],
  cup:[
    '...#########...','...#wwwwwwy#...','####yyyyyyo####','#yy#ywwyyyo#yy#','#yo#ywyyyyo#oy#','#yo#yyyyyyo#oy#',
    '.#yyoyyyyoyyy#.','..###oyyo###...','.....#oo#......','.....#yy#......','....#oyyo#.....','..##########...','..#gwwwwgyy#...','..#oooooooo#...','..##########...'
  ],
  heart:['..####...####..','.#aaaa#.#aaaa#.','#awwwra#arrrra#','#awwarrrrrrrra#','#awrrrrrrrrrrr#','#arrrrrrrrrrrd#','#rrrrrrrrrrrdd#','.#rrrrrrrrrdd#.','..#rrrrrrrdd#..','...#rrrrrdd#...','....#rrrdd#....','.....#rdd#.....','......#d#......','.......#.......'],
  coin:['.....######.....','...##gggggy##...','..#gwwwwwwgyo#..','.#gwwyyyyyyyoo#.','.#wyyooooooyyo#.','#gwyoyyygyooyoo#','#gwyooyywgyoyoo#','#gwyooywwwyoyoo#','#gyyooyywyyooyo#','#gyyoooyyyyooyo#','#gyyyooooooyyyo#','.#oyyyyyyyyyyo#.','.#ooyyyyyyyooo#.','..#oooooooooo#..','...##oooooo##...','.....######.....'],
  bolt:['.......######..','......#wwwwy#..','.....#wwyyy#...','.....#wyyy#....','....#wyyy#.....','...#wyyyy#####.','..#wyyyyyyyyy#.','..#yyyyyyyyo#..','.#####oyyyo#...','.....#yyyo#....','....#yyyo#.....','....#yyo#......','...#yyo#.......','...#yo#........','..#y#..........','..##...........'],
  play:['##.........','####.......','######.....','########...','##########.','###########','##########.','########...','######.....','####.......','##.........'],
  on:['.....ww....w...','....www.....w..','...wwww..w...w.','..wwwww...w..w.','wwwwwww...w...w','wwwwwww...w...w','wwwwwww...w...w','wwwwwww...w...w','wwwwwww...w...w','..wwwww...w..w.','...wwww..w...w.','....www.....w..','.....ww....w...'],
  off:['.....ww........','....www........','...wwww........','..wwwww..aa..aa','wwwwwww..aa..aa','wwwwwww...aaaa.','wwwwwww....aa..','wwwwwww...aaaa.','wwwwwww..aa..aa','..wwwww..aa..aa','...wwww........','....www........','.....ww........'],
  help:['..wwwwwww..','.wwwwwwwww.','wwww...wwww','www.....www','.......wwww','.....wwwww.','....wwww...','....www....','....www....','...........','....www....','....www....','....www....'],
  pause:['wwww...wwww','wwww...wwww','wwww...wwww','wwww...wwww','wwww...wwww','wwww...wwww','wwww...wwww','wwww...wwww','wwww...wwww','wwww...wwww','wwww...wwww'],
  home:['......w......','.....www.....','....wwwww....','...wwwwwww...','..wwwwwwwww..','.wwwwwwwwwww.','wwwwwwwwwwwww','..wwwwwwwww..','..www...www..','..www...www..','..www...www..','..www...www..'],
  tap:['...t..t..t....','....t...t.....','......ww......','..tt.wggw.tt..','.....wggw.....','.....wggw.....','.....wggwww...','.....wggwggww.','..ww.wggwggggw','.wggwwgggggggw','..wggggggggggw','...wgggggggggw','....wgggggggw.','.....wggggggw.','.....wwwwwwww.'],
  flip:['.....lllll.....','...lltttttll...','..lttt...tttl..','.ltt.......tt..','.tt.........t..','lt.............','lt.......tttttt','lt........tttt.','.tt........tt..','.ltt...........','..lttt....tt...','...lltttttt....','.....lllll.....'],
  fish:[
    '......##..........##.....','......#w#...##...#w#.....','......#gw###ww###wg#.....','..##..#oyaaaaaaaayo#..##.',
    '..#w##oaaawwwaaaraa###w#.','..#gyaaaawwaaaaaarrryg#..','...#yaaaaaaaaaarrrrrr#...','...#oa##aaaaaarr##rrro#..',
    '#..#rrww##aaar##wwrrro#..','####rrwwww#rr#wwwwrroo###','#aoorrww##wrrw##wwrooogw#','#aoorrrw##wrrw##wrrro###.',
    '#d#orrrrwwrrrrwwrrrrdo#..','##.#rrrrooaaaaaoorrrdo#..','...#drrro#######orrdd#...','..#gyddro#w#y#w#orddyg#..',
    '.#ww#yddrooooooorddy#ww#.','.###.#oyddrrrrrddyo#.###.','.....#w#oyyyyyyyo#w#.....','....#w#..##gwg##..#w#....',
    '....##.....#w#.....##....','............#............'
  ]
};
function icon(c,id) {
  const data=icons[id];
  c.width=Math.max(...data.map(r=>r.length));c.height=data.length;c.dataset.icon=id;
  const ctx=c.getContext('2d');
  data.forEach((row,y)=>[...row].forEach((v,x)=>{if(palette[v])dot(ctx,palette[v],x,y)}));
  return c;
}
const sprites=Object.fromEntries(Object.keys(icons).map(id=>[id,icon(canvas(1,1),id)]));
function star(c,x,y,size,col=paper){
  dot(c,col,x-size,y,2*size+1,1);dot(c,col,x,y-size,1,2*size+1);
  if(size>2)dot(c,col,x-1,y-1,3,3);
}
// Each letter uses its own block cut. Scan conversion keeps diagonals on the pixel grid.
const glyphs={
 W:[ [0,0,9,0,9,18,14,6,20,6,24,18,24,0,33,0,31,26,28,30,20,30,16,20,12,30,3,30,1,26] ],
 A:[ [0,30,5,4,9,0,23,0,26,4,28,30,18,30,18,24,11,24,10,30], [12,17,17,17,17,8,14,8] ],
 V:[ [0,0,10,0,14,20,18,0,28,0,20,27,17,30,9,30,6,27] ],
 E:[ [0,0,24,0,24,7,10,7,10,11,22,11,22,18,10,18,10,23,24,23,24,30,0,30] ],
 R:[ [0,0,22,0,27,5,27,14,22,19,28,30,17,30,12,21,10,21,10,30,0,30], [10,7,16,7,18,9,18,12,16,14,10,14] ],
 U:[ [0,0,10,0,10,21,12,23,16,23,18,21,18,0,28,0,28,25,23,30,5,30,0,25] ],
 S:[ [0,5,5,0,26,0,26,7,11,7,10,8,10,10,12,11,22,12,26,16,26,25,21,30,0,30,0,23,15,23,17,22,17,20,15,19,5,18,0,14] ],
 H:[ [0,0,10,0,10,11,18,11,18,0,28,0,28,30,18,30,18,19,10,19,10,30,0,30] ]
};
function contains(poly,x,y){
  let hit=false;
  for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
    const a=poly[i],b=poly[i+1],u=poly[j],v=poly[j+1];
    if((b>y)!=(v>y)&&x<(u-a)*(y-b)/(v-b)+a)hit=!hit;
  }
  return hit;
}
function drawLogo(){
  const c=$('logo'); c.width=154;c.height=88;
  const ctx=c.getContext('2d');
  const tones=[
    ['#ffffff','#f8ffff','#e5faff','#d1f4ff','#b6eaff','#90dfff','#50bce7','#ffffff'],
    ['#caffff','#96fff9','#61fff5','#24ecea','#0ad7f1','#00b1eb','#1480e9','#f1ffff']
  ];
  const rows=['WAVE','RUSH'].map((word,r)=>{
    const mask=new Map();
    for(let i=0;i<4;i++){
      const polys=glyphs[word[i]],base=[ [0,34,61,90],[0,30,60,88] ][r][i];
      for(let y=0;y<30;y++)for(let x=0;x<34;x++){
        if(!contains(polys[0],x+.5,y+.5)||polys[1]&&contains(polys[1],x+.5,y+.5))continue;
        const xx=(r?14:20)+base+x+Math.floor((30-y)*.24);
        const yy=12+33*r+y-Math.floor((base+x)/16);
        mask.set(xx+yy*c.width,{x:xx,y:yy,dy:y});
      }
    }
    return mask;
  });
  const shadow='#031e3b';
  const expand=(mask,dx,dy,n,color)=>{
    for(const {x,y} of mask.values())dot(ctx,color,x+dx-n,y+dy-n,2*n+1,2*n+1);
  };
  for(let i=6;i>=0;i--)for(const row of rows)expand(row,-Math.round(i*.4),i,3,shadow);
  for(const row of rows)expand(row,-2,4,2,'#034875');
  for(const row of rows)expand(row,-1,3,2,'#08749f');
  for(const row of rows)expand(row,0,0,2,shadow);
  rows.forEach((row,i)=>{
    const colors=tones[i],s=c.width;
    for(const [n,{x,y,dy}] of row){
      const edge=!row.has(n+s)||!row.has(n+1);
      const light=!row.has(n-s)||!row.has(n-1);
      let tint=colors[dy<4?0:dy<12?1:dy<15?2:dy<20?3:dy<25?4:5];
      if(dy===18&&i===0)tint='#edfcff';
      if(dy===16&&i===1)tint='#77ffed';
      if(edge)tint=colors[6];
      if(light)tint=colors[7];
      dot(ctx,tint,x,y);
    }
  });
  for(const [x,y,w,tint] of [[10,22,16,'#ecfcff'],[2,27,23,'#a3ecff'],[9,32,14,'#57ccef'],[129,49,18,'#a7ffff'],[128,54,24,'#1aecf7'],[127,59,14,'#08b8ec']]){
    dot(ctx,shadow,x-1,y-1,w+2,4);dot(ctx,tint,x,y,w,2);
  }
  star(ctx,29,12,4,'white');star(ctx,130,6,4,'white');star(ctx,61,41,3,'white');star(ctx,118,69,4,'white');
  star(ctx,144,29,2);star(ctx,6,52,2);star(ctx,12,13,1);
}
