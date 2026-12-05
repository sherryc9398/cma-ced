const element = id => document.getElementById(id);
const filters = ['platform', 'country', 'martial_project', 'subject_type'];
const region = {CHN:'中国', USA:'美国', JPN:'日本', DEU:'德国', GBR:'英国', ARG:'阿根廷', CAN:'加拿大', FRA:'法国', AUS:'澳大利亚', THA:'泰国', MYS:'马来西亚', SGP:'新加坡', HUN:'匈牙利', PHL:'菲律宾', SWE:'瑞典', MULTI:'跨国'};
const labels = {platform:'平台', channel_name:'频道显示名', subject_name:'传播主体名称', country:'国家及地区', martial_project:'武术项目及拳种', subject_type:'传播主体类别', channel_id:'频道 ID', checked_at:'核查日期', source:'出处'};
const collate = new Intl.Collator('zh-CN', {sensitivity:'base', numeric:true});
const missing = '_missing';
const name = row => row.channel_name || row.subject_name;
const fold = text => text.normalize('NFKC').trim().toLocaleLowerCase();
const facets = (row, key) => !row[key] ? [missing] : key === 'martial_project' ? [...new Set(row[key].split(/／|与/u).map(v => v.trim()).filter(Boolean))] : [row[key]];
const display = (key, value) => value === missing ? '未列明' : key === 'country' ? (region[value] || value) : value;
function compareCategories(key,a,b) {
  if (a === b) return 0;
  if (a === missing) return 1;
  if (b === missing) return -1;
  return collate.compare(display(key,a),display(key,b));
}
const dialog = element('details');
let lastButton;

function showDetails(row, button) {
  lastButton = button;
  element('detail-title').textContent = name(row);
  const facts = dialog.querySelector('dl');
  facts.replaceChildren();
  for (const [field, label] of Object.entries(labels)) {
    if (!row[field]) continue;
    const term = document.createElement('dt');
    const value = document.createElement('dd');
    term.textContent = label;
    if (field === 'source') {
      const link = document.createElement('a');
      link.href = row.source;
      link.textContent = '查看出处';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      value.append(link);
    } else {
      value.textContent = display(field, row[field]);
    }
    facts.append(term, value);
  }
  element('visit').href = row.homepage;
  dialog.showModal();
}
dialog.addEventListener('close', () => lastButton?.focus());

