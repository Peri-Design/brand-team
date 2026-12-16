'use strict';
process.env.ENABLE_DEV_AUTH='true';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process'),request=require('supertest');
const catalog=require('../public/asset-catalog'),{makeAssetZip}=require('../public/asset-zip');
const {app,ready}=require('../server');
const all=catalog.assets.flatMap(a=>catalog.files(a)),dist=path.resolve(__dirname,'../public');
test('catalog exposes exactly the available originals, with compatible cross-brand filters',()=>{
 assert.equal(catalog.assets.length,8);assert.equal(all.length,89);assert.equal(new Set(all.map(f=>f.name)).size,89);
 for(const f of all)assert.ok(fs.existsSync(path.join(dist,f.url)),f.url);
 assert.equal(catalog.filter({brand:'拍我 AI',format:'svg'}).length,0);
 assert.equal(catalog.filter({type:'combo',format:'svg'}).length,0);
 assert.equal(catalog.filter({query:'Paiwo'}).length,0);
 const pv=catalog.assets[0];
 assert.deepEqual(catalog.files(pv).map(f=>f.url),['black','white','reverse'].flatMap(kind=>['svg','png'].map(ext=>`/assets/PixVerse-${kind}.${ext}`)));
assert.equal(catalog.files(pv,[1],['png']).length,1);assert.equal(catalog.files(pv,[],['png']).length,0);
 assert.equal(catalog.files(catalog.assets.find(a=>a.id==='pixlab-global'),[0],['svg']).length,0);
});
test('PixVerse downloads use tight artwork bounds while built-in templates retain their authored framing',()=>{
 for(const {url,format} of catalog.files(catalog.assets[0])){
  const bytes=fs.readFileSync(path.join(dist,url));
  if(format==='png'){
   assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20),bytes[25]],[8192,1696,6],url);
  }else{
   const svg=bytes.toString();
   assert.match(svg,/viewBox="25\.28 5\.7866 973\.44 201\.4268"/);
   if(url.includes('-reverse'))continue;
   const frame=fs.readFileSync(path.join(dist,'materials/vendor',path.basename(url,'.svg')+'-template.svg'),'utf8');
   assert.match(frame,/viewBox="0 0 1024 213"/);
   assert.equal(frame.slice(frame.indexOf('xml:space=')),svg.slice(svg.indexOf('xml:space=')));
  }
 }
});
test('World is a separately searchable Logo with three paired SVG and transparent PNG variants',()=>{
 const matches=catalog.filter({brand:'PixVerse',type:'logo',query:'World'});
 assert.deepEqual(matches.map(a=>a.id),['pv-world']);
 const items=catalog.files(matches[0]);
 assert.deepEqual(items.map(f=>f.url),['black','white','reverse'].flatMap(kind=>['svg','png'].map(ext=>`/assets/PixVerse-world-${kind}.${ext}`)));
 for(const {url,format} of items){
  const bytes=fs.readFileSync(path.join(dist,url));
  if(format==='png')assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20),bytes[25]],[6229,806,6],url);
  else assert.match(bytes.toString(),/viewBox="25\.28 5\.7866 1557\.0161 201\.4268"/);
 }
});
test('vertical Logo has three complete original SVG/PNG pairs, searchable labels and download analytics',()=>{
 const matches=catalog.filter({brand:'PixVerse',type:'logo',query:'竖版'});
 assert.deepEqual(matches.map(item=>item.id),['pv-logo-vertical']);
 const vertical=matches[0];
 assert.deepEqual(catalog.filter({query:'vertical'}).map(item=>item.id),['pv-logo-vertical','pv-v7-project']);
 assert.deepEqual(vertical.variants.map(variant=>variant.label),['彩色黑字','彩色浅字','反白']);
 assert.deepEqual(vertical.variants.map(variant=>Boolean(variant.dark)),[false,true,true]);
 const originals={
  "/assets/PixVerse-vertical-black.svg": "e0a1e3f8366e36a824e3033a502fbb595f7f95ca4f661b2730a226bbcfe8de68",
  "/assets/PixVerse-vertical-white.svg": "a9b153ea0b3aac77affb9bbb4b83fca862854a232b563aaeb7ec0fedfd26cb73",
  "/assets/PixVerse-vertical-reverse.svg": "390bb2a32088e7aacaf222a27b8ff2e7e5057c46fde95b4b10de568e17946276",
  "/assets/PixVerse-vertical-black.png": "ac486d8e79f360db8da22ac2d16c5a0dffc906c6db403f256be141016996acdd",
  "/assets/PixVerse-vertical-reverse.png": "17b6f679f05f3362e9634b04a5a03919d1b6ba7ed794160f1aa1684ef8005d9d",
  "/assets/PixVerse-vertical-white.png": "115206c31b4abfbf89ef26914c0cf8e8936a21842baeccd2d705a18d86508cb9"
};
 for(const file of catalog.files(vertical)){
  const bytes=fs.readFileSync(path.join(dist,file.url));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),originals[file.url],file.url);
  if(file.format==='png')assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20),bytes[25]],[8192,7004,6]);
  else assert.match(bytes.toString(),/viewBox="0 0 750 641\.197322"/);
  const event=require('../analytics').normalizeEvent({id:'vertical-'+file.asset+'-'+file.format,kind:'logo_download',asset:file.asset,format:file.format});
  assert.deepEqual(event.data,{asset:file.asset,format:file.format});
 }
 assert.equal(catalog.files(vertical,undefined,['svg']).length,3);
 assert.deepEqual(catalog.files(vertical,[2],['png']).map(file=>file.url),['/assets/PixVerse-vertical-reverse.png']);
});
test('a full cross-brand ZIP preserves every original byte, filename and CRC',async()=>{
 const loaded=all.map(f=>({...f,bytes:new Uint8Array(fs.readFileSync(path.join(dist,f.url)))}));
 const bytes=Buffer.from(await makeAssetZip(loaded).arrayBuffer());
 const result=JSON.parse(execFileSync('python3',['-c',`import sys,io,zipfile,hashlib,json
z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))
assert z.testzip() is None
print(json.dumps({n:hashlib.sha256(z.read(n)).hexdigest() for n in z.namelist()}))`],{input:bytes,maxBuffer:4*1024*1024}).toString());
 assert.equal(Object.keys(result).length,89);
 for(const f of loaded)assert.equal(result[f.name],crypto.createHash('sha256').update(f.bytes).digest('hex'));
});
test('library scripts and all originals require membership, without requiring design approval',async()=>{
 const {store}=await ready;await store.upsertUser({openId:'asset-library-qa',name:'Catalog QA'});
 const cookie='pv_session='+await store.createSession('asset-library-qa',60000);
 for(const url of ['/asset-catalog.js','/asset-library.js','/asset-zip.js',...all.map(f=>f.url)]){
  assert.equal((await request(app).get(url)).status,401,url);
  assert.equal((await request(app).get(url).set('Cookie',cookie)).status,200,url);
 }
 const page=await request(app).get('/?view=assets').set('Cookie',cookie);assert.match(page.text,/id="brand-asset-library"/);assert.doesNotMatch(page.text,/src="app\.js/);
 assert.equal((await request(app).get('/api/cloud/projects').set('Cookie',cookie)).status,403);
 await request(app).post('/api/auth/logout').set('Cookie',cookie);
 assert.equal((await request(app).get(all[0].url).set('Cookie',cookie)).status,401);
});

test('withdrawn vertical reverse-black files are excluded from downloads and unavailable to members',async()=>{
 const {store}=await ready;
 await store.upsertUser({openId:'withdrawn-asset-qa',name:'Withdrawn asset QA'});
 const cookie='pv_session='+await store.createSession('withdrawn-asset-qa',60000);
 assert.ok(all.every(file=>!file.asset.includes('vertical-reverse-black')));
 for(const ext of ['svg','png']){
  const url='/assets/PixVerse-vertical-reverse-black.'+ext;
  assert.equal(fs.existsSync(path.join(dist,url)),false);
  assert.equal((await request(app).get(url).set('Cookie',cookie)).status,404,url);
  assert.equal((await request(app).head(url).set('Cookie',cookie)).status,404,url+' HEAD');
  assert.equal((await request(app).get(url.replace('/assets/','/%61ssets/')).set('Cookie',cookie).set('Range','bytes=0-3')).status,404,url+' encoded Range');
 }
});

test('V7 is one project package while preserving all 48 latest originals and their download metadata',()=>{
 const items=catalog.filter({brand:'PixVerse',query:'V7'});
 assert.deepEqual(items.map(a=>a.id),['pv-v7-project']);
 assert.equal(items[0].type,'project');assert.equal(items[0].package.styles,12);assert.equal(items[0].package.count,48);assert.equal(items[0].package.updatedOn,'2026-12-12');
 assert.equal(catalog.updatedOn,'2026-12-16');
 const originals={
  "/assets/PixVerse-v7-20261211-01-light.svg": "f062d53586652dba8fa77e639d51c8c88d721c6ac4743c673cc2ae692c22365e",
  "/assets/PixVerse-v7-20261211-01-light.png": "4be1a6a33d68df60f30d26087bd1192b1b1c527feb5a9720863b509b70f2f298",
  "/assets/PixVerse-v7-20261211-01-dark.svg": "05fa4b53111d00b603c9a7f223981091b4907405bfdbc419dd45f682ad9b6a65",
  "/assets/PixVerse-v7-20261211-01-dark.png": "b03e849b1d12005b721e3665a2ffb432443e6935c9dd4bd65f56e7d503ba0c2f",
  "/assets/PixVerse-v7-20261211-02-light.svg": "8ad670fe3b6037149d8793a7b4c349a08f9d10facf386bd24d539264c4eddc07",
  "/assets/PixVerse-v7-20261211-02-light.png": "035c64de461d02091ebf3ef05ae4b6be45e1746095737cdc99420238a6fcc7ac",
  "/assets/PixVerse-v7-20261211-02-dark.svg": "39582bf0b9316e0c200bf823dba95b866b0c58a029f77ecab265e1eb9ad71ec9",
  "/assets/PixVerse-v7-20261211-02-dark.png": "0dd7ee1bc1fda7eee8a868ca8ed54976860f72bad8a24fbc73d3f46ffbdd11b8",
  "/assets/PixVerse-v7-20261211-03-light.svg": "602452a61ce2a64b175ac095444e9690543bdf34389ac1203934b582ff283b01",
  "/assets/PixVerse-v7-20261211-03-light.png": "56f509f716e6934c673da3b5178c43517b92cb9c268799939f4f4c2076bd1fe0",
  "/assets/PixVerse-v7-20261211-03-dark.svg": "9294bd86446649acc701d26f0e6b8296bd30fbe683d38f9ff50ec34d79a7e96e",
  "/assets/PixVerse-v7-20261211-03-dark.png": "11ef6ac14b200735418ee24f20a707ea4ce54bc73d5c845ef09ffa61c2d0a345",
  "/assets/PixVerse-v7-20261211-04-light.svg": "90d9ec03d9bdfe17dd4fa9624d8c5a4babe9e6ab6f9d14cc3785c70c06449879",
  "/assets/PixVerse-v7-20261211-04-light.png": "3101b392723f59c4d98d8be06c8a95ce6c0981fd32f40ca6ceb479474e86a17d",
  "/assets/PixVerse-v7-20261211-04-dark.svg": "e746cd3aebf50a0bed46dce54aa5f80cc388adb3f478bb747d48c10cbe3cd44f",
  "/assets/PixVerse-v7-20261211-04-dark.png": "a4a972f849740a9cc4ea8fe3fffd899bb9094545add3adafd2d2087db87b261e",
  "/assets/PixVerse-v7-20261211-05-light.svg": "3ffe98451723df258ad59c19a410fdf7ebd156f14982fb1e165f464e6a046031",
  "/assets/PixVerse-v7-20261211-05-light.png": "3424ac4dcab315547dd64989e3432ad8fd8ab72b87e4d382e744d6e44d795973",
  "/assets/PixVerse-v7-20261211-05-dark.svg": "a356e5a61b184ba62ce664e0f40d66c46800eddeddd3c30d868ebc462205ba37",
  "/assets/PixVerse-v7-20261211-05-dark.png": "7e45b33aabed3b18ce258f2f40f68154e8cd63a815cfbe30b1fc097cb4d4ad58",
  "/assets/PixVerse-v7-20261211-06-light.svg": "2562d4dde601615975ea3174bf31a90b75cfeb938033a93378d8cbf6aae9748e",
  "/assets/PixVerse-v7-20261211-06-light.png": "46cd891318fa5ca9014f331eefae42ab5de7447db225dc524ad7f14bb9f97d10",
  "/assets/PixVerse-v7-20261211-06-dark.svg": "2c4da15d90e07307d2bcebb8a00b7bc1d6ccbff2685e01632ca107e95285938b",
  "/assets/PixVerse-v7-20261211-06-dark.png": "14f5b9728e047862bfc837c5647e7a5277bee4c0142ac519ed0eae371873ad9b",
  "/assets/PixVerse-v7-20261211-07-light.svg": "e5b332a14d23e52fc8a0f048e0fafb2ba532113fb4646b4e3523126a20f6dc6d",
  "/assets/PixVerse-v7-20261211-07-light.png": "618176dfd684a5e38ce4b143e6a78c927ec3bec6e1c9d5fef8bf5967ea55f9e1",
  "/assets/PixVerse-v7-20261211-07-dark.svg": "c9d4173590d1adb86ea59b777610440ca5a95b697b02b8350e8a5baeb9c24b76",
  "/assets/PixVerse-v7-20261211-07-dark.png": "6f6c2cebf66e5ff1684eb08ebf6499bf924cf3ce1a99a39a000c423ed5801e92",
  "/assets/PixVerse-v7-20261211-08-light.svg": "1b3da418f27d11d1870736156ae8888deb7c84805b46e33024489798894b1238",
  "/assets/PixVerse-v7-20261211-08-light.png": "12cdbecfeaf64fc589f9d77cf14f5e5ff1f9af25831f6cc427878655178b25fe",
  "/assets/PixVerse-v7-20261211-08-dark.svg": "604d77ba034525ab87058176cc3da8f9a69cdfdcd7f3ef72a227eca8bced654d",
  "/assets/PixVerse-v7-20261211-08-dark.png": "feadb3ad17b99585291198f80e445eda7deca4f4929063dc8cf385452fd2283d",
  "/assets/PixVerse-v7-20261211-09-light.svg": "c23ef1285962ff2e859f851bdfaff9f5fa12fbf43df0b63a10bcf7e5b8235d82",
  "/assets/PixVerse-v7-20261211-09-light.png": "38743e306952732275aceb14861fe84fe9ae2480f16766e905bc1db62c38f1a1",
  "/assets/PixVerse-v7-20261211-09-dark.svg": "eb16188deeea70ff2913c7bd5321dba2df939f8a80a1427f7070b25b43bebc95",
  "/assets/PixVerse-v7-20261211-09-dark.png": "dda0fa2dca2041a8fcc37fa7fac4cc1fa31ee6b1397e56c12e8860bf4b985021",
  "/assets/PixVerse-v7-20261211-10-light.svg": "668c989fb8e133e4b4baefaa08d037af935e2a757a0f058968827f2502ed393c",
  "/assets/PixVerse-v7-20261211-10-light.png": "2b7d81f9dc01c413dfda94760cb1dc5ef3582a64f48baf408749845e479baa17",
  "/assets/PixVerse-v7-20261211-10-dark.svg": "21b3b58c622bfc61d9b44d5a8ae38f557a6542fbdd5c21f8acfd4f7b235e2447",
  "/assets/PixVerse-v7-20261211-10-dark.png": "e6fdacea7248a2dcc632c6ae3d9f23ebffcb3d6b946be0c147ad7954a0473e92",
  "/assets/PixVerse-v7-20261211-11-light.svg": "8e42bd24c77796d7fbc752aba07c415c86a4daf3196e5a96e2114167d08f4a1e",
  "/assets/PixVerse-v7-20261211-11-light.png": "03f7a4714a008d39d71f766f94ed3cd296a727418ca156e73e7a281e0d7f1f9f",
  "/assets/PixVerse-v7-20261211-11-dark.svg": "5cb3285797f560a2a086cfd40642d6df95b889061e9033cd1f476fe3c11bd268",
  "/assets/PixVerse-v7-20261211-11-dark.png": "882b78507f667e1c559da558f7c1bd78530ef7026db4908bef172daffb897b3b",
  "/assets/PixVerse-v7-20261212-badge-gradient-white.svg": "6274c17a7a1069250dc7ea9061f51dd99502d8f88ed9d70f18ec0501e574d59a",
  "/assets/PixVerse-v7-20261212-badge-gradient-white.png": "b59d8516cc57b32637501156556cf9c69727d0a74c5c29a1c49a610320902d36",
  "/assets/PixVerse-v7-20261212-badge-white-gradient.svg": "3c7b04c88b88328d8ccfbd573ea9ddffce6d2e029258cb4447e9b8cfae9e434e",
  "/assets/PixVerse-v7-20261212-badge-white-gradient.png": "6e5caa265a6b92db2492cb17f902c7129cece662a0fd77708da0956d3fb5d9ce"
};
 assert.equal(Object.keys(originals).length,48);
 for(const item of items){
  assert.equal(item.variants.length,24);assert.ok(item.variants.slice(0,22).every(v=>v.label.includes(v.dark?'适用深色背景':'适用浅色背景')));
  assert.deepEqual(item.variants.slice(0,22).map(v=>Boolean(v.dark)),Array.from({length:22},(_,i)=>Boolean(i%2)));
  assert.equal(catalog.files(item,undefined,['svg']).length,24);
  assert.equal(catalog.files(item,[1],['png']).length,1);
  for(const file of catalog.files(item)){
   const bytes=fs.readFileSync(path.join(dist,file.url));
   assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),originals[file.url],file.url);
   if(file.format==='png'){assert.equal(bytes.readUInt32BE(16),4096);assert.equal(bytes[25],6);}
   else {assert.match(bytes.toString(),/<svg /);assert.doesNotMatch(bytes.toString(),/<image|<script|<foreignObject/);}
   const event=require('../analytics').normalizeEvent({id:'v7-'+file.asset+'-'+file.format,kind:'logo_download',asset:file.asset,format:file.format});
   assert.deepEqual(event.data,{asset:file.asset,format:file.format});
  }
 }
 const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
 const pack=items[0];assert.ok(html.includes('assets/'+pack.package.file));
 for(const url of Object.keys(originals))assert.ok(!html.includes('href="'+url.slice(1)+'"'),'no scattered V7 fallback links');
 const zip=fs.readFileSync(path.join(dist,'assets',pack.package.file));
 const result=JSON.parse(execFileSync('python3',['-c',`import sys,io,zipfile,hashlib,json
z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))
assert len(z.namelist())==48 and z.testzip() is None
out={}
for name in z.namelist():
 parts=name.split('/')
 assert len(parts)==3 and parts[0] in ['适用浅色背景','适用深色背景','V7_独立角标_2026-12-12'] and parts[1] in ['SVG','PNG_4096px']
 ext='svg' if parts[1]=='SVG' else 'png'
 assert name.endswith('.'+ext)
 if parts[0]=='V7_独立角标_2026-12-12':
  stem={'V7_渐变底_白字':'gradient-white','V7_白底_渐变字':'white-gradient'}[parts[2].rsplit('.',1)[0]]
  key='/assets/PixVerse-v7-20261212-badge-'+stem+'.'+ext
 else:
  kind='light' if parts[0]=='适用浅色背景' else 'dark'
  key='/assets/PixVerse-v7-20261211-'+parts[2][:2]+'-'+kind+'.'+ext
 assert key not in out
 out[key]=hashlib.sha256(z.read(name)).hexdigest()
print(json.dumps(out))`],{input:zip}).toString());
 assert.deepEqual(result,originals);
});
test('superseded V7 originals are removed from catalog, fallback and authenticated direct downloads',async()=>{
 const {store}=await ready;await store.upsertUser({openId:'v7-retired-qa',name:'V7 retired QA'});
 const cookie='pv_session='+await store.createSession('v7-retired-qa',60000),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
 const retired=["/assets/PixVerse-v7-horizontal-black.svg", "/assets/PixVerse-v7-horizontal-black.png", "/assets/PixVerse-v7-horizontal-white.svg", "/assets/PixVerse-v7-horizontal-white.png", "/assets/PixVerse-v7-vertical-black.svg", "/assets/PixVerse-v7-vertical-black.png", "/assets/PixVerse-v7-vertical-white.svg", "/assets/PixVerse-v7-vertical-white.png", "/assets/PixVerse-v7-mark-black.svg", "/assets/PixVerse-v7-mark-black.png", "/assets/PixVerse-v7-mark-white.svg", "/assets/PixVerse-v7-mark-white.png"];
 for(const url of retired){
  assert.ok(all.every(f=>f.url!==url));assert.equal(fs.existsSync(path.join(dist,url)),false);assert.ok(!html.includes(url.slice(1)));
  assert.equal((await request(app).get(url).set('Cookie',cookie)).status,404,url);
  assert.equal((await request(app).head(url).set('Cookie',cookie)).status,404,url+' HEAD');
  assert.equal((await request(app).get(url.replace('/assets/','/%61ssets/')).set('Cookie',cookie).set('Range','bytes=0-3')).status,404,url+' encoded range');
 }
});

