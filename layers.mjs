import {ID,ROOT} from './id.mjs';
export const CITY_MAP=ROOT+'assets/neverwinter.webp';
export const EVERNIGHT_MAP=ROOT+'assets/evernight.jpg';
export const UNDERGROUND_MAP=ROOT+'assets/under-neverwinter.webp';
export const BALDURS_GATE_MAP=ROOT+'assets/baldurs-gate.webp';
export const EVERLUND_MAP=ROOT+'assets/everlund.webp';
export const HIGH_FOREST_MAP=ROOT+'assets/high-forest.webp';
// `image` is the picture that comes with a layer; the reference locations belong
// to it. `setting` lets the GM choose another file. The identifiers are stored in
// worlds and in the reference data: never rename them.
const layers={
  evernight:{city:'neverwinter',image:EVERNIGHT_MAP,setting:'evernightMap',icon:'moon',ru:'Эвернайт (Evernight)',uk:'Евернайт (Evernight)',hint:{ru:'Другой план: Шадоуфелл',uk:'Інший план: Тіньопад'}},
  city:{city:'neverwinter',image:CITY_MAP,setting:'baseMap',icon:'sun',ru:'Невервинтер (Neverwinter)',uk:'Невервінтер (Neverwinter)'},
  underground:{city:'neverwinter',image:UNDERGROUND_MAP,setting:'undergroundMap',icon:'dungeon',ru:'Подземелья',uk:'Підземелля',hint:{ru:'Нижний уровень',uk:'Нижній рівень'}},
  'baldurs-gate':{city:'baldurs-gate',image:BALDURS_GATE_MAP,setting:'baldursGateMap',icon:'sun',ru:'Врата Балдура (Baldur’s Gate)',uk:'Брама Балдура (Baldur’s Gate)'},
  everlund:{city:'everlund',image:EVERLUND_MAP,setting:'everlundMap',icon:'sun',ru:'Эверлунд (Everlund)',uk:'Еверлунд (Everlund)'},
  'high-forest':{city:'high-forest',image:HIGH_FOREST_MAP,setting:'highForestMap',icon:'tree',ru:'Высокий лес (High Forest)',uk:'Високий ліс (High Forest)'}
};
// `main` is the layer that opens first, `year` the one its texts describe (DR).
// A `region` is wild country and not a city: its lists and headings are worded so.
export const cities={
  neverwinter:{main:'city',year:1492,ru:'Невервинтер',uk:'Невервінтер'},
  'baldurs-gate':{main:'baldurs-gate',year:1492,ru:'Врата Балдура',uk:'Брама Балдура'},
  everlund:{main:'everlund',year:1479,ru:'Эверлунд',uk:'Еверлунд'},
  'high-forest':{main:'high-forest',year:1479,region:true,ru:'Высокий лес',uk:'Високий ліс'}
};
export const layerIds=Object.keys(layers);
export const cityIds=Object.keys(cities);
export const bundledMaps=Object.fromEntries(layerIds.map(id=>[id,layers[id].image]));
// A layer remembered by the browser may belong to another version of the module.
export const currentLayer=()=>{const id=game.settings.get(ID,'activeLayer');return Object.hasOwn(layers,id)?id:'city';};
export const layerMap=id=>game.settings.get(ID,layers[id].setting) || layers[id].image;
export const layerCity=id=>layers[id].city;
export const layerIcon=id=>layers[id].icon;
export const cityLayers=city=>layerIds.filter(id=>layers[id].city===city);
export const cityName=(city,lang='ru')=>cities[city][lang==='uk'?'uk':'ru'];
export const cityYear=city=>cities[city].year;
export const isRegion=city=>Boolean(cities[city].region);
export const layerName=(id,lang='ru')=>layers[id]?.[lang==='uk'?'uk':'ru'];
export const layerHint=(id,lang='ru')=>layers[id].hint?.[lang==='uk'?'uk':'ru'];
export const knownMap=map=>layerIds.some(id=>layerMap(id)===map);
// The layer to show for a city: the one seen last, then the main one, then any
// other the user may open. Undefined when the whole city is closed to the user.
export const cityEntry=(city,last,allowed)=>[last,cities[city].main,...cityLayers(city)].find(id=>Object.hasOwn(layers,id ?? '') && layers[id].city===city && allowed(id));
// Titles that earlier versions gave to the journal of a map.
export const formerNames={underground:['Канализации, тоннели и пещеры','Каналізації, тунелі й печери']};
