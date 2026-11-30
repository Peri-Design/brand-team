'use strict';
(() => {
 const confirm=message=>window.confirm(window.PixVerseUI?.t(message)||message);
 const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
 const REV = '2026-09-28-v2', LEGACY_REVS = new Set(['2026-09-23-v1']), LANG = {zh:'中文',en:'English',ja:'日本語'}, SLOT = {web:'Web 首页 Banner',app:'App 首页 Banner'};
 const FONT = {zh:'BannerSC',en:'BannerEN',ja:'BannerJP'};
 const BLOCK_LAYER_UI = [
  {layerIndex:1,name:'上方斜色块',description:'画面上方的斜向叠加色块'},
  {layerIndex:0,name:'下方主色块',description:'画面下方露出的主体色块'}
 ];
 const spec = window.BANNER_SPEC, blockSpec=window.WEB_BLOCK_SPEC, logoAPI=window.BrandLogo;
 const logoCache=new Map();let logoToken=0;
 function logoURL(config){return config.kind==='custom'?config.image:config.kind==='none'?null:`/materials/vendor/PixVerse-${config.kind}-template.svg`;}
 async function prepareLogo(config){const url=logoURL(config);if(!url)return null;if(logoCache.has(url))return logoCache.get(url);
  if(url.startsWith('data:image/svg+xml'))logoAPI.checkSVG(new TextDecoder().decode(Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))));
  const img=await loadImage(url);if(img.naturalWidth*img.naturalHeight>16000000)throw Error('Logo 像素过大，请控制在 1600 万像素内。');
  const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);const measured=logoAPI.bounds(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height);const b=config.kind==='custom'?measured:{x:0,y:0,width:img.naturalWidth,height:img.naturalHeight};const box=config.kind==='custom'?logoAPI.placement(spec.web,b):{x:spec.web.logoBox[0],y:spec.web.logoBox[1],width:spec.web.logoBox[2],height:spec.web.logoBox[3]};
  const item={image:img,bounds:b,box,lowResolution:!(url.startsWith('data:image/svg+xml;')||url.endsWith('.svg'))&&b.height<spec.web.logoBox[3]*spec.web.scale};logoCache.set(url,item);if(logoCache.size>5)logoCache.delete(logoCache.keys().next().value);return item;
 }
 function logoControls(){$('#web-logo').value=state.webLogo.kind;$('#web-logo option[value=custom]').disabled=!state.webLogo.image;const url=logoURL(state.webLogo);$('#logo-preview-wrap').hidden=!url;if(url)$('#logo-preview').src=url;else $('#logo-preview').removeAttribute('src');const item=url?logoCache.get(url):null,logoInfo=$('#logo-info'),lowResolution=Boolean(item?.lowResolution);logoInfo.hidden=!lowResolution;logoInfo.textContent=lowResolution?'Logo 分辨率不足，建议上传高清或 SVG。':'';}
 function drawLogo(ctx,slot){if(slot!=='web'||state.webLogo.kind==='none')return null;const item=logoCache.get(logoURL(state.webLogo));if(!item)return 'Logo 尚未就绪，请重新选择或上传。';const b=item.bounds,r=item.box;ctx.drawImage(item.image,b.x,b.y,b.width,b.height,r.x,r.y,r.width,r.height);return null;}
 async function chooseLogo(kind){const token=++logoToken;const next={...state.webLogo,kind};if(kind==='custom'&&!next.image){$('#custom-logo-controls').hidden=false;$('#web-logo').value=state.webLogo.kind;toast('请先上传自定义 Logo。');return;}try{await prepareLogo(next);if(token!==logoToken)return;state.webLogo=next;logoControls();render();persist();}catch(e){logoControls();toast(e.message);}}
 async function uploadLogo(file){if(!file)return;if(file.size>5*1024*1024||!['image/png','image/webp','image/svg+xml'].includes(file.type))return toast('请选择 5 MB 内的 PNG、WebP 或 SVG Logo。');const token=++logoToken;try{const next={kind:'custom',name:file.name,image:await dataURL(file)};await prepareLogo(next);if(token!==logoToken)return;state.webLogo=next;logoControls();render();persist();toast('Logo 已同步至 Web 预览；位置和高度按规范锁定。');}catch(e){toast(e.message);}}

 const blockDefaults=()=>({preset:'auto',layers:[{colors:['#6453ed','#5140df','#302084'],opacity:80},{colors:['#6550f5','#4935ec','#3223aa'],opacity:80}]});
 function drawBlocks(ctx,includeBase=false){
  const paintLayer=(layer,style)=>{ctx.save();ctx.transform(...layer.transform);
   // Figma's first transform row maps normalized shape coordinates to
   // gradient position t. Convert that scalar field to local endpoints.
   const [a,c,e]=layer.gradient.gradientTransform[0],vx=a/layer.width,vy=c/layer.height,norm=vx*vx+vy*vy;
   const gradient=ctx.createLinearGradient(-e*vx/norm,-e*vy/norm,(1-e)*vx/norm,(1-e)*vy/norm);layer.gradient.gradientStops.forEach((stop,j)=>{
    const color=style?.colors[j];gradient.addColorStop(stop.position,color?color+Math.round(stop.color.a*255).toString(16).padStart(2,'0'):`rgba(${stop.color.r*255},${stop.color.g*255},${stop.color.b*255},${stop.color.a})`);
   });ctx.globalAlpha=style?style.opacity/100:layer.opacity;ctx.fillStyle=gradient;
   if(layer.paths.length)for(const path of layer.paths)ctx.fill(new Path2D(path.data),path.windingRule==='EVENODD'?'evenodd':'nonzero');else ctx.fillRect(0,0,layer.width,layer.height);ctx.restore();
  };
  if(includeBase){const layer=blockSpec.baseGradient;paintLayer(layer,{colors:['#ffffff',backgroundFor('web')],opacity:100});}
  blockSpec.layers.forEach((layer,i)=>paintLayer(layer,state.webBlocks.layers[i]));
 }
 function imagePalette(img=source){
  const scale=Math.min(1,256/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,canvas.width,canvas.height);
  return window.BannerPalette.fromPixels(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,'#FFFFFF');
 }
 function applyPalette(palette,target='both'){
  if(!palette)return false;
  if(target!=='blocks'){state.background=palette.background;state.slotBackgrounds||={web:state.background,app:state.background};for(const slot of ['web','app'])if(!state.slotMedia?.[slot])state.slotBackgrounds[slot]=palette.background;}
  if(target!=='background'){const defaults=blockDefaults();state.webBlocks={...state.webBlocks,preset:'auto',layers:state.webBlocks.layers.map((layer,i)=>({...layer,colors:[...palette.layers[i]],opacity:defaults.layers[i].opacity}))};}
  return true;
 }
 function matchPalette(target){
  try{const palette=imagePalette(target==='blocks'?sourceFor('web'):source);if(!applyPalette(palette,target)){toast('未找到可取色的非透明区域，请手动选色。');blockControls();return;}
   backgroundControls();blockControls();render();persist();toast(target==='background'?'已从主视觉左侧取色，可继续手动微调。':'Web 色块已按当前图片更新颜色与推荐透明度。');
  }catch(e){blockControls();toast('自动取色失败，请手动选色。');}
 }
 function blockModeControls(){$$('[data-block-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.blockMode===state.webBlocks.preset)));}
 function blockControls(){const root=$('#block-controls');root.replaceChildren();blockModeControls();
  BLOCK_LAYER_UI.forEach((ui,displayIndex)=>{const i=ui.layerIndex,layer=state.webBlocks.layers[i],group=document.createElement('div');group.className='block-layer';group.innerHTML=`<div class="block-layer-heading"><span>${displayIndex+1}</span><div><h3>${ui.name}</h3><p>${ui.description}</p></div><output id="block-opacity-value-${i}">${layer.opacity}%</output></div><div class="block-gradient-preview" aria-hidden="true"></div><div class="block-stops"></div><label class="block-opacity-label" for="block-opacity-${i}">透明度</label><input id="block-opacity-${i}" aria-label="${ui.name}透明度" type="range" min="10" max="100" value="${layer.opacity}">`;root.append(group);group.querySelector('.block-gradient-preview').style.background=`linear-gradient(90deg,${layer.colors.join(',')})`;
   layer.colors.forEach((color,j)=>{const label=document.createElement('label');label.className='block-stop';label.textContent=['起始','中间','结束'][j];const picker=document.createElement('input');picker.type='color';picker.value=color;picker.setAttribute('aria-label',`${ui.name} ${label.textContent}`);const hex=document.createElement('input');hex.type='text';hex.value=color;hex.maxLength=7;hex.setAttribute('aria-label',`${ui.name} ${label.textContent} HEX`);label.append(picker,hex);group.querySelector('.block-stops').append(label);
    const apply=value=>{state.webBlocks.layers[i].colors[j]=value.toUpperCase();state.webBlocks.preset='custom';blockModeControls();group.querySelector('.block-gradient-preview').style.background=`linear-gradient(90deg,${layer.colors.join(',')})`;render();persist();globalThis.BrandColorPicker?.refresh();};picker.oninput=()=>{hex.value=picker.value.toUpperCase();hex.removeAttribute('aria-invalid');apply(picker.value);};hex.oninput=()=>{const valid=/^#[0-9a-f]{6}$/i.test(hex.value);hex.setAttribute('aria-invalid',String(!valid));if(valid){picker.value=hex.value;apply(hex.value);}};hex.onblur=()=>{hex.value=state.webBlocks.layers[i].colors[j];hex.removeAttribute('aria-invalid');};
   });group.querySelector('input[type=range]').oninput=e=>{layer.opacity=Number(e.target.value);$('#block-opacity-value-'+i).textContent=layer.opacity+'%';state.webBlocks.preset='custom';blockModeControls();render();persist();};
  });
  globalThis.BrandColorPicker?.refresh();
 }
 const initial = () => ({version:1,templateVersion:REV,name:'未命名设计',image:null,imageName:'示例主视觉.png',slotMedia:{web:null,app:null},slotBackgrounds:{web:'#3022BB',app:'#3022BB'},webBlocks:blockDefaults(),webLogo:logoAPI.defaults(),background:'#3022bb',backgroundEnabled:true,slots:['web','app'],languages:['zh','en'],variant:'primary',copy:{zh:{title:'创作好礼\n即刻开启',appSecondaryTitle:'创作好礼即刻开启',subtitle:'开启你的创作灵感'},en:{title:'GIFT YOUR\nCREATIVITY',appSecondaryTitle:'GIFT YOUR CREATIVITY',subtitle:'Create something extraordinary'},ja:{title:'創作のギフト\n今すぐ体験',appSecondaryTitle:'創作のギフト今すぐ体験',subtitle:'新しい創作の可能性を'}},outputs:['web:zh','web:en','app:zh','app:en'],adjustments:{},selected:'web:zh'});
 const blankProject = () => {const next=initial();next.imageName='尚未上传主视觉';next.copy={zh:{title:'',appSecondaryTitle:'',subtitle:''},en:{title:'',appSecondaryTitle:'',subtitle:''},ja:{title:'',appSecondaryTitle:'',subtitle:''}};next.outputs=[];next.selected=null;return next;};
 let state = initial(), source, slotSources={web:null,app:null}, editingLang='zh', ready=false, db, timer, toastTimer, loadToken=0, saveQueue=Promise.resolve(), draftRevision=0;
 let localSaveState='loading',cloudSession=window.BrandEntry?.initialSession?.()||{configured:null,user:null},cloudProjects=[],trashProjects=[],cloudProjectId=null,cloudRevision=null,cloudSaveState='idle',cloudSaveTimer=null,cloudQueue=Promise.resolve(),cloudConflict=false,fileScope='all',fileQuery='',accessTarget='new',currentHasUserEdits=false,creatingProject=false,newProjectGuideVisible=false;
 let history,historyBusy=false,editGroup=null,gestureTarget=null;
 const canvases=new Map(), errors=new Map();
 let previewFrame=0,exportBusy=false,batchMode=false,batchReference=null,downloadMode=false,imageSelectionKey=null;
 const batchKeys=new Set(),downloadKeys=new Set();
 const canvasView=new window.CanvasView(()=>{cancelAnimationFrame(previewFrame);previewFrame=requestAnimationFrame(()=>render());});
 function previewDensity(){return Math.min(8,Math.max(4,Math.ceil(canvasView.scale*(window.devicePixelRatio||1))));}
 function historyButtons(){$('#undo').disabled=!history?.canUndo||historyBusy;$('#redo').disabled=!history?.canRedo||historyBusy;}
 async function travel(delta){if(!history||historyBusy)return;const next=history.peek(delta);if(!next)return;historyBusy=true;++loadToken;++logoToken;historyButtons();for(const id of ['studio','files'])$('#'+id).inert=true;
  try{const img=next.image===state.image&&next.imageName===state.imageName?source:await loadImage(sourceURLFor(next)),nextSlotSources=await loadSlotSources(next);await prepareLogo(next.webLogo);history.move(delta);state=next;source=img;slotSources=nextSlotSources;editGroup=null;hydrate();persist(false);toast(delta<0?'已撤销上一步':'已重做');}catch(e){toast('无法恢复：'+e.message);}finally{historyBusy=false;for(const id of ['studio','files'])$('#'+id).inert=false;historyButtons();}
 }
 document.addEventListener('input',e=>{const t=e.target;editGroup=(t.id||t.getAttribute('aria-label')||t.name)+':'+editingLang;},true);
 document.addEventListener('change',()=>{history?.breakGroup();editGroup=null;},true);
 document.addEventListener('focusout',()=>{history?.breakGroup();editGroup=null;},true);
 document.addEventListener('pointerdown',e=>{if(imageSelectionKey&&!e.target.closest('.canvas-wrap')){imageSelectionKey=null;document.querySelector('.result-card.image-selected')?.classList.remove('image-selected');}if(canvasView.wantsPan(e))return;if(e.target.matches('input[type=range],canvas')){gestureTarget=e.target;history?.breakGroup();editGroup=null;}else if(e.target.closest('button')){history?.breakGroup();editGroup=null;}},true);
 document.addEventListener('pointerup',()=>{gestureTarget=null;history?.breakGroup();editGroup=null;});
 document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.isComposing){const k=e.key.toLowerCase();if(k==='z'||(k==='y'&&e.ctrlKey)){e.preventDefault();travel(e.shiftKey||k==='y'?1:-1);}}});
 $('#undo').onclick=()=>travel(-1);$('#redo').onclick=()=>travel(1);
 function toast(text){$('#toast').textContent=text;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,5000);}
 function adjustment(key,adjustments=state.adjustments){return adjustments[key] || {zoom:100,x:0,y:0,fade:48,shade:'custom'};}
 function textStyle(key){const a=adjustment(key);return {mode:a.textColorMode==='custom'?'custom':'white',color:a.textColor||'#FFFFFF'};}
 function slotOf(key){return key?.split(':')[0]||null;}
 function mediaFor(slot){return state.slotMedia?.[slot]||null;}
 function sourceFor(slot){return (typeof slotSources!=='undefined'&&slotSources?.[slot])||source;}
 function backgroundFor(slot){return mediaFor(slot)?.background||state.slotBackgrounds?.[slot]||state.background;}
 function imageCoverageIssue({w,h,visualLeft,ix,iy,iw,ih}){
  const tolerance=.25,gaps=[];
  if(iy>tolerance)gaps.push('上边缘');
  if(iy+ih<h-tolerance)gaps.push('下边缘');
  if(ix+iw<w-tolerance)gaps.push('右边缘');
  if(ix>visualLeft+tolerance)gaps.push('主视觉区域左侧');
  return gaps.length?`主视觉有漏边：${gaps.join('、')}未被图片覆盖，请放大或回移图片`:null;
 }
 async function loadSlotSources(project){const result={web:null,app:null};for(const slot of ['web','app'])if(project.slotMedia?.[slot]?.image)result[slot]=await loadImage(project.slotMedia[slot].image);return result;}
 function resetSlotComposition(slot){for(const lang of Object.keys(LANG)){const key=`${slot}:${lang}`;state.adjustments[key]={...adjustment(key),zoom:100,x:0,y:0};}}
 function syncComposition(sourceKey,targetKeys,includeFade=false,adjustments=state.adjustments,includeTextColor=false){
  const sourceAdjustment=adjustment(sourceKey,adjustments),slot=slotOf(sourceKey),patch={zoom:sourceAdjustment.zoom,x:sourceAdjustment.x,y:sourceAdjustment.y};
  if(includeFade)patch.fade=sourceAdjustment.fade;
  if(includeTextColor){patch.textColorMode=sourceAdjustment.textColorMode==='custom'?'custom':'white';patch.textColor=sourceAdjustment.textColor||'#FFFFFF';patch.textOpacity=sourceAdjustment.textOpacity??100;}
  const affected=[];
  for(const key of targetKeys){if(slotOf(key)!==slot)continue;adjustments[key]={...adjustment(key,adjustments),...patch};affected.push(key);}
  return affected;
 }
 function resetBatchSelection(){batchMode=false;batchReference=null;batchKeys.clear();}
 function resetDownloadSelection(){downloadMode=false;downloadKeys.clear();}
 function sanitizeBatchSelection(){
  if(!batchMode)return;
  const slot=slotOf(batchReference);for(const key of [...batchKeys])if(!state.outputs.includes(key)||slotOf(key)!==slot)batchKeys.delete(key);
  if(!batchReference||!state.outputs.includes(batchReference)||!batchKeys.has(batchReference))batchReference=[...batchKeys][0]||null;
  if(!batchReference)resetBatchSelection();
 }
 function sanitizeDownloadSelection(){if(!downloadMode)return;for(const key of [...downloadKeys])if(!state.outputs.includes(key))downloadKeys.delete(key);}
 function batchTargets(prop){
  if(!batchMode||!batchReference)return state.selected?[state.selected]:[];
  if(prop==='fade'&&!$('#batch-sync-fade').checked)return [batchReference];
  return [...batchKeys].filter(key=>slotOf(key)===slotOf(batchReference));
 }
 function compositionTargets(key,prop){if(downloadMode)return[];if(batchMode){if(!setBatchReference(key))return[];}else if(state.selected!==key)select(key);return batchTargets(prop);}
 function nudgeImage(key,dx,dy){if(!key)return;const targets=compositionTargets(key,'x');if(!targets.length)return;const reference=adjustment(key),x=clamp(reference.x+dx,-50,50),y=clamp(reference.y+dy,-50,50);for(const target of targets)state.adjustments[target]={...adjustment(target),x,y};render();persist();}
 function setBatchReference(key){
  if(!batchMode)return false;
  const slot=slotOf(batchReference||key);if(!state.outputs.includes(key)||slotOf(key)!==slot){toast('批量调整只能选择相同资源位。');return false;}
  batchKeys.add(key);batchReference=key;state.selected=key;updateBatchUI();inspector();textColorControls();canvasView.selectionChanged();persist(false);return true;
 }
 function toggleBatchKey(key,checked){
  if(!batchMode)return;
  if(slotOf(key)!==slotOf(batchReference)){toast('批量调整只能选择相同资源位。');updateBatchUI();return;}
  if(checked)batchKeys.add(key);else if(batchKeys.size===1){toast('至少保留一张图片。');}else{batchKeys.delete(key);if(batchReference===key){batchReference=[...batchKeys][0];state.selected=batchReference;}}
  updateBatchUI();inspector();
 }
 function enterBatch(){
  const key=state.selected&&state.outputs.includes(state.selected)?state.selected:state.outputs[0];if(!key)return toast('请先生成设计预览。');
  resetDownloadSelection();batchMode=true;batchReference=key;batchKeys.clear();batchKeys.add(key);state.selected=key;setInspectorOpen(true);render();toast(`已进入 ${SLOT[slotOf(key)]} 批量调整，请勾选同资源位图片。`);
 }
 function exitBatch(){resetBatchSelection();render();toast('已退出批量调整，可继续单独调整。');}
 function enterDownload(){if(!state.outputs.length)return toast('请先生成设计预览。');resetBatchSelection();downloadMode=true;downloadKeys.clear();state.outputs.forEach(key=>downloadKeys.add(key));setInspectorOpen(true);render();toast('已进入选择下载；默认全选，可跨资源位和语言取消勾选。');}
 function exitDownload(notify=true){resetDownloadSelection();render();if(notify)toast('已退出选择下载。');}
 function toggleDownloadKey(key,checked){if(!downloadMode||!state.outputs.includes(key))return;if(checked)downloadKeys.add(key);else downloadKeys.delete(key);updateBatchUI();inspector();updateExport();}
 function toggleCardSelection(key,checked){if(downloadMode)return toggleDownloadKey(key,checked);toggleBatchKey(key,checked);}
 function updateBatchUI(){
  sanitizeBatchSelection();sanitizeDownloadSelection();const root=$('#results'),toggle=$('#batch-toggle'),downloadToggle=$('#download-toggle'),controls=$('#batch-controls'),downloadControls=$('#download-controls');root.classList.toggle('batch-mode',batchMode);root.classList.toggle('download-mode',downloadMode);toggle.setAttribute('aria-pressed',String(batchMode));toggle.textContent=batchMode?'退出批量':'批量调整';downloadToggle.setAttribute('aria-pressed',String(downloadMode));downloadToggle.innerHTML=downloadMode?'<svg><use href="#i-download"/></svg>退出选择下载':'<svg><use href="#i-download"/></svg>选择下载';controls.hidden=!batchMode;downloadControls.hidden=!downloadMode;$('#adjust-panel').classList.toggle('download-mode',downloadMode);
  $('#inspector-title').textContent=downloadMode?'选择下载':batchMode?'批量调整':'单张调整';$('#adjust-scope-label').textContent=downloadMode?'只选择下载范围，不修改参数':batchMode?'缩放与位置同资源位联动':'主视觉与母版保持关联';$('#reset-crop').textContent=batchMode?'恢复所选图片自动适配':'恢复自动适配';
  if(batchMode){const lang=batchReference?LANG[batchReference.split(':')[1]]:'';$('#batch-summary').textContent=`已选择 ${SLOT[slotOf(batchReference)]} ${batchKeys.size} 张 · 基准：${lang}`;$('#sync-composition').disabled=batchKeys.size<2;}
  if(downloadMode)$('#download-summary').textContent=`已选择 ${downloadKeys.size} 张 · 可跨资源位`;
  for(const [key,canvas] of canvases){const card=canvas.closest('article'),compatible=!batchMode||slotOf(key)===slotOf(batchReference),selected=downloadMode?downloadKeys.has(key):batchKeys.has(key);card.classList.toggle('selected',!downloadMode&&key===state.selected);card.classList.toggle('batch-selected',batchMode&&selected);card.classList.toggle('download-selected',downloadMode&&selected);card.classList.toggle('batch-reference',batchMode&&key===batchReference);card.classList.toggle('batch-incompatible',batchMode&&!compatible);const checkbox=card.querySelector('.batch-select');if(checkbox){checkbox.checked=selected;checkbox.disabled=batchMode&&!compatible;}}
 }
 function settings(key){const [slot,lang]=key.split(':');const s=spec[slot], variant=s.variants.find(v=>v.key===(slot==='app'?state.variant:'primary')),templateType=variant.languages.find(l=>l.key===lang),text=textStyle(key);const type={...templateType,color:(text.mode==='custom'?text.color:'#FFFFFF')+((adjustment(key).textOpacity??100)<100?Math.round((adjustment(key).textOpacity??100)/100*255).toString(16).padStart(2,'0'):'')};return {slot,lang,s,variant,type,titleBox:variant.titleBox||s.titleBox};}
 function titleCopy(slot,lang,variant){return slot==='app'&&variant.key==='secondary'?state.copy[lang].appSecondaryTitle:state.copy[lang].title;}
 function backgroundControls(){
  $('#background-enabled').checked=state.backgroundEnabled;
  for(const slot of ['web','app']){const input=$(`#${slot}-background`);if(input){input.value=backgroundFor(slot);input.dataset.colorOpacity=state.slotOpacities?.[slot]??100;input.disabled=!state.backgroundEnabled;}const match=$(`#${slot}-background-match`);if(match)match.disabled=!state.backgroundEnabled;}
  $('#background-status').textContent=state.backgroundEnabled?'已开启':'已关闭';
  $('#fade').disabled=!state.backgroundEnabled;$('#fade-hint').hidden=false;$('#fade-hint').textContent=state.backgroundEnabled?'使用当前资源位的左侧补边色柔化图片接缝；0% 完全关闭融合。':'请先开启「左侧补色」，再设置图片接缝的融合范围。';
  globalThis.BrandColorPicker?.refresh();
 }
 function textColorControls(){
  const key=state.selected&&state.outputs.includes(state.selected)?state.selected:null,text=key?textStyle(key):{mode:'white',color:'#FFFFFF'};
  $('#text-color-mode').disabled=!key;$('#text-color-mode').value=text.mode;
  $('#custom-text-color').hidden=!key||text.mode!=='custom';
  $('#text-color-picker').value=text.color;$('#text-color-picker').dataset.colorOpacity=key?(adjustment(key).textOpacity??100):100;
  $('#text-color-hex').value=text.color;
  $('#text-color-hint').textContent=key?`仅应用于当前选中的 ${SLOT[slotOf(key)]} · ${LANG[key.split(':')[1]]}，主副标题使用同一颜色，随文件保存。`:'请先选择一张设计。';
  $('#text-color-hex').removeAttribute('aria-invalid');$('#text-color-error').hidden=true;
  globalThis.BrandColorPicker?.refresh();
 }
 function copyControls(){
  const secondary=state.variant==='secondary',hasWeb=state.slots.includes('web'),hasApp=state.slots.includes('app');
  $('#shared-title-field').hidden=secondary&&!hasWeb;$('#subtitle-field').hidden=!secondary||!hasApp;
  $('#shared-title-label').textContent=secondary?'Web 标题':hasWeb&&hasApp?'Web / App 双行标题':hasWeb?'Web 标题':'App 双行标题';
  $('#shared-title-hint').textContent='固定两行';
  $('#copy-mode-note span').textContent=secondary?'不同版式分别保存 · 同语言内语义保持一致':'位置与字号固定 · Web 与 App 同步';
 }
 function slotImageControls(key){
  const root=$('#slot-image-controls');root.hidden=batchMode||!key;if(root.hidden)return;
  const slot=slotOf(key),media=mediaFor(slot),label=SLOT[slot];$('#slot-image-title').textContent=`${label} 图片`;$('#slot-image-mode').textContent=media?'自定义':'使用母版';
  $('#slot-image-status').textContent=media?`${media.name} · 同步至${label}的中文、English、日本語，不影响${slot==='web'?' App':' Web'}。`:`当前使用母版图 ${state.imageName}。替换后只影响${label}的所有语言。`;
  $('#replace-slot-image').textContent=`替换${label}图片`;$('#reset-slot-image').hidden=!media;
 }
 function applyTextColor(value,fromHex=false){
  const hex=value.trim(),valid=/^#?[0-9a-f]{6}$/i.test(hex);
  $('#text-color-hex').setAttribute('aria-invalid',String(!valid));$('#text-color-error').hidden=valid;
  if(!valid)return;
  const key=state.selected;if(!key)return;const color='#'+hex.replace(/^#/,'').toUpperCase();state.adjustments[key]={...adjustment(key),textColor:color,textColorMode:'custom'};
  $('#text-color-mode').value='custom';$('#custom-text-color').hidden=false;
  $('#text-color-picker').value=color;if(!fromHex)$('#text-color-hex').value=color;globalThis.BrandColorPicker?.refresh();
  render();persist();
 }
 function loadImage(url){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error('图片无法读取，请使用 PNG、JPG 或 WebP。'));i.src=url;});}
 function sourceURLFor(project){return project.image||(project.imageName==='示例主视觉.png'?'assets/demo.png':'assets/blank-visual.svg');}
 function sourceURL(){return sourceURLFor(state);}
 async function fontsReady(){await document.fonts.load('700 10px BannerConfig').catch(()=>[]);if(!window.BANNER_FONT_COVERAGE)throw Error('字体校验数据未载入');const loaded=await Promise.all(['zh','en','ja'].flatMap(l=>[document.fonts.load(`900 30px ${FONT[l]}`),document.fonts.load(`400 14px ${FONT[l]}`)]));if(loaded.some(faces=>!faces.length||faces.some(face=>face.status!=='loaded')))throw Error('规范字体尚未载入，已停止导出');}
 function textWidth(ctx,text,spacing){return ctx.measureText(text).width;}
 const jaOpeningPunctuation=/^[「『【（〈《〔［｛]/,opticalInsetCache=new Map(),opticalLeftTolerance=.5;
 function pixelOpticalInset(ctx,line,size){
  const sample=[...line].slice(0,8).join(''),key=[ctx.font,ctx.letterSpacing||'',sample].join('|');if(opticalInsetCache.has(key))return opticalInsetCache.get(key);
  const metrics=ctx.measureText(sample);if(typeof document==='undefined'||!document.createElement)return -metrics.actualBoundingBoxLeft;
  const scale=4,pad=Math.ceil(size*2),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.ceil((metrics.width+pad*2)*scale));canvas.height=Math.max(1,Math.ceil(size*4*scale));const probe=canvas.getContext('2d',{willReadFrequently:true});probe.scale(scale,scale);probe.font=ctx.font;probe.fontKerning='normal';probe.textRendering='geometricPrecision';if('letterSpacing' in probe)probe.letterSpacing=ctx.letterSpacing||'0px';probe.textBaseline='alphabetic';probe.fillStyle='#fff';probe.fillText(sample,pad,pad+size*1.6);const data=probe.getImageData(0,0,canvas.width,canvas.height).data;let minX=canvas.width;for(let x=0;x<canvas.width&&minX===canvas.width;x++)for(let y=0;y<canvas.height;y++)if(data[(y*canvas.width+x)*4+3]){minX=x;break;}const inset=minX===canvas.width?0:minX/scale-pad;opticalInsetCache.set(key,inset);if(opticalInsetCache.size>300)opticalInsetCache.delete(opticalInsetCache.keys().next().value);return inset;
 }
 function opticalLineX(ctx,x,line,size,lang,inset=pixelOpticalInset(ctx,line,size)){if(!line||/^\s/.test(line)||lang==='ja'&&jaOpeningPunctuation.test(line))return x;return x-inset;}
 function drawText(ctx,text,box,type,lang,subtitle=false,inkBounds=null,opticalAlign=false){
  const [x,y,w,h]=box, size=subtitle?type.subtitleSize:type.size, weight=subtitle?type.subtitleWeight:type.weight, lh=subtitle?type.subtitleLineHeight:type.lineHeight;
  const spacing=subtitle?0:size*(type.letterSpacing||0)/100, lines=text.replace(/\r/g,'').split('\n');
  ctx.font=`${weight} ${size}px ${FONT[lang]}`;ctx.fillStyle=type.color||'#ffffff';ctx.textBaseline='alphabetic';
  // Preserve shaping, kerning and combining marks for the entire line.
  ctx.fontKerning='normal';ctx.textRendering='geometricPrecision';
  if(!('letterSpacing' in ctx)&&spacing)throw Error('当前浏览器不支持精确字距，请使用新版 Chrome 或 Edge。');
  ctx.letterSpacing=spacing+'px';
  const lineLimit=subtitle?1:Math.min(2,Math.floor((h+.01)/lh));
  const invalid=!text.trim()||lines.length>lineLimit||lines.some(t=>textWidth(ctx,t,spacing)>w+.1);
  const coverage=window.BANNER_FONT_COVERAGE?.[lang+weight];
  if(!coverage)throw Error('无法校验模板字体，请刷新页面');
  const missing=[...new Set([...text].filter(c=>!/[\r\n]/.test(c)&&!coverage.some(([start,end])=>c.codePointAt(0)>=start&&c.codePointAt(0)<=end)))];
  const baselineOffset=subtitle?type.subtitleBaselineOffset:type.baselineOffset;
  if(!Number.isFinite(baselineOffset))throw Error('模板缺少已校准的文字基线。');
  // A Figma text line box controls layout, not a glyph mask. Ink may extend
  // outside it (especially at 29 px font size with 22.5 px line height).
  // Keep the fixed baseline and validate overflow; never silently cut glyphs.
  let inkOutside=false;
  lines.slice(0,lineLimit).forEach((line,index)=>{const baseline=y+index*lh+baselineOffset,m=ctx.measureText(line),precalibrated=opticalAlign==='precalibrated',measureVisible=opticalAlign===true||precalibrated,opticalInset=measureVisible?(precalibrated&&typeof document==='undefined'?0:pixelOpticalInset(ctx,line,size)):null,drawX=opticalAlign===true?opticalLineX(ctx,x,line,size,lang,opticalInset):x;
   if(inkBounds&&line.trim()){const [left,top,right,bottom]=inkBounds,visibleLeft=measureVisible?drawX+opticalInset:drawX-m.actualBoundingBoxLeft,leftTolerance=measureVisible?opticalLeftTolerance:.01;inkOutside ||= visibleLeft<left-leftTolerance||drawX+m.actualBoundingBoxRight>right+.01||baseline-m.actualBoundingBoxAscent<top-.01||baseline+m.actualBoundingBoxDescent>bottom+.01;}
   ctx.fillText(line,drawX,baseline);
  });
  if(missing.length)return '规范字体不支持字符：'+missing.join('')+'，请替换后导出';
  if(inkOutside)return (subtitle?'副标题':'标题')+'字形超出安全区，请调整文案';
  return invalid?(subtitle?'副标题':'标题')+(!text.trim()?'未填写':'超出固定文字区，请缩短文案或调整换行'):null;
 }
 function imageGeometry(key,adjustments=state.adjustments){
  const {slot,s}=settings(key),[w,h]=s.canvas,activeSource=sourceFor(slot),a=adjustment(key,adjustments),factor=Math.min(w/activeSource.naturalWidth,h/activeSource.naturalHeight)*(a.zoom/100),iw=activeSource.naturalWidth*factor,ih=activeSource.naturalHeight*factor;
  return {w,h,iw,ih,ix:w-iw+a.x*w/100,iy:(h-ih)/2+a.y*h/100};
 }
 // Web-configured UI is an auxiliary preview only, never part of the image.
 // Figma 03: bottom guard y=101.5, single text line y=105.5, carousel y=128.
 function drawWebConfigPreview(ctx,w,h,guard){
  const top=h-guard;
  ctx.save();ctx.setLineDash([]);
  ctx.fillStyle='rgba(255,66,70,.34)';ctx.fillRect(0,top,w,guard);
  ctx.font='700 10px BannerConfig';ctx.fontKerning='normal';ctx.letterSpacing='0px';
  ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle='rgba(255,255,255,.9)';
  ctx.fillText('Modify Just Level Up!!',10,top+15.5);
  ctx.fillStyle='#ffe8e3';
  for(const [x,width,opacity] of [[-17,3,.58],[-11,10,1],[2,3,.58],[8,3,.58],[14,3,.58]]){
   ctx.globalAlpha=opacity;ctx.beginPath();ctx.roundRect(w/2+x,h-11.5,width,3,1.5);ctx.fill();
  }
  ctx.restore();
 }
 function paint(canvas,key,guides=false,previewScale=null){
  const {slot,lang,s,variant,type,titleBox}=settings(key), [w,h]=s.canvas, scale=previewScale??s.scale;
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);const ctx=canvas.getContext('2d');ctx.scale(scale,scale);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  const activeSource=sourceFor(slot),background=backgroundFor(slot);
  if(state.backgroundEnabled){ctx.save();ctx.globalAlpha=(state.slotOpacities?.[slot]??100)/100;ctx.fillStyle=background;ctx.fillRect(0,0,w,h);ctx.restore();}
  const a=adjustment(key),{iw,ih,ix,iy}=imageGeometry(key),factor=iw/activeSource.naturalWidth;
  ctx.drawImage(activeSource,ix,iy,iw,ih);
  // The fill owns uncovered pixels. Blending is a single optional feather that
  // begins exactly where the image meets the fill; 0% must add no overlay.
  if(state.backgroundEnabled&&a.fade>0&&ix>0&&ix<w){const start=ix,end=start+(w-start)*a.fade/100,g=ctx.createLinearGradient(start,0,end,0);g.addColorStop(0,background);g.addColorStop(1,background+'00');ctx.save();ctx.globalAlpha=(state.slotOpacities?.[slot]??100)/100;ctx.fillStyle=g;ctx.fillRect(start,0,end-start,h);ctx.restore();}
  if(slot==='web')drawBlocks(ctx);
  const issues=[];
  if(slot==='web'){
   // Actual text nodes in Figma, not the larger title safety zone.
   const pos=lang==='en'?{x:12.5,rows:[31.5,59.5]}:{x:13,rows:[33,60]};
   const titleRight=titleBox[0]+titleBox[2],lineWidth=titleRight-pos.x;
   const lines=state.copy[lang].title.replace(/\r/g,'').split('\n');
   if(lines.length!==2||lines.some(line=>!line.trim()))issues.push('Web 标题须保留两行，请调整换行');
   // These Web x coordinates already include the Figma optical compensation.
   for(let i=0;i<Math.min(2,lines.length);i++){const error=drawText(ctx,lines[i],[pos.x,pos.rows[i],lineWidth,23],type,lang,false,[titleBox[0],10,titleRight,h-s.bottomGuard],'precalibrated');if(error&&!issues.includes(error))issues.push(error);}
  }else{const appTitle=titleCopy(slot,lang,variant),lines=appTitle.replace(/\r/g,'').split('\n');if(variant.key==='primary'&&(lines.length!==2||lines.some(line=>!line.trim())))issues.push('App 双行标题须保留两行非空文案');if(variant.key==='secondary'&&(lines.length!==1||!lines[0].trim()))issues.push('App 主标题须为一行非空文案');const titleError=drawText(ctx,appTitle,titleBox,type,lang,false,[s.margin,s.margin,titleBox[0]+titleBox[2],h-s.bottomGuard],true);if(titleError)issues.push(titleError);}
  if(slot==='app'&&variant.subtitleBox){const e=drawText(ctx,state.copy[lang].subtitle,variant.subtitleBox,type,lang,true,[s.margin,s.margin,variant.subtitleBox[0]+variant.subtitleBox[2],h-s.bottomGuard],true);if(e)issues.push(e);}
  const hasVisual=Boolean(mediaFor(slot)?.image||state.image||state.imageName==='示例主视觉.png'),visualLeft=(variant.visualBox||s.visualBox)[0];
  if(!hasVisual)issues.push('尚未上传主视觉，请上传图片后再下载');
  const coverageIssue=hasVisual?imageCoverageIssue({w,h,visualLeft,ix,iy,iw,ih}):null;if(coverageIssue)issues.push(coverageIssue);
  const logoError=drawLogo(ctx,slot);if(logoError)issues.push(logoError);
  if(guides){ctx.save();ctx.lineWidth=.55;ctx.setLineDash([2,2]);ctx.strokeStyle='#74edff';ctx.strokeRect(...titleBox);if(variant.subtitleBox)ctx.strokeRect(...variant.subtitleBox);ctx.strokeStyle='#ffe28e';ctx.strokeRect(...(variant.visualBox||s.visualBox));ctx.strokeStyle='#ffffff88';const side=slot==='web'?12:s.margin;ctx.strokeRect(side,s.margin,w-side*2,h-s.margin-s.bottomGuard);ctx.restore();if(slot==='web')drawWebConfigPreview(ctx,w,h,s.bottomGuard);}
  const left=Math.max(0,ix),top=Math.max(0,iy),right=Math.min(w,ix+iw),bottom=Math.min(h,iy+ih),imageRect={x:left,y:top,width:Math.max(0,right-left),height:Math.max(0,bottom-top),canvasWidth:w,canvasHeight:h};
  return {issues,upscaled:hasVisual&&factor*s.scale>1.02,coverageIssue,imageRect};
 }
 function positionImageSelection(card,canvas,key,imageRect){const frame=card.querySelector('.image-selection-frame'),active=key===imageSelectionKey&&key===state.selected&&!downloadMode;card.classList.toggle('image-selected',active);if(!frame||!active||!imageRect.width||!imageRect.height)return;const sx=canvas.clientWidth/imageRect.canvasWidth,sy=canvas.clientHeight/imageRect.canvasHeight;frame.style.left=(canvas.offsetLeft+imageRect.x*sx)+'px';frame.style.top=(canvas.offsetTop+imageRect.y*sy)+'px';frame.style.width=(imageRect.width*sx)+'px';frame.style.height=(imageRect.height*sy)+'px';}
 function render(){if(!ready)return;for(const [key,c] of canvases){const result=paint(c,key,$('#show-guides').checked,previewDensity());errors.set(key,result);const card=c.closest('article');card.querySelector('.card-warning').textContent=[...result.issues,...(result.upscaled?['原图分辨率不足，建议更换更大图片']:[])].join('；');card.querySelector('.card-warning').hidden=!result.issues.length&&!result.upscaled;card.classList.toggle('has-image-gap',Boolean(result.coverageIssue));card.classList.toggle('selected',key===state.selected);positionImageSelection(card,c,key,result.imageRect);}updateBatchUI();inspector();updateExport();}
 function selectedExportKeys(){if(downloadMode)return state.outputs.filter(key=>downloadKeys.has(key));return state.selected?[state.selected]:[];}
 function updateExport(){const n=state.outputs.length,keys=selectedExportKeys();$('#result-count').textContent=n;$('#download-toggle').disabled=exportBusy||!ready||!n;const label=downloadMode?(keys.length===0?'请先选择图片':keys.length===1?'下载所选 1 张 PNG':`下载所选 ${keys.length} 张（ZIP）`):'下载这张 PNG',button=$('#export-one');button.innerHTML=`<svg><use href="#i-download"/></svg>${label}`;button.disabled=exportBusy||!ready||!keys.length;if(exportBusy)button.textContent='正在检查并准备下载…';}
 function select(key,openPanel=false){if(downloadMode){if(openPanel){exitDownload(false);setInspectorOpen(true);}else return toggleDownloadKey(key,!downloadKeys.has(key));}if(batchMode){if(openPanel){exitBatch();setInspectorOpen(true);}else return setBatchReference(key);}const changed=state.selected!==key;if(openPanel)setInspectorOpen(true);state.selected=key;for(const [k,c] of canvases)c.closest('article').classList.toggle('selected',k===key);inspector();textColorControls();if(changed)canvasView.selectionChanged();persist(false);}
 function selectImage(key){imageSelectionKey=key;for(const [k,c] of canvases)c.closest('article').classList.toggle('image-selected',k===key&&k===state.selected);}
 function inspector(){const key=batchMode?batchReference:state.selected;$('#inspector-empty').hidden=!!key;$('#inspector-body').hidden=!key;slotImageControls(key);if(!key)return;const {slot,lang,s}=settings(key),a=adjustment(key);$('#selected-name').textContent=downloadMode?`已选择 ${downloadKeys.size} 张设计`:`${SLOT[slot]} · ${LANG[lang]}${batchMode?' · 基准':''}`;$('#selected-size').textContent=downloadMode?'可跨 Web、App 和语言下载；不会改变构图。':`${s.canvas[0]*s.scale} × ${s.canvas[1]*s.scale} px · PNG${slot==='web'?' · 规范 2026-09-28 v2':''}`;
  $('#fade').value=a.fade;$('#fade-value').textContent=a.fade+'%';
  const result=errors.get(key)||{issues:[],upscaled:false},{issues,upscaled}=result;$('#checks').textContent=issues.length?issues.join('；'):(upscaled?'原图像素不足，建议换用更大图片。':'已检查尺寸与文案边界；构图请人工确认。');$('#checks').classList.toggle('bad',issues.length>0||upscaled);updateExport();
 }
 function resizedFromCorner(initial,geometry,corner,zoom){const ratio=zoom/initial.zoom,iw=geometry.iw*ratio,ih=geometry.ih*ratio,ix=corner.includes('w')?geometry.ix+geometry.iw-iw:geometry.ix,iy=corner.includes('n')?geometry.iy+geometry.ih-ih:geometry.iy,x=clamp((ix-(geometry.w-iw))/geometry.w*100,-50,50),y=clamp((iy-(geometry.h-ih)/2)/geometry.h*100,-50,50);return {...initial,zoom,x,y};}
 function keyboardResize(key,corner,amount){const targets=compositionTargets(key,'zoom');if(!targets.length)return;const zoom=clamp(adjustment(key).zoom+amount,60,220);for(const target of targets){const initial={...adjustment(target)},geometry=imageGeometry(target);state.adjustments[target]=resizedFromCorner(initial,geometry,corner,zoom);}render();persist();}
 function cards(){const root=$('#results');root.replaceChildren();canvases.clear();errors.clear();
  // The output grid follows the current resource and language selection in real time.
  const languages=Object.keys(LANG).filter(lang=>state.outputs.some(key=>key.endsWith(':'+lang)));
  const slots=Object.keys(SLOT).filter(slot=>state.outputs.some(key=>key.startsWith(slot+':')));
  const ordered=slots.flatMap(slot=>languages.map(lang=>slot+':'+lang).filter(key=>state.outputs.includes(key)));
  root.style.setProperty('--language-columns',Math.max(1,languages.length));
  if(!state.outputs.length){const p=document.createElement('div');p.className='empty';p.textContent='这是一个空白设计。上传主视觉或填写文案后，将实时生成预览。';root.append(p);}
  for(const key of ordered){const {slot,lang,s}=settings(key),customMedia=!!mediaFor(slot);const article=document.createElement('article');article.className='result-card';article.style.gridRow=slots.indexOf(slot)+1;article.style.gridColumn=languages.indexOf(lang)+1;article.dataset.key=key;article.style.width=(s.canvas[0]+26)+'px';
   article.innerHTML=`<div class="card-head"><strong>${SLOT[slot]}</strong><div class="card-head-side"><span class="batch-reference-badge">基准</span><label class="batch-card-select"><input class="batch-select" type="checkbox" aria-label="选择 ${SLOT[slot]} ${LANG[lang]}"><span>选择</span></label>${customMedia?'<span class="slot-image-badge">独立图片</span>':''}<span class="language-badge">${LANG[lang]}</span></div></div><div class="canvas-wrap"><canvas tabindex="0" role="button" aria-label="选择并调整 ${SLOT[slot]} ${LANG[lang]} 图片；拖动移动，方向键微调"></canvas><div class="image-selection-frame">${['nw','ne','sw','se'].map(corner=>`<button type="button" class="image-resize-handle handle-${corner}" data-corner="${corner}" title="拖动角点等比缩放图片" aria-label="${SLOT[slot]} ${LANG[lang]} 图片${corner.toUpperCase()}角缩放手柄；拖动缩放，使用加减键微调"></button>`).join('')}</div></div><div class="card-foot"><span>${s.canvas[0]*4} × ${s.canvas[1]*4} px</span><div class="card-actions"><button class="view-card" aria-label="放大查看 ${SLOT[slot]} ${LANG[lang]}">放大查看</button><button class="adjust-card" aria-label="打开 ${SLOT[slot]} ${LANG[lang]} 单张调整">单张调整</button></div></div><p class="card-warning" role="status" aria-live="polite" hidden></p>`;
   root.append(article);const canvas=article.querySelector('canvas'),resizeHandles=[...article.querySelectorAll('.image-resize-handle')];canvases.set(key,canvas);article.querySelector('.batch-select').onchange=e=>toggleCardSelection(key,e.target.checked);article.querySelector('.adjust-card').onclick=()=>select(key,true);article.querySelector('.view-card').onclick=()=>{if(downloadMode){state.selected=key;canvasView.selectionChanged();return canvasView.fit('selected');}if(!batchMode||setBatchReference(key)!==false)canvasView.fit('selected');};canvas.onclick=()=>select(key);
   canvas.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();return select(key,true);}const step=e.shiftKey?5:1;if(e.key==='ArrowLeft'){e.preventDefault();nudgeImage(key,-step,0);}else if(e.key==='ArrowRight'){e.preventDefault();nudgeImage(key,step,0);}else if(e.key==='ArrowUp'){e.preventDefault();nudgeImage(key,0,-step);}else if(e.key==='ArrowDown'){e.preventDefault();nudgeImage(key,0,step);}};
   let drag;canvas.onpointerdown=e=>{if(downloadMode)return;if(batchMode&&!setBatchReference(key))return;if(!batchMode)select(key);selectImage(key);const targets=batchTargets('x'),initials=new Map(targets.map(target=>[target,{...adjustment(target)}]));drag={x:e.clientX,y:e.clientY,targets,initials};canvas.setPointerCapture(e.pointerId);render();};canvas.onpointermove=e=>{if(!drag)return;const box=canvas.getBoundingClientRect(),referenceInitial=drag.initials.get(key)||adjustment(key),nextX=clamp(referenceInitial.x+(e.clientX-drag.x)/box.width*100,-50,50),nextY=clamp(referenceInitial.y+(e.clientY-drag.y)/box.height*100,-50,50);for(const target of drag.targets)state.adjustments[target]={...adjustment(target),x:nextX,y:nextY};render();};canvas.onpointerup=canvas.onpointercancel=()=>{if(drag){drag=null;persist();}};
   let resizeDrag;for(const resizeHandle of resizeHandles){resizeHandle.onpointerdown=e=>{e.preventDefault();e.stopPropagation();if(downloadMode)return;if(batchMode&&!setBatchReference(key))return;if(!batchMode)select(key);selectImage(key);const targets=batchTargets('zoom'),initials=new Map(targets.map(target=>[target,{...adjustment(target)}])),geometries=new Map(targets.map(target=>[target,imageGeometry(target)]));resizeDrag={id:e.pointerId,x:e.clientX,y:e.clientY,start:adjustment(key).zoom,corner:resizeHandle.dataset.corner,targets,initials,geometries};resizeHandle.setPointerCapture(e.pointerId);};resizeHandle.onpointermove=e=>{if(!resizeDrag||resizeDrag.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();const box=canvas.getBoundingClientRect(),sx=resizeDrag.corner.includes('e')?1:-1,sy=resizeDrag.corner.includes('s')?1:-1,delta=((e.clientX-resizeDrag.x)/box.width*sx+(e.clientY-resizeDrag.y)/box.height*sy)*50,zoom=clamp(resizeDrag.start+delta,60,220);for(const target of resizeDrag.targets)state.adjustments[target]=resizedFromCorner(resizeDrag.initials.get(target),resizeDrag.geometries.get(target),resizeDrag.corner,zoom);render();};resizeHandle.onpointerup=resizeHandle.onpointercancel=e=>{if(!resizeDrag||resizeDrag.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();resizeDrag=null;persist();};resizeHandle.onkeydown=e=>{const amount=(e.key==='+'||e.key==='='||e.key==='PageUp')?2:(e.key==='-'||e.key==='PageDown')?-2:0;if(!amount)return;e.preventDefault();e.stopPropagation();keyboardResize(key,resizeHandle.dataset.corner,amount);};resizeHandle.onclick=e=>{e.preventDefault();e.stopPropagation();};}
  }render();canvasView.refresh();
 }
 const clamp=(v,min,max)=>Math.round(Math.min(max,Math.max(min,v))*1000)/1000;
 function settingSummaries(){
  $('#slot-summary').textContent=state.slots.map(s=>s==='web'?'Web':'App').join(' + ')||'未选择';
  $('#language-summary').textContent=state.languages.map(l=>({zh:'中',en:'英',ja:'日'})[l]).join(' / ')||'未选择';
  $('#logo-summary').textContent=({none:'不添加',white:'官方白色',black:'官方黑色',custom:'自定义'})[state.webLogo.kind];
  $('#block-summary').textContent=({auto:'自动匹配',custom:'自定义'})[state.webBlocks.preset];
  $('#block-swatches').replaceChildren(...state.webBlocks.layers.map(layer=>{const swatch=document.createElement('i');swatch.style.background=`linear-gradient(135deg,${layer.colors.join(',')})`;return swatch;}));
 }
 function selectionControls(){settingSummaries();}
 function outputKeys(slots=state.slots,languages=state.languages){return slots.flatMap(slot=>languages.map(language=>slot+':'+language));}
 function setLiveOutputs(slots,languages){const next=outputKeys(slots,languages),changed=next.join('|')!==state.outputs.join('|');state.slots=slots;state.languages=languages;state.outputs=next;if(!next.includes(state.selected))state.selected=next[0]||null;if(changed){resetBatchSelection();resetDownloadSelection();}newProjectGuideVisible=false;cards();textColorControls();selectionControls();return changed;}
 function ensureLivePreview(){if(state.outputs.length)return false;const next=outputKeys();if(!next.length)return false;state.outputs=next;state.selected=next[0];newProjectGuideVisible=false;return true;}
 function syncLiveOutputs(){const slots=$$('input[name=slot]:checked').map(i=>i.value),languages=$$('input[name=language]:checked').map(i=>i.value);setLiveOutputs(slots,languages);copyControls();persist();}
 function hydrate(){sanitizeBatchSelection();sanitizeDownloadSelection();blockControls();logoControls();$('#project-name').value=state.name;backgroundControls();textColorControls();$('#app-variant').value=state.variant;$$('input[name=slot]').forEach(x=>x.checked=state.slots.includes(x.value));$$('input[name=language]').forEach(x=>x.checked=state.languages.includes(x.value));$('#title-copy').value=state.copy[editingLang].title;$('#app-title-copy').value=state.copy[editingLang].appSecondaryTitle;$('#subtitle-copy').value=state.copy[editingLang].subtitle;copyControls();const sourcePreview=$('#source-preview'),hasMainVisual=Boolean(state.image)||state.imageName==='示例主视觉.png';sourcePreview.src=sourceURL();sourcePreview.alt=state.image?`当前主视觉：${state.imageName}`:state.imageName==='示例主视觉.png'?'示例主视觉：紫色礼盒':'尚未上传主视觉';$('#source-upload-label').textContent=hasMainVisual?'更换主视觉':'上传主视觉';$('#source-info').textContent=`${source.naturalWidth} × ${source.naturalHeight} px · ${state.imageName}`;selectionControls();cards();if($('#files')&&!$('#files').hidden)renderFiles();}
 function setInspectorOpen(open){$('#studio').classList.toggle('inspector-open',open);$('#open-inspector').setAttribute('aria-expanded',String(open));}
 $('#open-inspector').onclick=()=>setInspectorOpen(!$('#studio').classList.contains('inspector-open'));$('#close-inspector').onclick=()=>{setInspectorOpen(false);$('#open-inspector').focus();};
 $('#download-toggle').onclick=()=>downloadMode?exitDownload():enterDownload();$('#download-done').onclick=()=>exitDownload();
 $('#download-select-all').onclick=()=>{state.outputs.forEach(key=>downloadKeys.add(key));updateBatchUI();inspector();};$('#download-clear').onclick=()=>{downloadKeys.clear();updateBatchUI();inspector();};
 $('#batch-toggle').onclick=()=>batchMode?exitBatch():enterBatch();$('#batch-done').onclick=exitBatch;
 $('#sync-composition').onclick=()=>{if(!batchMode||!batchReference)return;const syncFade=$('#batch-sync-fade').checked,syncTextColor=$('#batch-sync-text-color').checked,affected=syncComposition(batchReference,[...batchKeys],syncFade,state.adjustments,syncTextColor);render();textColorControls();persist();const extras=[syncFade?'补边融合':null,syncTextColor?'文字颜色':null].filter(Boolean);toast(`已按基准同步 ${affected.length} 张${extras.length?'，包含'+extras.join('和'):'，保留各自补边融合与文字颜色'}。`);};
 function cloudLink(id,revision){cloudProjectId=id||null;cloudRevision=Number.isInteger(revision)?revision:null;try{if(id){localStorage.setItem('pixverse-cloud-project-id',id);localStorage.setItem('pixverse-cloud-project-revision',String(revision));}else{localStorage.removeItem('pixverse-cloud-project-id');localStorage.removeItem('pixverse-cloud-project-revision');}}catch(_error){}}
 function restoreCloudLink(){try{const id=localStorage.getItem('pixverse-cloud-project-id'),revision=Number(localStorage.getItem('pixverse-cloud-project-revision'));if(id&&Number.isInteger(revision)&&revision>0){cloudProjectId=id;cloudRevision=revision;}}catch(_error){}}
 function setPendingRecovery(pending){try{if(pending)localStorage.setItem('pixverse-pending-cloud-recovery','1');else localStorage.removeItem('pixverse-pending-cloud-recovery');}catch(_error){}}
 function hasPendingRecovery(){try{return localStorage.getItem('pixverse-pending-cloud-recovery')==='1';}catch(_error){return false;}}
 window.addEventListener('workspace-session-updated',event=>{const data=event.detail;cloudSession={configured:Boolean(data.configured),user:data.authenticated?data.user:null};renderCloudSession();if(!canDesign()&&document.body.dataset.view==='tools'){show('assets');openAccessGate('tools');}});
 function canDesign(){return Boolean(cloudSession.user&&(cloudSession.user.isAdmin||cloudSession.user.accessStatus==='active'));}
 function updateSaveStatus(){const label=$('#save-status');if(cloudSession.user&&!canDesign())return label.textContent=cloudSession.user.accessStatus==='suspended'?'设计权限已停用':'等待权限审批';if(canDesign()){if(cloudSaveState==='saving')label.textContent='正在同步云端…';else if(cloudSaveState==='synced')label.textContent='已保存到云端';else if(cloudSaveState==='error')label.textContent='有未同步修改';else label.textContent=cloudProjectId?'已保存到云端':'等待云端保存';}else label.textContent='请使用飞书登录';}
 function renderSyncRecovery(){const banner=$('#sync-recovery'),retry=$('#sync-retry');if(!banner)return;const visible=canDesign()&&currentHasUserEdits&&cloudSaveState==='error';banner.hidden=!visible;if(retry)retry.disabled=cloudSaveState==='saving';}
 function setCloudStatus(text,status='idle'){const node=$('#cloud-sync-status');if(node){node.textContent=text;node.dataset.state=status;}cloudSaveState=status;updateSaveStatus();renderSyncRecovery();}
 async function cloudRequest(path,options={}){const response=await fetch(path,{...options,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});let data=null;if(response.status!==204){const contentType=response.headers.get('content-type')||'';data=contentType.includes('application/json')?await response.json():{error:await response.text()};}if(!response.ok){if(response.status===403&&data?.accessStatus){const target=['studio','files'].includes(document.body.dataset.view)?document.body.dataset.view:'studio';location.href=(typeof window!=='undefined'&&window.BrandEntry?window.BrandEntry.url(`/?view=${encodeURIComponent(target)}&auth=${encodeURIComponent(data.accessStatus)}`):`/?view=${encodeURIComponent(target)}&auth=${encodeURIComponent(data.accessStatus)}`);}const error=new Error(data?.error||'云端服务暂时不可用。');error.status=response.status;error.data=data;throw error;}return data;}
 function renderCloudSession(){window.BrandEntry?.applyAccess(Boolean(cloudSession.user?.canDownloadAllLogos));const privateAssets=$('#aisphere-assets');if(privateAssets)privateAssets.hidden=!cloudSession.user?.canDownloadAllLogos;const configured=cloudSession.configured,user=cloudSession.user,allowed=canDesign();$('#cloud-disabled').hidden=configured;$('#cloud-signed-out').hidden=!configured||Boolean(user);$('#cloud-signed-in').hidden=!allowed;$('#admin-nav').hidden=!user?.isAdmin;$('#admin-denied').hidden=Boolean(user?.isAdmin);$('#admin-content').hidden=!user?.isAdmin;$$('.protected-nav').forEach(button=>{button.classList.toggle('is-locked',!allowed);if(allowed)button.removeAttribute('aria-haspopup');else button.setAttribute('aria-haspopup','dialog');});if(!user||!allowed){renderFiles();updateSaveStatus();renderSyncRecovery();return;}$('#cloud-user-name').textContent=user.name;$('#cloud-admin-badge').hidden=!user.isAdmin;const avatar=$('#cloud-avatar'),fallback=$('#cloud-avatar-fallback');avatar.hidden=!user.avatarUrl;fallback.hidden=Boolean(user.avatarUrl);if(user.avatarUrl)avatar.src=user.avatarUrl;else avatar.removeAttribute('src');renderFiles();updateSaveStatus();renderSyncRecovery();}
 function openAccessGate(target='new'){if(cloudSession.user&&!canDesign()){location.href=window.BrandEntry.url('/?view='+encodeURIComponent(target));return;}accessTarget=target;const dialog=$('#access-gate'),user=cloudSession.user,status=user?.isAdmin||user?.accessStatus==='active'?'active':user?.accessStatus||'signed-out',title=$('#access-gate-title'),copy=$('#access-gate-copy'),account=$('#access-gate-account'),login=$('#access-gate-login'),refresh=$('#access-gate-refresh');dialog.dataset.status=status;login.href=`/api/auth/feishu/start?next=${encodeURIComponent(target)}`;account.hidden=!user;account.textContent=user?`当前账号：${user.name}`:'';login.hidden=Boolean(user);refresh.hidden=!user;if(status==='pending'){title.textContent='设计权限待审核';copy.textContent='审核期间仍可下载品牌素材';}else if(status==='suspended'){title.textContent='设计权限暂不可用';copy.textContent='设计权限已停用，品牌素材仍可下载，如需恢复请联系管理员';}else if(cloudSession.configured===false){title.textContent='登录服务尚未配置';copy.textContent='暂时无法使用飞书登录，请联系工作台管理员。';}else if(cloudSession.configured===null){title.textContent='暂时无法读取登录状态';copy.textContent='请刷新页面重试，或使用飞书重新验证身份。';}else{title.textContent='需要访问权限';copy.textContent='制作运营物料需申请设计权限，登录后即可下载品牌素材';}if(!dialog.open){dialog.showModal();requestAnimationFrame(()=>title.focus({preventScroll:true}));}}
 async function refreshAccessSession(){const button=$('#access-gate-refresh');button.disabled=true;button.textContent='正在刷新…';try{const data=await cloudRequest('/api/auth/session');cloudSession={configured:Boolean(data.configured),user:data.authenticated?data.user:null};renderCloudSession();if(canDesign()){ $('#access-gate').close();toast('访问权限已开通。');if(accessTarget==='new')await createNewProject();else show(accessTarget);}else openAccessGate(accessTarget);}catch(error){toast('暂时无法刷新权限：'+error.message);}finally{button.disabled=false;button.textContent='刷新审核状态';}}
 function readableSize(bytes){if(!Number.isFinite(Number(bytes)))return '';if(Number(bytes)===0)return '0 KB';const mb=Number(bytes)/1024/1024;return mb>=1?`${mb.toFixed(mb>=10?0:1)} MB`:`${Math.max(1,Math.round(Number(bytes)/1024))} KB`;}
 function projectPreviewDataUrl(){if(!ready||!state.outputs.length)return '';try{const key=state.outputs.includes(state.selected)?state.selected:state.outputs[0],banner=document.createElement('canvas');paint(banner,key,false,2);const thumb=document.createElement('canvas');thumb.width=640;thumb.height=360;const ctx=thumb.getContext('2d'),padding=24,scale=Math.min((thumb.width-padding*2)/banner.width,(thumb.height-padding*2)/banner.height),width=banner.width*scale,height=banner.height*scale;ctx.fillStyle='#f3f1f6';ctx.fillRect(0,0,thumb.width,thumb.height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(banner,(thumb.width-width)/2,(thumb.height-height)/2,width,height);return thumb.toDataURL('image/jpeg',.82);}catch(_error){return '';}}
 function projectTime(value){const date=new Date(value),time=date.valueOf();if(Number.isNaN(time))return '更新时间未知';const minutes=Math.max(0,Math.floor((Date.now()-time)/60000));if(minutes<1)return '刚刚编辑';if(minutes<60)return `编辑于 ${minutes} 分钟前`;const hours=Math.floor(minutes/60);if(hours<24)return `编辑于 ${hours} 小时前`;const days=Math.floor(hours/24);if(days<30)return `编辑于 ${days} 天前`;return `编辑于 ${date.toLocaleDateString('zh-CN')}`;}
 function trashTime(value){const deleted=new Date(value).valueOf();if(Number.isNaN(deleted))return '将在 30 天后永久删除';const remaining=Math.max(0,30-Math.floor((Date.now()-deleted)/86400000));return `将在 ${remaining} 天后永久删除`;}
 function closeProjectMenus(except=null){$$('.project-menu-list:not([hidden])').forEach(list=>{if(list===except)return;list.hidden=true;list.closest('.project-menu')?.querySelector('.project-menu-trigger')?.setAttribute('aria-expanded','false');});}
 function menuButton(label,handler,className=''){const button=document.createElement('button');button.type='button';button.textContent=label;if(className)button.className=className;button.onclick=event=>{event.stopPropagation();const menu=button.closest('.project-menu'),list=menu?.querySelector('.project-menu-list'),trigger=menu?.querySelector('.project-menu-trigger');if(list)list.hidden=true;if(trigger)trigger.setAttribute('aria-expanded','false');handler();};return button;}
 let openingProjectId=null,fileOpenError=null;
 window.addEventListener('pageshow',event=>{if(event.persisted){openingProjectId=null;fileOpenError=null;renderFiles();}});
 function lastOpenedFileId(){try{return localStorage.getItem('pixverse-last-opened-project-id')||cloudProjectId;}catch{return cloudProjectId;}}
 function rememberOpenedFile(id){try{localStorage.setItem('pixverse-last-opened-project-id',id);}catch{}}
 function renderFileOpenState(){
  for(const card of $$('.project-tile[data-project-id]')){
   const id=card.dataset.projectId,busy=id===openingProjectId,error=fileOpenError?.id===id;
   card.classList.toggle('opening',busy);card.classList.toggle('open-failed',Boolean(error));
   card.setAttribute('aria-busy',String(busy));
   const preview=card.querySelector('.project-tile-preview');preview.setAttribute('aria-disabled',String(Boolean(openingProjectId)));
   const status=card.querySelector('.project-open-status');status.hidden=!busy&&!error;status.textContent=busy?'正在打开…':error?'打开失败，请重试。':'';status.title=error?fileOpenError.message:'';
   const retry=card.querySelector('.project-open-retry');retry.hidden=!error;retry.disabled=Boolean(openingProjectId);
  }
 }
 function fileCard(project,{trash=false}={}){const current=project.id===cloudProjectId,card=document.createElement('article');card.className='project-tile';if(!trash)card.dataset.projectId=project.id;const preview=document.createElement('div');preview.className='project-tile-preview';const previewSource=project.previewDataUrl||(current?projectPreviewDataUrl():'');if(previewSource){const image=document.createElement('img');image.src=previewSource;image.alt=`${project.name} 文件预览`;image.loading='lazy';preview.append(image);}else{const placeholder=document.createElement('span');placeholder.className='project-preview-placeholder';placeholder.textContent='暂无预览';preview.append(placeholder);}const footer=document.createElement('div');footer.className='project-tile-footer';const info=document.createElement('div');info.className='project-tile-copy';const titleRow=document.createElement('div');titleRow.className='project-title-row';const title=document.createElement('h4');title.textContent=project.name;titleRow.append(title);if(project.id===lastOpenedFileId()&&!trash){const badge=document.createElement('span');badge.className='small-tag compact-status-tag';badge.textContent='上次打开';titleRow.append(badge);}const meta=document.createElement('p');meta.textContent=trash?`${trashTime(project.deletedAt)} · ${readableSize(project.sizeBytes)}`:`${projectTime(project.lastOpenedAt||project.updatedAt)} · ${readableSize(project.sizeBytes)}`;info.append(titleRow,meta);footer.append(info);if(trash){const actions=document.createElement('div');actions.className='trash-actions';actions.append(menuButton('恢复',()=>restoreCloudProject(project),'secondary'),menuButton('永久删除',()=>purgeCloudProject(project),'danger'));footer.append(actions);}else{const menu=document.createElement('div');menu.className='project-menu';const trigger=document.createElement('button');trigger.type='button';trigger.className='secondary project-menu-trigger';trigger.innerHTML='<svg aria-hidden="true"><use href="#i-more"/></svg>';trigger.setAttribute('aria-label',`更多文件操作：${project.name}`);trigger.title='更多';trigger.setAttribute('aria-haspopup','menu');trigger.setAttribute('aria-expanded','false');const list=document.createElement('div');list.className='project-menu-list';list.role='menu';list.hidden=true;list.append(menuButton('打开',()=>openCloudProject(project.id)));list.append(menuButton('重命名',()=>renameCloudProject(project)),menuButton('创建副本',()=>duplicateCloudProject(project)),menuButton('移到回收站',()=>deleteCloudProject(project),'danger'));trigger.onclick=event=>{event.stopPropagation();const opening=list.hidden;closeProjectMenus(list);list.hidden=!opening;trigger.setAttribute('aria-expanded',String(opening));if(opening)list.querySelector('button')?.focus();};menu.append(trigger,list);footer.append(menu);preview.setAttribute('role','button');preview.tabIndex=0;preview.setAttribute('aria-label',`打开文件：${project.name}`);preview.onclick=()=>openCloudProject(project.id);preview.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openCloudProject(project.id);}};}card.append(preview,footer);if(!trash){const feedback=document.createElement('div');feedback.className='project-open-feedback';const status=document.createElement('p');status.className='project-open-status';status.setAttribute('role','status');status.hidden=true;const retry=menuButton('重试打开',()=>openCloudProject(project.id),'project-open-retry secondary');retry.hidden=true;feedback.append(status,retry);card.append(feedback);}return card;}
 function renderFiles(){const root=$('#file-project-list'),emptyTrash=$('#empty-trash');if(!root)return;if(emptyTrash)emptyTrash.hidden=fileScope!=='trash'||trashProjects.length===0;root.replaceChildren();const normalized=fileQuery.trim().toLocaleLowerCase(),matches=project=>!normalized||project.name.toLocaleLowerCase().includes(normalized);if(fileScope==='trash'){const items=trashProjects.filter(matches);if(items.length)for(const project of items)root.append(fileCard(project,{trash:true}));else{const empty=document.createElement('p');empty.className='cloud-empty';empty.textContent=normalized?'回收站中没有匹配的文件。':'回收站为空。删除的文件会在这里保留 30 天。';root.append(empty);}return;}let items=cloudProjects.filter(matches);if(fileScope==='recent')items=items.slice(0,12);for(const project of items)root.append(fileCard(project));renderFileOpenState();if(!root.children.length){const empty=document.createElement('p');empty.className='cloud-empty';empty.textContent=normalized?'没有找到相关文件，请尝试其他名称。':'还没有设计文件。点击“新建设计物料”开始创建。';root.append(empty);}}
 async function refreshCloudProjects(){if(!cloudSession.user){renderFiles();return;}try{const [active,trash]=await Promise.all([cloudRequest('/api/cloud/projects'),cloudRequest('/api/cloud/projects?scope=trash')]);cloudProjects=active.projects||[];trashProjects=trash.projects||[];if(cloudProjectId&&!cloudProjects.some(project=>project.id===cloudProjectId)){cloudLink(null,null);cloudConflict=false;}renderFiles();renderSyncRecovery();}catch(error){if(error.status===401){cloudSession.user=null;renderCloudSession();}else{$('#file-project-list').innerHTML='<p class="cloud-empty">暂时无法读取文件，请稍后刷新。</p>';}}}
 let lastFileRefreshAt=0;
 function refreshFilesOnReturn(){if(document.body.dataset.view!=='files'||!canDesign())return;const now=Date.now();if(now-lastFileRefreshAt<1500)return;lastFileRefreshAt=now;refreshCloudProjects();}
 async function loadProject(raw,cloudMeta=null){const next=validateProject(structuredClone(raw)),img=await loadImage(sourceURLFor(next)),nextSlotSources=await loadSlotSources(next);await prepareLogo(next.webLogo);if([img,...Object.values(nextSlotSources).filter(Boolean)].some(image=>image.naturalWidth*image.naturalHeight>50000000))throw Error('文件中的图片过大。');++loadToken;++logoToken;resetBatchSelection();resetDownloadSelection();state=next;source=img;slotSources=nextSlotSources;if(next._rematchLegacyBlocks){applyPalette(imagePalette(sourceFor('web')),'blocks');delete next._rematchLegacyBlocks;}history=new window.ProjectHistory(state);historyButtons();cloudConflict=false;currentHasUserEdits=!cloudMeta;if(cloudMeta){cloudLink(cloudMeta.id,cloudMeta.revision);setPendingRecovery(false);}else cloudLink(null,null);hydrate();show('studio');persist(false,false);renderSyncRecovery();}
 async function openCloudProject(id,{confirmOpen=true}={}){
  if(openingProjectId)return false;
  openingProjectId=id;fileOpenError=null;renderFileOpenState();let navigating=false;
  try{
   if(confirmOpen&&(currentHasUserEdits||hasPendingRecovery())){
    clearTimeout(cloudSaveTimer);await cloudQueue.catch(()=>{});
    const preserved=await saveCloudProject({automatic:true});
    if(!preserved&&!confirm('当前文件仍有未同步修改。继续打开会保留本机恢复副本，稍后可重试同步。是否继续？'))return false;
   }
   const metadata=cloudProjects.find(project=>project.id===id);
   if(metadata?.projectVersion===2){navigating=true;location.href=(typeof window!=='undefined'&&window.BrandEntry?window.BrandEntry.url('/materials/?project='+encodeURIComponent(id)):'/materials/?project='+encodeURIComponent(id));return true;}
   if(id===cloudProjectId){rememberOpenedFile(id);show('studio');return true;}
   // Older servers may omit projectVersion; retain the compatibility lookup.
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),60000);let data;
   try{data=await cloudRequest(`/api/cloud/projects/${encodeURIComponent(id)}`,{signal:controller.signal});}
   catch(error){if(controller.signal.aborted)throw Error('打开超时，请检查网络后重试。');throw error;}
   finally{clearTimeout(timeout);}
   if(data.project.payload.version===2){navigating=true;location.href=(typeof window!=='undefined'&&window.BrandEntry?window.BrandEntry.url('/materials/?project='+encodeURIComponent(data.project.id)):'/materials/?project='+encodeURIComponent(data.project.id));return true;}
   await loadProject(data.project.payload,{id:data.project.id,revision:data.project.revision});rememberOpenedFile(id);
   setCloudStatus('已保存到云端','synced');toast('文件已打开，后续修改会自动保存到云端。');await refreshCloudProjects();return true;
  }catch(error){fileOpenError={id,message:error.message};toast('打开失败：'+error.message);return false;}
  finally{if(!navigating)openingProjectId=null;renderFileOpenState();}
 }

 async function saveCloudProject({automatic=false}={}){if(!canDesign()||cloudSaveState==='saving'||cloudConflict&&automatic)return false;setCloudStatus('正在同步云端…','saving');const retry=$('#sync-retry');if(retry)retry.disabled=true;const snapshot=structuredClone(state),preview=projectPreviewDataUrl();try{let data;if(cloudProjectId&&cloudRevision){data=await cloudRequest(`/api/cloud/projects/${encodeURIComponent(cloudProjectId)}`,{method:'PUT',body:JSON.stringify({project:snapshot,preview,baseRevision:cloudRevision})});}else{data=await cloudRequest('/api/cloud/projects',{method:'POST',body:JSON.stringify({project:snapshot,preview})});}cloudLink(data.project.id,data.project.revision);if(document.body.dataset.view==='studio')syncViewUrl('studio');cloudConflict=false;currentHasUserEdits=false;setPendingRecovery(false);setCloudStatus('已保存到云端','synced');if(!automatic)toast('修改已同步到云端。');await refreshCloudProjects();return true;}catch(error){currentHasUserEdits=true;setPendingRecovery(true);if(error.status===409){cloudConflict=true;cloudLink(null,null);setCloudStatus('云端版本已更新，请重试保存为新的云端文件','error');}else if(error.status===401){cloudSession.user=null;renderCloudSession();setCloudStatus('登录已失效，请重新使用飞书登录','error');}else if(error.status===403){cloudSession.user.accessStatus=error.data?.accessStatus||'pending';renderCloudSession();show('assets');openAccessGate('new');}else setCloudStatus(error.message,'error');if(!automatic)toast('云端保存失败：'+error.message);return false;}finally{if(retry)retry.disabled=false;renderSyncRecovery();}}
 async function createNewProject(){if(!canDesign()){openAccessGate('new');return;}if(creatingProject)return;creatingProject=true;const controls=$$('[data-action=new-project]');controls.forEach(button=>button.disabled=true);try{clearTimeout(timer);clearTimeout(cloudSaveTimer);await Promise.all([saveQueue.catch(()=>{}),cloudQueue.catch(()=>{})]);if(!cloudProjectId&&currentHasUserEdits&&hasPendingRecovery()){toast('当前文件尚未同步，请先重试同步后再新建设计。');return;}if(cloudProjectId){const preserved=await saveCloudProject({automatic:true});if(!preserved){toast('当前修改尚未同步，暂未新建设计。请先重试同步。');return;}}location.href=(typeof window!=='undefined'&&window.BrandEntry?window.BrandEntry.url('/materials/'):'/materials/');}catch(error){currentHasUserEdits=true;setPendingRecovery(true);setCloudStatus(error.message,'error');toast('新建设计失败：'+error.message);}finally{creatingProject=false;controls.forEach(button=>button.disabled=false);}}
 function scheduleCloudSave(){if(!canDesign()||cloudConflict)return;clearTimeout(cloudSaveTimer);cloudSaveTimer=setTimeout(()=>{cloudQueue=cloudQueue.catch(()=>{}).then(()=>saveCloudProject({automatic:true}));},2500);}
 async function deleteCloudProject(project){if(!confirm(`将“${project.name}”移到回收站？可在 30 天内恢复。`))return;try{await cloudRequest(`/api/cloud/projects/${encodeURIComponent(project.id)}`,{method:'DELETE'});if(project.id===cloudProjectId){cloudLink(null,null);currentHasUserEdits=false;setPendingRecovery(false);setCloudStatus('文件已移到回收站','idle');}toast('文件已移到回收站。');await refreshCloudProjects();}catch(error){toast('操作失败：'+error.message);}}
 async function restoreCloudProject(project){try{await cloudRequest(`/api/cloud/projects/${encodeURIComponent(project.id)}/restore`,{method:'POST'});toast('文件已恢复。');await refreshCloudProjects();}catch(error){toast('恢复失败：'+error.message);}}
 async function purgeCloudProject(project){if(!confirm(`永久删除“${project.name}”？此操作无法撤销。`))return;try{await cloudRequest(`/api/cloud/projects/${encodeURIComponent(project.id)}/permanent`,{method:'DELETE'});toast('文件已永久删除。');await refreshCloudProjects();}catch(error){toast('删除失败：'+error.message);}}
 async function emptyTrash(){const count=trashProjects.length;if(!count)return;if(!confirm(`永久删除回收站内的 ${count} 个文件？此操作无法撤销。`))return;const button=$('#empty-trash');button.disabled=true;try{const data=await cloudRequest('/api/cloud/projects/trash',{method:'DELETE'});toast(data.deleted?`已永久删除 ${data.deleted} 个文件。`:'回收站已经为空。');await refreshCloudProjects();}catch(error){toast('清空失败：'+error.message);}finally{button.disabled=false;}}
 function renameCloudProject(project){
  const dialog=$('#rename-file-dialog'),form=$('#rename-file-form'),input=$('#rename-file-name'),error=$('#rename-file-error'),save=$('#rename-file-save'),cancel=$('#rename-file-cancel');
  if(dialog.open)return;
  let saving=false;
  const t=message=>window.PixVerseUI?.t(message)||message;
  const showError=message=>{error.textContent=message;error.hidden=false;input.setAttribute('aria-invalid','true');input.focus();};
  const setSaving=value=>{saving=value;input.disabled=save.disabled=cancel.disabled=value;form.setAttribute('aria-busy',String(value));save.textContent=t(value?'正在保存…':'保存');};
  input.value=project.name;input.removeAttribute('aria-invalid');error.hidden=true;error.textContent='';setSaving(false);
  input.oninput=()=>{input.removeAttribute('aria-invalid');error.hidden=true;};
  cancel.onclick=()=>dialog.close();
  dialog.oncancel=event=>{if(saving)event.preventDefault();};
  dialog.onclose=()=>{form.onsubmit=null;input.oninput=null;cancel.onclick=null;dialog.oncancel=null;dialog.onclose=null;$$('.project-tile').find(card=>card.dataset.projectId===project.id)?.querySelector('.project-menu-trigger')?.focus();};
  form.onsubmit=async event=>{
   event.preventDefault();if(saving)return;
   const next=input.value.trim();
   if(!next){showError(t('请输入文件名称'));return;}
   if(next.length>80){showError(t('文件名称最多 80 个字符'));return;}
   if(next===project.name){dialog.close();return;}
   error.hidden=true;input.removeAttribute('aria-invalid');setSaving(true);
   try{
    const data=await cloudRequest(`/api/cloud/projects/${encodeURIComponent(project.id)}`),payload=data.project.payload;
    payload.name=next;
    const saved=await cloudRequest(`/api/cloud/projects/${encodeURIComponent(project.id)}`,{method:'PUT',body:JSON.stringify({project:payload,preview:data.project.previewDataUrl||project.previewDataUrl||null,baseRevision:data.project.revision})});
    if(project.id===cloudProjectId){state.name=next;cloudRevision=saved.project.revision;hydrate();persist(false,false);}
    await refreshCloudProjects();dialog.close();toast('文件已重命名。');
   }catch(cause){setSaving(false);showError(t('重命名失败：')+t(cause.message));}
   finally{setSaving(false);}
  };
  dialog.showModal();input.focus();input.select();
 }

 async function duplicateCloudProject(project){try{const data=await cloudRequest(`/api/cloud/projects/${encodeURIComponent(project.id)}`),payload=structuredClone(data.project.payload);payload.name=(project.name+' 副本').slice(0,80);await cloudRequest('/api/cloud/projects',{method:'POST',body:JSON.stringify({project:payload,preview:data.project.previewDataUrl||project.previewDataUrl||null})});toast('副本已创建。');await refreshCloudProjects();}catch(error){toast('创建副本失败：'+error.message);}}
 function accessLabel(member){if(member.isAdmin)return '管理员';if(member.accessStatus==='active')return '设计权限已开通';if(member.accessStatus==='suspended')return '设计权限已停用';if(member.accessStatus==='rejected')return '设计权限未通过';if(member.accessStatus==='none')return '未申请';return '设计权限待审核';}
 async function setMemberAccess(member,accessStatus,reason=null){
  const action=accessStatus==='active'?'批准':accessStatus==='rejected'?'不通过':accessStatus==='suspended'?'停用':'设为待审核';
  if(accessStatus!=='rejected'&&!confirm(`${action}“${member.name}”的设计权限？`))return false;
  try{await cloudRequest(`/api/admin/users/${encodeURIComponent(member.openId)}/access`,{method:'PATCH',body:JSON.stringify({accessStatus,reason})});toast(accessStatus==='rejected'?'已设为不通过，申请人可查看结果并重新申请':`已${action}${member.name}的设计权限。`);await loadAdminOverview();return true;}
  catch(error){toast('权限更新失败：'+error.message);return false;}
 }
 let reviewMember=null;
 function openDesignReview(member){reviewMember=member;$('#design-review-reason').value='';$('#design-review-member').textContent=member.name;$('#design-review').showModal();requestAnimationFrame(()=>$('#design-review-title').focus({preventScroll:true}));}
 $('#design-review-cancel').onclick=()=>$('#design-review').close();
 $('#design-review').addEventListener('submit',async event=>{
  event.preventDefault();const button=$('#design-review-confirm');if(button.disabled||!reviewMember)return;
  button.disabled=true;
  try{if(await setMemberAccess(reviewMember,'rejected',$('#design-review-reason').value.trim()||null))$('#design-review').close();}
  finally{button.disabled=false;}
 });

 function memberAction(label,member,handler,emphasized=false){
  const button=menuButton(label,handler,'admin-action'+(emphasized?' is-approve':''));
  const description=`${label}“${member.name}”的设计权限${['不通过','批准'].includes(label)?'申请':''}`;
  button.setAttribute('aria-label',description);button.title=description;return button;
 }
 function memberAvatar(profile,className='admin-member-avatar'){if(profile.avatarUrl||profile.ownerAvatarUrl){const image=document.createElement('img');image.src=profile.avatarUrl||profile.ownerAvatarUrl;image.alt='';return image;}const avatar=document.createElement('span');avatar.className=className;avatar.textContent=(profile.name||profile.ownerName||'P').slice(0,1);return avatar;}
 async function loadAdminOverview(){if(!cloudSession.user?.isAdmin)return;try{const data=await cloudRequest('/api/admin/overview');$('#admin-users').textContent=data.users;$('#admin-projects').textContent=data.projects;$('#admin-trashed').textContent=data.trashedProjects||0;$('#admin-storage').textContent=readableSize(data.storageBytes);const root=$('#admin-members');root.replaceChildren();for(const member of data.members||[]){const row=document.createElement('article');row.className='admin-member';const profile=document.createElement('div');profile.className='admin-member-profile';profile.append(memberAvatar(member));const copy=document.createElement('div');const strong=document.createElement('strong');strong.textContent=member.name;const small=document.createElement('small');small.textContent=member.isAdmin?'管理员账号':'飞书成员';copy.append(strong,small);profile.append(copy);const status=document.createElement('span');status.className='admin-access-status';status.dataset.status=member.isAdmin?'active':member.accessStatus||'pending';status.textContent=accessLabel(member);const files=document.createElement('span');files.textContent=`${member.projects} 个文件`;const storage=document.createElement('span');storage.textContent=readableSize(member.storageBytes);const active=document.createElement('span');active.textContent=projectTime(member.updatedAt).replace('编辑','登录');const actions=document.createElement('div');actions.className='admin-member-actions';if(member.isAdmin){const empty=document.createElement('span');empty.className='admin-action-none';empty.textContent='—';empty.setAttribute('aria-hidden','true');actions.append(empty);}if(!member.isAdmin){if(member.accessStatus==='pending'){actions.append(memberAction('不通过',member,()=>openDesignReview(member)));actions.append(memberAction('批准',member,()=>setMemberAccess(member,'active'),true));}if(member.accessStatus==='active')actions.append(memberAction('停用',member,()=>setMemberAccess(member,'suspended')));if(['suspended','rejected'].includes(member.accessStatus))actions.append(memberAction('开通',member,()=>setMemberAccess(member,'active')));}row.append(profile,status,files,storage,active,actions);root.append(row);}const fileRoot=$('#admin-files');fileRoot.replaceChildren();for(const file of data.files||[]){const row=document.createElement('article');row.className='admin-file';const name=document.createElement('strong');name.textContent=file.name;const owner=document.createElement('div');owner.className='admin-file-owner';owner.append(memberAvatar(file,'admin-file-avatar'));const ownerName=document.createElement('span');ownerName.className='admin-file-owner-name';ownerName.textContent=file.ownerName;owner.append(ownerName);const size=document.createElement('span');size.textContent=readableSize(file.sizeBytes);const stateNode=document.createElement('span');stateNode.className='admin-file-state';stateNode.textContent=file.deletedAt?'回收站':projectTime(file.updatedAt);row.append(name,owner,size,stateNode);fileRoot.append(row);}if(!fileRoot.children.length){const empty=document.createElement('p');empty.className='cloud-empty';empty.textContent='还没有云端文件。';fileRoot.append(empty);}}catch(error){toast('管理数据暂时无法读取：'+error.message);}}
 function syncViewUrl(view){const url=new URL(location.href);url.searchParams.delete('auth');if(view==='assets')url.searchParams.delete('view');else url.searchParams.set('view',view);if(view==='studio'&&cloudProjectId)url.searchParams.set('project',cloudProjectId);else url.searchParams.delete('project');window.history.replaceState({},'',url.pathname+url.search);}
 async function initCloud(){restoreCloudLink();const params=new URLSearchParams(location.search),requestedProject=params.get('project');let requestedProjectLoaded=false;try{const data=await cloudRequest('/api/auth/session');cloudSession={configured:Boolean(data.configured),user:data.authenticated?data.user:null};renderCloudSession();if(canDesign()){setCloudStatus(cloudProjectId?'正在确认同步状态…':'云端文件已连接','idle');await refreshCloudProjects();if(requestedProject)requestedProjectLoaded=await openCloudProject(requestedProject,{confirmOpen:false});else if(cloudProjectId||currentHasUserEdits)await saveCloudProject({automatic:true});if(cloudSession.user.isAdmin)await loadAdminOverview();}else updateSaveStatus();}catch(_error){renderCloudSession();updateSaveStatus();toast('暂时无法加载云端数据，请刷新页面重试。');}const auth=params.get('auth'),requested=params.get('view'),view=requested==='draft'?'files':requested;if(view==='new')await createNewProject();else if(view==='studio'&&requestedProject&&!requestedProjectLoaded)show('files');else if(['studio','files','admin','tools'].includes(view)&&!(view==='studio'&&requestedProjectLoaded))show(view);else if(!requestedProjectLoaded)show('assets');if(auth){if(auth==='success'&&cloudSession.user){window.BrandCharacter?.success({authenticated:true,user:cloudSession.user});}else if(auth==='pending')toast('设计权限申请已提交，等待管理员确认。');else if(auth==='suspended')toast('当前账号的设计权限已停用。');else if(auth==='cancelled')toast('已取消飞书登录。');else toast('飞书登录失败，请重试。');syncViewUrl(document.body.dataset.view);} }
 function show(view){if((view==='studio'||view==='tools'||view==='files')&&!canDesign()){openAccessGate(view);return;}if(view==='admin'&&!cloudSession.user?.isAdmin){toast('仅管理员可访问管理后台。');return;}document.body.dataset.view=view;for(const v of ['studio','assets','tools','files','admin'])$('#'+v).hidden=v!==view;$$('button[data-view],[data-action=new-project]').forEach(b=>{const active=b.dataset.view===view||view==='studio'&&b.dataset.view==='files';b.classList.toggle('active',active);b.setAttribute('aria-current',active?'page':'false');});syncViewUrl(view);if(view==='files'){renderFiles();refreshCloudProjects();}if(view==='admin')loadAdminOverview();globalThis.BrandWorkspaceHelp?.onViewChange(view);}
 function download(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
 function safeName(text){return (text.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim()||'Banner').slice(0,70);}
 function blobOf(canvas){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG 导出失败')),'image/png'));}
 function exportFrames(keys,name){return keys.map(key=>{const c=document.createElement('canvas'),result=paint(c,key);if(result.issues.length)throw Error(`${SLOT[slotOf(key)]} · ${LANG[key.split(':')[1]]}：${result.issues.join('；')}`);return {canvas:c,name:`${name}_${key.replace(':','_')}_${c.width}x${c.height}.png`};});}
 function locateExportIssue(key){select(key,true);$$('[data-lang]').find(button=>button.dataset.lang===key.split(':')[1])?.click();const canvas=canvases.get(key);canvas?.closest('article').scrollIntoView({block:'center',behavior:'auto'});canvas?.focus({preventScroll:true});}
 function checkExportKeys(keys){const canvas=document.createElement('canvas');return window.ExportPreflight.summarize(keys.map(key=>{const result=paint(canvas,key);errors.set(key,result);return {key,label:`${SLOT[slotOf(key)]} · ${LANG[key.split(':')[1]]}`,issues:result.issues,warnings:result.upscaled?['原图分辨率不足，导出可能不够清晰；建议更换更大图片。']:[]};}));}
 async function exportSelected(){
  const keys=selectedExportKeys();if(!keys.length)return toast('请至少选择一张图片。');if(exportBusy)return;
  const returnFocus=document.activeElement;let located=false;const locate=key=>{located=true;locateExportIssue(key);};
  exportBusy=true;updateExport();
  const metrics=window.BrandAnalytics?.begin(keys.map(key=>({type:slotOf(key),language:key.split(':')[1]})));
  try{
   try{await fontsReady();}catch(error){metrics?.fail();await window.ExportPreflight.review({total:keys.length,blocked:keys.length,warned:0,rows:[{key:null,label:'字体检查未通过',issues:[error.message+'。请刷新页面重试。'],warnings:[]}]},locate);return;}
   const report=checkExportKeys(keys);metrics?.checked(report);
   if(!await window.ExportPreflight.review(report,locate)){metrics?.cancel(located);return;}
   metrics?.confirm();const name=safeName(state.name),frames=exportFrames(keys,name);
   const status=report.warned?'已确认清晰度提醒，':'基础规范检查通过，';
   if(frames.length===1){download(await blobOf(frames[0].canvas),frames[0].name);metrics?.finish();toast(status+'PNG 已开始下载，不包含辅助线。');return;}
   const files=[];for(const item of frames)files.push({name:item.name,data:new Uint8Array(await (await blobOf(item.canvas)).arrayBuffer())});
   download(zip(files),`${name}_所选${files.length}张.zip`);metrics?.finish();toast(status+`已开始下载所选 ${files.length} 张原生尺寸 PNG。`);
  }catch(error){metrics?.fail();throw error;}finally{exportBusy=false;updateExport();if(!located)returnFocus?.focus({preventScroll:true});}
 }
 function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('pixverse-brand-studio-local',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
 function readDraft(){return new Promise((resolve,reject)=>{const req=db.transaction('projects').objectStore('projects').get('current');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
 function persist(record=true,syncCloud=true){if(!ready)return;settingSummaries();if(record){currentHasUserEdits=true;if(history){history.record(state,editGroup,gestureTarget?0:Date.now());historyButtons();}}const revision=++draftRevision;localSaveState='saving';updateSaveStatus();clearTimeout(timer);timer=setTimeout(()=>{const snapshot=structuredClone(state);saveQueue=saveQueue.catch(()=>{}).then(()=>new Promise((resolve,reject)=>{if(!db){reject(new Error('storage unavailable'));return;}const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);})).then(()=>{localSaveState='saved';if(record)setPendingRecovery(true);updateSaveStatus();if(syncCloud)scheduleCloudSave();}).catch(()=>{localSaveState='error';currentHasUserEdits=true;setPendingRecovery(true);if(canDesign())setCloudStatus('恢复缓存写入失败，请立即重试云端同步','error');else updateSaveStatus();});},300);}
 function validateProject(s){if(!s||s.version!==1||!(s.templateVersion===REV||LEGACY_REVS.has(s.templateVersion)))throw Error('文件版本不兼容，请使用当前版本创建的文件。');if(typeof s.name!=='string'||s.name.length>80||!/^#[0-9a-f]{6}$/i.test(s.background))throw Error('文件格式不正确。');if(s.backgroundEnabled===undefined)s.backgroundEnabled=false;if(typeof s.backgroundEnabled!=='boolean')throw Error('左侧补色开关设置不正确。');const legacyTextMode=s.textColorMode==='template'?'white':s.textColorMode,legacyTextColor=s.textColor;if(legacyTextMode!==undefined&&!['white','custom'].includes(legacyTextMode))throw Error('活动文字颜色设置不正确。');if(legacyTextMode==='custom'&&(typeof legacyTextColor!=='string'||!/^#[0-9a-f]{6}$/i.test(legacyTextColor)))throw Error('活动文字颜色色值不正确。');delete s.textColorMode;delete s.textColor;const validKeys=['web:zh','web:en','web:ja','app:zh','app:en','app:ja'];for(const [field,allowed]of [['slots',['web','app']],['languages',['zh','en','ja']],['outputs',validKeys]]){if(!Array.isArray(s[field])||new Set(s[field]).size!==s[field].length||s[field].some(x=>!allowed.includes(x)))throw Error('文件中的资源位或语言不正确。');}if(!['primary','secondary'].includes(s.variant)||!(s.selected===null||s.outputs.includes(s.selected)))throw Error('文件选择状态不正确。');for(const l of Object.keys(LANG)){const c=s.copy?.[l];if(c?.appSecondaryTitle===undefined&&typeof c?.title==='string')c.appSecondaryTitle=c.title.replace(/\r/g,'').split('\n').filter(Boolean).join(l==='en'?' ':'');if(typeof c?.title!=='string'||typeof c?.appSecondaryTitle!=='string'||typeof c?.subtitle!=='string'||c.title.length>2000||c.appSecondaryTitle.length>2000||c.subtitle.length>2000)throw Error('文件文案不正确。');}if(s.image!==null&&(typeof s.image!=='string'||s.image.length>60000000||!/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(s.image)))throw Error('文件图片格式不正确。');if(typeof s.imageName!=='string'||s.imageName.length>255||!s.adjustments||typeof s.adjustments!=='object')throw Error('文件图片参数不正确。');if(legacyTextMode==='custom'&&s.selected&&s.adjustments[s.selected]?.textColorMode===undefined)s.adjustments[s.selected]={zoom:100,x:0,y:0,fade:48,shade:'custom',...s.adjustments[s.selected],textColorMode:'custom',textColor:legacyTextColor.toUpperCase()};for(const [k,a]of Object.entries(s.adjustments)){if(!validKeys.includes(k)||!a||a.shade!==undefined&&!['template','custom'].includes(a.shade))throw Error('单张调整数据不正确。');for(const [p,min,max]of [['zoom',60,220],['x',-50,50],['y',-50,50],['fade',0,80]])if(!Number.isFinite(a[p])||a[p]<min||a[p]>max)throw Error('单张调整数值超出范围。');if(a.textColorMode!==undefined&&!['white','custom'].includes(a.textColorMode)||a.textColorMode==='custom'&&(typeof a.textColor!=='string'||!/^#[0-9a-f]{6}$/i.test(a.textColor))||a.textColor!==undefined&&(typeof a.textColor!=='string'||!/^#[0-9a-f]{6}$/i.test(a.textColor)))throw Error('单张文字颜色设置不正确。');if(a.textOpacity!==undefined&&(!Number.isFinite(a.textOpacity)||a.textOpacity<0||a.textOpacity>100))throw Error('文字不透明度超出范围。');if(a.textColor!==undefined)a.textColor=a.textColor.toUpperCase();a.shade='custom';}if(!s.webBlocks)s.webBlocks=blockDefaults();
 const legacyBlockPreset=['purple','original'].includes(s.webBlocks.preset);if(legacyBlockPreset){s.webBlocks.preset='auto';Object.defineProperty(s,'_rematchLegacyBlocks',{value:true,configurable:true});}if(!['auto','custom'].includes(s.webBlocks.preset)||!Array.isArray(s.webBlocks.layers)||s.webBlocks.layers.length!==2||s.webBlocks.layers.some(l=>!l||!Array.isArray(l.colors)||l.colors.length!==3||l.colors.some(c=>typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c))||!Number.isFinite(l.opacity)||l.opacity<10||l.opacity>100))throw Error('Web 色块参数不正确。');if(!s.webLogo)s.webLogo=logoAPI.defaults();logoAPI.validate(s.webLogo);s.templateVersion=REV;return s;}
 const validateProjectWithoutSlotMedia=validateProject;validateProject=function(s){if(s){if(s.slotOpacities!==undefined&&(!s.slotOpacities||typeof s.slotOpacities!=='object'||Array.isArray(s.slotOpacities)||Object.entries(s.slotOpacities).some(([k,v])=>!['web','app'].includes(k)||!Number.isFinite(v)||v<0||v>100)))throw Error('补边色不透明度超出范围。');if(s.slotMedia===undefined)s.slotMedia={web:null,app:null};if(!s.slotMedia||typeof s.slotMedia!=='object'||Array.isArray(s.slotMedia)||Object.keys(s.slotMedia).some(k=>!['web','app'].includes(k)))throw Error('资源位图片设置不正确。');for(const slot of ['web','app']){const media=s.slotMedia[slot]??null;if(media===null){s.slotMedia[slot]=null;continue;}if(!media||typeof media!=='object'||typeof media.name!=='string'||media.name.length>255||typeof media.image!=='string'||media.image.length>60000000||!/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(media.image)||typeof media.background!=='string'||!/^#[0-9a-f]{6}$/i.test(media.background))throw Error('资源位图片设置不正确。');media.background=media.background.toUpperCase();}if(s.slotBackgrounds===undefined)s.slotBackgrounds={web:s.background,app:s.background};if(!s.slotBackgrounds||typeof s.slotBackgrounds!=='object'||Array.isArray(s.slotBackgrounds)||Object.keys(s.slotBackgrounds).some(k=>!['web','app'].includes(k))||['web','app'].some(slot=>typeof s.slotBackgrounds[slot]!=='string'||!/^#[0-9a-f]{6}$/i.test(s.slotBackgrounds[slot])))throw Error('资源位补边色设置不正确。');for(const slot of ['web','app'])s.slotBackgrounds[slot]=s.slotBackgrounds[slot].toUpperCase();}return validateProjectWithoutSlotMedia(s);};
 const dataURL=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('读取文件失败'));r.readAsDataURL(file);});
 let slotUploadTarget=null;
 async function replaceSlotImage(file,slot){if(!file||!slot)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>40*1024*1024)return toast('请上传 40 MB 以内的 PNG、JPG 或 WebP。');const token=++loadToken;try{const url=await dataURL(file),img=await loadImage(url);if(token!==loadToken)return;if(img.naturalWidth*img.naturalHeight>50000000)throw Error('图片超过 5000 万像素，请先缩小。');const palette=imagePalette(img),fallback=backgroundFor(slot);state.slotMedia={...state.slotMedia,[slot]:{image:url,name:file.name,background:palette?.background||fallback}};slotSources={...slotSources,[slot]:img};resetSlotComposition(slot);if(slot==='web'&&palette)applyPalette(palette,'blocks');hydrate();persist();toast(`${SLOT[slot]} 已使用独立图片，并同步至中日英。构图已恢复自动适配。`);}catch(e){toast(e.message);}}
 function resetSlotImage(slot){const previous=mediaFor(slot);if(!previous)return;state.slotMedia={...state.slotMedia,[slot]:null};slotSources={...slotSources,[slot]:null};const palette=imagePalette(source);if(palette)state.slotBackgrounds[slot]=palette.background;resetSlotComposition(slot);if(slot==='web'&&state.webBlocks.preset==='auto')applyPalette(palette,'blocks');hydrate();persist();toast(`${SLOT[slot]} 已恢复使用母版图，并重新匹配补边色。`);}
 function matchSlotBackground(slot){const media=mediaFor(slot),img=sourceFor(slot);try{const palette=imagePalette(img);if(!palette)return toast('未找到可取色的非透明区域，请手动选色。');if(media)media.background=palette.background;else state.slotBackgrounds[slot]=palette.background;backgroundControls();render();persist();toast(`${SLOT[slot]} 补边色已按当前图片更新。`);}catch(e){toast('自动取色失败，请手动选色。');}}
 async function replaceImage(file){if(!file)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>40*1024*1024)return toast('请上传 40 MB 以内的 PNG、JPG 或 WebP。');const token=++loadToken;try{const url=await dataURL(file),img=await loadImage(url);if(token!==loadToken)return;if(img.naturalWidth*img.naturalHeight>50000000)throw Error('图片超过 5000 万像素，请先缩小。');const palette=imagePalette(img),webUsesIndependentImage=Boolean(state.slotMedia?.web);source=img;state.image=url;state.imageName=file.name;applyPalette(palette,webUsesIndependentImage?'background':'both');ensureLivePreview();hydrate();persist();toast(palette?(webUsesIndependentImage?'主视觉已更新并自动匹配补边色；Web 独立图片及其色块保持不变。':'主视觉已更新，Web 色块与补边色已自动匹配。'):'主视觉已更新；未找到可取色区域，已保留原配色。');}catch(e){toast(e.message);}}
 $('#blocks-match').onclick=()=>matchPalette('blocks');
 $$('[data-block-mode]').forEach(button=>button.onclick=()=>{if(button.dataset.blockMode==='auto')return matchPalette('blocks');state.webBlocks.preset='custom';blockModeControls();render();persist();});
 $('#web-logo').onchange=e=>chooseLogo(e.target.value);$('#upload-logo').onclick=()=>$('#logo-upload').click();$('#logo-upload').onchange=e=>{uploadLogo(e.target.files[0]);e.target.value='';};
 document.addEventListener('coloropacityinput',e=>{const value=e.detail?.opacity;if(!Number.isFinite(value)||value<0||value>100)return;const slot=['web','app'].find(slot=>e.target.id===slot+'-background');if(slot){state.slotOpacities={...state.slotOpacities,[slot]:value};}else if(e.target.id==='text-color-picker'&&state.selected){state.adjustments[state.selected]={...adjustment(state.selected),textOpacity:value};}else return;render();persist();});
 $('#project-name').oninput=e=>{state.name=e.target.value;persist();};$('#background-enabled').onchange=e=>{state.backgroundEnabled=e.target.checked;backgroundControls();render();persist();};for(const slot of ['web','app']){$(`#${slot}-background`).oninput=e=>{const media=mediaFor(slot);if(media)media.background=e.target.value.toUpperCase();else state.slotBackgrounds[slot]=e.target.value.toUpperCase();render();persist();};$(`#${slot}-background-match`).onclick=()=>matchSlotBackground(slot);}$('#show-guides').onchange=render;
 $('#text-color-mode').onchange=e=>{const key=state.selected;if(!key)return;const current=adjustment(key);state.adjustments[key]={...current,textColorMode:e.target.value,textColor:current.textColor||'#FFFFFF'};textColorControls();render();persist();};
 $('#text-color-picker').oninput=e=>applyTextColor(e.target.value);
 $('#text-color-hex').oninput=e=>applyTextColor(e.target.value,true);
 $('#text-color-hex').onchange=()=>{if($('#text-color-hex').getAttribute('aria-invalid')!=='true')textColorControls();};
 $$('input[name=slot],input[name=language]').forEach(i=>i.onchange=syncLiveOutputs);
 $$('[data-lang]').forEach(b=>b.onclick=()=>{editingLang=b.dataset.lang;$$('[data-lang]').forEach(t=>t.setAttribute('aria-selected',t===b?'true':'false'));$('#title-copy').value=state.copy[editingLang].title;$('#app-title-copy').value=state.copy[editingLang].appSecondaryTitle;$('#subtitle-copy').value=state.copy[editingLang].subtitle;});
 $('#title-copy').oninput=e=>{state.copy[editingLang].title=e.target.value;if(ensureLivePreview()){cards();textColorControls();}else render();persist();};$('#app-title-copy').oninput=e=>{state.copy[editingLang].appSecondaryTitle=e.target.value;if(ensureLivePreview()){cards();textColorControls();}else render();persist();};$('#subtitle-copy').oninput=e=>{state.copy[editingLang].subtitle=e.target.value;if(ensureLivePreview()){cards();textColorControls();}else render();persist();};
 $('#app-variant').onchange=e=>{state.variant=e.target.value;copyControls();render();persist();};
 $('#fade').oninput=e=>{const targets=batchTargets('fade');if(!targets.length)return;const value=Number(e.target.value);for(const key of targets)state.adjustments[key]={...adjustment(key),fade:value};render();persist();};
 $('#reset-crop').onclick=()=>{const targets=batchMode?[...batchKeys]:state.selected?[state.selected]:[];for(const key of targets)state.adjustments[key]={...adjustment(key),zoom:100,x:0,y:0};render();persist();toast(batchMode?`已恢复所选 ${targets.length} 张图片的自动适配。`:'当前图片已恢复自动适配。');};
 $('#replace-slot-image').onclick=()=>{slotUploadTarget=slotOf(state.selected);$('#slot-image-upload').click();};
 $('#slot-image-upload').onchange=e=>{const file=e.target.files[0],slot=slotUploadTarget;e.target.value='';slotUploadTarget=null;replaceSlotImage(file,slot);};
 $('#reset-slot-image').onclick=()=>resetSlotImage(slotOf(state.selected));
 $('#image-upload').onchange=e=>{replaceImage(e.target.files[0]);e.target.value='';};$$('button[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view));$$('[data-action=new-project]').forEach(b=>b.onclick=createNewProject);$('#access-gate-close').onclick=()=>$('#access-gate').close();$('#access-gate-dismiss').onclick=()=>$('#access-gate').close();$('#access-gate-refresh').onclick=refreshAccessSession;$('#access-gate').addEventListener('click',event=>{if(event.target===$('#access-gate'))$('#access-gate').close();});$('#export-one').onclick=()=>exportSelected().catch(e=>toast(e.message));
 $$('[data-file-scope]').forEach(button=>button.onclick=()=>{fileScope=button.dataset.fileScope;$$('[data-file-scope]').forEach(item=>{const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-selected',String(active));});renderFiles();if(cloudSession.user)refreshCloudProjects();});
 $('#file-search').oninput=event=>{fileQuery=event.target.value;renderFiles();};document.addEventListener('click',()=>closeProjectMenus());document.addEventListener('keydown',event=>{if(event.key==='Escape')closeProjectMenus();if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();show('files');const input=$('#file-search');input.focus();input.select();}});
 $('#sync-retry').onclick=()=>saveCloudProject();$('#empty-trash').onclick=emptyTrash;$('#admin-refresh').onclick=()=>loadAdminOverview();$('#cloud-logout').onclick=async()=>{try{await cloudRequest('/api/auth/logout',{method:'POST'});}catch(_error){}cloudSession.user=null;cloudProjects=[];trashProjects=[];cloudLink(null,null);cloudSaveState='idle';renderCloudSession();updateSaveStatus();show('assets');toast('已退出飞书登录。品牌素材仍可继续浏览和下载。');};window.addEventListener('focus',refreshFilesOnReturn);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshFilesOnReturn();});
 // ZIP store format keeps PNG bytes intact and avoids external CDN dependencies.
 const crcTable=Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
 function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
 function zip(files){const parts=[],central=[];let offset=0,total=0;const enc=new TextEncoder();for(const f of files){const name=enc.encode(f.name),data=f.data,crc=crc32(data);const local=new Uint8Array(30+name.length),v=new DataView(local.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);local.set(name,30);parts.push(local,data);const c=new Uint8Array(46+name.length),d=new DataView(c.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint16(8,0x800,true);d.setUint32(16,crc,true);d.setUint32(20,data.length,true);d.setUint32(24,data.length,true);d.setUint16(28,name.length,true);d.setUint32(42,offset,true);c.set(name,46);central.push(c);total+=c.length;offset+=local.length+data.length;}const end=new Uint8Array(22),d=new DataView(end.buffer);d.setUint32(0,0x06054b50,true);d.setUint16(8,files.length,true);d.setUint16(10,files.length,true);d.setUint32(12,total,true);d.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/zip'});}
 async function start(){try{let restored=false;try{db=await openDB();const saved=await readDraft();if(saved){state=validateProject(saved);restored=true;currentHasUserEdits=hasPendingRecovery();}}catch(e){toast('恢复缓存未能读取，已打开新的设计。');}await fontsReady();source=await loadImage(sourceURL());slotSources=await loadSlotSources(state);if(!restored||state._rematchLegacyBlocks){applyPalette(imagePalette(state._rematchLegacyBlocks?sourceFor('web'):source),state._rematchLegacyBlocks?'blocks':'both');delete state._rematchLegacyBlocks;}await prepareLogo(state.webLogo);ready=true;history=new window.ProjectHistory(state);historyButtons();hydrate();persist(false,false);await initCloud();const context=document.modelContext;if(context?.registerTool){Promise.resolve(context.registerTool({name:'read_banner_workspace',title:'读取资源位工作台',description:'读取当前生成结果、规格和文案检查，不导出或修改。',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:async()=>({name:state.name,templateVersion:REV,outputs:state.outputs.map(k=>({key:k,...errors.get(k)}))})})).catch(()=>{});}}catch(e){$('#results').textContent='载入失败：'+e.message+'。请通过本地启动器打开页面。';localSaveState='error';updateSaveStatus();toast('载入失败，请检查原图与字体文件。');}finally{document.documentElement.removeAttribute('data-route-pending');}}
 start();
})();