test('the project ZIP is a private direct download available without design approval',async()=>{
 const pack=catalog.assets.find(a=>a.id==='pv-v7-project'),url='/assets/'+pack.package.file;
 assert.equal((await request(app).get(url)).status,401);
 for(const status of ['none','pending','active','suspended']){
  const id='v7-pack-'+status;await (await ready).store.upsertUser({openId:id,name:'V7 package QA'});await (await ready).store.setUserAccess(id,status);
  const cookie='pv_session='+await (await ready).store.createSession(id,60000);
  const response=await request(app).get(url).set('Cookie',cookie);assert.equal(response.status,200);assert.match(response.headers['cache-control'],/private, no-store/);assert.match(response.headers['content-type'],/zip/);
  assert.equal((await request(app).get(url).set('Cookie',cookie).set('Range','bytes=0-3')).status,206);
 }
});

test('the dated V7 project ZIP now points to the updated 48-file package',async()=>{
 const pack=catalog.assets.find(a=>a.id==='pv-v7-project');assert.equal(pack.package.file,'project-packs/PixVerse_V7_2026-12-12.zip');
 const old='/assets/project-packs/PixVerse_V7_2026-12-11.zip';assert.equal(fs.existsSync(path.join(dist,old)),false);
 const {store}=await ready;await store.upsertUser({openId:'v7-zip-refresh-qa',name:'V7 ZIP refresh QA'});const cookie='pv_session='+await store.createSession('v7-zip-refresh-qa',60000);
 assert.equal((await request(app).get(old).set('Cookie',cookie)).status,404);
 assert.equal((await request(app).head(old).set('Cookie',cookie)).status,404);
});

