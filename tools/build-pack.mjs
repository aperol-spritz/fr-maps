import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {linkNames} from '../wiki.mjs';
import {defaultMaps} from '../defaults.mjs';
import {bundledMaps,cityLayers,cityName,cityYear} from '../layers.mjs';
import {categories,pageText,composeNotes,noteParts} from '../records.mjs';

// One compendium per city. `key` keeps the identities of the books apart; the
// first book was made before there were others and has none. A book is written in
// both languages unless `languages` says otherwise.
export const books={
  city:{city:'neverwinter',file:'data/places.json',key:''},
  'baldurs-gate':{city:'baldurs-gate',file:'data/baldurs-gate.json',key:'baldurs-gate/'},
  everlund:{city:'everlund',file:'data/everlund.json',key:'everlund/'},
  'high-forest':{city:'high-forest',file:'data/high-forest.json',key:'high-forest/',languages:['ru']}
};
export function bookOf(pack){
  if(!Object.hasOwn(books,pack.name) || pack.type!=='JournalEntry' || !new RegExp('^packs/'+pack.name+'[-\\w]*$').test(pack.path))throw Error('Review the new compendium before packaging: '+pack.name);
  return books[pack.name];
}
// Pure rows are shared by the portable builder and the legacy CLI.
export function journalOperations(places,name='city') {
const {city,key:prefix,languages=['ru','uk']}=books[name],maps=cityLayers(city).map(id=>bundledMaps[id]);
const stableId = key => createHash('sha256').update(key).digest('hex').slice(0,16);
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const keys=new Set(places.map(place=>place.id));
if(keys.size!==places.length) throw Error('Duplicate place IDs');
for(const place of places) {
  if(!categories.includes(place.category)) throw Error('Unknown category: '+place.id);
  if(!Number.isFinite(place.x)||!Number.isFinite(place.y)||place.x<0||place.x>100||place.y<0||place.y>100) throw Error('Invalid coordinates: '+place.id);
  for(const related of place.related ?? []) if(!keys.has(related)) throw Error('Missing related place: '+related);
  if(!['historical','dated','uncertain'].includes(place.period?.status) || !place.period.ru || !place.period.uk) throw Error('Invalid period: '+place.id);
  if(place.district && places.find(other=>other.id===place.district)?.category!=='district') throw Error('Invalid district: '+place.id);
  for(const source of place.sources ?? []) {
    if(source.url!==undefined && new URL(source.url).protocol!=='https:' || !source.label) throw Error('Invalid source: '+place.id);
  }
  for(const language of ['ru','uk']) if(!place[language]?.name || languages.includes(language) && !place[language].lore) throw Error('Incomplete place: '+place.id);
  // A place of the owner's own setting must not look like canon. Canon is known by
  // its wiki article or, when the wiki has none, by the book that tells about it.
  if(place.authored ? place.en || place.article || place.sources?.length : !place.article && !place.sources?.length || !place.en && !place.omitEnglish) throw Error('Canon and authored places are marked differently: '+place.id);
  // GM notes are written in every language of the book, paragraph for paragraph.
  for(const part of noteParts) {
    const texts=languages.map(language=>place[language].gm?.[part]);
    if(texts.some(text=>text!==undefined && (typeof text!=='string' || !text.trim())) || new Set(texts.map(text=>text?.split('\n\n').length)).size>1) throw Error('Unequal GM notes: '+place.id+' '+part);
  }
}
const operations = [];
for (const language of languages) {
  const journalId = stableId(prefix+language);
  const journal = {_id:journalId,name:cityName(city,language)+' · '+cityYear(city)+' ЛД',pages:[],flags:{'gem-maps':{language,mapDefaults:Object.entries(defaultMaps).filter(([map])=>maps.includes(map)).map(([map,defaults])=>({map,...structuredClone(defaults)}))}}};
  for (const place of places) {
    const local = place[language];
    const id = stableId(prefix + language + '/' + place.id);
    const destinations=new Set([...(place.related ?? []),...(place.district ? [place.district] : []),...places.filter(other=>other.district===place.id).map(other=>other.id)]);
    const related=[...destinations].map(key=>{
      const other=places.find(place=>place.id===key);
      return '@UUID[Compendium.gem-maps.'+name+'.JournalEntry.'+journalId+'.JournalEntryPage.'+stableId(prefix+language+'/'+key)+']{'+escape(other[language].name)+(other.omitEnglish?'':' ('+escape(other.en)+')')+'}';
    }).join(' · ');
    const seen=new Set(),prose=pageText({layer:city,[language]:{lore:local.lore,description:local.description,services:local.services}},language,seen),guide=linkNames(composeNotes(local,language,cityYear(city)),language,seen,city);
    // The compendium is closed to players; a secret block also keeps the notes
    // hidden if the page is imported into a world and shared.
    const secret=guide ? '<section class="secret" id="secret-'+stableId('gm/'+language+'/'+place.id)+'"><h3>'+(language==='ru'?'Ведущему':'Ведучому')+'</h3>'+guide+'</section>' : '';
    const links=related ? '<p><strong>'+(language==='ru'?'Связанные локации:':'Пов’язані локації:')+'</strong> '+related+'</p>' : '';
    const sourceLabel=language==='ru'?'Источники:':'Джерела:';
    const sources=place.authored?[]:[...(place.article?[{url:'https://forgottenrealms.fandom.com/wiki/'+place.article,label:'Forgotten Realms Wiki'}]:[]),...(place.sources ?? [])];
    const citations=sources.map(item=>item.url?'<a href="'+escape(item.url)+'" target="_blank" rel="noopener noreferrer">'+escape(item.label)+'</a>':escape(item.label)).join(' · ');
    // Inline relative sizing also survives export/import into a world journal.
    const notes='<footer class="nw-journal-notes" style="font-size:0.8em;line-height:1.4;border-top:1px solid currentColor;margin-top:1.5em;padding-top:0.6em">'+links+(citations && '<p><strong>'+sourceLabel+'</strong> '+citations+'</p>')+'</footer>';
    const media=place.asset ? '<figure><img src="'+escape(place.asset)+'" alt="'+escape(local.name)+'"></figure>' : '';
    const page = {_id:id,name:local.name+(place.omitEnglish?'':' ('+place.en+')'),type:'text',sort:journal.pages.length*1000,
      flags:{'gem-maps':{key:place.id,location:structuredClone(place)}},text:{format:1,content:media+prose+secret+notes}};
    journal.pages.push(id);
    operations.push({type:'put',key:'!journal.pages!'+journalId+'.'+id,value:page});
  }
  operations.push({type:'put',key:'!journal!'+journalId,value:journal});
}
return operations;
}
export async function buildPack(output,places,name='city'){
  const require=createRequire(import.meta.url);
  let ClassicLevel;
  try {({ClassicLevel}=require('classic-level'));}
  catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error;const app=process.env.GEM_FOUNDRY_APP ?? 'F:/FoundryVTT/Foundry Virtual Tabletop/resources/app';({ClassicLevel}=require(path.join(app,'node_modules/classic-level')));}
await fs.mkdir(path.dirname(path.resolve(output)),{recursive:true});
await fs.mkdir(output);
const db = new ClassicLevel(output,{valueEncoding:'json'});
try {
  await db.open();
  await db.batch(journalOperations(places,name));
} finally {await db.close();}

}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(!process.argv[2])throw Error('Supply a NEW output directory');
  await buildPack(process.argv[2],JSON.parse(await fs.readFile(new URL('../data/places.json',import.meta.url))));
}
