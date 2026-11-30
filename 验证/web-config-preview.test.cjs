'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,loadImage,GlobalFonts,Path2D}=require('@napi-rs/canvas');
const dist=path.resolve(__dirname,'../public'),source=fs.readFileSync(path.join(dist,'materials/renderer.js'),'utf8');
for(const [file,alias]of [['BarlowCondensed-Black.ttf','BannerEN'],['NotoSansSC-Variable.ttf','BannerSC'],['NotoSansJP-Variable.ttf','BannerJP'],['PlusJakartaSans-Variable.ttf','BannerConfig']])GlobalFonts.registerFromPath(path.join(dist,'assets/fonts',file),alias);
function renderer(code=source){const window={},box={window,Path2D,document:{createElement:()=>createCanvas(1,1)}};vm.createContext(box);for(const f of ['templates.js','web-blocks.js','font-coverage.js'])vm.runInContext(fs.readFileSync(path.join(dist,f),'utf8'),box);vm.runInContext(code,box);return window.MaterialRenderer;}
const project=()=>({image:'sample',imageName:'示例主视觉.png',slotBackgrounds:{web:'#3022bb',app:'#3022bb'},backgroundEnabled:true,webLogo:{kind:'none'},slotMedia:{},variant:'primary',copy:{en:{title:'NEW\nFEATURE'},zh:{title:'新功能\n现已解锁'},ja:{title:'新機能\nついに解禁'}},adjustments:{},webBlocks:{layers:[{colors:['#6453ed','#5140df','#302084'],opacity:80},{colors:['#6550f5','#4935ec','#3223aa'],opacity:80}]}});
const helper=code=>code.slice(code.indexOf(' function drawWebConfigPreview('),code.indexOf(' function paint(canvas'));
test('Figma Web auxiliary copy is one line, with a centered carousel inside the bottom 38 px',()=>{
 const legacy=fs.readFileSync(path.join(dist,'app.js'),'utf8');assert.equal(helper(legacy),helper(source),'both editors use the same preview geometry');
 const calls=[],ctx={save(){},restore(){},setLineDash(){},fillRect(...args){calls.push(['zone',...args])},fillText(...args){calls.push(['copy',...args])},beginPath(){},roundRect(...args){calls.push(['indicator',...args])},fill(){}};
 const box={};vm.createContext(box);vm.runInContext(helper(source),box);box.drawWebConfigPreview(ctx,330,139.5,38);
 assert.deepEqual(calls.filter(c=>c[0]==='zone'),[['zone',0,101.5,330,38]]);
 assert.deepEqual(calls.filter(c=>c[0]==='copy'),[['copy','Modify Just Level Up!!',10,117]]);
 assert.equal(ctx.font,'700 10px BannerConfig');
 const dots=calls.filter(c=>c[0]==='indicator');assert.deepEqual(dots.map(c=>c.slice(1)),[[148,128,3,3,1.5],[154,128,10,3,1.5],[167,128,3,3,1.5],[173,128,3,3,1.5],[179,128,3,3,1.5]]);
 assert.equal((dots[0][1]+dots.at(-1)[1]+dots.at(-1)[3])/2,165);
 assert.match(source,/const side=slot==='web'\?12:s.margin/);
});
test('Preview graphics change only the bottom guard; three-language exports remain clean at 1320 × 558',async()=>{
 const image=await loadImage(path.join(dist,'assets/demo.png')),r=renderer(),withoutOverlay=renderer(source.replace("if(slot==='web')drawWebConfigPreview(ctx,w,h,s.bottomGuard);",'')),s=project();
 for(const lang of ['en','zh','ja']){
  const plain=createCanvas(1,1),preview=createCanvas(1,1),guideOnly=createCanvas(1,1),again=createCanvas(1,1);
  const report=r.render(plain,s,image,'web:'+lang,false,4);assert.deepEqual(Array.from(report.issues),[]);assert.equal(plain.width,1320);assert.equal(plain.height,558);
  r.render(preview,s,image,'web:'+lang,true,4);withoutOverlay.render(guideOnly,s,image,'web:'+lang,true,4);
  const a=preview.getContext('2d').getImageData(0,0,1320,558).data,b=guideOnly.getContext('2d').getImageData(0,0,1320,558).data;let changed=0,text=0,carousel=0;
  for(let y=0;y<558;y++)for(let x=0;x<1320;x++){const i=(y*1320+x)*4;if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]){assert.ok(y>=406,'auxiliary UI must stay inside the 38 px bottom guard');changed++;if(x>=40&&x<480&&y>=422&&y<482)text++;if(x>=592&&x<728&&y>=512&&y<524)carousel++;}}
  assert.ok(changed>10000);assert.ok(text>1000);assert.ok(carousel>200);
  r.render(again,s,image,'web:'+lang,false,4);assert.ok(plain.toBuffer('image/png').equals(again.toBuffer('image/png')),'export after preview must omit all configuration graphics');
 }
 const a=createCanvas(1,1),b=createCanvas(1,1);r.render(a,s,image,'app:en',true,4);withoutOverlay.render(b,s,image,'app:en',true,4);assert.ok(a.toBuffer('image/png').equals(b.toBuffer('image/png')),'App previews are unaffected');
 const app=fs.readFileSync(path.join(dist,'materials/app.js'),'utf8');assert.match(app,/result=paint\(c,o.m,o.l,false\)/,'actual download explicitly disables guides');
});
