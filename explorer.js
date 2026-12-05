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
  const dims = v.framework.dimensions, layers = v.framework.layers;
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
    if(p('country')==='GLOBAL')countries.push({id:'GLOBAL',name:v.areas.GLOBAL});
    const places=[...new Set(cards.filter(r=>!p('country')||r.country===p('country')).flatMap(r=>(r.places||[]).map(x=>x.name)))].sort();
    return '<section class="filterbox"><div class="row"><h2>'+attr(cfg.title||'筛选研究资料')+'</h2>'+link('清除条件',path(page,{},false),'text-link')+'</div><div class="fields">'+select('country','国家及地区',countries,'全部国家及地区')+select('dim','武术文化维度',dims,'全部文化维度')+select('layer','生态系统',layers,'全部生态层')+'</div><details'+(fallback||p('geo')?' open':'')+'><summary>高级地域筛选</summary><div class="fields">'+select('local','细分地区与适用辖区',places.map(n=>({id:n,name:n})),'全部细分地区',fallback)+select('geo','地域性质',[{id:'actual',name:'资料所述地区'},{id:'registered',name:'组织登记属地'},{id:'language',name:'跨语言平台'},{id:'unknown',name:'待核'},{id:'na',name:'不适用'},{id:'unobserved',name:'无观测值'}],'全部地域性质')+'</div></details></section>';
  }
  const clean={page:'',pg:'',record:'',side:'',margin:'',show:'',coverage:'',source:'',kind:'',q:'',from:'',pool:'',study:'',scope:''};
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
    const explore='<section class="panel"><h2>文化生态探索</h2><p class="sub">连续选择国家、文化元素和生态系统，再点一次可取消该条件。</p><div class="pills home-countries">'+countryNames+'</div><div class="explore"><div class="mini-grid">'+dimsMenu+'</div>'+rings+'</div><div class="selection"><span aria-live="polite"><small data-home-summary>'+attr(description)+'</small><br><b data-home-count="'+chosen.length+'">'+chosen.length+' 项匹配资料</b></span>'+link('查看匹配资料 ›',catFrom({scope:'axes',coverage:'substantive'}),'primary','home-match')+'</div></section>';
    const metrics=[['公开实质资料',chosen.length,'axes'],['有文化维度的资料',chosen.filter(r=>spectrum(r,'anyculture',p('dim'),p('layer'))).length,'anyculture'],['有生态分类的资料',chosen.filter(r=>spectrum(r,'anylayer',p('dim'),p('layer'))).length,'anylayer'],['三维检索资料',chosen.filter(r=>spectrum(r,'three',p('dim'),p('layer'))).length,'three']];
    return hero('Chinese Martial Arts · Cross-Cultural Ecology','全球武术文化生态总览','按地域、文化内容与生态条件查阅已公开的研究资料。',true)+'<div class="overview">'+metrics.map(([label,n,scope])=>stat(label,n,catFrom({scope,coverage:'substantive'}))).join('')+'</div><p class="count-note">点击数字可核查本版实质资料。</p>'+fields()+'<div class="homegrid">'+map+explore+'</div><section class="featured"><div class="sectionhead"><h2>特色研究资源</h2>'+link('全部资源 ›',path('catalog',{},false))+'</div><div class="categorygrid">'+Object.entries(collection).map(([k,n])=>link(n+' · '+chosen.filter(r=>(r.collections||[]).includes(k)).length,catalogURL({collection:k,coverage:'substantive'}),'quick')).join('')+'</div></section>'+studyMetrics()+charts();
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
      const search=cardRows(cards,'axes',d.id,p('layer')),content=cardRows(cards,'content',d.id,p('layer'));
      return {search,content,searchURL:catFrom({...opts,dim:d.id,scope:'axes'}),contentURL:catFrom({...opts,dim:d.id,scope:'content'})};
    };
    function overview(d){
      const data=results(d);
      return '<article class="panel dcard" id="'+d.id+'"><small>'+d.id+'</small><h3>'+link(d.name+(d.id==='D11'?'（独立候选）':''),path('culture',{dim:d.id}))+'</h3><p>'+attr(d.question)+'</p>'+link('相关研究资料 '+data.search.length,path('culture',{dim:d.id})+'#dimension-related')+' · '+link('文化内容资料 '+data.content.length,path('culture',{dim:d.id})+'#dimension-content')+'</article>';
    }
    let body;
    if(selected){
      const z=results(selected);
      body='<section class="ecopanel"><small>'+selected.id+'</small><h2>'+attr(selected.name)+(selected.id==='D11'?'（独立候选）':'')+'</h2><p>'+attr(selected.question)+'</p><div class="pills">'+link('相关研究资料 '+z.search.length,'#dimension-related','pill')+link('文化内容资料 '+z.content.length,'#dimension-content','pill')+'</div></section><div id="dimension-content">'+preview('content','本维文化内容资料',z.content,z.contentURL)+'</div><div id="dimension-related">'+preview('related','本维相关研究资料',z.search,z.searchURL)+'</div>';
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
  function ecology(){
    const selected=layers.find(x=>x.id===p('layer'))||layers[0], l=selected.id,d=p('dim');
    const sub=topics.filter(t=>t.layer===l),topic=sub.find(t=>t.id===p('topic'));
    const cls=p('topicPolicy')==='classification';
    const all=cardRows(cards,'layerUnion',d,l,true),axis=cardRows(cards,'axes',d,l,true),basis=cardRows(cards,'ecobasis',d,l,true);
    const member=(key)=>cards.filter(r=>context(r,true)&&hasD(r,d)&&(r.topics||[]).includes(key)&&(!cls||hasL(r,l)));
    const target=(scope,extra={})=>catFrom({coverage:'substantive',layer:l,topic:'',topicPolicy:'',scope,...extra});
    const side='<aside class="panel layerNav"><h3>生态系统</h3>'+layers.map(x=>selectLink(x.name,path('ecology',{...clean,layer:x.id,topic:''}),x.id===l,x.id)).join('')+'</aside>';
    const tab=(name,policy)=>selectLink(name,path('ecology',{...clean,layer:l,topic:topic?.id||'',topicPolicy:policy}),cls===!!policy,policy||'topics');
    const topicLinks=sub.map(x=>selectLink(x.name+' · '+member(x.id).length,path('ecology',{...clean,layer:l,topic:x.id}),topic?.id===x.id,x.id)).join('');
    const layerPre=preview('layer',selected.name+' · '+(cls?'生态分类资料':'本层全部资料'),cls?axis:all,target(cls?'axes':'layerUnion'));
    const subjectPre=topic?preview('topic',topic.name+' · '+(cls?'生态分类核对':'专题收录'),member(topic.id),target(cls?'axes':'topic',{topic:topic.id,topicPolicy:cls?'classification':''})):'';
    const work=(v.researchEvidence||[]).filter(x=>studyMatches(x,d,l));
    return hero('Cultural ecology','中国武术文化生态系统','按生态层浏览专题、分类与研究成果。',false)+'<div class="search-entry">'+link('交叉检索 ›',matrixURL({layer:l,topic:topic?.id||''}),'matrix-link','matrix-entry')+'</div><div class="ecoLayout">'+side+'<div>'+fields()+'<section class="ecopanel"><small>Ecology</small><h2>'+attr(selected.name)+'</h2><p>'+attr(selected.description)+'</p><div class="topics">'+topicLinks+'</div><div class="pills">'+link('本层全部资料 '+all.length,'#layer-preview','pill')+link('按生态分类核对 '+axis.length,target('axes'),'pill')+link('有生态关系依据 '+basis.length,target('ecobasis'),'pill')+'</div></section><div class="modetabs">'+tab('浏览专题','')+tab('按生态分类核对','classification')+'</div>'+subjectPre+'<div id="layer-preview">'+layerPre+'</div><section class="panel studies"><h2>已有专题研究成果</h2>'+studyList(work)+'</section></div></div>';
  }

  function matrix(){
    if(p('mode')==='index')return indexMatrix();
    const chosen=cards.filter(r=>context(r)),d=p('dim'),l=p('layer');
    const cell=(x,y)=>chosen.filter(r=>match(r,x,y,currentMode));
    const other=(k)=>link(modes[k],path('matrix',{mode:k}),currentMode===k?'chosen':'');
    const row=(dim)=>'<tr class="'+(d===dim.id?'marked-row':'')+'"><th scope="row">'+attr(dim.id+'　'+dim.name)+'</th>'+layers.map(ly=>{const n=cell(dim.id,ly.id).length;return '<td class="'+(ly.id===l?'marked-col ':'')+(dim.id===d&&ly.id===l?'marked-cell':'')+'"><a data-cell="'+dim.id+'-'+ly.id+'" href="'+attr(catFrom({scope:'cell',coverage:'substantive',dim:dim.id,layer:ly.id,mode:currentMode}))+'" aria-label="'+attr(dim.name+' × '+ly.name+'，'+n+'项')+'">'+n+'</a></td>';}).join('')+'<td>'+link(num(chosen.filter(r=>hasD(r,dim.id)).length),catFrom({dim:dim.id,layer:'',scope:'axes',coverage:'substantive'}))+'</td></tr>';
    const sel=chosen.filter(r=>hasD(r,d)&&hasL(r,l)).length;
    const ev=(v.researchEvidence||[]).filter(r=>r.kind==='研究证据关系'&&studyMatches(r,d,l));
    return returnLink()+hero('Combined research search','文化生态交叉检索','按研究地域、文化维度和生态层查看同一组合的资料。')+fields()+'<section class="panel matrix-panel"><div class="row"><h2>文化生态资料矩阵</h2><div class="modetabs">'+['union','direct','related'].map(other).join('')+'</div></div><p>三维检索按各轴筛选。直接关联和研究相关各有同组合依据，全部关联按公开号去重。</p><div class="selection"><span>当前轴条件 '+sel+' 项</span>'+link('查看匹配资料',catFrom({scope:'axes',coverage:'substantive'}))+'</div><p class="scroll-hint">左右滑动表格可查看全部五层和边际。</p><div class="table-scroll" tabindex="0" aria-label="文化生态交叉矩阵"><table class="pairgrid"><thead><tr><th>文化维度</th>'+layers.map(x=>'<th scope="col">'+x.name+'</th>').join('')+'<th>文化轴资料</th></tr></thead><tbody>'+dims.map(row).join('')+'</tbody><tfoot><tr><th>生态轴资料</th>'+layers.map(y=>'<td>'+link(num(chosen.filter(r=>hasL(r,y.id)).length),catFrom({dim:'',layer:y.id,scope:'axes',coverage:'substantive'}))+'</td>').join('')+'<td>—</td></tr></tfoot></table></div><p class="fine">边际按各轴的不同资料计数。0 表示当前公开条件下无匹配。点击格值可查看资料及出处。</p><details><summary>同条件的独立研究证据 '+ev.length+' 条</summary>'+studyList(ev)+'</details>'+link('资源索引覆盖矩阵',path('matrix',{mode:'index'}),'matrix-link')+'</section>';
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
    const labels=[['all','全部资料卡'],['cards','实质研究资料'],['facts','事实摘要'],['index','资源索引'],['studies','研究专题与证据']];
    return labels.map(([key,label])=>link(label,path('catalog',{pool:key==='all'?'':key,mode:Object.hasOwn(modes,p('mode'))?p('mode'):'',source:'',record:'',pg:'',page:'',coverage:'',study:'',scope:['indexCell','indexAxis'].includes(p('scope'))?'axes':p('scope')}),active===key?'chosen':'')).join('');
  }
  function indexed(d,l,cell=false) {
    const qtext=p('q').trim().toLowerCase(), ids=new Set(),cov=new Map();
    const unrestricted=!p('country')&&!fallback&&!p('geo')&&!p('topic')&&!p('collection')&&!d&&!l;
    for(const r of cards) {
      if(!context(r)||!(cell?match(r,d,l,'union'):hasD(r,d)&&hasL(r,l)))continue;
      ids.add(r.source);cov.set(r.source,(cov.get(r.source)||0)+1);
    }
    const ownAxis=s=>!cell&&!fallback&&!p('geo')&&!p('topic')&&!p('collection')&&(!p('country')||(s.countries||[]).includes(p('country')))&&(!d||(s.dimensions||[]).includes(d))&&(!l||(s.layers||[]).includes(l))&&!!(d||l||p('country'));
    const base=v.sources.filter(s=>unrestricted||ids.has(s.id)||ownAxis(s)).map(s=>({s,count:cov.get(s.id)||0}));
    const extra=(v.resourceIndex||[]).filter(s=>{
      if(fallback||p('collection')||p('topic')||p('geo'))return false;
      if(p('country')&&!(s.countries||[]).includes(p('country')))return false;
      return cell?(s.pairs||[]).some(pair=>pair[0]===d&&pair[1]===l):(!d||(s.dimensions||[]).includes(d))&&(!l||(s.layers||[]).includes(l));
    }).map(s=>({s,count:0}));
    return [...base,...extra].filter(({s})=>(!p('source')||p('source')===s.id)&&(!qtext||[s.name,s.title,s.provider,s.note,s.kind,s.year,s.url].filter(Boolean).join(' ').toLowerCase().includes(qtext)));
  }
  function indexCatalog() {
    const entries=indexed(p('dim'),p('layer'),p('scope')==='indexCell');
    const pages=Math.max(1,Math.ceil(entries.length/20)),pg=Math.min(pages,Math.max(1,parseInt(p('pg'),10)||1));
    const list=entries.slice((pg-1)*20,pg*20).map(({s,count})=>'<article class="entry" data-index-id="'+attr(s.id)+'"><div><h3>'+external(s.title||s.name,s.url)+'</h3><p>'+attr([s.provider,s.year,s.kind,...(s.countries||[]).map(c=>v.areas[c]||c),...(s.dimensions||[]).map(dname),...(s.layers||[]).map(lname)].filter(Boolean).join(' · '))+'</p><p>'+attr(s.note||s.terms||'')+'</p>'+(s.termsUrl?external('来源使用条件',s.termsUrl):'')+(count?' '+link('查看 '+count+' 张关联卡',path('catalog',{pool:'cards',source:s.id,scope:p('scope')==='indexCell'?'cell':'axes',mode:'union',coverage:'substantive',q:'',pg:'',from:current}),'text-link'):'')+'</div></article>').join('');
    const form='<form class="search catalog-search">'+[...q].filter(([k])=>!['pg','q','page'].includes(k)).map(([k,val])=>'<input type="hidden" name="'+attr(k)+'" value="'+attr(val)+'">').join('')+'<input type="search" name="q" aria-label="检索资源索引" value="'+attr(p('q'))+'" placeholder="资源、发布机构或原始网址"><button class="primary">检索索引</button></form>';
    return returnLink()+hero('Source index','资源目录','按发布机构和原始出处查阅资源入口。')+'<section class="panel"><div class="modetabs">'+catalogTabs()+'</div>'+fields()+form+'<div class="row"><h2>资源索引覆盖</h2><b data-total="'+entries.length+'">'+entries.length+' 个来源入口</b></div><p>每项来源只计一次。组合覆盖使用已有同格依据的公开卡或索引，单轴筛选使用该轴的登记。</p>'+link('查看资源索引覆盖矩阵',path('matrix',{scope:'',pool:'',mode:'index',from:'',back:current,pg:''}),'matrix-link')+list+(entries.length?'':'<p class="empty">当前条件下暂无公开来源入口。</p>')+(pages>1?'<div class="pager">'+(pg>1?link('‹ 上一页',path('catalog',{pg:pg-1}),'pill'):'')+' '+pg+' / '+pages+' '+(pg<pages?link('下一页 ›',path('catalog',{pg:pg+1}),'pill'):'')+'</div>':'')+'</section>';
  }
  function indexMatrix() {
    const entry=(d,l,cell)=>{
      const n=indexed(d,l,cell).length,url=catFrom({pool:'index',scope:cell?'indexCell':'indexAxis',dim:d,layer:l,mode:''});
      return '<a '+(cell?'data-index-cell="'+attr(d+'-'+l)+'"':'data-index-axis="'+attr(d||l)+'"')+' href="'+attr(url)+'">'+n+'</a>';
    };
    return returnLink()+hero('Source index coverage','资源索引覆盖矩阵','每格按可追溯到同一组合的不同来源入口计数。')+fields()+'<section class="panel matrix-panel">'+link('返回文化生态资料矩阵',path('matrix',{mode:'union'}),'matrix-link')+'<div class="table-scroll" tabindex="0"><table class="pairgrid"><thead><tr><th>文化维度</th>'+layers.map(l=>'<th>'+attr(l.name)+'</th>').join('')+'<th>文化轴索引</th></tr></thead><tbody>'+dims.map(d=>'<tr><th>'+attr(d.id+' '+d.name)+'</th>'+layers.map(l=>'<td>'+entry(d.id,l.id,true)+'</td>').join('')+'<td>'+entry(d.id,'',false)+'</td></tr>').join('')+'</tbody><tfoot><tr><th>生态轴索引</th>'+layers.map(l=>'<td>'+entry('',l.id,false)+'</td>').join('')+'<td>—</td></tr></tfoot></table></div></section>';
  }

  function catalog(){
    if(p('record'))return detail();
    if(p('pool')==='index')return indexCatalog();
    const word=p('q').trim().toLocaleLowerCase();const scope=p('scope')||(p('side')?'cell':'axes'), d=p('dim'),l=p('layer');
    const cov=p('coverage');let pool=p('pool')==='studies';
    const filter=r=>{
      const s=src.get(r.source);if(!context(r)||!spectrum(r,scope,d,l))return false;
      if(p('kind')&&r.kind!==p('kind')||p('source')&&p('source')!==r.source)return false;
      if((cov==='substantive'||scope==='cell')&&!real(r)||cov==='missing'&&r.status!=='原表横杠'||cov==='reference'&&!['书目索引','机构资料'].includes(r.kind)||cov==='limit'&&r.status!=='低于显示单位'||cov==='point'&&!Number.isFinite(r.value))return false;
      return !word||[r.title,r.summary,r.subject,r.period,r.locator,r.group,v.areas[r.country],s.name,s.provider].filter(Boolean).join(' ').toLowerCase().includes(word);
    };
    const list=records.filter(r=>filter(r)&&(p('pool')!=='cards'||real(r))&&(p('pool')!=='facts'||real(r)&&['资料说明','文化资料'].includes(r.kind)&&!!r.summary));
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
    return returnLink()+hero('Resource catalogue','资源目录','按原始出处追溯资料，按当前条件浏览检索结果。')+'<section class="panel"><div class="modetabs">'+studyTabs+'</div><div class="pills">'+Object.entries(collection).map(([k,name])=>link(name,path('catalog',{collection:p('collection')===k?'':k,pg:''}),'pill '+(p('collection')===k?'chosen':''))).join('')+'</div>'+fields()+search+(p('pool')==='facts'?'<p>事实摘要按有独立文字叙述的实质卡计数。</p>':'')+'<details'+(p('kind')||cov?' open':'')+'><summary>资料类型及公开状态</summary><div class="fields">'+select('kind','资料类型',kinds,'全部类型')+select('coverage','公开状态',[{id:'substantive',name:'实质资料'},{id:'missing',name:'原表缺值'},{id:'reference',name:'书目及机构索引'},{id:'point',name:'公布数值'},{id:'limit',name:'低于显示单位'}],'全部目录')+'</div></details><div class="row"><h2 id="result-heading">'+(cellStudy?'有公开研究证据的组合':pool?'研究专题与证据':series?'来源系列':scope==='cell'?attr(modes[currentMode]):scope==='oneAxis'?'单轴相关线索':scope==='background'?'未标轴的一般背景':'资源条目与可查记录')+'</h2><b data-total="'+n+'">'+n+' 项</b></div>'+(scope==='cell'?'<p>'+attr(dname(d)+' × '+lname(l))+'</p>':'')+crossnav+(cellStudy?cellList:pool?studyList(studies):series?seriesView:items.map(r=>'<article class="entry" data-result="'+attr(r.id)+'"><span class="entry-mark">▤</span><div><h3>'+link(r.title,path('catalog',{record:r.id,from:current}))+'</h3><small>'+attr([v.areas[r.country],r.kind,r.period,src.get(r.source).provider].filter(Boolean).join(' · '))+'</small></div>'+link('查看 ›',path('catalog',{record:r.id,from:current}),'open-record')+'</article>').join('')||'<p class="empty">当前公开条件下没有匹配资料。</p>')+(!pool&&max>1?'<div class="pager">'+(pg>1?link('‹ 上一页',path('catalog',{pg:pg-1}),'pill'):'')+' '+pg+' / '+max+' '+(pg<max?link('下一页 ›',path('catalog',{pg:pg+1}),'pill'):'')+'</div>':'')+'</section>';
  }
  function about(){return document.getElementById('about-copy').innerHTML+'<section class="panel"><h2>本版公开范围</h2><p>'+v.version+' 收录 '+records.length+' 张目录卡，其中 '+cards.length+' 张为实质资料，实质资料及目录卡引用 '+v.sources.length+' 项来源，资源索引共 '+(v.sources.length+(v.resourceIndex||[]).length)+' 个独立入口。'+link('查看公开目录',path('catalog',{},false))+'</p></section>';}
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
  document.querySelector('[data-edition]').textContent=(document.body.dataset.preview?'本地待裁候选 · 公开数据 v':'v')+v.version+' · '+v.date;
  document.body.dataset.ready='yes';
})().catch(error=>{const main=document.getElementById('main');main.textContent='本版公开资料载入失败，请重新载入页面。';console.error(error.message);});
