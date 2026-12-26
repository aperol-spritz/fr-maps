// Records every reference text the module has shipped. A world compares its
// pages with this list: a text found here was never rewritten by the GM, so a
// newer reference text may replace it. Run after each change of data/places.json:
//   node tools/text-history.mjs [earlier-places.json ...]
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {composeText,pageText,guideText,paragraph,textHash} from '../records.mjs';
const fields=['lore','description','details','services','organizations','reconstruction'];
export const emptyHistory=()=>({any:[],places:{}});
export function addPlaces(history,places) {
  for(const place of places)for(const language of ['ru','uk']) {
    const local=place[language];
    if(!local)continue;
    const hashes=new Set(history.places[place.id]?.[language] ?? []);
    for(const field of fields)if(typeof local[field]==='string' && local[field].trim())hashes.add(textHash(paragraph(local[field])));
    if(composeText(local,language)){hashes.add(textHash(composeText(local,language)));hashes.add(textHash(pageText(place,language)));}
    const guide=local.gm && guideText(place,language);if(guide)hashes.add(textHash(guide));
    (history.places[place.id] ??= {})[language]=[...hashes].sort();
  }
  return history;
}
// Pages of old compendium builds that name no location: any paragraph counts.
export function addPages(history,pages) {
  const any=new Set(history.any);
  for(const page of pages)for(const [text]of String(page.html ?? '').matchAll(/<p>[\s\S]*?<\/p>/g))if(textHash(text)!==textHash(''))any.add(textHash(text));
  history.any=[...any].sort();
  return history;
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const file=new URL('../data/text-history.json',import.meta.url),read=async source=>JSON.parse(await fs.readFile(source,'utf8'));
  const history=await read(file).catch(error=>{if(error.code!=='ENOENT')throw error;return emptyHistory();});
  for(const source of process.argv.slice(2)) {
    const data=await read(source),rows=Array.isArray(data)?data:data.locations ?? data.places ?? Object.values(data);
    addPlaces(history,rows.filter(row=>row?.id && row.ru));addPages(history,rows.filter(row=>row?.html));
  }
  for(const name of ['places','underground','baldurs-gate','everlund','high-forest'])addPlaces(history,await read(new URL('../data/'+name+'.json',import.meta.url)));
  history.places=Object.fromEntries(Object.entries(history.places).sort(([a],[b])=>a<b?-1:1));
  await fs.writeFile(file,JSON.stringify(history)+'\n');
  console.log(Object.keys(history.places).length+' places, '+history.any.length+' loose paragraphs');
}
