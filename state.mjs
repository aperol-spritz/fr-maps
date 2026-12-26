import {ID} from './id.mjs';
import {layerMap,currentLayer,CITY_MAP} from './layers.mjs';
import {defaultMaps} from './defaults.mjs';
import {mapJournal,readMap,readSettings,readPages,writeMap,pageChanges} from './storage.mjs';
import {pageText,searchWords,guideText,textHash} from './records.mjs';
import {groupedPlaces} from './list-groups.mjs';
export {ID};
export const BUNDLED_MAP=CITY_MAP;
export const mapPath=(layer=currentLayer())=>layerMap(layer);
export const copy=value=>foundry.utils.deepClone(value);
export const defaults=map=>({color:'#a94328',size:34,ownership:{default:0},...copy(defaultMaps[map]??{})});
// Settings, characters and published drawings of a map, without its locations.
export const mapSettingsOf=map=>{const journal=mapJournal(map);return {...defaults(map),...(journal?readSettings(journal):{})};};
export const mapState=map=>{const journal=mapJournal(map);return {points:{},...defaults(map),...(journal?readMap(journal,map):{})};};
export const permission=(ownership,user=game.user)=>user.isGM?3:Number(ownership?.[user.id] ?? ownership?.default ?? 0);
export const canViewMap=(map=mapPath())=>permission(mapSettingsOf(map).ownership)>=2;
export const canMove=place=>permission(place.record?.ownership)>=3 && (game.user.isGM || place.keepMarker || !(place.area || place.territoryOnly || place.shape?.points?.length>=3));
export const canEditLocation=place=>canMove(place) && (place.keepMarker || !(place.area || place.territoryOnly || place.shape?.points?.length>=3));
let writes=Promise.resolve();
export function updateMap(map,mutate) {
  const work=writes.catch(()=>{}).then(async()=>{
    if(!game.user.isGM) throw Error('Требуются права ведущего');
    // Writing before the older records are converted would hide them.
    if(game.settings.get(ID,'storageVersion')<1)throw Error('Данные карты ещё не перенесены в журналы. Перезагрузите Foundry под ведущим.');
    const before=mapState(map),current=copy(before);
    if(await mutate(current)===false) return;
    await writeMap(map,before,current);
  });
  writes=work;
  return work;
}
export function recordFor(place,map) {
  const existing=mapState(map).points[place.id];
  if(existing) {
    if(existing.shape===undefined && place.shape) existing.shape=copy(place.shape);
    return existing;
  }
  return newRecord(place,map);
}
// What the module says about a place besides its texts. `base` remembers these
// values, so a later version can correct what nobody changed in the world.
const placement=['x','y','en','category','aliases','asset','color','size','period','position','related','district','shape','territoryOnly','keepMarker','omitEnglish','regionOrder','regionLabel'];
const print=value=>textHash(JSON.stringify(value ?? null));
function newRecord(place,map) {
  const local=language=>({name:place[language].name,text:pageText(place,language)});
  const record={id:place.id,custom:Boolean(place.custom || place.area),area:place.area,map,
    x:place.x,y:place.y,en:place.en,category:place.category,ru:local('ru'),uk:local('uk'),search:{ru:searchWords(place.ru),uk:searchWords(place.uk)},
    aliases:place.aliases ?? [],asset:place.asset ?? '',color:place.color??null,size:place.size??null,period:place.period,position:copy(place.position),related:place.related ?? [],district:place.district,
    shape:place.shape?copy(place.shape):place.shape,territoryOnly:Boolean(place.territoryOnly),keepMarker:Boolean(place.keepMarker),omitEnglish:Boolean(place.omitEnglish),regionOrder:place.regionOrder ?? 0,regionLabel:copy(place.regionLabel ?? {enabled:false,audience:'all',size:16}),ownership:{default:0}};
  const notes=guideText(place,'ru');
  if(notes)Object.assign(record,{notes,...(place.uk.gm?{notesUk:guideText(place,'uk')}:{})});
  if(!record.custom)record.base={name:print([record.ru.name,record.uk.name]),...Object.fromEntries(placement.map(field=>[field,print(record[field])]))};
  return record;
}
// Every bundled place gets its page in the journal of the map, with the notes
// next to it. Pages that exist keep their texts, position and access.
export async function fillJournal(base,map) {
  let added=0;
  if(base.length)await updateMap(map,current=>{
    let changed=false;
    for(const place of groupedPlaces(base).flatMap(group=>group.places)) {
      const fresh=newRecord(place,map),record=current.points[place.id];
      if(!record){current.points[place.id]=fresh;added++;changed=true;continue;}
      if(record.custom)continue;
      if(record.notes===undefined && fresh.notes){Object.assign(record,{notes:fresh.notes,notesUk:fresh.notesUk});changed=true;}
      const known=record.base;
      if(!known || typeof known!=='object')continue;
      const follows=(field,own)=>known[field]===print(own) && known[field]!==fresh.base[field];
      for(const field of placement)if(follows(field,record[field])){record[field]=fresh[field];known[field]=fresh.base[field];changed=true;}
      if(follows('name',[record.ru.name,record.uk.name])){record.ru.name=fresh.ru.name;record.uk.name=fresh.uk.name;known.name=fresh.base.name;changed=true;}
    }
    return changed;
  });
  return added;
}
export function patchPoint(place,map,patch) {
  return updateMap(map,current=>{current.points[place.id]={...recordFor(place,map),...copy(patch)};});
}
export function removePoint(id,map) {return updateMap(map,current=>{delete current.points[id];});}
export function syncTerritoryDefaults(base,map) {
  return updateMap(map,current=>{
    let changed=false;
    for(const source of base){const record=current.points[source.id];if(record && source.position && !record.position){record.position=copy(source.position);changed=true;}}
    for(const source of base.filter(p=>p.territoryOnly || p.keepMarker)) {
      const record=current.points[source.id];if(!record)continue;
      if(record.category!==source.category){record.category=source.category;changed=true;}
      // Only the old canonical title is renamed. Public prose, grants and
      // user-edited geometry remain the world's own data.
      if(source.id==='chasm' && record.en==='The Chasm' && record.ru?.name==='Запечатанный Разлом' && record.uk?.name==='Запечатаний Розлом') {
        record.en=source.en;record.ru.name=source.ru.name;record.uk.name=source.uk.name;changed=true;
      }
      // An area that gains a marker has never had one to move, so it takes the module's spot.
      if(source.keepMarker && !record.keepMarker && (record.x!==source.x||record.y!==source.y)){record.x=source.x;record.y=source.y;changed=true;}
      for(const field of ['territoryOnly','keepMarker','omitEnglish'])if(record[field]!==Boolean(source[field])){record[field]=Boolean(source[field]);changed=true;}
      if(source.shape && record.shape===undefined){record.shape=copy(source.shape);changed=true;}
    }
    return changed;
  });
}
export function accessiblePlaces(base,map) {
  const points=mapState(map).points;
  const own=record=>({...record,record,isCustom:Boolean(record.custom)});
  if(!game.user.isGM)return canViewMap(map)?Object.values(points).filter(record=>permission(record.ownership)>=2).map(own):[];
  const bundled=new Set(base.map(place=>place.id));
  return [...base.map(place=>{
    const record=points[place.id];
    if(!record)return {...place,aliases:place.aliases ?? [],isCustom:false};
    const {x,y,en,color,size,regionOrder,regionLabel}=record;
    return {...place,aliases:place.aliases ?? [],x,y,en,color:color===undefined?place.color:color,size:size===undefined?place.size:size,regionOrder,regionLabel,
      ru:{...place.ru,...record.ru},uk:{...place.uk,...record.uk},asset:record.asset ?? place.asset,position:record.position ?? place.position,
      shape:record.shape===undefined?place.shape:record.shape,isCustom:false,record};
  }),...Object.values(points).filter(record=>!bundled.has(record.id)).map(own)];
}
export function visibility(place) {
  const users=game.users.filter(user=>!user.isGM && permission(place.record?.ownership,user)>=2);
  const players=game.users.filter(u=>!u.isGM),level=Math.max(0,...players.map(u=>permission(place.record?.ownership,u)),players.length?0:Number(place.record?.ownership.default)||0);
  const partial=users.length>0 && users.length<players.length;
  const allOwners=players.length?players.every(user=>permission(place.record?.ownership,user)>=3):level>=3;
  return {open:level>=2,level,access:partial?'partial':allOwners?'owner':level>=2?'view':'none',names:users.map(user=>user.name)};
}
export const primaryGM=()=>game.users.filter(u=>u.active && u.isGM).sort((a,b)=>a.id.localeCompare(b.id))[0];
export function authenticatedRequest(flag,map,data) {
  if(!primaryGM())return Promise.reject(Error('Для сохранения нужен подключённый ведущий'));
  const nonce=foundry.utils.randomID();
  return new Promise((resolve,reject)=>{
    const check=()=>{const ack=mapSettingsOf(map).requestAcks?.[game.user.id];if(ack?.nonce===nonce){cleanup();ack.error?reject(Error(ack.error)):resolve();}};
    const hook=Hooks.on('updateJournalEntry',check),timer=setTimeout(()=>{cleanup();reject(Error('Ведущий не подтвердил действие'));},8000);
    function cleanup(){clearTimeout(timer);Hooks.off('updateJournalEntry',hook);}
    // Foundry merges nested flag objects. Replace only this request flag so a
    // previous rejected field cannot contaminate the next valid request.
    game.user.unsetFlag(ID,flag).then(()=>game.user.setFlag(ID,flag,{...copy(data),map,nonce})).then(check,error=>{cleanup();reject(error);});
  });
}
function publicPatch(patch) {
  if(!patch || typeof patch!=='object' || Array.isArray(patch) || Object.keys(patch).some(k=>!['x','y','color','size','asset','ru','uk'].includes(k)))throw Error('Недопустимое изменение локации');
  const result={};
  for(const key of ['x','y'])if(key in patch){if(!Number.isFinite(patch[key])||patch[key]<0||patch[key]>100)throw Error('Неверное положение локации');result[key]=patch[key];}
  if('color'in patch){if(patch.color!==null && !/^#[\da-f]{6}$/i.test(patch.color))throw Error('Неверный цвет');result.color=patch.color;}
  if('size'in patch){if(patch.size!==null && (!Number.isFinite(patch.size)||patch.size<20||patch.size>96))throw Error('Неверный размер');result.size=patch.size;}
  if('asset'in patch){if(typeof patch.asset!=='string'||patch.asset.length>1024||(patch.asset && (!/^(modules|worlds|assets|icons|systems)\//.test(patch.asset)||patch.asset.includes('..')||/[<>\\\x00-\x1f]/.test(patch.asset)||! /\.(jpe?g|png|gif|webp)$/i.test(patch.asset))))throw Error('Неверный путь к изображению');result.asset=patch.asset;}
  for(const lang of ['ru','uk'])if(lang in patch){if(typeof patch[lang]?.text!=='string' || patch[lang].text.length>200000)throw Error('Неверный публичный текст');result[lang]=patch[lang].text;}
  return result;
}
// Foundry itself lets the owner of a page update it: no connected GM is needed.
async function patchOwnPage(place,map,patch) {
  if(!canViewMap(map) || !canMove(place))throw Error('Нет владения этой локацией');
  const {page,record}=readPages(mapJournal(map),map).points.get(place.id) ?? {};
  if(!page?.isOwner)throw Error('Нет владения этой локацией');
  const {ru,uk,...rest}=publicPatch(patch),next={...record,...rest};
  if(ru!==undefined)next.ru={...record.ru,text:ru};
  if(uk!==undefined)next.uk={...record.uk,text:uk};
  const changes=pageChanges(page,record,next);
  if(Object.keys(changes).length)await page.update(changes);
}
export function editPublicLocation(place,map,patch) {
  if(!game.user.isGM)return patchOwnPage(place,map,patch);
  return updateMap(map,current=>{
    const record=current.points[place.id] ?? recordFor(place,map),{ru,uk,...rest}=patch;
    current.points[place.id]={...record,...copy(rest),ru:{...record.ru,...ru},uk:{...record.uk,...uk}};
  });
}
export async function movePoint(place,map,x,y) {
  if(!canViewMap(map) || !canMove(place)) throw Error('Нет права перемещать эту точку');
  const patch={x:Math.max(0,Math.min(100,x)),y:Math.max(0,Math.min(100,y))};
  return game.user.isGM?patchPoint(place,map,patch):patchOwnPage(place,map,patch);
}
export function registerState() {
  // Records of 0.21.0 and earlier: read once by migration.mjs, never written.
  game.settings.register(ID,'atlasState',{scope:'world',config:false,type:Object,default:{version:7,maps:{}}});
  game.settings.register(ID,'storageVersion',{scope:'world',config:false,type:Number,default:0});
  game.settings.register(ID,'journalFolder',{scope:'world',config:false,type:String,default:''});
  game.settings.register(ID,'drawings',{scope:'user',config:false,type:Object,default:{}});
  game.settings.register(ID,'legacyBackup',{scope:'user',config:false,type:Object,default:{}});
}
let drawingWrites=Promise.resolve();
export const strokes=map=>game.user.isGM?(game.settings.get(ID,'drawings')[map] ?? []):[];
export const sharedStrokes=map=>canViewMap(map)?Object.values(mapSettingsOf(map).publicDrawings ?? {}):[];
export const strokeKey=id=>game.user.id+'-'+id;
export function shareGroup(map,group,show) {
  if(!game.user.isGM)throw Error('Требуются права ведущего');
  const selected=strokes(map).filter(stroke=>(stroke.group || '')===group);
  return updateMap(map,current=>{
    current.publicDrawings ??= {};
    for(const stroke of selected) {
      const key=strokeKey(stroke.id);
      if(show)current.publicDrawings[key]={id:stroke.id,owner:game.user.id,points:copy(stroke.points),color:stroke.color,width:stroke.width,label:stroke.label ?? ''};
      else delete current.publicDrawings[key];
    }
  });
}
export function renameGroup(map,from,to) {
  to=String(to).trim();if(!to || to.length>80)throw Error('Введите название группы до 80 символов');
  return updateStrokes(map,list=>{for(const stroke of list)if((stroke.group || '')===from)stroke.group=to;});
}
export function removeGroup(map,group,removeStrokes=false) {
  return updateStrokes(map,list=>{for(let i=list.length-1;i>=0;i--)if((list[i].group || '')===group){if(removeStrokes)list.splice(i,1);else list[i].group='';}});
}
export async function shareStroke(map,id,show) {
  if(!game.user.isGM) throw Error('Требуются права ведущего');
  const stroke=strokes(map).find(stroke=>stroke.id===id);
  if(show && !stroke) throw Error('Рисунок не найден');
  return updateMap(map,current=>{
    current.publicDrawings ??= {};
    if(show) current.publicDrawings[strokeKey(id)]={id,owner:game.user.id,points:copy(stroke.points),color:stroke.color,width:stroke.width,label:stroke.label ?? ''};
    else delete current.publicDrawings[strokeKey(id)];
  });
}
export function updateStrokes(map,mutate) {
  const work=drawingWrites.catch(()=>{}).then(async()=>{
    if(!game.user.isGM) throw Error('Требуются права ведущего');
    const next=copy(game.settings.get(ID,'drawings'));
    const list=next[map] ??= [];
    mutate(list);
    await game.settings.set(ID,'drawings',next);
    const byId=new Map(list.map(stroke=>[stroke.id,stroke]));
    if(Object.values(mapSettingsOf(map).publicDrawings ?? {}).some(stroke=>stroke.owner===game.user.id)) {
      await updateMap(map,current=>{
        for(const [key,stroke] of Object.entries(current.publicDrawings ?? {}))
          if(stroke.owner===game.user.id) {
            const own=byId.get(stroke.id);
            if(!own)delete current.publicDrawings[key];
            else stroke.label=own.label ?? '';
          }
      });
    }
  });
  drawingWrites=work;
  return work;
}
