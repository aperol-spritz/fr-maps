import {linkNames} from './wiki.mjs';
import {cityYear,layerCity} from './layers.mjs';
// Location records: conversion of plain reference texts and validation of
// data that a page owner could have changed outside this module.
export const categories=['landmark','temple','water','inn','district','shop','service','settlement','ruin','nature'];
export const escapeHTML=text=>String(text ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const paragraph=text=>'<p>'+escapeHTML(text).replaceAll('\n','<br>')+'</p>';
const order=['lore','description','services','details','organizations','reconstruction'];
const headings={
  ru:{services:'Услуги',organizations:'Организации и 1492 год',reconstruction:'Реконструкция на 1492 год'},
  uk:{services:'Послуги',organizations:'Організації та 1492 рік',reconstruction:'Реконструкція на 1492 рік'}
};
const paragraphs=text=>text.split(/\n\s*\n/).filter(part=>part.trim()).map(part=>paragraph(part.trim())).join('');
// Bundled places keep separate plain paragraphs; a page holds one rich text.
export function composeText(local,language) {
  if(typeof local?.text==='string')return local.text;
  return order.filter(field=>typeof local?.[field]==='string' && local[field].trim()).map(field=>{
    const title=headings[language][field];
    if(field==='services')return '<p><strong>'+title+':</strong> '+escapeHTML(local[field]).replaceAll('\n','<br>')+'</p>';
    return (title?'<h3>'+title+'</h3>':'')+paragraphs(local[field]);
  }).join('');
}
// The text of a bundled place as its page shows it: every canon name leads to
// the wiki once. Texts written in the world are never linked.
export const pageText=(place,language,seen)=>linkNames(composeText(place[language],language),language,seen,place.layer);
const otherLanguage=language=>language==='uk'?'ru':'uk';
// A map may be written in one language only: the other one shows the same text.
export const proseFor=(place,language,seen)=>pageText(place,language,seen) || pageText(place,otherLanguage(language),seen);
const noteTitles={
  ru:{description:'Описание',services:'Услуги',history:'История',reconstruction:'Реконструкция для'},
  uk:{description:'Опис',services:'Послуги',history:'Історія',reconstruction:'Реконструкція для'}
};
export const noteParts=Object.keys(noteTitles.ru);
// Reference notes for the GM, as prose: what players do not know about the place,
// its history and, where no source tells, a reconstruction of how it stands in
// the year of play.
export function composeNotes(local,language,year=1492) {
  const notes=local?.gm;
  if(!notes)return '';
  return noteParts.filter(part=>typeof notes[part]==='string' && notes[part].trim()).map(part=>part==='services'?
    '<p><strong>'+noteTitles[language][part]+':</strong> '+escapeHTML(notes[part])+'</p>':
    '<p><strong>'+noteTitles[language][part]+(part==='reconstruction'?' '+year:'')+'</strong></p>'+paragraphs(notes[part])).join('');
}
// Where the GM can read more about a bundled place. A printed book has no address
// and is only named.
export function composeSources(sources,language) {
  const links=(sources ?? []).filter(source=>source?.label && (source.url===undefined || /^https:\/\//.test(source.url))).map(source=>'<li>'+(source.url?'<a href="'+escapeHTML(source.url)+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(source.label)+'</a>':escapeHTML(source.label))+'</li>');
  return links.length?'<p><strong>'+(language==='uk'?'Джерела':'Источники')+'</strong></p><ul>'+links.join('')+'</ul>':'';
}
// The complete GM notes of a bundled place, as they are stored on its notes
// page. They are read under the text, so they link only what the text did not.
export function guideText(place,language) {
  const own=place?.[language]?.gm?language:otherLanguage(language),seen=new Set();
  if(place?.[language])proseFor(place,language,seen);
  const notes=linkNames(composeNotes(place?.[own],language,cityYear(layerCity(place?.layer ?? 'city'))),own,seen,place?.layer);
  return notes && notes+composeSources(place.sources,language);
}
// Reference texts are compared without markup and spacing: an editor may
// rewrite both without anyone changing a word. Links count: where the prose
// leads is a part of what the module, or the GM, has written.
const entities={amp:'&',lt:'<',gt:'>',quot:'"','#39':"'",nbsp:' '};
export const plainText=html=>String(html ?? '').replace(/<\/?a\b[^>]*>/gi,'').replace(/<[^>]*>/g,' ').replace(/&(amp|lt|gt|quot|#39|nbsp);/g,(_,name)=>entities[name]).replace(/\s+/g,' ').trim();
const proseLinks=html=>[...String(html ?? '').replace(/<li\b[\s\S]*?<\/li>/gi,'').matchAll(/<a\b[^>]*?\shref="([^"]*)"/gi)].map(([,address])=>'\n'+address).join('');
export function textHash(html) {
  let a=0xdeadbeef,b=0x41c6ce57;
  for(const char of plainText(html)+proseLinks(html)){const code=char.codePointAt(0);a=Math.imul(a^code,2654435761);b=Math.imul(b^code,1597334677);}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);
  b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
  return (4294967296*(2097151&b)+(a>>>0)).toString(36);
}
// `history` lists every reference text the module has shipped (see
// tools/text-history.mjs). A text found there was not written in the world.
export function knownTexts(history) {
  const any=new Set(history?.any ?? []);
  return (id,language,html)=>{const hash=textHash(html);return any.has(hash) || Boolean(history?.places?.[id]?.[language]?.includes(hash));};
}
// Words that find a location although they are not part of its name.
export const searchWords=local=>typeof local?.search==='string'?local.search:[local?.services,local?.organizations].filter(Boolean).join(' ');
// Records saved before 0.22.0 store plain paragraphs. `place` fills those that
// were added to the bundled data later; authored text is never replaced.
// `known(language,html)` tells whether a text is an earlier reference text:
// a record that holds nothing else receives the current reference text.
export function convertRecord(old,place,known) {
  const {ru,uk,map,lastMove,...rest}=old;
  const local=language=>{
    const own={...(old[language] ?? {})};
    if(!place || typeof own.text==='string')return own;
    const written=order.filter(field=>typeof own[field]==='string' && own[field].trim());
    if(known && written.every(field=>known(language,paragraph(own[field]))))return {...place[language],name:own.name ?? place[language]?.name};
    for(const field of order)if(own[field]===undefined && place[language]?.[field])own[field]=place[language][field];
    return own;
  };
  const texts={ru:local('ru'),uk:local('uk')};
  return {...rest,search:rest.search ?? {ru:searchWords(texts.ru),uk:searchWords(texts.uk)},
    ru:{name:texts.ru.name ?? rest.en ?? '',text:composeText(texts.ru,'ru')},uk:{name:texts.uk.name ?? '',text:composeText(texts.uk,'uk')}};
}
export function isBlank(html) {
  const body=new DOMParser().parseFromString(html ?? '','text/html').body;
  return !body.textContent.trim() && !body.querySelector('img,video,audio,iframe,hr,table');
}
// One text may serve both languages until the other one is written.
export const textFor=(place,language)=>{
  return place[language]?.text || place[otherLanguage(language)]?.text || '';
};
export const notesFor=(record,language)=>(language==='uk' && record?.notesUk) || record?.notes || '';
const object=value=>value && typeof value==='object' && !Array.isArray(value);
const string=value=>typeof value==='string'?value:'';
const strings=value=>Array.isArray(value)?value.filter(item=>typeof item==='string'):[];
const percent=value=>Number.isFinite(value)?Math.max(0,Math.min(100,value)):50;
const validId=value=>typeof value==='string' && /^[\w-]{1,96}$/.test(value) && !['__proto__','constructor','prototype'].includes(value);
const validAsset=value=>/^(modules|worlds|assets|icons|systems)\//.test(value) && !value.includes('..') && !/[<>\\\x00-\x1f]/.test(value);
export function clean(source) {
  if(!object(source))return;
  const point=foundry.utils.deepClone(source);
  Object.assign(point,{id:validId(point.id)?point.id:'',x:percent(point.x),y:percent(point.y),en:string(point.en),
    category:categories.includes(point.category)?point.category:'landmark',aliases:strings(point.aliases),related:strings(point.related),
    uk:{name:string(point.uk?.name),text:string(point.uk?.text)},search:{ru:string(point.search?.ru),uk:string(point.search?.uk)}});
  if(point.asset!==undefined && !validAsset(string(point.asset)))point.asset='';
  if(point.shape!=null && !(Array.isArray(point.shape.points) && point.shape.points.every(p=>Array.isArray(p) && p.length===2 && p.every(Number.isFinite))))point.shape=null;
  for(const field of ['period','position','regionLabel'])if(point[field]!==undefined && !object(point[field]))delete point[field];
  return point;
}
