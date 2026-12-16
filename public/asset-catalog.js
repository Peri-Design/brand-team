/* Original brand assets, shared by the library and its download verification. */
(function(root){
  'use strict';
  const variants=(stem,exts=['svg','png'])=>[
    {label:'黑色字标',en:'Black wordmark',file:stem+'-black',dark:false,exts},
    {label:'白色字标',en:'White wordmark',file:stem+'-white',dark:true,exts}
  ];
  const pixverseVariants=stem=>[
    {label:'彩色黑字',en:'Color symbol · Black wordmark',file:stem+'-black',exts:['svg','png']},
    {label:'彩色浅字',en:'Color symbol · Light wordmark',file:stem+'-white',dark:true,exts:['svg','png']},
    {label:'反白',en:'Reversed',file:stem+'-reverse',dark:true,exts:['svg','png']}
  ];
  const assets=[
    {id:'pv-logo',brand:'PixVerse',type:'logo',title:'横版 Logo（优先使用）',en:'Horizontal logo (preferred)',variants:pixverseVariants('PixVerse')},
    {id:'pv-logo-vertical',brand:'PixVerse',type:'logo',title:'竖版 Logo',en:'Vertical logo',layout:'vertical',variants:[
      {label:'彩色黑字',en:'Color symbol · Black wordmark',file:'PixVerse-vertical-black',exts:['svg','png']},
      {label:'彩色浅字',en:'Color symbol · Light wordmark',file:'PixVerse-vertical-white',dark:true,exts:['svg','png']},
      {label:'反白',en:'White reversed',file:'PixVerse-vertical-reverse',dark:true,exts:['svg','png']}
    ]},
    {"id":"pv-v7-project","brand":"PixVerse","type":"project","title":"V7 项目 Logo","en":"V7 project logos","package":{"file":"project-packs/PixVerse_V7_2026-12-12.zip","name":"PixVerse_V7_项目Logo_2026-12-12.zip","updatedOn":"2026-12-12","styles":12,"count":48},"variants":[{"label":"横版 · 字标＋实底角标 · 适用浅色背景","en":"Horizontal · Wordmark + solid badge · For light backgrounds","file":"PixVerse-v7-20261211-01-light","dark":false,"exts":["svg","png"]},{"label":"横版 · 字标＋实底角标 · 适用深色背景","en":"Horizontal · Wordmark + solid badge · For dark backgrounds","file":"PixVerse-v7-20261211-01-dark","dark":true,"exts":["svg","png"]},{"label":"横版 · 字标＋渐变角标 · 适用浅色背景","en":"Horizontal · Wordmark + gradient badge · For light backgrounds","file":"PixVerse-v7-20261211-02-light","dark":false,"exts":["svg","png"]},{"label":"横版 · 字标＋渐变角标 · 适用深色背景","en":"Horizontal · Wordmark + gradient badge · For dark backgrounds","file":"PixVerse-v7-20261211-02-dark","dark":true,"exts":["svg","png"]},{"label":"横版 · 字标＋线框角标 · 适用浅色背景","en":"Horizontal · Wordmark + outline badge · For light backgrounds","file":"PixVerse-v7-20261211-03-light","dark":false,"exts":["svg","png"]},{"label":"横版 · 字标＋线框角标 · 适用深色背景","en":"Horizontal · Wordmark + outline badge · For dark backgrounds","file":"PixVerse-v7-20261211-03-dark","dark":true,"exts":["svg","png"]},{"label":"横版 · 彩色图形＋渐变角标 · 适用浅色背景","en":"Horizontal · Color symbol + gradient badge · For light backgrounds","file":"PixVerse-v7-20261211-04-light","dark":false,"exts":["svg","png"]},{"label":"横版 · 彩色图形＋渐变角标 · 适用深色背景","en":"Horizontal · Color symbol + gradient badge · For dark backgrounds","file":"PixVerse-v7-20261211-04-dark","dark":true,"exts":["svg","png"]},{"label":"横版 · 彩色图形＋线框角标 · 适用浅色背景","en":"Horizontal · Color symbol + outline badge · For light backgrounds","file":"PixVerse-v7-20261211-05-light","dark":false,"exts":["svg","png"]},{"label":"横版 · 彩色图形＋线框角标 · 适用深色背景","en":"Horizontal · Color symbol + outline badge · For dark backgrounds","file":"PixVerse-v7-20261211-05-dark","dark":true,"exts":["svg","png"]},{"label":"横版 · 线性图形＋实底角标 · 适用浅色背景","en":"Horizontal · Outline symbol + solid badge · For light backgrounds","file":"PixVerse-v7-20261211-06-light","dark":false,"exts":["svg","png"]},{"label":"横版 · 线性图形＋实底角标 · 适用深色背景","en":"Horizontal · Outline symbol + solid badge · For dark backgrounds","file":"PixVerse-v7-20261211-06-dark","dark":true,"exts":["svg","png"]},{"label":"横版 · 线性图形＋渐变角标 · 适用浅色背景","en":"Horizontal · Outline symbol + gradient badge · For light backgrounds","file":"PixVerse-v7-20261211-07-light","dark":false,"exts":["svg","png"]},{"label":"横版 · 线性图形＋渐变角标 · 适用深色背景","en":"Horizontal · Outline symbol + gradient badge · For dark backgrounds","file":"PixVerse-v7-20261211-07-dark","dark":true,"exts":["svg","png"]},{"label":"横版 · 线性图形＋线框角标 · 适用浅色背景","en":"Horizontal · Outline symbol + outline badge · For light backgrounds","file":"PixVerse-v7-20261211-08-light","dark":false,"exts":["svg","png"]},{"label":"横版 · 线性图形＋线框角标 · 适用深色背景","en":"Horizontal · Outline symbol + outline badge · For dark backgrounds","file":"PixVerse-v7-20261211-08-dark","dark":true,"exts":["svg","png"]},{"label":"竖版 · 单色 · 适用浅色背景","en":"Vertical · Monochrome · For light backgrounds","file":"PixVerse-v7-20261211-09-light","dark":false,"exts":["svg","png"]},{"label":"竖版 · 单色 · 适用深色背景","en":"Vertical · Monochrome · For dark backgrounds","file":"PixVerse-v7-20261211-09-dark","dark":true,"exts":["svg","png"]},{"label":"竖版 · 单色字标＋渐变 V7 · 适用浅色背景","en":"Vertical · Monochrome wordmark + gradient V7 · For light backgrounds","file":"PixVerse-v7-20261211-10-light","dark":false,"exts":["svg","png"]},{"label":"竖版 · 单色字标＋渐变 V7 · 适用深色背景","en":"Vertical · Monochrome wordmark + gradient V7 · For dark backgrounds","file":"PixVerse-v7-20261211-10-dark","dark":true,"exts":["svg","png"]},{"label":"竖版 · 全渐变 · 适用浅色背景","en":"Vertical · Full gradient · For light backgrounds","file":"PixVerse-v7-20261211-11-light","dark":false,"exts":["svg","png"]},{"label":"竖版 · 全渐变 · 适用深色背景","en":"Vertical · Full gradient · For dark backgrounds","file":"PixVerse-v7-20261211-11-dark","dark":true,"exts":["svg","png"]},{"label":"独立角标 · 渐变底 · 白字","en":"Standalone badge · Gradient background · White lettering","file":"PixVerse-v7-20261212-badge-gradient-white","dark":false,"exts":["svg","png"]},{"label":"独立角标 · 白底 · 渐变字","en":"Standalone badge · White background · Gradient lettering","file":"PixVerse-v7-20261212-badge-white-gradient","dark":false,"exts":["svg","png"]}]},
    {"id":"pv-originals","brand":"PixVerse","type":"logo","title":"PixVerse Originals","en":"PixVerse Originals","variants":[{"label":"标准版","en":"Standard","file":"PixVerse-originals-standard","dark":false,"exts":["svg","png"]},{"label":"白字彩色版","en":"White wordmark · Gradient ORIGINALS","file":"PixVerse-originals-white-gradient","dark":true,"exts":["svg","png"]},{"label":"全黑版","en":"All black","file":"PixVerse-originals-black","dark":false,"exts":["svg","png"]},{"label":"全白版","en":"All white","file":"PixVerse-originals-white","dark":true,"exts":["svg","png"]}]},
    {id:'pv-world',brand:'PixVerse',type:'logo',title:'PixVerse · World',en:'PixVerse · World',variants:pixverseVariants('PixVerse-world')},
    {"id":"pv-icon","brand":"PixVerse","type":"icon","title":"品牌图标","en":"Brand icon","icon":true,"variants":[{"label":"白底图标","en":"Light icon","file":"PixVerse-icon-light","exts":["svg","png"]},{"label":"深底图标","en":"Dark icon","file":"PixVerse-icon-dark","dark":true,"exts":["svg","png"]},{"label":"彩色透明底","en":"Color · Transparent background","file":"PixVerse-symbol-color","dark":false,"exts":["svg","png"]},{"label":"反黑（灰黑渐变）· 透明底","en":"Reversed black · Gray-to-black gradient · Transparent background","file":"PixVerse-symbol-reverse-black","dark":false,"exts":["svg","png"]},{"label":"反白（灰白渐变）· 透明底","en":"Reversed white · Gray-to-white gradient · Transparent background","file":"PixVerse-symbol-reverse-white","dark":true,"exts":["svg","png"]}]},
    {id:'pixlab-global',brand:'PixLab',type:'lab',title:'海外版 · PixVerse',en:'International · PixVerse',variants:[{label:'海外版',en:'International',file:'PixLab-international',dark:true,exts:['png']}]},
    {id:'aisphere-logo',brand:'爱诗科技',type:'logo',title:'企业标准 Logo',en:'Corporate logo',variants:variants('AIsphere')}
  ];
  const brands=['PixVerse','PixLab','爱诗科技'];
  const brandName=(brand,en)=>en?({'拍我 AI':'Paiwo AI','爱诗科技':'AIsphere'}[brand]||brand):brand;
  function files(item,versions=item.variants.map((_,i)=>i),formats=['svg','png']){
    return item.variants.flatMap((v,i)=>versions.includes(i)?v.exts.filter(ext=>formats.includes(ext)).map(ext=>({
      asset:v.file,format:ext,url:'/assets/'+v.file+'.'+ext,
      name:item.brand+'/'+item.title+'/'+v.label+'/'+v.file+'.'+ext
    })):[]);
  }
  function filter({brand='',type='',format='',query=''}={}){
    const q=query.trim().toLowerCase();
    return assets.filter(a=>(!brand||a.brand===brand)&&(!type||a.type===type)&&(!format||a.variants.some(v=>v.exts.includes(format)))&&
      [a.brand,brandName(a.brand,true),a.title,a.en,...a.variants.flatMap(v=>[v.label,v.en,...v.exts])].join(' ').toLowerCase().includes(q));
  }
  // Date of the latest live asset catalog update.
  const updatedOn='2026-12-16';
  const api={assets,brands,brandName,files,filter,updatedOn};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.BrandAssetCatalog=api;
})(typeof window==='undefined'?globalThis:window);
