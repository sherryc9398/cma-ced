'use strict';
const cmaPublicEdition = (() => {
  let pending;
  async function read(name) {
    const response = await fetch(name, {credentials: 'omit'});
    if (!response.ok) throw Error('HTTP ' + response.status);
    return response.json();
  }
  async function load() {
    const [base, edition] = await Promise.all([read('data.json'), read('public-edition.json')]);
    if (base.version !== edition.baseVersion) throw Error('Incompatible public base');
    const patches = await Promise.all(edition.files.map(file => read(file.name)));
    const records = base.records.slice(), sources = base.sources.slice();
    patches.forEach((patch, i) => {
      if (patch.records.length !== edition.files[i].records || patch.sources.length !== edition.files[i].sources)
        throw Error('Incomplete public supplement');
      records.push(...patch.records);
      sources.push(...patch.sources);
    });
    const review = await read(edition.classifications.name);
    if (review.records.length !== edition.classifications.records) throw Error('Incomplete classifications');
    const updated = new Map(review.records.map(entry => [entry.id, entry.layers]));
    const published = records.map(row => updated.has(row.id) ? {...row, layers:updated.get(row.id)} : row);
    const citation = edition.citationUpdate;
    const citedRecords = published.map(row => Object.hasOwn(citation.locators, row.id)
      ? {...row, locator: citation.locators[row.id]} : row);
    const citedSources = sources.map(source => source.id === citation.sourceId
      ? {...source, ...citation.sourceFields} : source);
    return {...base, version:edition.version, date:edition.date, records:citedRecords, sources:citedSources, researchEvidence:edition.researchEvidence};
  }
  return () => pending || (pending = load());
})();
'use strict';

