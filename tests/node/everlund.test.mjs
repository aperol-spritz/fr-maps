import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pageText,guideText} from '../../records.mjs';
import {journalOperations} from '../../tools/build-pack.mjs';
import {captionsOf} from '../../captions.mjs';
import {layerIds} from '../../layers.mjs';

const read=async name=>JSON.parse(await fs.readFile(new URL('../../data/'+name,import.meta.url)));
const places=await read('everlund.json'),languages=['ru','uk'];
const links=html=>new Set([...html.matchAll(/href="(https:\/\/forgottenrealms[^"]+)"/g)].map(match=>match[1]));
const all=(place,language)=>[place[language].lore,place[language].services,...Object.values(place[language].gm ?? {})].filter(Boolean).join(' ');

test('Everlund cards follow the text rules and stay in 1479',()=>{
  assert.ok(places.length>=40);
  for(const place of places)for(const language of languages){
    const text=place[language],prose=[text.lore,text.gm.description,text.services].filter(Boolean).join(' '),words=prose.split(/\s+/u).length,summary=text.lore.split(/\s+/u).length;
    assert.ok(words>=60 && words<=200,`${place.id}/${language}: ${words} words`);
    assert.equal(text.description,undefined,place.id+' keeps the full description for the GM');
    assert.ok(summary>=10 && summary<=110,`${place.id}/${language}: summary of ${summary} words`);
    assert.doesNotMatch(prose,/реконструкц|сохраняем|допускаем|принимаем|ведущий|ведучий|\bMMO\b|Вики |Вікі /iu,place.id);
    assert.doesNotMatch(all(place,language),/\b(?:14[89]\d|15\d\d)\b/,place.id+' mentions a later year');
  }
});
test('Everlund places have their own ids, stay on their map and link the same articles in both languages',async()=>{
  const others=(await Promise.all(['places.json','underground.json','baldurs-gate.json','high-forest.json'].map(read))).flat().map(place=>place.id);
  assert.equal(new Set([...others,...places.map(place=>place.id)]).size,others.length+places.length);
  for(const place of places){
    assert.ok(place.id.startsWith('ev-') && place.layer==='everlund',place.id);
    for(const [x,y] of [[place.x,place.y],...(place.shape?.points ?? [])])assert.ok(x>=0 && x<=100 && y>=0 && y<=100,place.id);
    for(const text of [pageText,guideText])assert.deepEqual(links(text(place,'ru')),links(text(place,'uk')),place.id);
    for(const language of languages)assert.doesNotMatch(pageText(place,language)+guideText(place,language),/wiki\/[^"]*(?:Neverwinter|Baldur)/,place.id);
  }
});
test('canon places carry sources and history, the owner’s own places only a description for the GM',()=>{
  assert.ok(places.some(place=>place.authored));
  for(const place of places){
    if(!place.authored){assert.ok(place.article && place.sources.length && languages.every(language=>place[language].gm.history && place[language].gm.reconstruction),place.id);continue;}
    assert.ok(!place.en && place.omitEnglish && !place.article && !place.sources.length,place.id);
    for(const language of languages)assert.deepEqual(Object.keys(place[language].gm),['description'],place.id);
  }
  const pages=journalOperations(places,'everlund').filter(({key})=>key.startsWith('!journal.pages!')).map(({value})=>value);
  const page=id=>pages.find(({flags})=>flags['gem-maps'].key===id);
  assert.doesNotMatch(page('ev-red-house').text.content,/Источники|<strong>История|Реконструкция/);assert.equal(page('ev-red-house').name,'Красный дом');
  assert.match(page('ev-moongleam').text.content,/Источники/);assert.equal(page('ev-moongleam').name,'Башня Лунного Сияния (Moongleam Tower)');
  const mixed=places.map(place=>place.id==='ev-red-house'?{...place,en:'Red House'}:place);
  assert.throws(()=>journalOperations(mixed,'everlund'),/marked differently/);
});
test('names on the map lie inside it in both languages',()=>{
  assert.ok(captionsOf('everlund').length>=20);assert.deepEqual(captionsOf('city'),[]);
  // Many names of the forest's neighbours are spelled the same in both languages.
  for(const layer of layerIds)for(const [ru,uk,x,y,angle,size] of captionsOf(layer)){
    assert.ok(ru && uk && (ru!==uk || layer==='high-forest'),ru+' is not translated');assert.ok(x>0 && x<100 && y>0 && y<100 && Math.abs(angle)<=90 && size>0,ru);
  }
});
