const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../public/analytics-client.js'),'utf8');
function setup(failure=false){let serial=0;const events=[],listeners={},root={crypto:{randomUUID:()=>`test-event-${++serial}`}},doc={visibilityState:'visible',addEventListener:(name,fn)=>listeners[name]=fn};vm.runInNewContext(code,{window:root,document:doc,location:{origin:'http://localhost',href:'http://localhost/'},URL,Date,Promise,AbortSignal,fetch:async(url,opts)=>{if(url.endsWith('/session'))return {json:async()=>({authenticated:false})};if(failure)throw Error('offline');events.push(JSON.parse(opts.body));return {ok:true,status:204};}});return {root,events,listeners};}
const settle=()=>new Promise(r=>setImmediate(r));
test('PNG/ZIP lifecycle uses one ID; terminal outcome emitted once, no copy sent',async()=>{const {root,events}=setup();const job=root.BrandAnalytics.begin([{type:'web',language:'en'},{type:'app',language:'en'}]);job.checked({blocked:1,rows:[{issues:['标题未填写','系列名未填写','文字超出边界'],warnings:['低分辨率']} ]});job.confirm();job.finish();job.finish();await settle();assert.deepEqual(events.map(e=>e.kind),['export_started','export_checked','export_confirmed','export_generated']);assert.equal(new Set(events.map(e=>e.id)).size,1);assert.deepEqual(events[1].issues,{missing_copy:1,text_layout:1,low_resolution:1});assert.ok(!JSON.stringify(events).includes('标题未填写'));});
test('取消与返回编辑分开；失败只记录一次，断网不阻断调用',async()=>{const a=setup();a.root.BrandAnalytics.begin([{type:'web',language:'en'}]).cancel(true);const b=a.root.BrandAnalytics.begin([{type:'app',language:'zh'}]);b.fail();b.cancel();await settle();assert.equal(a.events.filter(e=>e.kind==='export_returned').length,1);assert.equal(a.events.filter(e=>e.kind==='export_failed').length,1);const offline=setup(true);assert.doesNotThrow(()=>offline.root.BrandAnalytics.begin([{type:'web',language:'en'}]).finish());await settle();});
test('Logo only tracks download-link clicks, not preview loads or outside links',async()=>{const {events,listeners}=setup();listeners.click({target:{closest:()=>null}});listeners.click({target:{closest:()=>({href:'https://other.example/assets/PixVerse-black.svg'})}});listeners.click({target:{closest:()=>({href:'http://localhost/assets/PixVerse-black.svg?v=1'})}});await settle();assert.equal(events.length,1);assert.equal(events[0].kind,'logo_download');assert.equal(events[0].asset,'PixVerse-black');assert.equal(events[0].format,'svg');});
test('programmatic original-file downloads track SVG/PNG for ZIP contents; nonasset URLs are ignored',async()=>{const {root,events}=setup();for(const url of ['/assets/PixVerse-white.svg','/assets/PixVerse-reverse.png','/assets/PixVerse-world-black.svg','/assets/PixLab-domestic.png','/assets/ghost-logo.svg','https://example.com/assets/PixVerse-white.svg'])root.BrandAnalytics.logoDownload(url);await settle();assert.deepEqual(events.map(e=>[e.asset,e.format]),[['PixVerse-white','svg'],['PixVerse-reverse','png'],['PixVerse-world-black','svg'],['PixLab-domestic','png']]);assert.equal(new Set(events.map(e=>e.id)).size,4);});
test('角标使用和导出独立上报，格式白名单且不发送输入文案',async()=>{
 const {root,events}=setup();root.BrandAnalytics.badgeUsed();root.BrandAnalytics.badgeExport('svg');root.BrandAnalytics.badgeExport('png');root.BrandAnalytics.badgeExport('zip');await settle();
 assert.deepEqual(events.map(e=>e.kind),['badge_used','badge_exported','badge_exported']);assert.deepEqual(events.slice(1).map(e=>e.format),['svg','png']);assert.equal(new Set(events.map(e=>e.id)).size,3);assert.ok(events.every(e=>Object.keys(e).every(k=>['kind','id','format'].includes(k))));
 const offline=setup(true);assert.doesNotThrow(()=>offline.root.BrandAnalytics.badgeExport('png'));await settle();
});