const params = new URLSearchParams(location.search);
const pageName = document.body.dataset.page;
const pageSize = 20;

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function anchor(text, href, className) {
  const element = node('a', text, className);
  element.href = href;
  return element;
}
function outside(text, href) {
  const element = anchor(text + ' ↗', href);
  element.target = '_blank';
  element.rel = 'noopener noreferrer';
  return element;
}
function catalogURL(changes, preserve = true) {
  const query = new URLSearchParams(preserve ? params : '');
  for (const [key, value] of Object.entries(changes)) {
    if (value) query.set(key, value);
    else query.delete(key);
  }
  return 'catalog.html' + (query.size ? '?' + query.toString() : '');
}
function printValue(record) {
  if (record.display === undefined) return '';
  if (record.value === undefined) return record.display;
  return record.display + (record.unit === '%' ? '' : ' ') + record.unit;
}
function hasCoverage(row, type) {
  switch (type) {
    case 'substantive': return row.kind !== '书目索引' && row.status !== '原表横杠';
    case 'missing': return row.status === '原表横杠';
    case 'limit': return row.status === '低于显示单位';
    case 'point': return Number.isFinite(row.value);
    case 'reference': return ['书目索引', '机构资料'].includes(row.kind);
    default: return true;
  }
}
function validMatrixReturn(raw) {
  if (!raw || raw.length > 1500 || !/^matrix[.]html(?:[?#]|$)/.test(raw)) return '';
  const target = new URL(raw, location.href);
  return target.origin === location.origin && target.pathname === new URL('matrix.html',location.href).pathname ? raw : '';
}
function showDetail(data, sources) {
  const id = params.get('record');
  const record = data.records.find(row => row.id === id);
  document.getElementById('browse').hidden = true;
  const box = document.getElementById('detail');
  box.hidden = false;
  const article = node('article', undefined, 'panel detail');
  const back = validMatrixReturn(params.get('from'));
  article.append(anchor(back ? '‹ 返回交叉检索' : '‹ 返回检索结果', back || catalogURL({record: ''})));
  if (!record) {
    article.append(node('h2', '未找到这条公开记录'), anchor('查看资源目录', 'catalog.html'));
    box.append(article);
    return;
  }
  const source = sources.get(record.source);
  document.title = record.title + ' · CMA-CED';
  article.append(node('h2', record.title), node('p', [data.areas[record.country], record.kind, record.period].filter(Boolean).join(' · '), 'metadata'));
  if (record.summary) article.append(node('p', record.summary));
  const list = node('dl');
  function field(name, value) {
    if (!value) return;
    const dd = node('dd');
    if (value instanceof Node) dd.append(value);
    else dd.textContent = value;
    list.append(node('dt', name), dd);
  }
  field('原表显示', printValue(record));
  field('显示口径', record.status);
  field('对象', record.subject);
  field('调查总体', record.population);
  field('分组', record.group);
  field('权重', record.weighting);
  field('分母口径', record.denominator);
  field('公布人口基数', record.populationBase);
  if (record.dimensions.length) field('文化分类', record.dimensions.map(id => data.framework.dimensions.find(d => d.id === id).name).join('、'));
  for (const e of record.pairEvidence || []) {
    const dim = data.framework.dimensions.find(d => d.id === e.dimension);
    const layer = data.framework.layers.find(l => l.id === e.layer);
    field(dim.name + ' × ' + layer.name, e.basis);
  }
  field('分类性质', record.classificationNote);
  field('解释范围', record.limits);
  if (record.layers.length) {
    field('生态分类', record.layers.map(id => data.framework.layers.find(layer => layer.id === id).name).join('、'));
  }
  field('发布机构', source.provider);
  field('原始资料', outside(source.title, source.url));
  if (source.originalUrl) field('历史出处', outside('原课程页（已迁址）', source.originalUrl));
  field('原格或页段', record.locator);
  field('来源条款', outside(source.terms, source.termsUrl));
  field('公开记录号', record.id);
  article.append(list, node('p', source.note, 'attribution'));
  article.append(anchor('查看同一来源的全部记录 ›', catalogURL({source: record.source}, false), 'text-link'));
  box.append(article);
}
function renderCatalog(data) {
  const sources = new Map(data.sources.map(source => [source.id, source]));
  if (params.has('record')) {
    showDetail(data, sources);
    return;
  }
  const seriesMode = params.get('mode') === 'series';
  for (const item of document.querySelectorAll('[data-mode]')) {
    const value = item.dataset.mode;
    item.href = catalogURL({mode: value === 'series' ? 'series' : '', page: ''});
    if ((value === 'series') === seriesMode) item.setAttribute('aria-current','page');
  }
  const form = document.getElementById('catalog-filters');
  for (const field of form.elements) {
    if (field.name) field.value = params.get(field.name) || '';
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const query = new URLSearchParams();
    if (seriesMode) query.set("mode", "series");
    for (const [key, value] of new FormData(form)) {
      if (value.trim()) query.set(key, value.trim());
    }
    location.href = 'catalog.html' + (query.size ? '?' + query : '');
  });
  const words = (params.get('q') || '').toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const rows = data.records.filter(row => {
    for (const key of ['country', 'source', 'kind']) {
      if (params.get(key) && params.get(key) !== row[key]) return false;
    }
    if (params.get('layer') && !row.layers.includes(params.get('layer'))) return false;
    if (params.get('dim') && !row.dimensions.includes(params.get('dim'))) return false;
    if (params.get('dim') && params.get('layer') && !(row.pairs || []).some(([d,l]) => d === params.get('dim') && l === params.get('layer'))) return false;
    if (!hasCoverage(row, params.get('coverage'))) return false;
    const src = sources.get(row.source);
    const text = [row.title, row.subject, row.period, row.locator, row.group, row.summary, row.id,
      row.kind, row.status, row.display, data.areas[row.country], src.name, src.title, src.provider,
      ...row.dimensions.map(key => data.framework.dimensions.find(dim => dim.id === key).name),
      ...(row.pairEvidence || []).map(e => e.basis),
      ...row.layers.map(key => data.framework.layers.find(layer => layer.id === key).name)].join(' ').toLocaleLowerCase();
    return words.every(word => text.includes(word));
  });
  rows.sort((a, b) => sources.get(a.source).name.localeCompare(sources.get(b.source).name, 'zh-CN')
    || a.title.localeCompare(b.title, 'zh-CN') || String(a.period || '').localeCompare(String(b.period || ''))
    || a.locator.localeCompare(b.locator, 'zh-CN', {numeric: true}));
  if (seriesMode) {
    const groups = new Map();
    for (const row of rows) groups.set(row.source, (groups.get(row.source) || 0) + 1);
    document.getElementById('result-heading').textContent = '资源系列 · ' + groups.size + ' 个';
    const results = document.getElementById('results');
    results.classList.add('seriesgrid');
    for (const [id, count] of groups) {
      const source = sources.get(id);
      const card = anchor('', catalogURL({mode:'', source:id, page:''}), 'seriescard');
      card.append(node('strong',source.name), node('p',source.title,'metadata'),node('small',count+' 条 · '+source.provider));
      results.append(card);
    }
    if (!groups.size) results.append(node('p','本范围暂无可公开的系列记录。','empty'));
    return;
  }
  const pages = Math.ceil(rows.length / pageSize);
  const requested = Number(params.get('page'));
  const page = Math.max(1, Math.min(pages || 1, Number.isInteger(requested) ? requested : 1));
  document.getElementById('result-heading').textContent = '检索结果 · ' + rows.length + ' 条';
  const results = document.getElementById('results');
  if (!rows.length) {
    const msg = params.get('dim') ? '本版在所选条件下没有获准公开的文化维度标注。可移除维度或按关键词检索。'
      : '本版在这些条件下尚无公开记录。可调整地域、资料类型或关键词。';
    results.append(node('p', msg, 'empty'), anchor('浏览全部资源', 'catalog.html', 'text-link'));
  }
  for (const row of rows.slice((page - 1) * pageSize, page * pageSize)) {
    const article = node('article', undefined, 'result');
    const label = node('div');
    const heading = node('h3');
    heading.append(anchor(row.title, catalogURL({record: row.id})));
    label.append(heading, node('p', [data.areas[row.country], row.kind, row.period, row.group, sources.get(row.source).name].filter(Boolean).join(' · '), 'metadata'));
    const icon = node('span', ({'统计记录':'数','资料说明':'文','机构资料':'组','书目索引':'录'})[row.kind] || '录', 'record-icon');
    icon.setAttribute('aria-hidden','true');
    article.append(icon,label);
    if (row.display !== undefined) {
      const value = node('div', printValue(row), 'result-value');
      value.append(node('small', row.status));
      article.append(value);
    }
    results.append(article);
  }
  const pagination = document.getElementById('pagination');
  if (pages > 1) {
    if (page > 1) pagination.append(anchor('上一页', catalogURL({page: String(page - 1)}), 'pagination-link'));
    pagination.append(node('strong', page + ' / ' + pages));
    if (page < pages) pagination.append(anchor('下一页', catalogURL({page: String(page + 1)}), 'pagination-link'));
  }
}
if (pageName === 'catalog') {
  cmaPublicEdition().then(renderCatalog).catch(() => {
    const box = document.getElementById('results');
    box.replaceChildren(node('p', '资料目录未能载入。请刷新页面后重试。'));
    document.body.dataset.failed = 'true';
  });
} else if (pageName === 'about') {
  const key = 'section';
  const chosen = key && params.get(key);
  if (chosen) {
    const section = document.getElementById(chosen);
    if (section) {
      section.classList.add('selected');
      for (const a of document.querySelectorAll('.axis-link')) {
        if (new URL(a.href).searchParams.get(key) === chosen) a.setAttribute('aria-current', 'location');
      }
      section.scrollIntoView({block: 'start'});
    }
  }
}
