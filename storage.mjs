// Map storage: one map is one world journal, one location is one page of it.
// The ownership of the journal and of its pages decides what players may see,
// so access can be changed here or in Foundry's own dialogs alike.
import {ID} from './id.mjs';
import {layerIds,layerMap,layerName,formerNames} from './layers.mjs';
import {clean} from './records.mjs';

const copy=value=>foundry.utils.deepClone(value);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Nested objects are merged by Foundry; a removed key needs a full replacement.
const replace=value=>foundry.data.operators.ForcedReplacement.create(value);
const SORT_STEP=100000,INHERIT=-1;

export const isMapJournal=journal=>typeof journal?.flags?.[ID]?.map?.image==='string';
// A duplicated journal carries the same image: the oldest one stays in charge.
export function mapJournal(map) {
  let found;
  const age=journal=>journal._stats?.createdTime ?? 0;
  for(const journal of game.journal) {
    if(!isMapJournal(journal) || journal.flags[ID].map.image!==map)continue;
    if(!found || age(journal)<age(found) || (age(journal)===age(found) && journal.id<found.id))found=journal;
  }
  return found;
}
function mapName(map) {
  const layer=layerIds.find(id=>layerMap(id)===map);
  if(layer)return layerName(layer,game.settings.get(ID,'language'));
  const file=map.split('/').at(-1).replace(/\.\w+$/,'');
  try {return decodeURIComponent(file) || map;} catch {return file;}
}

// A journal still named by an earlier version takes the present title of its map.
export async function renameJournals() {
  for(const layer of Object.keys(formerNames)) {
    const journal=mapJournal(layerMap(layer));
    if(!journal)continue;
    const used=formerNames[layer].indexOf(journal.name);
    if(used>=0)await journal.update({name:layerName(layer,used?'uk':'ru')});
  }
}

// The journals of the maps share one folder. Its id is remembered: a GM who deletes the
// folder or moves a journal out of it has the last word.
let making;
async function makeFolder() {
  const folder=await Folder.create({name:'GEM · Maps',type:'JournalEntry',color:'#1f5d50'});
  await game.settings.set(ID,'journalFolder',folder.id);
  return folder.id;
}
async function journalFolder() {
  if(!game.user.isGM)return null;
  const known=game.settings.get(ID,'journalFolder');
  if(known)return game.folders.get(known)?.id ?? null;
  return making ??= makeFolder().finally(()=>{making=undefined;});
}
// Worlds of earlier versions keep the journals in the root: they move once.
export async function collectJournals() {
  if(game.settings.get(ID,'journalFolder'))return 0;
  const loose=game.journal.filter(journal=>isMapJournal(journal) && !journal.folder);
  if(!loose.length)return 0;
  const folder=await journalFolder();
  await JournalEntry.updateDocuments(loose.map(journal=>({_id:journal.id,folder})));
  return loose.length;
}

// The module distinguishes no access, view and owner.
const level=value=>value>=3?3:value===2?2:0;
const isGM=id=>Boolean(game.users.find(user=>user.id===id)?.isGM);
export function readOwnership(document) {
  const own=document.ownership ?? {},parent=document.parent?.ownership ?? {};
  const inherited=id=>parent[id] ?? parent.default ?? 0;
  const inherits=(own.default ?? 0)===INHERIT;
  const result={default:level(inherits?parent.default ?? 0:own.default ?? 0)};
  for(const id of new Set([...Object.keys(own),...(inherits?Object.keys(parent):[])])) {
    if(id==='default' || isGM(id))continue;
    const value=own[id] ?? INHERIT;
    result[id]=level(value===INHERIT?inherited(id):value);
  }
  return result;
}
// Foundry records the creating GM as an owner; keep such entries as they are.
const writeOwnership=(document,ownership)=>replace({...Object.fromEntries(Object.entries(document.ownership ?? {}).filter(([id])=>id!=='default' && isGM(id))),...ownership});

const pageName=record=>{
  const name=record.ru?.name?.trim() || record.en || '—';
  return record.en && !record.omitEnglish?name+' ('+record.en+')':name;
};
function pageData(record) {
  const {ru,uk,ownership,notes,notesUk,map,...point}=record;
  return {name:pageName(record),content:ru?.text ?? '',ownership:ownership ?? {default:0},point:{...point,uk:{name:uk?.name ?? '',text:uk?.text ?? ''}}};
}
const newPage=(record,sort)=>{
  const data=pageData(record);
  return {name:data.name,type:'text',sort,ownership:data.ownership,text:{format:1,content:data.content},flags:{[ID]:{point:data.point}}};
};
// Notes are a separate closed page: opening a location never reveals them.
const notesName=record=>pageName(record)+' — заметки ведущего';
const notesPage=(record,sort)=>({name:notesName(record),type:'text',sort,title:{show:true,level:2},ownership:{default:0},text:{format:1,content:record.notes},flags:{[ID]:{notesFor:record.id,...(record.notesUk?{uk:record.notesUk}:{})}}});

