'use strict';

(() => {
  const page = document.body.dataset.page;
  let params = new URLSearchParams(location.search);
  let reviewedData;
  const fromPages = ['index', 'culture', 'ecology'];
  const names = {index:'首页', culture:'文化元素', ecology:'文化生态'};
  const routes = {home:'index', culture:'culture', eco:'ecology', matrix:'matrix', catalog:'catalog', about:'about'};
  const pageSize = 12;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const unique = rows => [...new Map(rows.map(r => [r.id,r])).values()];
  const substantial = r => r.kind !== '书目索引' && r.status !== '原表横杠';
  function href(dest, filters = {}, hash = '') {
    const q = new URLSearchParams();
    for (const [key,value] of Object.entries(filters)) if (value !== undefined && value !== null && value !== '') q.set(key,value);
    return dest+'.html'+(q.size?'?'+q.toString():'')+(hash?'#'+hash:'');
  }
  function link(label, url, cls = '', extra = '') {
    return '<a class="'+cls+'" href="'+esc(url)+'" '+extra+'>'+esc(label)+'</a>';
  }
  function safeBack() {
    const raw=params.get('back') || '';
    const fallback='index.html';
    if (!raw || raw.length>1200 || !/^(?:index|culture|ecology)\.html(?:\?|$)/.test(raw)) return fallback;
    const url=new URL(raw,location.href);
    if(url.origin!==location.origin || !fromPages.some(key=>url.pathname===new URL(key+'.html',location.href).pathname)) return fallback;
    return raw;
  }
  if (page==='index' && location.hash) {
    const [name, search=''] = location.hash.slice(1).split('?');
    if (Object.hasOwn(routes,name) && (name!=='home' || search)) {
      const imported=Object.fromEntries([...new URLSearchParams(search)].filter(([k])=>['country','dim','layer','q','kind','source','coverage','record'].includes(k)));
      location.replace(href(routes[name],imported));return;
    }
  }
  if (![...fromPages,'matrix'].includes(page)) return;
  const root=document.getElementById('explorer-view');
  function matrixNavigation(raw, push) {
    const next=new URL(raw,location.href);
    if(page!=='matrix' || !reviewedData || next.origin!==location.origin || next.pathname!==location.pathname) return false;
    if(push && next.href!==location.href)history.pushState(null,'',next);
    params=new URLSearchParams(location.search);
    render(reviewedData);
    if(!next.hash)window.scrollTo(0,0);
    return true;
  }
  document.addEventListener('click',event=>{
    if(event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const a=event.target.closest('a[href^="matrix.html"]');
    if(a && !a.target && matrixNavigation(a.href,true))event.preventDefault();
  });
  window.addEventListener('popstate',()=>matrixNavigation(location.href,false));
  function render(d) {
    const dims=d.framework.dimensions, layers=d.framework.layers;
    const dimMap=new Map(dims.map(x=>[x.id,x])), layerMap=new Map(layers.map(x=>[x.id,x]));
    const sourceMap=new Map(d.sources.map(x=>[x.id,x]));
    const options=[...new Set([...d.framework.countries.map(x=>x.id),...Object.keys(d.areas)])];
    const country=params.get('country') || '', dim=params.get('dim') || '', layer=params.get('layer') || '';
    if ((country && !Object.hasOwn(d.areas,country)) || (dim && !dimMap.has(dim)) || (layer && !layerMap.has(layer))) {
      const target=root||document.getElementById('home-axes');
      target.innerHTML='<p class="panel" role="status">此链接含本版未登记的筛选条件。'+link('清除条件',href(page),'linkbutton')+'</p>';
      document.body.dataset.explorerReady='true';
      return;
    }
    const modes={materials:'实质资料',points:'有公布点值的统计格',institutions:'机构登记',language:'跨国语言版'};
    const mode=Object.hasOwn(modes,params.get('mode'))?params.get('mode'):'materials';
    const base={country,dim,layer,mode:mode==='materials'?'':mode};
    const origin=href(page,base);
    const back=page==='matrix'?safeBack():origin;
    const murl=(changes={},hash='')=>href('matrix',{...base,back,...changes},hash);
    const current=(changes={},hash='')=>href(page,{...base,...changes},hash);
    const all=unique(d.records.filter(substantial));
    const scoped=all.filter(r=>(!country||r.country===country) && accepts(r,mode));
    function accepts(r, m) {
      if(m==='points')return Number.isFinite(r.value);
      if(m==='institutions')return r.kind==='机构资料';
      if(m==='language')return r.country==='GLOBAL';
      return true;
    }
    function pairHit(r,di,la) {
      return (r.pairs||[]).some(([a,b])=>(!di||a===di)&&(!la||b===la));
    }
    function partialHit(r,di,la) {
      return ((!di&&!la)&&(r.dimensions.length||r.layers.length))||(!!di&&r.dimensions.includes(di))||(!!la&&r.layers.includes(la));
    }
    function split(rows,di,la) {
      const direct=[], related=[], background=[];
      for(const row of rows) {
        if(pairHit(row,di,la)) direct.push(row);
        else if(partialHit(row,di,la)) related.push(row);
        else if(!row.dimensions.length && !row.layers.length) background.push(row);
      }
      return {direct,related,background};
    }
    function labels(r) {
      if ((r.pairs||[]).length) return 'direct';
      if(r.dimensions.length && r.layers.length) return 'unpaired';
      if(r.dimensions.length) return 'dimension';
      if(r.layers.length) return 'layer';
      return 'none';
    }
    function select(key,title,items,selected,allLabel) {
      return '<label class="axis-label">'+esc(title)+'<select data-axis="'+key+'" name="'+key+'"><option value="">'+esc(allLabel)+'</option>'+
        items.map(([k,v])=>'<option value="'+esc(k)+'"'+(k===selected?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
    }
    function axes(includeLayer=true) {
      const reset=page==='matrix'?href('matrix',{back}):href(page);
      return '<section class="axis-box" aria-label="资料筛选"><div class="axis-top"><h2>筛选研究资料</h2>'+link('清除条件',reset,'linkbutton')+'</div><div class="axis-fields primary-axes">'+
        select('country','国家及地区',options.map(k=>[k,d.areas[k]]),country,'全部国家及地区')+
        select('dim','武术文化维度',dims.map(x=>[x.id,x.id+' '+x.name]),dim,'全部文化维度')+
        (includeLayer?select('layer','生态系统',layers.map(x=>[x.id,x.name]),layer,'全部生态系统'):'')+'</div>'+
        '<details class="advanced-geo"><summary>高级地域筛选</summary><p class="small">本版获准的地域字段为国家或跨国语言版。原调查的总体和适用范围可在资料详情核对。</p></details></section>';
    }
    function jump(target) {
      const entry=document.querySelector('[data-matrix-entry]');
      if(entry)entry.href=murl(target);
    }
    function reasons(r,di,la) {
      const match=[];
      if(di && r.dimensions.includes(di))match.push(dimMap.get(di)?.name+'的文化维度标注');
      if(la && r.layers.includes(la))match.push(layerMap.get(la)?.name+'的生态层标注');
      return match.length?'依据为本条已公开的'+match.join('和')+'。所选组合尚无获准的直接配对。':
        '本条属于所选范围的公开资料。其分类和统计口径可在原出处核对。';
    }
    function cards(list,role,state) {
      const isA=role==='A',key={A:'apg',B:'bpg',C:'cpg'}[role],size=pageSize;
      const last=Math.max(1,Math.ceil(list.length/size));
      const n=Math.min(last,Math.max(1,parseInt(params.get(key),10)||1));
      const keep={...state,apg:params.get('apg')||'',bpg:params.get('bpg')||'',cpg:params.get('cpg')||''};
      const title={A:'A. 直接匹配资料',B:'B. 单轴及部分相关资料',C:'C. 一般背景资料'}[role];
      const intro={A:'同一项公开依据同时支持文化内容和生态关系。分类供检索，所依据的命题与页段列于下方。',B:'记录具有所选文化或生态轴标注，可按页段核对。',C:'这些记录在当前地域范围内，尚无公开的文化或生态轴标注。'}[role];
      const html=list.slice((n-1)*size,n*size).map(r=>{
        const s=sourceMap.get(r.source), backTo=murl(keep,'result-'+role);
        const detail=href('catalog',{record:r.id,from:backTo});
        return '<article class="cross-entry"><a class="ref-card" href="'+esc(detail)+'"><span class="record-icon">'+esc(({统计记录:'数',机构资料:'组',资料说明:'文'})[r.kind]||'录')+'</span><span><strong>'+esc(r.title)+'</strong><small>'+esc([d.areas[r.country],r.kind,r.period,s.name].filter(Boolean).join(' · '))+'</small></span></a><div class="result-context">'+
          (isA?(r.pairEvidence||[]).filter(e=>(!dim||e.dimension===dim)&&(!layer||e.layer===layer)).map(e=>'<p>'+esc(e.basis)+'</p>').join('')+'<small>'+esc(r.classificationNote)+'</small>':role==='B'?'<p>'+esc(reasons(r,dim,layer))+'</p>':'')+link('核对出处 ›',detail,'linkbutton')+' · '+esc(r.locator)+' · '+link('原始出处 ↗',s.url,'linkbutton','target="_blank" rel="noopener noreferrer"')+'</div></article>';
      }).join('');
      const pager=last>1?'<nav class="cross-pager" aria-label="'+esc(title)+'分页">'+(n>1?link('上一页',murl({...keep,[key]:n-1},'result-'+role),'menu-button'):'')+'<span>第 '+n+' / '+last+' 页</span>'+(n<last?link('下一页',murl({...keep,[key]:n+1},'result-'+role),'menu-button'):'')+'</nav>':'';
      return '<section class="panel ab-result" id="result-'+role+'" data-role="'+role+'" data-count="'+list.length+'"><div class="listhead"><h2>'+title+'</h2><b>'+list.length+' 项</b></div><p class="sub">'+intro+'</p>'+
        (html||'<p class="empty">'+(isA?'这个范围尚无可核对的直接关联。下方列出具有部分依据的相关资料。':'当前分组暂无资料。')+'</p>')+pager+'</section>';
    }
    function gridValue(val, changes, text, kind, chosen=false) {
      return link(val,murl(changes,'cross-results'),'grid-value '+(val?'occupied':'zero')+(chosen?' chosen':''),
        'data-grid="'+kind+'"'+(kind==='cell'?' data-pair="'+changes.dim+'|'+changes.layer+'"':'')+' aria-label="'+esc(text+'，'+val+' 项，查看资料')+'"'+(chosen?' aria-current="true"':''));
    }
    function matrix() {
      const research = (d.researchEvidence || []).filter(item =>
        (!country || item.country === country) && (!dim || item.dimension === dim) && (!layer || item.layer === layer));
      const researchCount = new Set(research.map(item => item.id)).size;
      const originLink=document.getElementById('origin-return');
      originLink.href=back;originLink.textContent='‹ 返回'+(names[back.split('.')[0]]||'首页');
      const active=document.querySelector('.nav a[href="'+back.split('?')[0]+'"]');
      if(active)active.setAttribute('aria-current','location');
      const tableRows=dims.map(di=>'<tr><th scope="row"><span>'+di.id+'</span> '+esc(di.name)+'</th>'+
        layers.map(la=>'<td>'+gridValue(scoped.filter(r=>pairHit(r,di.id,la.id)).length,{dim:di.id,layer:la.id},di.name+' × '+la.name,'cell',dim===di.id&&layer===la.id)+'</td>').join('')+
        '<td class="marginal">'+gridValue(scoped.filter(r=>r.dimensions.includes(di.id)).length,{dim:di.id,layer:'',margin:'dim'},di.name+'资料总数','row')+'</td></tr>').join('');
      const foot=layers.map(la=>'<td>'+gridValue(scoped.filter(r=>r.layers.includes(la.id)).length,{dim:'',layer:la.id,margin:'layer'},la.name+'资料总数','column')+'</td>').join('');
      const table='<div class="matrix-scroll" tabindex="0" role="region" aria-label="文化生态资料覆盖，可水平滚动"><table class="coverage-table"><caption>文化维度与生态系统的直接关联</caption><thead><tr><th scope="col">文化元素</th>'+layers.map(la=>'<th scope="col">'+esc(la.name)+'</th>').join('')+'<th scope="col">本文化维度资料总数</th></tr></thead><tbody>'+tableRows+'</tbody><tfoot><tr><th scope="row">本生态系统资料总数</th>'+foot+'<td>—</td></tr></tfoot></table></div>';
      const groups={direct:'已建立直接关联',dimension:'仅有文化维度标注',layer:'仅有生态层标注',none:'尚无公开轴标注'};
      if(scoped.some(r=>labels(r)==='unpaired'))groups.unpaired='已有两轴但尚无配对';
      const side=Object.hasOwn(groups,params.get('side'))?params.get('side'):'';
      const counts=Object.entries(groups).map(([k,title])=>{
        const n=scoped.filter(r=>labels(r)===k).length;
        return '<a class="side-count'+(side===k?' active':'')+'" data-side="'+k+'" href="'+esc(murl({side:k,dim:'',layer:''},'cross-results'))+'"><span>'+esc(title)+'</span><b>'+n+'</b></a>';
      }).join('');
      const cleared=murl({dim:'',layer:''},'coverage');
      let outcomes='';
      const state={side,margin:params.get('margin')||'',show:params.get('show')||''};
      if(country||dim||layer||side||state.show==='all'){
        const pool=side?scoped.filter(r=>labels(r)===side):scoped;
        const {direct,related,background}=split(pool,dim,layer);
        const title=[d.areas[country],dimMap.get(dim)?.name,layerMap.get(layer)?.name,groups[side]].filter(Boolean).join(' · ')||'本范围资料';
        outcomes='<div id="cross-results" tabindex="-1"><div class="cross-heading"><h2>'+esc(title)+'</h2>'+link('返回覆盖表',cleared,'linkbutton')+'</div><div class="ab-jumps">'+link('直接匹配 '+direct.length,'#result-A')+link('相关资料 '+related.length,'#result-B')+link('一般背景 '+background.length,'#result-C')+'</div>'+cards(direct,'A',state)+cards(related,'B',state)+cards(background,'C',state)+'</div>';
      }
      root.innerHTML=axes()+'<section class="panel matrix-panel" id="coverage"><div class="sectionhead"><h2>'+esc(d.areas[country]||'全部国家及地区')+'资料覆盖</h2>'+link(scoped.length+' 项实质研究资料 ›',murl({dim:'',layer:'',show:'all'},'cross-results'),'linkbutton')+'</div><p class="sub">格内计同一项公开依据支持的直接配对。行末、列底分别计有该轴标注的实质资料。点击格面可核对直接匹配、相关资料及原始出处。</p>'+table+'<div class="side-counts">'+counts+'</div><p class="matrix-note">0 表示本版在该组合下暂无可公开的直接依据。相关资料单列，原表缺失标记和书目索引可在资源目录查阅。</p><p class="matrix-note" data-research-count="'+researchCount+'">当前筛选范围内，已获准公开的研究证据关系为 '+researchCount+' 条。研究证据与资料分类分别计数。</p></section>'+outcomes;
    }
    function culture() {
      jump({});
      const chosen=dimMap.get(dim);
      if(!chosen) {
        const tiles=dims.map(di=>{
          const n=scoped.filter(r=>r.dimensions.includes(di.id)&&(!layer||pairHit(r,di.id,layer))).length;
          return '<a class="dimcard" href="'+esc(current({dim:di.id}))+'"><span class="num">'+di.id+'</span><b>'+esc(di.name)+'</b><small>'+esc(di.question)+'</small><span class="arr">'+n+' 条标注资料 ›</span></a>';
        }).join('');
        root.innerHTML=axes()+'<div class="cross-heading"><h2>十一维文化元素</h2></div><div class="dimgrid">'+tiles+'</div><section class="panel"><h2>有文化标注的具体资料</h2><p class="sub">数量取自本版逐条获准的文化标注。可进入交叉检索，按生态层查找具有部分依据的资料。</p>'+link('打开交叉检索',murl({}),'matrix-link')+'</section>';
      } else {
        const sidebar=link('全部文化元素',current({dim:''}),'axis-link')+dims.map(di=>link(di.id+' '+di.name,current({dim:di.id}),'axis-link'+(di.id===dim?' active':''))).join('');
        root.innerHTML='<div class="side-layout"><aside class="panel side"><h2>文化维度</h2>'+sidebar+'</aside><div>'+axes()+'<section class="layer-head"><span class="eyebrow">'+chosen.id+'</span><h2>'+esc(chosen.name)+'</h2><p>'+esc(chosen.question)+'</p></section><section class="panel"><h2>本维资料</h2><p class="sub">查看本维的公开直接依据和同层相关资料。</p>'+link('交叉检索',murl({show:'all'}),'matrix-link')+'</section></div></div>';
      }
    }
    function ecology() {
      const la=layerMap.get(layer)||layers[0];jump({layer:la.id});
      const side=layers.map(l=>link(l.name,current({layer:l.id}),'axis-link'+(l.id===la.id?' active':''))).join('');
      const topics=la.topics.map(t=>link(t+'　›',href('catalog',{country,layer:la.id,q:t}),'topic')).join('');
      const n=scoped.filter(r=>r.layers.includes(la.id)&&(!dim||pairHit(r,dim,la.id))).length;
      const filt=link('按生态分类核对',murl({layer:la.id,show:'all'},'cross-results'),'pill');
      root.innerHTML='<div class="side-layout"><aside class="panel side"><h2>生态系统</h2>'+side+'</aside><div>'+axes(false)+'<section class="layer-head"><span class="eyebrow">'+la.id+'</span><h2>'+esc(la.name)+'</h2><p>'+esc(la.description)+'</p><div class="topicgrid">'+topics+'</div>'+link('本层全部资料',href('catalog',{country,layer:la.id,coverage:'substantive'}),'linkbutton')+'</section><div class="browse-choices"><span class="pill active">浏览专题</span>'+filt+'</div><p class="matrix-note">专题入口按公开文字检索。生态层标注可逐条核对。</p><section class="panel"><div class="listhead"><h2>'+esc(la.name)+' · 分类匹配</h2><b>'+n+' 项</b></div>'+link('查看资料及原始出处',murl({layer:la.id,show:'all'},'cross-results'),'matrix-link')+'</section></div></div>';
    }
    function home() {
      document.getElementById('home-axes').innerHTML=axes();jump({});
      const entries=all.filter(r=>accepts(r,mode));
      const visible=entries.filter(r=>(!dim||r.dimensions.includes(dim))&&(!layer||r.layers.includes(layer))&&(!dim||!layer||pairHit(r,dim,layer)));
      const counts=new Map(options.map(k=>[k,visible.filter(r=>r.country===k).length]));
      const panel=document.querySelector('.homegrid .panel');
      const box=panel.querySelector('.mapbox');
      panel.querySelector('.sub').textContent='选择资料口径，点击地图上的国家进入对应的文化生态交叉检索。';
      box.insertAdjacentHTML('beforebegin','<div class="map-tools"><label>查看覆盖 <select data-map-mode>'+Object.entries(modes).map(([k,v])=>'<option value="'+k+'"'+(k===mode?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label></div>');
      const coords={CHN:[570,100],USA:[166,94],JPN:[636,98],FRA:[364,78],DEU:[380,68],GBR:[356,62]};
      box.querySelector('svg').innerHTML='<image href="land.svg" width="720" height="310"/>'+Object.entries(coords).filter(([k])=>counts.get(k)>0).map(([k,[x,y]])=>'<a class="map-pin" aria-label="'+esc(d.areas[k])+'" href="'+esc(murl({country:k}))+'"><title>'+esc(d.areas[k])+' · '+counts.get(k)+'</title><circle cx="'+x+'" cy="'+y+'" r="5"/></a>').join('');
      const pills=panel.querySelector('.pills');
      pills.classList.add('mapcountry');
      pills.innerHTML=link('全部',murl({country:'',show:'all'}),'pill'+(!country?' active':''))+options.map(k=>link(d.areas[k]+' · '+counts.get(k),murl({country:k}),'pill'+(country===k?' active':''),'data-country="'+k+'"')).join('');
      const line=panel.querySelector('.selection');
      line.innerHTML='<b>'+esc(d.areas[country]||'各国资料')+'</b>'+link('浏览地域资料',href('catalog',{country,coverage:'substantive'}),'linkbutton');
      const explore=document.querySelector('.homegrid .panel:nth-child(2)');
      explore.querySelectorAll('.dimension').forEach((a,i)=>{const code=dims[i].id;a.href=current({dim:dim===code?'':code});a.classList.toggle('sel',dim===code);});
      for(const a of explore.querySelectorAll('.rings a')){const id=new URL(a.href).searchParams.get('layer');a.href=current({layer:layer===id?'':id});a.classList.toggle('sel',id===layer);}
      explore.querySelector('.selection').innerHTML='<span><b>'+visible.filter(r=>!country||r.country===country).length+'</b> 条实质研究资料<br><small>'+esc([d.areas[country],dimMap.get(dim)?.name,layerMap.get(layer)?.name].filter(Boolean).join(' · ')||'全部地域、文化维度与生态层')+'</small></span>'+link('查看匹配记录',murl({show:'all'}),'primary');
      panel.querySelector('[data-map-mode]').addEventListener('change',ev=>{location.href=current({mode:ev.target.value==='materials'?'':ev.target.value});});
    }
    ({index:home,culture,ecology,matrix})[page]();
    for(const el of document.querySelectorAll('[data-axis]'))el.addEventListener('change',()=>{
      const key=el.dataset.axis, change={[key]:el.value};
      if(page==='matrix')matrixNavigation(murl(change),true);
      else if(page==='index' && key==='country')location.href=murl(change);
      else location.href=current(change);
    });
    document.body.dataset.explorerReady='true';
    const id=location.hash.slice(1);
    if(['cross-results','result-A','result-B','result-C','coverage'].includes(id))requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'}));
  }
  cmaPublicEdition().then(data=>{reviewedData=data;render(data);}).catch(()=>{
    document.body.dataset.failed='true';
    const el=root||document.getElementById('home-axes');
    el.insertAdjacentHTML('afterbegin','<p class="panel" role="alert">公开资料暂时未能载入，请刷新后重试。</p>');
  });
})();