test('Originals has one searchable card, four SVG/PNG pairs and unchanged original bytes',async()=>{
 const matches=catalog.filter({brand:'PixVerse',type:'logo',query:'Originals'});
 assert.deepEqual(matches.map(a=>a.id),['pv-originals']);
 assert.deepEqual(matches[0].variants.map(v=>v.label),['标准版','白字彩色版','全黑版','全白版']);
 assert.deepEqual(matches[0].variants.map(v=>v.dark),[false,true,false,true]);
 const expected={"/assets/PixVerse-originals-white-gradient.svg": "f4d2b537bfe93e308e0df9ec9709442750d5cf3714589d764432bf10ba65189a", "/assets/PixVerse-originals-white-gradient.png": "10f366ee06baf408a812e0f2c50755eed61150a6e0a8c2902603e5f46303f6a3","/assets/PixVerse-originals-standard.svg": "02359401c6782f23cc208c6d688a436323e95172771f46562bff46f53f9538dd", "/assets/PixVerse-originals-standard.png": "ec140bb8dd47b3aebe5996ae028a7cc19bc06d5d6df9312f475449c60e7a5f54", "/assets/PixVerse-originals-black.svg": "7c57a8e0f4abe0ae892e9ba69b10b3cbde63fd291a080cd5a183ad51eb286f29", "/assets/PixVerse-originals-black.png": "9bf9b0ca1bc0b992fdb738e14f6792719a35409adc83a46e0a94568187192807", "/assets/PixVerse-originals-white.svg": "205f5dc6836d76979c2ad048564603fd758e3639f680b38cb583da49ba6b2375", "/assets/PixVerse-originals-white.png": "369c159d7883993f1a22280442feec528dde64f587a20e0bf797599ca3a33adb"};
 const items=catalog.files(matches[0]);assert.equal(items.length,8);
 const {store}=await ready;await store.upsertUser({openId:'originals-qa',name:'Originals QA'});
 const cookie='pv_session='+await store.createSession('originals-qa',60000);
 for(const file of items){
  const bytes=fs.readFileSync(path.join(dist,file.url));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),expected[file.url]);
  if(file.format==='png')assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20),bytes[25]],[4096,1422,6]);
  else {assert.match(bytes.toString(),/viewBox="0 0 733 255"/);assert.doesNotMatch(bytes.toString(),/<(?:script|image|foreignObject)\b/i);}
  const event=require('../analytics').normalizeEvent({id:'originals-'+file.asset+'-'+file.format,kind:'logo_download',asset:file.asset,format:file.format});
  assert.deepEqual(event.data,{asset:file.asset,format:file.format});
  const response=await request(app).get(file.url).set('Cookie',cookie).buffer(true).parse((res,cb)=>{const chunks=[];res.on('data',b=>chunks.push(b));res.on('end',()=>cb(null,Buffer.concat(chunks)));});
  assert.equal(response.status,200);assert.equal(crypto.createHash('sha256').update(response.body).digest('hex'),expected[file.url]);
 }
 assert.equal(catalog.files(matches[0],[3],['png'])[0].url,'/assets/PixVerse-originals-white.png');
});

