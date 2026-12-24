// Location records: conversion of plain reference texts and validation of
// data that a page owner could have changed outside this module.
export const categories=['landmark','temple','water','inn','district','shop','service'];
export const escapeHTML=text=>String(text ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const paragraph=text=>'<p>'+escapeHTML(text).replaceAll('\n','<br>')+'</p>';
const order=['lore','description','services','details','organizations','reconstruction'];
const headings={
  ru:{services:'Услуги',organizations:'Организации и 1492 год',reconstruction:'Реконструкция на 1492 год'},
  uk:{services:'Послуги',organizations:'Організації та 1492 рік',reconstruction:'Реконструкція на 1492 рік'}
};
// Bundled places keep separate plain paragraphs; a page holds one rich text.
export function composeText(local,language) {
  if(typeof local?.text==='string')return local.text;
  return order.filter(field=>typeof local?.[field]==='string' && local[field].trim()).map(field=>{
    const title=headings[language][field];
    if(field==='services')return '<p><strong>'+title+':</strong> '+escapeHTML(local[field]).replaceAll('\n','<br>')+'</p>';
    return (title?'<h3>'+title+'</h3>':'')+paragraph(local[field]);
  }).join('');
}
// Words that find a location although they are not part of its name.
export const searchWords=local=>typeof local?.search==='string'?local.search:[local?.services,local?.organizations].filter(Boolean).join(' ');
// Records saved before 0.22.0 store plain paragraphs. `place` fills those that
// were added to the bundled data later; authored text is never replaced.
export function convertRecord(old,place) {
  const {ru,uk,map,lastMove,...rest}=old;
  const local=language=>{
    const own={...(old[language] ?? {})};
    if(place && typeof own.text!=='string')for(const field of order)if(own[field]===undefined && place[language]?.[field])own[field]=place[language][field];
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
  const other=language==='uk'?'ru':'uk';
  return place[language]?.text || place[other]?.text || '';
};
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
