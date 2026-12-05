const element = id => document.getElementById(id);
const filters = ['platform', 'country', 'martial_project', 'subject_type'];
const region = {CHN:'中国', USA:'美国', JPN:'日本', DEU:'德国', GBR:'英国', ARG:'阿根廷', CAN:'加拿大', FRA:'法国', AUS:'澳大利亚', THA:'泰国', MYS:'马来西亚', SGP:'新加坡', HUN:'匈牙利', PHL:'菲律宾', SWE:'瑞典', MULTI:'跨国'};
const labels = {platform:'平台', channel_name:'频道显示名', subject_name:'传播主体名称', country:'国家及地区', martial_project:'武术项目及拳种', subject_type:'传播主体类别', channel_id:'频道 ID', checked_at:'核查日期', source:'出处'};
const collate = new Intl.Collator('zh-CN', {sensitivity:'base', numeric:true});
const missing = '_missing';
const name = row => row.channel_name || row.subject_name;
const fold = text => text.normalize('NFKC').trim().toLocaleLowerCase();
const facets = (row, key) => !row[key] ? [missing] : key === 'martial_project' ? row[key].split(/／|与/u) : [row[key]];
const display = (key, value) => value === missing ? '未列明' : key === 'country' ? (region[value] || value) : value;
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
    for (const value of [...values].sort((a,b) => collate.compare(display(key,a),display(key,b)))) {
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
  function render() {
    const query = fold(element('query').value);
    const hits = rows.filter(row => [row.channel_name, row.subject_name].some(v => v && fold(v).includes(query))
      && filters.every(key => !element(key).value || facets(row,key).includes(element(key).value)));
    const direction = element('order').value === 'asc' ? 1 : -1;
    hits.sort((a,b) => direction * (collate.compare(name(a),name(b)) || a.homepage.localeCompare(b.homepage)));
    const items = hits.map(row => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name(row);
      button.addEventListener('click', () => showDetails(row, button));
      const meta = document.createElement('span');
      meta.textContent = [row.platform, row.country && display('country',row.country)].filter(Boolean).join(' · ');
      li.append(button, meta);
      return li;
    });
    element('list').replaceChildren(...items);
    element('count').textContent = hits.length ? '共 ' + hits.length + ' 个频道' : '没有符合当前条件的频道';
  }
  const form = element('controls');
  form.addEventListener('input', render);
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', event => {
    event.preventDefault();
    element('query').value = '';
    for (const key of filters) element(key).value = '';
    element('order').value = 'asc';
    render();
  });
  render();
}
main().catch(() => {element('count').textContent='频道数据暂时无法读取，请稍后刷新。';});