export function readPages(journal,map) {
  const points=new Map(),notes=new Map();
  for(const page of [...(journal?.pages ?? [])].sort((a,b)=>a.sort-b.sort)) {
    const flags=page.flags?.[ID];
    if(typeof flags?.notesFor==='string'){(notes.get(flags.notesFor) ?? notes.set(flags.notesFor,[]).get(flags.notesFor)).push(page);continue;}
    const point=clean(flags?.point);if(!point)continue;
    // A page duplicated in Foundry becomes a location of its own.
    if(!point.id || points.has(point.id))Object.assign(point,{id:'custom-'+page.id,custom:true});
    const suffix=' ('+point.en+')';
    const name=point.en && page.name.endsWith(suffix)?page.name.slice(0,-suffix.length):page.name;
    points.set(point.id,{page,record:{...point,map,ru:{name,text:page.text?.content ?? ''},uk:{name:point.uk.name || name,text:point.uk.text},ownership:readOwnership(page)}});
  }
  if(game.user.isGM)for(const [id,{record}]of points) {
    const page=notes.get(id)?.find(page=>page.type==='text');
    if(!page)continue;
    record.notes=page.text?.content ?? '';
    if(typeof page.flags[ID].uk==='string')record.notesUk=page.flags[ID].uk;
  }
  return {points,notes};
}
// Settings of the map itself, without reading every page.
export function readSettings(journal) {
  const {image,version,...settings}=copy(journal.flags[ID].map);
  return {...settings,ownership:readOwnership(journal)};
}
export const readMap=(journal,map)=>({...readSettings(journal),points:Object.fromEntries([...readPages(journal,map).points].map(([id,{record}])=>[id,record]))});
export const locationPage=(map,id)=>readPages(mapJournal(map),map).points.get(id)?.page;
export const notesPages=(map,id)=>readPages(mapJournal(map),map).notes.get(id) ?? [];

const settingsFlag=(map,{points,ownership,...settings})=>({version:1,image:map,...settings});
// `attachments` carries further journal pages of a location, keyed by its ID.
export async function createMap(map,value,attachments=new Map()) {
  let sort=0;const pages=[];
  for(const record of Object.values(value.points)) {
    pages.push(newPage(record,sort+=SORT_STEP));let extra=sort;
    if(record.notes)pages.push(notesPage(record,++extra));
    for(const page of attachments.get(record.id) ?? [])pages.push({...page,sort:++extra,title:{...page.title,level:2},ownership:{default:0},flags:{...page.flags,[ID]:{notesFor:record.id}}});
  }
  return JournalEntry.create({name:mapName(map),folder:await journalFolder(),ownership:value.ownership,flags:{[ID]:{map:settingsFlag(map,value)}},pages});
}
export function pageChanges(page,before,after) {
  const old=pageData(before),next=pageData(after),changes={};
  if(old.name!==next.name)changes.name=next.name;
  if(old.content!==next.content)changes.text={format:1,content:next.content};
  if(!same(old.point,next.point))changes.flags={[ID]:{point:replace(next.point)}};
  if(!same(old.ownership,next.ownership))changes.ownership=writeOwnership(page,next.ownership);
  return changes;
}
// Writes only what changed, as one all-or-nothing operation.
export async function writeMap(map,before,after) {
  const journal=mapJournal(map);
  if(!journal)return createMap(map,after);
  const {points,notes}=readPages(journal,map),operations=[],create=[],updates=[],ids=[];
  const entry={};
  if(!same(settingsFlag(map,before),settingsFlag(map,after)))entry.flags={[ID]:{map:replace(settingsFlag(map,after))}};
  if(!same(before.ownership,after.ownership))entry.ownership=writeOwnership(journal,after.ownership);
  if(Object.keys(entry).length)operations.push({action:'update',documentName:'JournalEntry',updates:[{_id:journal.id,...entry}]});
  let sort=Math.max(0,...[...journal.pages].map(page=>page.sort));
  for(const [id,record]of Object.entries(after.points)) {
    const page=points.get(id)?.page;let own=page?.sort;
    if(!page)create.push(newPage(record,own=sort+=SORT_STEP));
    else {const changes=pageChanges(page,before.points[id],record);if(Object.keys(changes).length)updates.push({_id:page.id,...changes});}
    // Notes keep the name of their location unless the GM renamed them.
    const saved=notes.get(id)?.find(page=>page.type==='text'),change={};
    if(page && saved && saved.name===notesName(before.points[id]) && saved.name!==notesName(record))change.name=notesName(record);
    const rewritten=record.notes!==undefined && (record.notes!==before.points[id]?.notes || record.notesUk!==before.points[id]?.notesUk);
    if(saved && rewritten)Object.assign(change,{text:{format:1,content:record.notes},...(record.notesUk===undefined?{}:{flags:{[ID]:{uk:record.notesUk}}})});
    if(Object.keys(change).length)updates.push({_id:saved.id,...change});
    if(!saved && rewritten && record.notes)create.push(notesPage(record,own+1));
  }
  for(const [id,{page}]of points)if(!(id in after.points))ids.push(page.id,...(notes.get(id) ?? []).map(page=>page.id));
  if(create.length)operations.push({action:'create',documentName:'JournalEntryPage',data:create,parent:journal});
  if(updates.length)operations.push({action:'update',documentName:'JournalEntryPage',updates,parent:journal});
  if(ids.length)operations.push({action:'delete',documentName:'JournalEntryPage',ids,parent:journal});
  if(operations.length)await foundry.documents.modifyBatch(operations);
}
