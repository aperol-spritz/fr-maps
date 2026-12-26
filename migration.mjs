import {ID,OLD_ID,ROOT} from './id.mjs';
import {copy,defaults,updateMap,mapState} from './state.mjs';
import {layerMap,bundledMaps} from './layers.mjs';
import {createMap,mapJournal,renameJournals} from './storage.mjs';
import {convertRecord,pageText,guideText,searchWords,textHash,knownTexts} from './records.mjs';
// One-time copy of data saved under the package ID used before 0.21.0.
// Old records are only read: an existing new record always wins, so repeated
// starts change nothing and the previous module version can still be restored.
const worldKeys=['atlasState','controlIds','baseMap','evernightMap','undergroundMap'];
const userKeys=['drawings','legacyBackup'];
const clientKeys=['activeLayer','layerViews','language','design','window','view','sidebarCollapsed','rulerPreferences','periodFilter'];
// Map records are keyed by image path, so paths inside the data move as well.
export const renamePaths=text=>text.replaceAll('modules/'+OLD_ID+'/','modules/'+ID+'/').replaceAll('Compendium.'+OLD_ID+'.','Compendium.'+ID+'.');
export function migrateClient(storage=game.settings.storage.get('client')) {
  for(const key of clientKeys){
    const old=storage.getItem(OLD_ID+'.'+key);
    if(old!==null && storage.getItem(ID+'.'+key)===null)storage.setItem(ID+'.'+key,renamePaths(old));
  }
}
async function copySettings(keys,user) {
  let copied=0;const storage=game.settings.storage.get('world');
  for(const key of keys){
    const old=storage.getSetting(OLD_ID+'.'+key,user);
    if(!old || storage.getSetting(ID+'.'+key,user))continue;
    await game.settings.set(ID,key,JSON.parse(renamePaths(old._source.value)));copied++;
  }
  return copied;
}
async function copyFlags() {
  const updates=game.journal.filter(journal=>journal.flags[OLD_ID] && !journal.flags[ID]).map(journal=>({_id:journal.id,flags:{[ID]:JSON.parse(renamePaths(JSON.stringify(journal.flags[OLD_ID])))}}));
  if(updates.length)await JournalEntry.updateDocuments(updates);
  return updates.length;
}
// World records are written by one GM; every GM copies their own drawings.
export async function migrateWorld(primary) {
  if(!game.user.isGM)return 0;
  let copied=0;
  if(primary)copied+=await copySettings(worldKeys,null)+await copyFlags();
  return copied+await copySettings(userKeys,game.user.id);
}
export async function bundledPlaces() {
  const files=await Promise.all(['places.json','underground.json','baldurs-gate.json','everlund.json','high-forest.json'].map(async name=>{
    const response=await fetch(foundry.utils.getRoute(ROOT+'data/'+name));
    if(!response.ok)throw Error(name+' '+response.status);
    return response.json();
  }));
  return new Map(files.flat().map(place=>[place.id,place]));
}
export async function textHistory() {
  const response=await fetch(foundry.utils.getRoute(ROOT+'data/text-history.json'));
  if(!response.ok)throw Error('text-history.json '+response.status);
  return knownTexts(await response.json());
}
// A new module version brings new reference texts. A page that still holds an
// earlier reference text follows it; a text changed in the world stays.
export async function syncReferenceTexts() {
  if(game.settings.get(ID,'storageVersion')<1)return 0;
  await renameJournals();
  let count=0;
  for(const map of new Set(Object.keys(bundledMaps).map(layerMap)))if(mapJournal(map))count+=await syncMapTexts(map);
  return count;
}
async function syncMapTexts(map) {
  const [places,known]=await Promise.all([bundledPlaces(),textHistory()]),stale=[];
  for(const record of Object.values(mapState(map).points)) {
    const place=places.get(record.id);
    if(!place || record.custom)continue;
    for(const language of ['ru','uk']) {
      const current=pageText(place,language),saved=record[language]?.text ?? '';
      if(saved && textHash(saved)!==textHash(current) && known(record.id,language,saved))stale.push([record.id,language,current,searchWords(place[language])]);
      const guide=guideText(place,language),field=language==='uk'?'notesUk':'notes',notes=record[field];
      if(notes && guide && textHash(notes)!==textHash(guide) && known(record.id,language,notes))stale.push([record.id,field,guide]);
    }
  }
  if(stale.length)await updateMap(map,value=>{
    for(const [id,part,text,search]of stale) {
      const point=value.points[id];
      if(part==='notes' || part==='notesUk'){point[part]=text;continue;}
      point[part].text=text;(point.search ??= {})[part]=search;
    }
  });
  return new Set(stale.map(([id])=>id)).size;
}
// 0.22.0: maps move from one shared setting to journals, one page per location.
// Each map is created in a single operation, so an interrupted start continues
// with the maps that are still missing. The setting and the separate journals
// of own locations are only read.
export async function migrateStorage() {
  if(game.settings.get(ID,'storageVersion')>=1)return 0;
  const saved=game.settings.get(ID,'atlasState')?.maps ?? {};
  const own=game.journal.filter(journal=>typeof journal.getFlag(ID,'point')?.map==='string');
  const maps=new Set([...Object.keys(saved),...own.map(journal=>journal.getFlag(ID,'point').map)]);
  const [places,known]=maps.size?await Promise.all([bundledPlaces(),textHistory()]):[new Map()];let created=0;
  for(const map of maps) {
    if(!map || mapJournal(map))continue;
    const value={...defaults(map),...copy(saved[map] ?? {})},points={},attachments=new Map();
    for(const [id,record]of Object.entries(value.points ?? {}))points[id]=convertRecord({...record,id},record.area || record.custom?undefined:places.get(id),(language,html)=>known(id,language,html));
    for(const journal of own.filter(journal=>journal.getFlag(ID,'point').map===map)) {
      const {map:_,name,...point}=copy(journal.getFlag(ID,'point')),id='custom-'+journal.id;
      const title={name:name || journal.name,text:''},pages=[...journal.pages].sort((a,b)=>a.sort-b.sort).map(page=>page.toObject());
      const record=points[id]={aliases:[],related:[],ownership:{default:0},ru:title,uk:title,...point,...points[id],id,custom:true};
      if(journal.getFlag(ID,'restoreSource'))record.restoreSource=journal.getFlag(ID,'restoreSource');
      // The first text was the GM's description; everything else follows it.
      const notes=pages.findIndex(page=>page.type==='text');
      if(notes>=0)record.notes=pages.splice(notes,1)[0].text?.content ?? '';
      attachments.set(id,pages.map(({_id,category,_stats,...page})=>page));
    }
    await createMap(map,{...value,points},attachments);created++;
  }
  await game.settings.set(ID,'storageVersion',1);
  return created;
}
// Service journals of the first versions, replaced by the shared setting later.
let legacy;
export function migrateLegacy() {
  if(!game.user.isGM) return Promise.resolve();
  return legacy ??= (async()=>{
    // Only module-owned service records are migrated. Actual lore and custom
    // GM journals stay intact. A private server-side backup precedes deletion.
    const controls=game.journal.filter(j=>j.getFlag(ID,'control'));
    const allowed=new Set(controls.flatMap(j=>Object.keys(j.getFlag(ID,'control').records ?? {})));
    const records=game.journal.filter(j=>(j.getFlag(ID,'control') || allowed.has(j.id) || j.getFlag(ID,'drawing')) && !j.getFlag(ID,'point'));
    if(!records.length) return;
    const backup=copy(game.settings.get(ID,'legacyBackup')),places=await bundledPlaces();
    for(const record of records) backup[record.id] ??= record.toObject();
    await game.settings.set(ID,'legacyBackup',backup);
    for(const control of controls) {
      const data=control.getFlag(ID,'control');
      await updateMap(data.map,current=>{
        if(current.legacyImported) return;
        Object.assign(current,{color:data.color,size:data.size,ownership:copy(control.ownership),legacyImported:true});
        for(const id of Object.keys(data.records ?? {})) {
          const journal=game.journal.get(id),overlay=journal?.getFlag(ID,'overlay'),key=data.records[id];
          if(overlay) current.points[key]={...convertRecord(copy(overlay),places.get(key)),id:key,ownership:copy(journal.ownership)};
        }
      });
    }
    const drawings=copy(game.settings.get(ID,'drawings'));
    for(const record of records.filter(j=>j.getFlag(ID,'drawing') && !j.getFlag(ID,'overlay'))) {
      const data=record.getFlag(ID,'drawing');
      const list=drawings[data.map] ??= [];
      if(!list.some(stroke=>stroke.id===record.id)) list.push({...copy(data),id:record.id});
    }
    await game.settings.set(ID,'drawings',drawings);
    await JournalEntry.deleteDocuments(records.map(j=>j.id));
  })().catch(error=>{legacy=null;throw error;});
}