test('vertical Logo download tracking accepts all four SVG/PNG originals and ignores unknown variants',async()=>{
 const {root,events}=setup();
 for(const variant of ['black','white','reverse-black','reverse']){
  for(const format of ['svg','png'])root.BrandAnalytics.logoDownload('/assets/PixVerse-vertical-'+variant+'.'+format);
 }
 root.BrandAnalytics.logoDownload('/assets/PixVerse-vertical-unknown.svg');
 await settle();
 assert.equal(events.length,8);
 assert.equal(new Set(events.map(event=>event.asset)).size,4);
 assert.ok(events.every(event=>event.kind==='logo_download'));
 assert.equal(events.filter(event=>event.format==='svg').length,4);
 assert.equal(events.filter(event=>event.format==='png').length,4);
});

test('all latest V7 SVG/PNG filenames are tracked while unknown V7 variants are ignored',async()=>{
 const {root,events}=setup();
 for(let i=1;i<=11;i++)for(const background of ['light','dark'])for(const format of ['svg','png']){
  root.BrandAnalytics.logoDownload('/assets/PixVerse-v7-20261211-'+String(i).padStart(2,'0')+'-'+background+'.'+format);await settle();
 }
 for(const file of ['PixVerse-v7-20261211-12-light.svg','PixVerse-v7-20261211-00-dark.png','PixVerse-v7-20261211-01-other.svg','PixVerse-v7-20261211-01-light.zip'])root.BrandAnalytics.logoDownload('/assets/'+file);
 await settle();assert.equal(events.length,44);assert.ok(events.every(e=>e.kind==='logo_download'));assert.equal(events.filter(e=>e.format==='svg').length,22);
});
test('one complete project ZIP click emits one package event and no per-file inflation',async()=>{
 const {events,listeners}=setup();
 const click=href=>listeners.click({target:{closest:()=>({href})}});
 for(const href of ['http://localhost/assets/common-fonts/Montserrat.zip','https://other.example/assets/project-packs/PixVerse_V7_2026-12-12.zip','http://localhost/assets/project-packs/unknown.zip'])click(href);
 click('http://localhost/assets/project-packs/PixVerse_V7_2026-12-12.zip');await settle();
 assert.equal(events.length,1);assert.deepEqual(events[0],{id:events[0].id,kind:'project_pack_download',asset:'PixVerse-v7-project',format:'zip'});
});

test('new standalone V7 badges have valid original-file click tracking',async()=>{
 const {root,events}=setup();
 for(const kind of ['gradient-white','white-gradient'])for(const format of ['svg','png'])root.BrandAnalytics.logoDownload('/assets/PixVerse-v7-20261212-badge-'+kind+'.'+format);
 root.BrandAnalytics.logoDownload('/assets/PixVerse-v7-20261212-badge-unknown.svg');await settle();assert.equal(events.length,4);assert.equal(events.filter(e=>e.format==='svg').length,2);assert.ok(events.every(e=>e.kind==='logo_download'));
});

test('Originals downloads track all eight originals and exclude unknown or external files',async()=>{
 const {root,events}=setup();
 for(const kind of ['standard','white-gradient','black','white'])for(const format of ['svg','png'])root.BrandAnalytics.logoDownload('/assets/PixVerse-originals-'+kind+'.'+format);
 for(const url of ['/assets/PixVerse-originals-unknown.svg','/assets/PixVerse-originals-white.zip','https://other.example/assets/PixVerse-originals-white.png'])root.BrandAnalytics.logoDownload(url);
 await settle();assert.equal(events.length,8);assert.equal(new Set(events.map(e=>e.id)).size,8);assert.equal(events.filter(e=>e.format==='png').length,4);assert.ok(events.every(e=>e.kind==='logo_download'));
});

test('standalone symbol downloads record six known files and ignore unknown or outside URLs',async()=>{
 const {root,events}=setup();for(const kind of ['color','reverse-black','reverse-white'])for(const format of ['svg','png'])root.BrandAnalytics.logoDownload('/assets/PixVerse-symbol-'+kind+'.'+format);
 for(const url of ['/assets/PixVerse-symbol-unknown.svg','/assets/PixVerse-symbol-color.zip','https://other.example/assets/PixVerse-symbol-color.svg'])root.BrandAnalytics.logoDownload(url);
 await settle();assert.equal(events.length,6);assert.equal(new Set(events.map(e=>e.id)).size,6);assert.equal(events.filter(e=>e.format==='png').length,3);assert.ok(events.every(e=>e.kind==='logo_download'));
});
