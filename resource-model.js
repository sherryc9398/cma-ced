'use strict';
function createResourceModel(v, guide, extension={}) {
  const al='s-14f9cd43a86807cd';
  const sourceList=[...v.sources,...v.resourceIndex], sources=new Map(sourceList.map(s=>[s.id,s]));
  const bySource=new Map(sourceList.map(s=>[s.id,[]]));
  for(const r of v.records)bySource.get(r.source).push(r);
  const substantive=r=>r.kind!=='书目索引'&&r.status!=='原表横杠';
  const topics=new Map(v.framework.layers.flatMap((l,i)=>l.topics.map((t,j)=>['T'+String(i*4+j+1).padStart(2,'0'),l.id])));
  const metrics=Object.values(guide.indicator);
  const extraTopics=extension.cardTopics||{}, sourceExt=extension.sourceAxes||{};
  const members=r=>[...new Set([...(r.topics||[]),...(extraTopics[r.id]||[])])];
  const dim=(r,d)=>!d||[...(r.dimensions||[]),...(r.searchDimensions||[])].includes(d);
  const layer=(r,l)=>!l||[...(r.layers||[]),...(r.searchLayers||[])].includes(l);
  const pair=(r,d,l)=> (r.pairs||[]).some(a=>a[0]===d&&a[1]===l)||(r.relatedPairs||[]).some(a=>a.country===r.country&&a.dimension===d&&a.layer===l);
  const geo=r=>r.status==='原表横杠'?'unobserved':r.country==='GLOBAL'?'language':r.kind==='机构资料'||r.id==='r-c7f63bae16da4f77'?'registered':!r.country?'unknown':r.geoRole||'actual';
  function category(s) {
    const k=s.kind||'', provider=s.provider||'', title=s.name||'', rows=bySource.get(s.id)||[];
    if(s.id===al||/调查/.test(k)||rows.some(r=>(r.collections||[]).includes('survey'))||/调查|survey|BRFSS|NHIS/i.test(title))return '调查资源';
    if(/课程|传习机构|机构目录/.test(k)||rows.some(r=>(r.collections||[]).some(x=>['org','course','branch'].includes(x))))return '机构及课程资源';
    if(/文献|档案|书目|规章|报告/.test(k)||rows.some(r=>(r.collections||[]).some(x=>['ich','lit'].includes(x)))||/国务院|公报/.test(provider))return '文献与档案资源';
    return '其他研究资源';
  }
  const headings=new Map(sourceList.map(s=>[s.id,category(s)]));
  function recordArea(r,f){
    return (!f.country||r.country===f.country)&&(!f.local||(r.places||[]).some(z=>z.name===f.local))&&(!f.geo||geo(r)===f.geo)
      &&(!f.collection||(r.collections||[]).includes(f.collection))&&(!f.topic||members(r).includes(f.topic))&&(!f.kind||f.kind===r.kind);
  }
  function matchingRecord(r,f) {
    if(!recordArea(r,f)||!dim(r,f.dim))return false;
    if(f.dim&&f.layer)return pair(r,f.dim,f.layer);
    if(f.layer&&!layer(r,f.layer))return f.topicPolicy!=='classification'&&members(r).some(t=>topics.get(t)===f.layer);
    return true;
  }
  const contains=(txt,q)=>!q||q.trim().toLowerCase().split(/\s+/).every(term=>txt.toLowerCase().includes(term));
  const entryText=s=>[s.name,s.title,s.provider,s.kind,s.note,s.year,s.url].filter(Boolean).join(' ');
  const rowText=r=>[r.title,r.subject,r.summary,r.group,r.period,r.locator,r.kind].filter(Boolean).join(' ');
  // A positive intersection follows from signed counts in the same indicator population.
  // Two nonzero labels alone never establish that intersection.
  function alScope(f) {
    if(f.country&&f.country!=='GBR'||f.geo&&f.geo!=='actual'||f.local&&!['英格兰','英格兰全境','England','GB-ENG'].includes(f.local)||f.kind||f.collection&&f.collection!=='survey') return [];
    if(f.dim&&f.dim!=='D09')return [];
    const slot={MICRO:'T01',MESO:'T05',CHRONO:'T17'}[f.layer];
    if(f.layer&&!slot||f.topic&&(!guide.topic[f.topic]||!guide.topic[f.topic].layer||slot&&slot!==f.topic))return [];
    const t=f.topic||slot;
    if(f.topicPolicy==='classification'&&t==='T05')return [];
    return metrics.filter(m=>{
      const n=guide.derivedCount[m.id], d=n['records.D09']||0, eco=t?n['records.'+t]||0:0;
      if(f.dim&&t)return d+eco>n.records;
      return (!f.dim||d>0)&&(!t||eco>0);
    });
  }
  function metricText(m,word){
    if(!word)return true;
    let q=word.toLowerCase().trim();
    // Activity vocabulary describes this survey. No activity-specific values or counts are provided.
    for(const [native,zh] of Object.entries(guide.activityNames['术语表']))q=q.replaceAll(native.toLowerCase(),' ').replaceAll(zh,' ');
    const text=[m.title,m.family,m.window,m.unit,m.definition,m.breakdown,m.family==='会员情况'?'俱乐部会员':m.family==='参与时段'?'参与时段':''].join(' ');
    return !q.trim()||contains(text,q);
  }
  function own(s,f){
    const ext=sourceExt[s.id]||{}, dt=[...(s.dimensions||[]),...(ext.dimensions||[])],lt=[...(s.layers||[]),...(ext.layers||[])];
    if(f.country&&!(s.countries||[]).includes(f.country)||f.local||f.geo||f.kind||f.collection)return false;
    if(f.topic&&!(ext.topics||[]).includes(f.topic))return false;
    if(f.dim&&f.layer)return (s.pairs||[]).some(p=>p[0]===f.dim&&p[1]===f.layer)||(ext.pairs||[]).some(p=>(!f.country||p[0]===f.country)&&p[1]===f.dim&&p[2]===f.layer);
    return (!f.dim||dt.includes(f.dim))&&(!f.layer||lt.includes(f.layer)||f.topic&&topics.get(f.topic)===f.layer);
  }
  function metaResults(s,f,nameHit){
    const dirs=(extension.metadata||{})[s.id]||[];
    return dirs.filter(m=>{
      const countries=m.countries||s.countries||[];
      if(f.country&&!countries.includes(f.country)||f.local||f.geo&&f.geo!=='actual'||f.kind) return false;
      if(f.collection&&!(s.id===al&&f.collection==='survey'))return false;
      if(f.topic&&!(m.topics||[]).includes(f.topic)) return false;
      if(f.dim&&f.layer){
        if(!(m.pairs||[]).some(p=>p[0]===f.dim&&p[1]===f.layer))return false;
      }else if((f.dim&&!(m.dimensions||[]).includes(f.dim))||(f.layer&&!(m.layers||[]).includes(f.layer)&&!(m.topics||[]).some(t=>topics.get(t)===f.layer)))return false;
      return nameHit||contains([m.title,m.kind,m.note,...m.refs.map(r=>r.title)].join(' '),f.q);
    });
  }
  function results(f={}) {
    const out=[];
    for(const s of sourceList){
      if(f.resource&&s.id!==f.resource||f.source&&s.id!==f.source||f.category&&headings.get(s.id)!==f.category)continue;
      const nameHit=contains(entryText(s),f.q);
      const meta=metaResults(s,f,nameHit);
      if(s.id===al){
        const scope=alScope(f);const filtered=scope.filter(m=>nameHit||metricText(m,f.q));
        if(filtered.length||meta.length)out.push({s,rows:[],metrics:filtered,meta,category:headings.get(s.id)});
        continue;
      }
      const rr=bySource.get(s.id).filter(r=>matchingRecord(r,f)&&(nameHit||contains(rowText(r),f.q)));
      const supporting=rr.some(substantive);
      if(meta.length||supporting||(!f.dim&&!f.layer&&!f.topic&&rr.length)||own(s,f)&&nameHit)out.push({s,rows:rr,metrics:[],meta,category:headings.get(s.id)});
    }
    return out;
  }
  function directories(item){
    const meta=(item.meta||[]).map(m=>({key:m.id,title:m.title,meta:m,rows:[]}));
    if(item.s.id===al)return [...item.metrics.map(m=>({key:m.id,title:m.title,metric:m,rows:[]})),...meta];
    const groups=new Map();
    for(const r of item.rows){
      const key=r.title||r.subject||r.id;
      if(!groups.has(key))groups.set(key,{key,title:key,rows:[]});
      groups.get(key).rows.push(r);
    }
    const ids=extension.directoryKeys[item.s.id]||{};
    return [...[...groups.values()].map(d=>({...d,key:ids[d.title]})),...meta];
  }
  return {al,results,directories,substantive,members,matchingRecord,alScope,metricText,headings,sources,bySource,topics};
}
if(typeof module!=='undefined'&&module.exports)module.exports=createResourceModel;
