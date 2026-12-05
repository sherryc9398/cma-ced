'use strict';
(async function () {
  const v = await cmaPublicEdition();
  const main = document.getElementById('main');
  const page = document.body.dataset.page;
  const q = new URLSearchParams(location.search);
  const hashes={home:'index',culture:'culture',eco:'ecology',ecology:'ecology',matrix:'matrix',catalog:'catalog',about:'about'};
  if(page==='index'&&location.hash){const [name,query]=location.hash.slice(1).split('?');if(hashes[name]&&(name!=='home'||query)){const z=new URLSearchParams(query||location.search);location.replace(hashes[name]+'.html'+(z.size?'?'+z:''));return;}}
  const short={d:'dim',l:'layer',sub:'local'}; for(const [k,name] of Object.entries(short))if(q.has(k)&&!q.has(name)){q.set(name,q.get(k));q.delete(k);}
  if(Object.hasOwn(v.areas,q.get('geo'))&&!q.has('country')){q.set('country',q.get('geo'));q.delete('geo');}
  const real = r => r.kind !== '书目索引' && r.status !== '原表横杠';
  const records = v.records, cards = records.filter(real);
  const src = new Map(v.sources.map(s=>[s.id,s])), byId = new Map(records.map(r=>[r.id,r]));
  const dims = v.framework.dimensions.map(d=>d.id==='D11'?{...d,name:'文化思想与世界观'}:d), layers = v.framework.layers;
  const topics = layers.flatMap((l,i)=>l.topics.map((name,j)=>({id:'T'+String(i*4+j+1).padStart(2,'0'),name,layer:l.id})));
  const collection = {ich:'国家级武术非遗地方子项',org:'本土与海外传习主体',survey:'调查波次与资源',course:'传习课程与考核',project:'地方支持项目',timeline:'具名历时对读',lit:'太极拳研究文献',branch:'英国太极拳分支主体档案'};
  const modes = {union:'全部关联资料',direct:'直接关联资料',related:'研究相关资料'};
  const oldModes = {materials:'union',all:'union',combined:'union',evidence:'research'};
  const attr = x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const path = (p,changes={},keep=true)=>{
    const s = keep?new URLSearchParams(q):new URLSearchParams();
    for(const [k,val] of Object.entries(changes)){if(val==null||val==='')s.delete(k);else s.set(k,val);}
    return p+'.html'+(s.size?'?'+s.toString():'');
  };
  const link = (label,url,cls='',test='')=>'<a class="'+attr(cls)+'" href="'+attr(url)+'" '+(test?'data-'+test+' ':'')+'>'+attr(label)+'</a>';
  const safeReturn=(raw)=>{if(!raw||raw.length>4400)return '';try{const u=new URL(raw,location.href);if(u.origin===location.origin&&u.pathname.startsWith(new URL('./',location.href).pathname)&&/\/(?:index|culture|ecology|matrix|catalog)\.html$/.test(u.pathname))return u.pathname.split('/').pop()+u.search+u.hash;}catch{}return '';};
  let current=page+'.html'+location.search;
  const p=k=>q.get(k)||'';
  const currentMode=Object.hasOwn(modes,p('mode'))?p('mode'):(oldModes[p('mode')]||'union');
  const dname=k=>dims.find(x=>x.id===k)?.name||k, lname=k=>layers.find(x=>x.id===k)?.name||k;
  function hasD(r,d){return !d||(r.dimensions||[]).includes(d)||(r.searchDimensions||[]).includes(d);}
  function hasL(r,l){return !l||(r.layers||[]).includes(l)||(r.searchLayers||[]).includes(l);}
  function geoKind(r){if(r.status==='原表横杠')return 'unobserved';if(r.country==='GLOBAL')return 'language';if(r.kind==='机构资料'||r.id==='r-c7f63bae16da4f77')return 'registered';if(!r.country)return 'unknown';return r.geoRole||'actual';}
  let fallback=p('local')||p('region')||p('area');
  function context(r,ignoreTopic=false){
    if(p('country')&&p('country')!==r.country)return false;
    if(fallback&&!(r.places||[]).some(x=>x.name===fallback))return false;
    if(p('geo')&&geoKind(r)!==p('geo'))return false;
    if(p('mode')==='language'&&geoKind(r)!=='language'||p('mode')==='institutions'&&geoKind(r)!=='registered'||p('mode')==='points'&&!Number.isFinite(r.value))return false;
    if(!ignoreTopic&&p('topic')&&p('topicPolicy')==='classification'&&p('layer')&&!hasL(r,p('layer')))return false;
    if(!ignoreTopic&&p('topic')&&!(r.topics||[]).includes(p('topic')))return false;
    return !p('collection')||(r.collections||[]).includes(p('collection'));
  }
  function match(r,d,l,mode){
    const a=(r.pairs||[]).some(pair=>(!d||pair[0]===d)&&(!l||pair[1]===l));
    const b=(r.relatedPairs||[]).some(x=>(!d||x.dimension===d)&&(!l||x.layer===l)&&x.country===r.country);
    return mode==='direct'?a:mode==='related'?b:a||b;
  }
  function spectrum(r,choice,d,l){
    if(choice==='dimensionRelated')return l?(r.relatedPairs||[]).some(x=>x.country===r.country&&x.dimension===d&&x.layer===l):((r.searchDimensions||[]).includes(d)||(r.relatedPairs||[]).some(x=>x.country===r.country&&x.dimension===d));
    if(choice==='content')return (!d?(r.contentDimensions||[]).length:(r.contentDimensions||[]).includes(d))&&hasL(r,l);
    if(choice==='ecobasis')return (!l?(r.ecologyEvidence||[]).length:(r.ecologyEvidence||[]).includes(l))&&hasD(r,d);
    if(choice==='anyculture')return hasD(r,d)&&hasL(r,l)&&!!(r.dimensions?.length||r.searchDimensions?.length);
    if(choice==='anylayer')return hasD(r,d)&&hasL(r,l)&&!!(r.layers?.length||r.searchLayers?.length);
    if(choice==='three')return hasD(r,d)&&hasL(r,l)&&!!((r.dimensions?.length||r.searchDimensions?.length)&&(r.layers?.length||r.searchLayers?.length)&&r.country&&geoKind(r)==='actual');
    if(choice==='layerUnion')return hasD(r,d)&&(!l||hasL(r,l)||(r.topics||[]).some(t=>topics.some(x=>x.id===t&&x.layer===l)));
    if(choice==='topic')return hasD(r,d);
    if(choice==='cell')return match(r,d,l,currentMode);
    if(choice==='background')return !(r.dimensions?.length||r.searchDimensions?.length||r.layers?.length||r.searchLayers?.length);
    if(choice==='oneAxis')return !!((d&&hasD(r,d)||l&&hasL(r,l))&&!match(r,d,l,'union'));
    return hasD(r,d)&&hasL(r,l);
  }
  function htmlOptions(list,val,all){return '<option value="">'+attr(all)+'</option>'+list.map(x=>'<option value="'+attr(x.id)+'"'+(x.id===val?' selected':'')+'>'+attr(x.name)+'</option>').join('');}
  function select(key,label,list,all,val=p(key)){return '<label>'+attr(label)+'<select name="'+key+'" data-filter="'+key+'">'+htmlOptions(list,val,all)+'</select></label>';}
  function fields(cfg={}){
    const countries=Object.entries(v.areas).filter(([k])=>k!=='GLOBAL').sort(([a],[b])=>{const priority=k=>{const i=v.framework.countries.findIndex(x=>x.id===k);return i<0?9:i;};return priority(a)-priority(b);}).map(([id,name])=>({id,name}));
    countries.push({id:'GLOBAL',name:v.areas.GLOBAL});
    const places=[...new Set(cards.filter(r=>!p('country')||r.country===p('country')).flatMap(r=>(r.places||[]).map(x=>x.name)))].sort();
    return '<section class="filterbox"><div class="row"><h2>'+attr(cfg.title||'筛选研究资料')+'</h2>'+link('清除条件',path(page,{},false),'text-link')+'</div><div class="fields">'+select('country','国家及地区',countries,'全部国家及地区')+select('dim','武术文化维度',dims,'全部文化维度')+select('layer','生态系统',layers,'全部生态层')+'</div><details'+(fallback||p('geo')?' open':'')+'><summary>高级地域筛选</summary><div class="fields">'+select('local','细分地区与适用辖区',places.map(n=>({id:n,name:n})),'全部细分地区',fallback)+select('geo','地域性质',[{id:'actual',name:'资料所述地区'},{id:'registered',name:'组织登记属地'},{id:'language',name:'跨语言平台'},{id:'unknown',name:'待核'},{id:'na',name:'不适用'},{id:'unobserved',name:'无观测值'}],'全部地域性质')+'</div></details></section>';
  }
  const clean={page:'',pg:'',record:'',side:'',margin:'',show:'',coverage:'',source:'',kind:'',q:'',from:'',pool:'',study:'',scope:'',resource:'',directory:'',category:''};
  const matrixURL=(chg={})=>path('matrix',{...clean,back:current,...chg});
  const catalogURL=(chg={})=>path('catalog',{...clean,...chg});
  const catFrom=(chg={})=>catalogURL({from:current,...chg});
  function hero(over,title,desc,entry=false){return '<div class="hero"><div><div class="eyebrow">'+attr(over)+'</div><h1>'+attr(title)+'</h1><p>'+attr(desc)+'</p>'+(entry?link('交叉检索 ›',matrixURL(),'matrix-link','matrix-entry'):'')+'</div>'+(page==='index'?'<form action="catalog.html" class="search"><input name="q" type="search" aria-label="搜索资料" placeholder="搜索拳种、机构、资料或出处"><button class="primary">检索</button></form>':'')+'</div>';}
  function returnLink(){const back=safeReturn(p('from')||p('back'));return back?'<div class="backline">'+link('‹ 返回'+(back.startsWith('matrix')?'交叉检索':back.startsWith('ecology')?'文化生态':back.startsWith('culture')?'文化元素':back.startsWith('catalog')?'检索结果':'首页'),back)+'</div>':'';}
  const num=n=>String(n);
  function stat(title,n,url){return '<a class="metric" href="'+attr(url)+'"><strong>'+attr(n.toLocaleString('zh-CN'))+'</strong><span>'+attr(title)+'</span></a>';}
  function homeChoice(key,value,label){
    const on=p(key)===value,change={[key]:on?'':value};
    if(key==='country')Object.assign(change,{geo:'',local:'',region:'',area:''});
    if(key==='layer')change.topic='';
    return '<a href="'+attr(path('index',change))+'" class="dimension '+(on?'chosen':'')+'" data-home-choice="'+attr(key)+'" data-code="'+attr(value)+'" aria-pressed="'+on+'" role="button">'+attr(label)+'</a>';
  }
  const guide = await cmaPublicEdition.read('public-survey-guide.json');
  const model = createResourceModel(v,guide,v.directoryExtension||{});
  function resourceState(changes={}) {
    return {country:p('country'),dim:p('dim'),layer:p('layer'),topic:p('topic'),topicPolicy:p('topicPolicy'),
      local:p('local')||p('region')||p('area'),geo:p('geo'),q:p('q'),collection:p('collection'),source:p('source'),
      category:p('category'),kind:p('kind'),...changes};
  }
  function sourcePath(id,changes={}) {
    return path('catalog',{pool:'index',coverage:'',scope:'',source:'',pg:'',page:'',record:'',directory:'',resource:id,from:current,...changes});
  }
  function resourceListURL(changes={}) {
    return path('catalog',{resource:'',directory:'',record:'',pool:'index',coverage:'',scope:'',pg:'',page:'',from:current,...changes});
  }
  function groupText(items){
    const by=new Map();
    for(const x of items)by.set(x.category,(by.get(x.category)||0)+1);
    return [...by].map(([k,n])=>n+'项'+k).join(' · ');
  }
  const modeStrip=()=>'<div class="modetabs rm-modes">'+Object.entries({...modes,index:'研究资源'}).map(([id,title])=>link(title,path('matrix',{mode:id,scope:'',pool:'',pg:''}),(p('mode')==='index'?'index':currentMode)===id?'chosen':'','matrix-mode="'+id+'"')).join('')+'</div>';
  function scopedURL(f){
    return {country:f.country,dim:f.dim,layer:f.layer,topic:f.topic,topicPolicy:f.topicPolicy,q:f.q,collection:f.collection,
      local:f.local,geo:f.geo,category:f.category,kind:f.kind};
  }
  function briefRecord(r,from){
    return '<article class="entry" data-member="'+attr(r.id)+'"><div><h3>'+link(r.title,path('catalog',{record:r.id,from:from||current}))+'</h3><p>'+attr(storedSummary(r))+'</p><small>'+attr([v.areas[r.country],r.period,r.group].filter(Boolean).join(' · '))+'</small></div></article>';
  }
  function showDirectory(item,entry,f,full=false){
    const url=sourcePath(item.s.id,{...scopedURL(f),directory:entry.key});
    if(entry.meta){
      const m=entry.meta;
      return '<details class="rm-measure" data-meta="'+attr(m.id)+'"'+(full?' open':'')+'><summary>'+attr(m.title)+' <small>'+attr(m.kind)+'</small></summary><p>'+attr(m.note)+'</p><ul>'+m.refs.map(r=>'<li>'+external(r.title,r.url)+'</li>').join('')+'</ul>'+(full?'':link('查看目录及出处',url,'text-link'))+'</details>';
    }
    if(entry.metric){
      const m=entry.metric;
      return '<details class="rm-measure" data-metric="'+attr(m.id)+'"'+(full?' open':'')+'><summary>'+attr(m.title)+'</summary><p>'+attr(m.definition)+'</p><p class="fine">'+attr([m.unit,m.window,m.breakdown].join(' · '))+'</p>'+external('在 Sport England 官方工具中查阅',guide.link.online.toolUrl)+(full?'':'　'+link('查看指标说明',url,'text-link'))+'</details>';
    }
    return '<details class="rm-measure" data-directory="'+attr(entry.key)+'"'+(full?' open':'')+'><summary>'+attr(entry.title)+' <small>'+entry.rows.length+' 条记录</small></summary>'+entry.rows.slice(0,full?20:2).map(r=>briefRecord(r)).join('')+(full?'':link('查看全部 '+entry.rows.length+' 条',url,'text-link'))+'</details>';
  }
  function sourceCard(item,f,inline=true){
    const ds=model.directories(item), name=item.s.name||item.s.title;
    return '<article class="rm-source" data-index-id="'+attr(item.s.id)+'"><details><summary><span><b>'+attr(name)+'</b><small>'+attr(item.category+' · '+(item.s.provider||''))+'</small></span><strong>'+(ds.length?ds.length+' 项目录':'来源信息')+'</strong></summary>'+
      '<div class="rm-body"><p>'+attr(item.s.note||'')+'</p>'+(inline?ds.slice(0,6).map(e=>showDirectory(item,e,f)).join('')+(ds.length>6?'<details><summary>展开其余 '+(ds.length-6)+' 项目录</summary>'+ds.slice(6).map(e=>showDirectory(item,e,f)).join('')+'</details>':''):'')+
      link(ds.length?'查看全部 '+ds.length+' 项目录':'查看资源详情',sourcePath(item.s.id,scopedURL(f)),'text-link','source-full')+'　'+external('原始出处',item.s.url)+'</div></details></article>';
  }
  function resourcePanel(f,items=model.results(f),maximum=5) {
    const ordered=items.slice().sort((a,b)=>Number(b.s.id===model.al)-Number(a.s.id===model.al));
    return '<section class="panel rm-panel" data-resource-count="'+items.length+'"><div class="row"><h2>相关研究资源</h2>'+link('查看全部 '+items.length+' 项',resourceListURL(scopedURL(f)),'text-link','resource-all')+'</div>'+
      (items.length?'<p class="fine">'+attr(groupText(items))+'</p>'+ordered.slice(0,maximum).map(s=>sourceCard(s,f)).join(''):'<p class="empty">当前条件下尚无可展示的研究资源。</p>')+'</section>';
  }
  function topicButton(t,n,l,selected,cls){
    const f=resourceState({layer:l,topic:t.id,topicPolicy:cls?'classification':'',q:'',category:'',kind:''});
    const resources=model.results(f);
    return '<a data-choice="'+attr(t.id)+'" href="'+attr(path('ecology',{...clean,layer:l,topic:t.id}))+'" '+(selected?'aria-current="true" class="chosen"':'')+'><b>'+attr(t.name)+'</b><small data-topic-facts="'+n+'" data-topic-resources="'+resources.length+'">'+n+'条数据与事实 · '+attr(groupText(resources)||'0项研究资源')+'</small></a>';
  }
  function allResources(){
    const f=resourceState(),data=model.results(f);
    const max=Math.max(1,Math.ceil(data.length/20)),pg=Math.min(max,Math.max(1,parseInt(p('pg'),10)||1));
    const hidden=[...q].filter(([k])=>!['pg','page','q','resource','directory','from'].includes(k)).map(([k,val])=>'<input type="hidden" name="'+attr(k)+'" value="'+attr(val)+'">').join('');
    return returnLink()+hero('Research resources','研究资源','查阅调查、文献与档案、机构及课程等资料的原始出处。')+
      (!f.dim&&!f.layer&&!f.topic&&!f.country&&!f.q?channelPanel:'')+'<section class="panel"><div class="modetabs">'+catalogTabs()+'</div>'+fields()+'<form class="search catalog-search">'+hidden+'<input type="search" name="q" value="'+attr(p('q'))+'" aria-label="检索研究资源" placeholder="资源名称、指标、事实或发布机构"><button class="primary">检索</button></form>'+
      '<div class="row"><h2>研究资源</h2><b data-total="'+data.length+'">'+data.length+' 项</b></div><p class="fine">'+attr(groupText(data))+'</p>'+data.slice((pg-1)*20,pg*20).map(x=>sourceCard(x,f)).join('')+(!data.length?'<p class="empty">当前条件下没有匹配资源。</p>':'')+pager(pg,max)+'</section>';
  }
  function pager(pg,max){
    return max>1?'<nav class="pager">'+(pg>1?link('‹ 上一页',path('catalog',{pg:pg-1}),'pill'):'')+' '+pg+' / '+max+' '+(pg<max?link('下一页 ›',path('catalog',{pg:pg+1}),'pill'):'')+'</nav>':'';
  }
  function resourcePage(){
    const f=resourceState({resource:p('resource')}),item=model.results(f)[0];
    if(!item)return returnLink()+'<section class="panel"><h1>当前条件下没有对应资源</h1>'+link('返回资源目录',resourceListURL())+'</section>';
    const all=model.directories(item), selected=p('directory'),dir=all.find(a=>a.key===selected||a.title===selected);
    if(selected&&!dir)return returnLink()+'<p class="empty">当前条件下没有这项目录。</p>';
    const al=item.s.id===model.al,s=item.s,z=guide.derivedCount.survey;
    const group=groupText([item]);const conditions=[v.areas[f.country],dname(f.dim),lname(f.layer),topics.find(t=>t.id===f.topic)?.name,f.q].filter(Boolean).join(' · ');
    let body='';
    if(dir&&!dir.metric&&!dir.meta){
      const max=Math.max(1,Math.ceil(dir.rows.length/20)),pg=Math.min(max,Math.max(1,parseInt(p('pg'),10)||1));
      body='<p data-leaf-total="'+dir.rows.length+'">'+dir.rows.length+' 条底层记录</p>'+dir.rows.slice((pg-1)*20,pg*20).map(r=>briefRecord(r)).join('')+pager(pg,max);
    }else body=dir?showDirectory(item,dir,f,true):all.map(d=>showDirectory(item,d,f)).join('');
    const header='<section class="panel rm-info"><div class="row"><h2>'+attr(item.category)+'</h2>'+external('原始出处',s.url)+'</div><p>'+attr(s.provider||'')+' · '+attr(s.note||s.terms||'')+'</p>'+
      (al?'<p>'+attr(guide.resourceDescription.scope.activityScope)+'</p><p>'+attr(guide.resourceDescription.scope.population+' · '+guide.resourceDescription.scope.waves)+'</p><p>独立调查资源 1 项 · 可公开指标目录 '+guide.derivedCount.survey.indicators+' 项 · 已公开具体统计数据 '+z.public_numeric_values+' 条。</p><p class="fine">项目在本机整理了 '+z.covered_originals+' 条查询资料，另有 '+z.other_publication_ids+' 个出版表原号。可在官方工具进一步查询。</p>':'')+
      (s.termsUrl?external('使用条件',s.termsUrl):'')+'</section>';
    const method=al?[f.dim,f.topic||Object.values(guide.topic).find(t=>t.layer===f.layer)?.id].filter(Boolean).map(k=>guide.topic[k]?.note).filter(Boolean).map(n=>'<p class="fine">'+attr(n)+'</p>').join(''):'';
    const citations=al&&!selected&&!f.dim&&!f.layer&&!f.topic?'<section class="panel rm-info"><details><summary>来源表书目与查阅说明</summary><p>以下表目共用一个官方查询工具入口。</p><ul>'+Object.values(guide.sourceTable||{}).map(t=>'<li>'+attr(t.title)+' · '+attr(t.provider)+'</li>').join('')+'</ul>'+external('打开查询工具',guide.link.online.toolUrl)+'</details></section>':'';
    return returnLink()+hero('Research directory',dir?dir.title:(s.name||s.title),conditions||s.provider||group)+header+
      '<section class="panel rm-panel"><div class="row"><h2>'+attr(dir?'目录内容':'本资源内容目录')+'</h2><b data-directory-total="'+(dir?1:all.length)+'">'+(dir?1:all.length)+' 项</b></div>'+method+(body||'<p>本资源提供发布机构、书目信息及原始出处。</p>')+'</section>'+citations;
  }


  function home(){
    const chosen=cardRows(cards,'axes',p('dim'),p('layer'));
    const geographic=cards.filter(r=>geoKind(r)==='actual');
    const points={CHN:[570,100],USA:[166,94],JPN:[636,98],DEU:[380,68],GBR:[356,62],FRA:[364,78]};
    const count=k=>geographic.filter(r=>r.country===k).length;
    const countryMatrix=k=>path('matrix',{country:k,back:current},false);
    const links=Object.entries(points).filter(([k])=>count(k));
    const map='<section class="panel"><h2>全球资源分布</h2><p class="sub">点击国家，查看该国文化生态交叉矩阵。</p><div class="mapbox"><svg viewBox="0 0 720 310" role="group" aria-label="资料地域分布"><image href="land.svg" width="720" height="310"/>'+links.map(([k,[cx,cy]])=>'<a aria-label="'+attr(v.areas[k])+'" href="'+attr(countryMatrix(k))+'"><title>'+attr(v.areas[k])+' · '+count(k)+'</title><circle cx="'+cx+'" cy="'+cy+'" r="6"/></a>').join('')+'</svg></div><p class="legend"><i></i> 标点表示资料所述地区。跨语言资料可在高级筛选中查阅。</p><div class="pills">'+links.map(([k])=>link(v.areas[k]+' · '+count(k),countryMatrix(k),'pill')).join('')+'</div></section>';
    const countryNames=Object.keys(points).map(k=>homeChoice('country',k,v.areas[k])).join('');
    const dimsMenu=dims.map(d=>homeChoice('dim',d.id,d.name)).join('');
    let rings='<div class="core">武术习练者<br>与传习实践</div>';
    for(let i=0;i<4;i++)rings='<div class="ring r'+(i+1)+'">'+homeChoice('layer',layers[i].id,layers[i].name)+rings+'</div>';
    rings='<div class="rings"><div class="time">'+homeChoice('layer','CHRONO','时间系统 · 历时变化')+'</div>'+rings+'<div class="timeline">过去<i></i>现在<i></i>未来</div></div>';
    const description=[v.areas[p('country')]||'全部国家及地区',dname(p('dim'))||'全部文化维度',lname(p('layer'))||'全部生态层',fallback].filter(Boolean).join(' × ');
    const explore='<section class="panel"><h2>文化生态探索</h2><p class="sub">连续选择国家、文化元素和生态系统，再点一次可取消该条件。</p><div class="pills home-countries">'+countryNames+'</div><div class="explore"><div class="mini-grid">'+dimsMenu+'</div>'+rings+'</div><div class="selection"><span aria-live="polite"><small data-home-summary>'+attr(description)+'</small><br><b data-home-count="'+chosen.length+'">'+chosen.length+' 条数据与事实</b> · <b data-home-resources="'+model.results(resourceState()).length+'">'+model.results(resourceState()).length+' 项研究资源</b></span>'+link('查看匹配资料 ›',catFrom({scope:'axes',coverage:'substantive'}),'primary','home-match')+'</div></section>';
    const metrics=[['数据与事实',chosen.length,'axes'],['有文化维度的资料',chosen.filter(r=>spectrum(r,'anyculture',p('dim'),p('layer'))).length,'anyculture'],['有生态分类的资料',chosen.filter(r=>spectrum(r,'anylayer',p('dim'),p('layer'))).length,'anylayer'],['三维检索资料',chosen.filter(r=>spectrum(r,'three',p('dim'),p('layer'))).length,'three']];
    return hero('Chinese Martial Arts · Cross-Cultural Ecology','全球武术文化生态总览','按地域、文化内容与生态条件查阅已公开的研究资料。',true)+'<div class="overview">'+metrics.map(([label,n,scope])=>stat(label,n,catFrom({scope,coverage:'substantive'}))).join('')+'</div><p class="count-note">点击数字可核查本版数据与事实。</p>'+fields()+'<div class="homegrid">'+map+explore+'</div><section class="featured"><div class="sectionhead"><h2>特色研究资源</h2>'+link('全部资源 ›',path('catalog',{},false))+'</div><div class="categorygrid">'+Object.entries(collection).map(([k,n])=>link(n+' · '+chosen.filter(r=>(r.collections||[]).includes(k)).length,catalogURL({collection:k,coverage:'substantive'}),'quick')).join('')+'</div></section>'+studyMetrics()+charts();
  }

  function studyMetrics(){
    const accepted=v.researchEvidence||[], rel=accepted.filter(x=>x.kind==='研究证据关系'&&studyMatches(x,p('dim'),p('layer'))),find=accepted.filter(x=>x.kind==='研究发现'&&studyMatches(x,p('dim'),p('layer')));
    const combined=new Set(rel.map(x=>[x.country,x.dimension,x.layer].join('/')));
    const u=kind=>catalogURL({pool:'studies',study:kind});return '<section class="featured"><h2>研究成果</h2><div class="overview study-stats">'+stat('有公开研究证据的组合',combined.size,u('cells'))+stat('公开研究证据关系',rel.length,u('relations'))+stat('公开研究发现',find.length,u('findings'))+'</div></section>';
  }
  function charts(){return v.charts.map(c=>{const rr=c.records.map(i=>byId.get(i)).filter(Boolean);const max=Math.max(...rr.map(r=>r.value));return '<figure class="panel chart"><figcaption><h2>'+attr(c.title)+'</h2><p>'+attr(c.note)+'</p></figcaption>'+rr.map(r=>'<a class="chart-row" href="'+attr(path('catalog',{record:r.id},false))+'"><span>'+attr(r.period)+'</span><meter min="0" max="'+max+'" value="'+Number(r.value)+'"></meter><b>'+attr(r.display)+attr(r.unit)+'</b></a>').join('')+external('原始出处',src.get(rr[0]?.source)?.url)+'<p class="fine">'+attr(src.get(rr[0]?.source)?.note||'')+'</p></figure>';}).join('');}
  function cardRows(rows, scope, dim, layer, ignoreTopic = false) {
    return rows.filter(r => context(r,ignoreTopic) && spectrum(r,scope,dim,layer));
  }
  function storedSummary(r) {
    if (r.summary) return r.summary;
    if (r.display !== undefined) return [r.period,r.group,r.display,r.unit].filter(Boolean).join(' · ');
    return [r.subject,r.period,r.locator].filter(Boolean).join(' · ');
  }
  function preview(key,title,rows,href) {
    const entries=rows.slice(0,6).map(r=>{
      const source=src.get(r.source);
      return '<article class="entry preview-entry" data-preview-id="'+attr(r.id)+'"><div><h3>'+attr(r.title)+'</h3><p>'+attr(storedSummary(r))+'</p><small>'+attr([v.areas[r.country],r.period,r.kind].filter(Boolean).join(' · '))+'</small><details><summary>出处与使用范围</summary><p>'+external(source.title||source.name,source.url)+'</p><p>'+attr(r.locator||'')+'</p><p>'+attr(r.limits||r.denominator||source.note||'')+'</p></details></div></article>';
    }).join('');
    return '<section class="panel preview-list" data-preview="'+key+'" data-count="'+rows.length+'"><div class="row"><h2>'+attr(title)+'</h2>'+link('查看全部 '+rows.length+' 项 ›',href,'text-link','all')+'</div>'+(entries||'<p class="empty">当前条件下暂无已公开的匹配资料。</p>')+'</section>';
  }
  function selectLink(name,href,selected,code){
    return '<a href="'+attr(href)+'" data-choice="'+attr(code)+'" '+(selected?'aria-current="true" ':'')+'class="'+(selected?'chosen':'')+'">'+attr(name)+'</a>';
  }
  function culture(){
    const selected=dims.find(x=>x.id===p('dim'));
    const sidebar='<aside class="panel layerNav"><h3>文化维度</h3>'+dims.map(d=>selectLink(d.id+' '+d.name,path('culture',{dim:d.id}),selected?.id===d.id,d.id)).join('')+'</aside>';
    const opts={coverage:'substantive',layer:p('layer')};
    const results=d=>{
      const search=cardRows(cards,'dimensionRelated',d.id,p('layer')),content=cardRows(cards,'content',d.id,p('layer'));
      return {search,content,searchURL:catFrom({...opts,dim:d.id,scope:'dimensionRelated'}),contentURL:catFrom({...opts,dim:d.id,scope:'content'})};
    };
    function overview(d){
      const data=results(d);
      return '<article class="panel dcard" id="'+d.id+'"><small>'+d.id+'</small><h3>'+link(d.name,path('culture',{dim:d.id}))+'</h3><p>'+attr(d.question)+'</p>'+link('相关研究资料 '+data.search.length,path('culture',{dim:d.id})+'#dimension-related')+' · '+link('文化内容资料 '+data.content.length,path('culture',{dim:d.id})+'#dimension-content')+'</article>';
    }
    let body;
    if(selected){
      const z=results(selected);
      body='<section class="ecopanel"><small>'+selected.id+'</small><h2>'+attr(selected.name)+'</h2><p>'+attr(selected.question)+'</p><div class="pills">'+link('相关研究资料 '+z.search.length,'#dimension-related','pill')+link('文化内容资料 '+z.content.length,'#dimension-content','pill')+'</div></section><div id="dimension-content">'+preview('content','本维文化内容资料',z.content,z.contentURL)+'</div><div id="dimension-related">'+preview('related','本维相关研究资料',z.search,z.searchURL)+'</div>'+resourcePanel(resourceState({dim:selected.id}));
    }else{body='<h2>十一维文化元素</h2><div class="dimcards">'+dims.map(overview).join('')+'</div>';}
    return hero('Culture elements','中国武术文化元素','按文化维度查阅研究资料、具体文化内容及出处。',true)+'<div class="ecoLayout">'+sidebar+'<div>'+fields()+body+'</div></div>';
  }

  function studyList(rs){return rs.length?rs.map(x=>'<article class="entry"><h3>'+attr(x.title)+'</h3><p>'+attr(x.summary)+'</p><p>'+attr(x.limits)+'</p><div>'+x.records.map(i=>link(byId.get(i).title,path('catalog',{record:i,from:current},false))).join(' · ')+'</div></article>').join(''):'<p class="empty">当前条件下暂无获准公开的专题研究条目。</p>';}
  function studyMatches(r,d,l){
    if(p('country')&&r.country!==p('country'))return false;
    if(r.kind==='研究专题')return r.records.some(id=>byId.has(id)&&context(byId.get(id))&&hasD(byId.get(id),d)&&hasL(byId.get(id),l));
    if(d&&r.dimension!==d||l&&r.layer!==l)return false;
    return r.records.some(id=>byId.has(id)&&context(byId.get(id)));
  }
  const channelPanel="<section class=\"panel rm-panel\"><div class=\"row\"><h2>数字传播频道</h2><a class=\"text-link\" data-channel-directory href=\"channels.html\">浏览频道名录</a></div><p>全球名录共 85 个已核验的频道，可按平台、地区、武术项目和传播主体检索。</p></section>".replace("channels.html",p("country")&&p("country")!=="GLOBAL"?"channels.html?country="+encodeURIComponent(p("country")):"channels.html");
  function ecology(){
    const selected=layers.find(x=>x.id===p('layer'))||layers[0], l=selected.id,d=p('dim');
    const sub=topics.filter(t=>t.layer===l),topic=sub.find(t=>t.id===p('topic'));
    const cls=p('topicPolicy')==='classification';
    const all=cardRows(cards,'layerUnion',d,l,true),axis=cardRows(cards,'axes',d,l,true),basis=cardRows(cards,'ecobasis',d,l,true);
    const member=(key)=>cards.filter(r=>context(r,true)&&hasD(r,d)&&(r.topics||[]).includes(key)&&(!cls||hasL(r,l)));
    const target=(scope,extra={})=>catFrom({coverage:'substantive',layer:l,topic:'',topicPolicy:'',scope,...extra});
    const side='<aside class="panel layerNav"><h3>生态系统</h3>'+layers.map(x=>selectLink(x.name,path('ecology',{...clean,layer:x.id,topic:''}),x.id===l,x.id)).join('')+'</aside>';
    const tab=(name,policy)=>selectLink(name,path('ecology',{...clean,layer:l,topic:topic?.id||'',topicPolicy:policy}),cls===!!policy,policy||'topics');
    const topicLinks=sub.map(x=>topicButton(x,member(x.id).length,l,topic?.id===x.id,cls)).join('');
    const layerPre=preview('layer',selected.name+' · '+(cls?'生态分类资料':'本层全部资料'),cls?axis:all,target(cls?'axes':'layerUnion'));
    const subjectPre=topic?preview('topic',topic.name+' · '+(cls?'生态分类核对':'专题收录'),member(topic.id),target(cls?'axes':'topic',{topic:topic.id,topicPolicy:cls?'classification':''})):'';
    const work=(v.researchEvidence||[]).filter(x=>studyMatches(x,d,l));
    return hero('Cultural ecology','中国武术文化生态系统','按生态层浏览专题、分类与研究成果。',false)+'<div class="search-entry">'+link('交叉检索 ›',matrixURL({layer:l,topic:topic?.id||''}),'matrix-link','matrix-entry')+'</div><div class="ecoLayout">'+side+'<div>'+fields()+'<section class="ecopanel"><small>Ecology</small><h2>'+attr(selected.name)+'</h2><p>'+attr(selected.description)+'</p><div class="topics">'+topicLinks+'</div><div class="pills">'+link('本层全部资料 '+all.length,'#layer-preview','pill')+link('按生态分类核对 '+axis.length,target('axes'),'pill')+link('有生态关系依据 '+basis.length,target('ecobasis'),'pill')+'</div></section><div class="modetabs">'+tab('浏览专题','')+tab('按生态分类核对','classification')+'</div>'+subjectPre+(l==='EXO'&&topic?.id==='T11'&&!d?channelPanel:'')+resourcePanel(resourceState({layer:l,topic:topic?.id||''}))+'<div id="layer-preview">'+layerPre+'</div><section class="panel studies"><h2>已有专题研究成果</h2>'+studyList(work)+'</section></div></div>';
  }

  function matrix(){
    if(p('mode')==='index')return indexMatrix();
    const chosen=cards.filter(r=>context(r)),d=p('dim'),l=p('layer');
    const cell=(x,y)=>chosen.filter(r=>match(r,x,y,currentMode));
    const other=(k)=>link(modes[k],path('matrix',{mode:k}),currentMode===k?'chosen':'');
    const row=(dim)=>'<tr class="'+(d===dim.id?'marked-row':'')+'"><th scope="row">'+attr(dim.id+'　'+dim.name)+'</th>'+layers.map(ly=>{const n=cell(dim.id,ly.id).length;return '<td class="'+(ly.id===l?'marked-col ':'')+(dim.id===d&&ly.id===l?'marked-cell':'')+'"><a data-cell="'+dim.id+'-'+ly.id+'" href="'+attr(catFrom({scope:'cell',coverage:'substantive',dim:dim.id,layer:ly.id,mode:currentMode}))+'" aria-label="'+attr(dim.name+' × '+ly.name+'，'+n+'项')+'">'+n+'</a></td>';}).join('')+'<td>'+link(num(chosen.filter(r=>hasD(r,dim.id)).length),catFrom({dim:dim.id,layer:'',scope:'axes',coverage:'substantive'}))+'</td></tr>';
    const sel=chosen.filter(r=>hasD(r,d)&&hasL(r,l)).length;
    const ev=(v.researchEvidence||[]).filter(r=>r.kind==='研究证据关系'&&studyMatches(r,d,l));
    return returnLink()+hero('Combined research search','文化生态交叉检索','按研究地域、文化维度和生态层查看同一组合的资料。')+fields()+'<section class="panel matrix-panel"><div class="row"><h2>文化生态资料矩阵</h2>'+modeStrip()+'</div><p>三维检索按各轴筛选。直接关联和研究相关各有同组合依据，全部关联按公开号去重。</p><div class="selection"><span>当前轴条件 '+sel+' 项</span>'+link('查看匹配资料',catFrom({scope:'axes',coverage:'substantive'}))+'</div><p class="scroll-hint">左右滑动表格可查看全部五层和边际。</p><div class="table-scroll" tabindex="0" aria-label="文化生态交叉矩阵"><table class="pairgrid"><thead><tr><th>文化维度</th>'+layers.map(x=>'<th scope="col">'+x.name+'</th>').join('')+'<th>文化轴资料</th></tr></thead><tbody>'+dims.map(row).join('')+'</tbody><tfoot><tr><th>生态轴资料</th>'+layers.map(y=>'<td>'+link(num(chosen.filter(r=>hasL(r,y.id)).length),catFrom({dim:'',layer:y.id,scope:'axes',coverage:'substantive'}))+'</td>').join('')+'<td>—</td></tr></tfoot></table></div><p class="fine">边际按各轴的不同资料计数。0 表示当前公开条件下无匹配。点击格值可查看资料及出处。</p><details><summary>同条件的独立研究证据 '+ev.length+' 条</summary>'+studyList(ev)+'</details>'+link('研究资源矩阵',path('matrix',{mode:'index'}),'matrix-link')+'</section>';
  }
  function external(text,url){if(!/^https?:\/\//i.test(url||''))return '';return '<a href="'+attr(url)+'" target="_blank" rel="noopener noreferrer">'+attr(text)+' ↗</a>';}
  function detail(){
    const r=byId.get(p('record'));if(!r)return returnLink()+'<div class="panel"><h1>未找到该资料</h1>'+link('资源目录',path('catalog',{},false))+'</div>';
    document.title=r.title+' · CMA-CED';const s=src.get(r.source);const fields=[['公开记录号',r.id],['对象',r.subject],['原表显示',r.display==null?'':r.display+(r.unit&&!String(r.display).includes(r.unit)?' '+r.unit:'')],['统计状态',r.status],['年份或期间',r.period],['调查或统计对象',r.population],['分组',r.group],['分母',r.denominator],['样本背景',r.populationBase],['权重',r.weighting],['原条件',r.limits],['来源定位',r.locator],['检索文化维度',[...new Set([...(r.dimensions||[]),...(r.searchDimensions||[])])].map(dname).join('、')],['生态分类',[...new Set([...(r.layers||[]),...(r.searchLayers||[])])].map(lname).join('、')],['文化内容资料',(r.contentDimensions||[]).map(dname).join('、')],['地域说明',(r.places||[]).map(x=>x.name+'（'+x.role+'）').join('、')],['生态关系依据',(r.ecologyEvidence||[]).map(lname).join('、')],['专题收录',(r.topics||[]).map(id=>topics.find(t=>t.id===id)?.name).filter(Boolean).join('、')],['分类说明',r.classificationNote]];
    const evidence=[...(r.pairEvidence||[]).map(z=>['直接关联',z]),...(r.relatedPairs||[]).map(z=>['研究相关',z])];
    return returnLink()+'<article class="panel detail"><div class="eyebrow">'+attr((v.areas[r.country]||'')+' · '+r.kind)+'</div><h1>'+attr(r.title)+'</h1><p>'+attr(r.summary||'')+'</p><dl>'+fields.filter(x=>x[1]).map(([k,y])=>'<dt>'+attr(k)+'</dt><dd>'+attr(y)+'</dd>').join('')+'</dl>'+evidence.map(([k,z])=>'<p><b>'+attr(k+' · '+dname(z.dimension)+' × '+lname(z.layer))+'</b> '+attr(z.basis)+'</p>').join('')+'<h2>原始出处</h2><p>'+external(s.title||s.name,s.url)+'</p><p>'+attr(s.provider)+' · '+attr(s.terms||'')+'</p>'+(s.attribution?'<p>'+attr(s.attribution)+'</p>':'')+external('来源使用条件',s.termsUrl)+' '+external('历史出处',s.originalUrl)+'<p>'+attr(s.note||'')+'</p>'+link('查看同一来源的全部记录 ›',path('catalog',{source:r.source},false))+'<div class="selection">'+link('‹ 返回检索结果',path('catalog',{record:''}))+'</div></article>';
  }
  function catalogTabs() {
    const active=p('pool')||(p('mode')==='series'?'series':'all');
    const labels=[['all','统一检索'],['cards','数据与事实'],['facts','事实摘要'],['index','研究资源'],['allrows','原表与书目记录'],['studies','研究专题与证据']];
    return labels.map(([key,label])=>link(label,path('catalog',{pool:key==='all'?'':key,mode:Object.hasOwn(modes,p('mode'))?p('mode'):'',source:'',record:'',pg:'',page:'',coverage:'',study:'',scope:['indexCell','indexAxis'].includes(p('scope'))?'axes':p('scope')}),active===key?'chosen':'')).join('');
  }
  function indexed(d,l){return model.results(resourceState({dim:d,layer:l}));}
  function indexMatrix() {
    const entry=(d,l,cell)=>{
      const n=indexed(d,l,cell).length,url=catFrom({pool:'index',scope:cell?'indexCell':'indexAxis',dim:d,layer:l,mode:''});
      return '<a '+(cell?'data-index-cell="'+attr(d+'-'+l)+'"':'data-index-axis="'+attr(d||l)+'"')+' href="'+attr(url)+'">'+n+'</a>';
    };
    return returnLink()+hero('Combined research search','文化生态交叉检索','研究资源按同一组合下不同的来源入口计数。')+fields()+'<section class="panel matrix-panel">'+'<div class="row"><h2>研究资源矩阵</h2>'+modeStrip()+'</div>'+'<div class="table-scroll" tabindex="0"><table class="pairgrid"><thead><tr><th>文化维度</th>'+layers.map(l=>'<th>'+attr(l.name)+'</th>').join('')+'<th>文化轴资源</th></tr></thead><tbody>'+dims.map(d=>'<tr><th>'+attr(d.id+' '+d.name)+'</th>'+layers.map(l=>'<td>'+entry(d.id,l.id,true)+'</td>').join('')+'<td>'+entry(d.id,'',false)+'</td></tr>').join('')+'</tbody><tfoot><tr><th>生态轴资源</th>'+layers.map(l=>'<td>'+entry('',l.id,false)+'</td>').join('')+'<td>—</td></tr></tfoot></table></div></section>';
  }

  function catalog(){
    if(p('record'))return detail();
    if(p('resource'))return resourcePage();
    if(p('pool')==='index')return allResources();
    const word=p('q').trim().toLocaleLowerCase();const scope=p('scope')||(p('side')?'cell':'axes'), d=p('dim'),l=p('layer');
    const cov=p('coverage');let pool=p('pool')==='studies';
    const filter=r=>{
      const s=src.get(r.source);if(!context(r)||!spectrum(r,scope,d,l))return false;
      if(p('kind')&&r.kind!==p('kind')||p('source')&&p('source')!==r.source)return false;
      if((cov==='substantive'||scope==='cell')&&!real(r)||cov==='missing'&&r.status!=='原表横杠'||cov==='reference'&&!['书目索引','机构资料'].includes(r.kind)||cov==='limit'&&r.status!=='低于显示单位'||cov==='point'&&!Number.isFinite(r.value))return false;
      return !word||[r.title,r.summary,r.subject,r.period,r.locator,r.group,v.areas[r.country],s.name,s.provider].filter(Boolean).join(' ').toLowerCase().includes(word);
    };
    const list=records.filter(r=>filter(r)&&(!['','all'].includes(p('pool'))||p('coverage')&&p('coverage')!=='substantive'||real(r))&&(p('pool')!=='cards'||real(r))&&(p('pool')!=='facts'||real(r)&&['资料说明','文化资料'].includes(r.kind)&&!!r.summary));
    const studies=(v.researchEvidence||[]).filter(r=>studyMatches(r,d,l)&&(!['cells','relations'].includes(p('study'))||r.kind==='研究证据关系')&&(p('study')!=='findings'||r.kind==='研究发现')&&(!word||[r.title,r.summary,r.limits].join(' ').toLowerCase().includes(word)));
    const groups=new Map();for(const row of list)groups.set(row.source,(groups.get(row.source)||0)+1);
    const series=p('mode')==='series'&&!pool;
    const cells=new Map();for(const row of studies){if(row.kind==='研究证据关系'){const key=[row.country,row.dimension,row.layer].join('/');cells.set(key,(cells.get(key)||0)+1);}}
    const cellStudy=pool&&p('study')==='cells';
    const cellList=Array.from(cells).map(([key,count])=>{const [country,dim,layer]=key.split('/');return '<article class="entry">'+link(v.areas[country]+' · '+dname(dim)+' × '+lname(layer)+' · '+count+' 条证据',path('catalog',{pool:'studies',study:'relations',country,dim,layer,from:current}))+'</article>';}).join('')||'<p class="empty">当前条件下尚无获准的研究证据组合。</p>';
    const n=cellStudy?cells.size:pool?studies.length:series?groups.size:list.length,max=Math.max(1,Math.ceil(n/20)),pg=Math.min(max,Math.max(1,parseInt(p('pg')||p('page'),10)||1));
    const items=list.slice((pg-1)*20,pg*20);
    const seriesView=Array.from(groups).slice((pg-1)*20,pg*20).map(([id,count])=>'<article class="entry"><div><h3>'+link(src.get(id).name,path('catalog',{source:id,mode:'',pg:'',from:current}))+'</h3><small>'+attr(src.get(id).provider)+' · '+count+' 项</small></div></article>').join('');
    const crossnav=d&&l&&['cell','oneAxis','background'].includes(scope)?'<div class="pills">'+link('格内关联资料',path('catalog',{scope:'cell',pg:''}),'pill')+link('单轴相关线索',path('catalog',{scope:'oneAxis',pg:''}),'pill')+link('未标轴的一般背景',path('catalog',{scope:'background',pg:''}),'pill')+'</div>':'';
    const search='<form class="search catalog-search" action="catalog.html">'+[...q].filter(([k])=>!['q','pg','page','record'].includes(k)).map(([k,y])=>'<input type="hidden" name="'+attr(k)+'" value="'+attr(y)+'">').join('')+'<input type="search" aria-label="关键词" name="q" placeholder="资料题名、关键词或出处" value="'+attr(p('q'))+'"><button class="primary">检索</button></form>';
    const kinds=[...new Set(records.map(r=>r.kind))].sort().map(k=>({id:k,name:k}));
    const studyTabs=catalogTabs();
    const unified=!pool&&!series&&['','all'].includes(p('pool'))&&['','axes','topic','layerUnion'].includes(p('scope'))&&['','substantive'].includes(cov);
    const f=resourceState(), rr=unified?model.results(f):[];
    const alMatch=word?rr.find(x=>x.s.id===model.al):null;
    const hits=alMatch?'<section class="rm-search-matches"><h3>匹配的调查指标</h3><div class="rm-metrics">'+alMatch.metrics.map(m=>link(m.title,sourcePath(model.al,{directory:m.id}),'pill','hit="'+m.id+'"')).join('')+'</div></section>':'';
    const metadataHits=word?rr.flatMap(i=>(i.meta||[]).map(m=>link(m.title,sourcePath(i.s.id,{directory:m.id}),'pill','directory-hit="'+m.id+'"'))):[];
    const extraHits=metadataHits.length?'<section class="rm-search-matches"><h3>匹配的指标与文献目录</h3><div class="rm-metrics">'+metadataHits.join('')+'</div></section>':'';
    const mixed=(unified?hits+extraHits+resourcePanel(f,rr,4):'')+(!pool&&!p('scope')&&!p('q')&&!p('dim')&&!p('layer')&&!p('topic')?channelPanel:'');
    return returnLink()+hero('Resource catalogue','资源目录','按原始出处追溯资料，按当前条件浏览检索结果。')+'<section class="panel"><div class="modetabs">'+studyTabs+'</div><div class="pills">'+Object.entries(collection).map(([k,name])=>link(name,path('catalog',{collection:p('collection')===k?'':k,pg:''}),'pill '+(p('collection')===k?'chosen':''))).join('')+'</div>'+fields()+search+mixed+(p('pool')==='facts'?'<p>事实摘要按有独立文字说明的数据与事实计数。</p>':'')+'<details'+(p('kind')||cov?' open':'')+'><summary>资料类型及公开状态</summary><div class="fields">'+select('kind','资料类型',kinds,'全部类型')+select('coverage','公开状态',[{id:'substantive',name:'实质资料'},{id:'missing',name:'原表缺值'},{id:'reference',name:'书目及机构索引'},{id:'point',name:'公布数值'},{id:'limit',name:'低于显示单位'}],'全部目录')+'</div></details><div class="row"><h2 id="result-heading">'+(cellStudy?'有公开研究证据的组合':pool?'研究专题与证据':series?'来源系列':scope==='cell'?attr(modes[currentMode]):scope==='oneAxis'?'单轴相关线索':scope==='background'?'未标轴的一般背景':(p('pool')==='allrows'?'原表与书目记录':'数据与事实'))+'</h2><b data-total="'+n+'">'+n+' 项</b></div>'+(scope==='cell'?'<p>'+attr(dname(d)+' × '+lname(l))+'</p>':'')+crossnav+(cellStudy?cellList:pool?studyList(studies):series?seriesView:items.map(r=>'<article class="entry" data-result="'+attr(r.id)+'"><span class="entry-mark">▤</span><div><h3>'+link(r.title,path('catalog',{record:r.id,from:current}))+'</h3><small>'+attr([v.areas[r.country],r.kind,r.period,src.get(r.source).provider].filter(Boolean).join(' · '))+'</small></div>'+link('查看 ›',path('catalog',{record:r.id,from:current}),'open-record')+'</article>').join('')||'<p class="empty">当前公开条件下没有匹配资料。</p>')+(!pool&&max>1?'<div class="pager">'+(pg>1?link('‹ 上一页',path('catalog',{pg:pg-1}),'pill'):'')+' '+pg+' / '+max+' '+(pg<max?link('下一页 ›',path('catalog',{pg:pg+1}),'pill'):'')+'</div>':'')+'</section>';
  }
  function about(){return document.getElementById('about-copy').innerHTML+'<section class="panel"><h2>本版公开范围</h2><p>'+v.version+' 收录 '+records.length+' 条目录记录，其中 '+cards.length+' 条为数据与事实。目录记录引用 '+v.sources.length+' 项来源，研究资源共 '+(v.sources.length+(v.resourceIndex||[]).length)+' 个独立入口。'+link('查看公开目录',path('catalog',{},false))+'</p></section>';}
  if(page==='ecology'&&['union','direct','related','combined','all','materials','research'].includes(p('view'))){location.replace(path('matrix',{mode:oldModes[p('view')]||p('view'),view:''}));return;}
  const render={index:home,culture,ecology,matrix,catalog,about};
  main.innerHTML=render[page]();
  function refreshHome(url,add=true){
    if(add)history.pushState({},'',url);
    current=page+'.html'+location.search;
    for(const key of Array.from(q.keys()))q.delete(key);
    for(const [k,val] of new URLSearchParams(location.search))q.append(k,val);
    fallback=p('local')||p('region')||p('area');
    const open=main.querySelector('.filterbox details')?.open;
    main.innerHTML=home();
    if(open)main.querySelector('.filterbox details').open=true;
  }
  if(page==='index'){
    main.addEventListener('click',event=>{const choice=event.target.closest('[data-home-choice]');if(choice&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&event.button===0){event.preventDefault();refreshHome(choice.href);main.querySelector('[data-home-choice="'+choice.dataset.homeChoice+'"][data-code="'+choice.dataset.code+'"]')?.focus({preventScroll:true});}});
    window.addEventListener('popstate',()=>refreshHome(location.href,false));
  }
  main.addEventListener('change',event=>{
    const key=event.target.dataset.filter;if(!key)return;
    const changes={[key]:event.target.value,page:'',pg:''};
    if(key==='country')Object.assign(changes,{local:'',region:'',area:'',geo:''});
    if(key==='local')Object.assign(changes,{region:'',area:''});
    if(key==='layer')changes.topic='';
    const target=path(page,changes);
    if(page==='index'){refreshHome(target);main.querySelector('select[name="'+key+'"]')?.focus({preventScroll:true});}else location.assign(target);
  });
  document.querySelector('[data-edition]').textContent='v'+v.version+' · '+v.date;
  document.body.dataset.ready='yes';
})().catch(error=>{const main=document.getElementById('main');main.textContent='本版公开资料载入失败，请重新载入页面。';console.error(error.message);});
