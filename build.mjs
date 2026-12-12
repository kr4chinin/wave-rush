import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const source = file => readFileSync('src/'+file,'utf8');
function encode(folder,ext,mime,names) {
  return Object.fromEntries(names.split(' ').map(k=>[k,'data:'+mime+';base64,'+
    readFileSync(folder+'/'+k+'.'+ext).toString('base64')]));
}
const art=encode('assets','webp','image/webp','ocean surfer wave');
const clips=encode('audio','mp3','audio/mpeg','start turbo flip over best ouch again cool crest clean');
const scripts=['pixels','audio','physics','layout','reef','scenery','board','game']
  .map(name=>source(name+'.js').replace(/^export (?=class |function )/gm,'')).join('\n');
const js = "'use strict';\nconst artwork="+JSON.stringify(art)+", clips="+JSON.stringify(clips)+";\n"+scripts;
new Function(js);
const licensedPage=source('page.html').replace('<!-- LICENSE -->',()=>`<!--
Wave Rush · https://github.com/kr4chinin/wave-rush
${readFileSync('LICENSE','utf8')}-->`);
const output=licensedPage.replace('/* STYLE */',()=>source('style.css')).replace('/* GAME */',()=>js);
writeFileSync('index.html',output);
mkdirSync('dist',{recursive:true});
copyFileSync('assets/share.png','dist/share.png');
writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\n');
writeFileSync('dist/index.html',output.replace('<head>','<head><meta name="wave-board" content="/api/scores">'));
writeFileSync('dist/_headers','/*\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n  Cache-Control: no-cache\n');
console.log('index.html',Buffer.byteLength(output),'bytes');
// A content-sized variant for the T3 conversation. It runs the same game code.
if(process.argv.includes('--embed')){
  const style=source('style.css')
    .replace('background:#061e37;color:#f9fdff','background:transparent;color:var(--foreground)')
    .replace('position:fixed;inset:0;','position:relative;width:100%;height:clamp(370px,65vw,590px);')
    .replaceAll('max-aspect-ratio: 24/25','max-width:500px')
    .replaceAll('max-height:520px','min-width:501px')
    .replaceAll('vh','cqh')
    +'\n#game{container-type:size} @media(max-width:500px){#game{height:clamp(525px,163vw,700px)}}';
  const inline=licensedPage.replace('/* STYLE */',()=>style).replace('/* GAME */',()=>js);
  mkdirSync('.artifacts',{recursive:true});
  writeFileSync('.artifacts/embed.html',inline);
}