async function main() {
  const directory = new URL('channels.json', import.meta.url);
  directory.search = new URL(import.meta.url).search;
  const response = await fetch(directory);
  if (!response.ok) throw Error('读取失败');
  const rows = await response.json();
  for (const key of filters) {
    const control = element(key);
    control.append(new Option('全部', ''));
    const values = new Set(rows.flatMap(row => facets(row, key)));
    for (const value of [...values].sort((a,b) => compareCategories(key,a,b))) {
      control.append(new Option(display(key,value), value));
    }
  }
  const currentCountry=new URLSearchParams(location.search).get('country');
  if(currentCountry&&Array.from(element('country').options).some(o=>o.value===currentCountry)){
    element('country').value=currentCountry;
    for(const a of document.querySelectorAll('main nav a')){
      const url=new URL(a.href);url.searchParams.set('country',currentCountry);a.href=url;
    }
  }
  const columns = [
    {key:'name', label:'频道名称'}, {key:'platform', label:'平台'},
    {key:'martial_project', label:'武术项目及拳种'}, {key:'country', label:'国家及地区'},
    {key:'subject_type', label:'传播主体类别'}, {key:'checked_at', label:'核查日期'}
  ];
  // Optional public fields have no row values in this release. Admission requires a later grant.
  const reserved = [
    {key:'channel_created_at', label:'频道创建时间', type:'date'},
    {key:'subscriber_count', label:'订阅数量', type:'integer'},
    {key:'public_video_count', label:'公开视频数量', type:'integer'}
  ];
  const fieldControl = element('sort-field');
  const direction = element('order');
  for (const field of [...columns, ...reserved]) {
    const option = new Option(field.label + (field.type ? '（待补充数据）' : ''), field.key);
    option.disabled = Boolean(field.type);
    fieldControl.add(option);
  }

  function sortValues(row, key) {
    if (key === 'name') return [name(row)];
    if (!row[key]) return [];
    if (key === 'martial_project') return facets(row,key).sort(collate.compare);
    return [display(key,row[key])];
  }
  function compareRows(a,b) {
    const key = fieldControl.value;
    const left = sortValues(a,key), right = sortValues(b,key);
    if (!left.length || !right.length) {
      if (left.length !== right.length) return left.length ? -1 : 1;
    }
    let result = 0;
    for (let i=0; i<Math.min(left.length,right.length) && !result; i++) {
      result = collate.compare(left[i],right[i]);
    }
    result ||= left.length-right.length;
    if (result) return direction.value === 'asc' ? result : -result;
    return collate.compare(name(a),name(b)) || (a.homepage < b.homepage ? -1 : a.homepage > b.homepage ? 1 : 0);
  }
  function tdFor(column,row) {
    const td = document.createElement('td');
    td.dataset.label = column.label;
    td.className = 'col-'+column.key;
    if (column.key === 'name') {
      const button = document.createElement('button');
      button.type='button'; button.className='channel-link'; button.textContent=name(row);
      button.addEventListener('click',()=>showDetails(row,button));
      td.append(button);
    } else if (column.key === 'martial_project' && row.martial_project) {
      const tags = document.createElement('span'); tags.className='tags';
      for (const style of facets(row,column.key)) {
        const tag=document.createElement('span'); tag.textContent=style; tags.append(tag);
      }
      td.append(tags);
    } else {
      td.textContent=display(column.key,row[column.key] || missing);
      if (!row[column.key]) td.classList.add('unknown');
    }
    return td;
  }
  const headers = new Map();
  for (const col of columns) {
    const th=document.createElement('th'), button=document.createElement('button');
    th.scope='col'; button.type='button'; button.dataset.sort=col.key;
    button.addEventListener('click',()=>{
      direction.value=fieldControl.value===col.key && direction.value==='asc' ? 'desc' : 'asc';
      fieldControl.value=col.key; render();
    });
    button.textContent=col.label; th.append(button); element('column-heads').append(th);
    headers.set(col.key,th);
  }
  function updateSort() {
    const key=fieldControl.value, asc=direction.value==='asc';
    const words=key==='platform'?['Bilibili 优先','YouTube 优先']:key==='checked_at'?['最早优先','最新优先']:['升序','降序'];
    Array.from(direction.options).forEach((o,i)=>{o.textContent=words[i];});
    for (const col of columns) {
      const th=headers.get(col.key), button=th.firstElementChild;
      th.removeAttribute('aria-sort');
      if (col.key===key) th.setAttribute('aria-sort',asc?'ascending':'descending');
      button.textContent=col.label+(col.key===key?(asc?' ↑':' ↓'):'');
      button.title='按'+col.label+(col.key===key && asc?'降序':'升序')+'排列';
    }
  }
  function render() {
    updateSort();
    const query=fold(element('query').value), group=element('group').value;
    const hits=rows.filter(row=>[row.channel_name,row.subject_name].some(v=>v && fold(v).includes(query))
      && filters.every(k=>!element(k).value || facets(row,k).includes(element(k).value))).sort(compareRows);
    const buckets=new Map();
    for (const row of hits) {
      for (const v of group?facets(row,group):['']) {
        if (!buckets.has(v)) buckets.set(v,[]);
        buckets.get(v).push(row);
      }
    }
    const keys=[...buckets.keys()].sort((a,b)=>compareCategories(group,a,b));
    const bodies=document.createDocumentFragment();
    let appearances=0;
    for (const key of keys) {
      const body=document.createElement('tbody');
      if (group) {
        body.dataset.group=key;
        const heading=body.insertRow(), cell=document.createElement('th');
        cell.scope='rowgroup'; cell.colSpan=columns.length;
        cell.textContent=display(group,key)+' · '+buckets.get(key).length+' 个频道';
        heading.className='group-heading'; heading.append(cell);
      }
      for (const row of buckets.get(key)) {
        const tr=body.insertRow(); tr.dataset.home=row.homepage;
        tr.append(...columns.map(c=>tdFor(c,row))); appearances++;
      }
      bodies.append(body);
    }
    const table=element('list');
    for (const body of [...table.tBodies]) body.remove();
    table.append(bodies);
    element('count').textContent=hits.length ? '共 '+hits.length+' 个频道'
      +(group?'（去重） · '+keys.length+' 组 · '+appearances+' 项收录':'') : '没有符合当前条件的频道';
  }
  const form=element('controls');
  form.addEventListener('input',render);
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('reset',e=>{
    e.preventDefault();
    element('query').value=''; for (const k of filters) element(k).value='';
    element('group').value=''; fieldControl.value='name'; direction.value='asc'; render();
  });
  render();
}
main().catch(()=>{element('count').textContent='频道数据暂时无法读取，请稍后刷新。';});