test('brand icon card combines its two existing icons with three unchanged standalone symbol variants',async()=>{
 const items=catalog.filter({brand:'PixVerse',type:'icon',query:'彩色透明底'});assert.deepEqual(items.map(a=>a.id),['pv-icon']);
 const item=items[0];assert.ok(!item.package);assert.deepEqual(item.variants.slice(2).map(v=>v.label),['彩色透明底','反黑（灰黑渐变）· 透明底','反白（灰白渐变）· 透明底']);assert.deepEqual(item.variants.slice(2).map(v=>v.dark),[false,false,true]);
 assert.equal(catalog.assets.filter(a=>a.id==='pv-icon').length,1);assert.ok(!catalog.assets.some(a=>a.id==='pv-symbol'));assert.deepEqual(item.variants.slice(0,2).map(v=>v.file),['PixVerse-icon-light','PixVerse-icon-dark']);assert.equal(catalog.files(item).length,10);
 const expected={"/assets/PixVerse-symbol-color.svg": "0edf42c08a33be270870384bd9f7702fab18376a8c7a8e134836ce53fb5d30a5", "/assets/PixVerse-symbol-color.png": "7a32b3d4cbcb5f77f2baaf048877790ae518b60cb93c3666bbe0727291184499", "/assets/PixVerse-symbol-reverse-black.svg": "627cea357774eaf508e4282fa10fd97c590f728b2a5f0889feff7994196e27ae", "/assets/PixVerse-symbol-reverse-black.png": "f750f62fc6f8cb09442224963d18ff21ebe482106a190d3a907265bce208a7b8", "/assets/PixVerse-symbol-reverse-white.svg": "c85c0d60db5c2d4cf5fc9542028eab28aa88a90a9c827f93b3c4189cc3942d6f", "/assets/PixVerse-symbol-reverse-white.png": "c2e0d93d00917cae57de9b57418087a5e432cc1ced91125460bba0acc31d0761"};const files=catalog.files(item,[2,3,4]);assert.equal(files.length,6);
 const {store}=await ready;await store.upsertUser({openId:'symbol-qa',name:'Symbol QA'});const cookie='pv_session='+await store.createSession('symbol-qa',60000);
 for(const file of files){
  const bytes=fs.readFileSync(path.join(dist,file.url));assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),expected[file.url]);
  if(file.format==='png')assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20),bytes[25]],[5147,8192,6]);
  else {assert.match(bytes.toString(),/viewBox="258\.75 -0\.0000004 262\.5 417\.8200931"/);assert.doesNotMatch(bytes.toString(),/<(?:script|image|text|foreignObject)\b/i);}
  assert.deepEqual(require('../analytics').normalizeEvent({id:'symbol-'+file.asset+'-'+file.format,kind:'logo_download',asset:file.asset,format:file.format}).data,{asset:file.asset,format:file.format});
  const response=await request(app).get(file.url).set('Cookie',cookie).buffer(true).parse((res,cb)=>{const chunks=[];res.on('data',b=>chunks.push(b));res.on('end',()=>cb(null,Buffer.concat(chunks)));});
  assert.equal(response.status,200);assert.match(response.headers['cache-control'],/private, no-store/);assert.equal(crypto.createHash('sha256').update(response.body).digest('hex'),expected[file.url]);
 }
 assert.deepEqual(catalog.files(item,[4],['png']).map(f=>f.url),['/assets/PixVerse-symbol-reverse-white.png']);
});
