'use strict';
const cmaPublicEdition = (() => {
  let pending;
  async function read(name) {
    const url=name==='public-edition.json'?name+'?v=1.5.5':name;
    for(let attempt=0;attempt<3;attempt++){
      try {
        const response=await fetch(url,{credentials:'omit'});
        if(!response.ok)throw Error('HTTP '+response.status+' '+name);
        return await response.json();
      }catch(error){
        if(attempt===2)throw error;
        await new Promise(resolve=>setTimeout(resolve,120*(attempt+1)));
      }
    }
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
    const projection = {...base, version:edition.version, date:edition.date, records:citedRecords, sources:citedSources, researchEvidence:[...edition.researchEvidence]};
    const updates = await Promise.all((edition.publicUpdates || []).map(file => read(file.name)));
    for (const update of updates) {
      projection.records = projection.records.map(record => Object.hasOwn(update.extensions,record.id)
        ? {...record,...update.extensions[record.id]} : record);
      projection.records.push(...update.records);
      projection.sources.push(...update.sources);
      projection.researchEvidence.push(...update.study);
    }
    const resources = await read(edition.resourceEdition.name);
    projection.records.push(...resources.records);
    projection.sources.push(...resources.sources);
    projection.resourceIndex = resources.resourceIndex;
    const [extension,directoryKeys]=await Promise.all([read('public-topic-directory.json'),read('public-directory-keys.json')]);
    projection.directoryExtension={...extension,directoryKeys};
    projection.records=projection.records.map(r=>extension.cardTopics[r.id]?{...r,topics:[...new Set([...(r.topics||[]),...extension.cardTopics[r.id]])]}:r);
    return projection;

  }
  return Object.assign(() => pending || (pending = load()),{read});
})();
