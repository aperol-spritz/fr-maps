import {ID,ROOT} from './id.mjs';
export const CITY_MAP=ROOT+'assets/neverwinter.webp';
export const EVERNIGHT_MAP=ROOT+'assets/evernight.jpg';
export const UNDERGROUND_MAP=ROOT+'assets/under-neverwinter.webp';
// The picture that comes with a layer; the reference locations belong to it.
export const bundledMaps={evernight:EVERNIGHT_MAP,city:CITY_MAP,underground:UNDERGROUND_MAP};
export const layerIds=['evernight','city','underground'];
export const currentLayer=()=>game.settings.get(ID,'activeLayer') || 'city';
export const layerMap=id=>id==='evernight'?(game.settings.get(ID,'evernightMap') || EVERNIGHT_MAP):id==='underground'?(game.settings.get(ID,'undergroundMap') || UNDERGROUND_MAP):(game.settings.get(ID,'baseMap') || CITY_MAP);
export const knownMap=map=>layerIds.some(id=>layerMap(id)===map);
// Titles that earlier versions gave to the journal of a map.
export const formerNames={underground:['Канализации, тоннели и пещеры','Каналізації, тунелі й печери']};
export const layerName=(id,lang='ru')=>(lang==='uk'?{city:'Невервінтер (Neverwinter)',evernight:'Евернайт (Evernight)',underground:'Підземелля'}:{city:'Невервинтер (Neverwinter)',evernight:'Эвернайт (Evernight)',underground:'Подземелья'})[id];
