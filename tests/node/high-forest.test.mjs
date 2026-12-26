import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pageText,proseFor,guideText} from '../../records.mjs';
import {journalOperations} from '../../tools/build-pack.mjs';
import {captionsOf} from '../../captions.mjs';
import {groupedPlaces} from '../../list-groups.mjs';

const read=async name=>JSON.parse(await fs.readFile(new URL('../../data/'+name,import.meta.url)));
const places=await read('high-forest.json'),canon=places.filter(place=>!place.authored),ids=new Set(places.map(place=>place.id));
const words=text=>text.split(/\s+/u).length;
const pages=journalOperations(places,'high-forest').filter(({key})=>key.startsWith('!journal.pages!')).map(({value})=>value);
const page=id=>pages.find(({flags})=>flags['gem-maps'].key===id);

test('players read only a short text, the GM reads the whole description',()=>{
  assert.ok(canon.length>=100);
  for(const {id,ru} of places){
    const open=[ru.lore,ru.services].filter(Boolean).join(' '),closed=Object.values(ru.gm ?? {}).join(' ');
    assert.deepEqual(Object.keys(ru).filter(key=>!['name','lore','services','gm'].includes(key)),[],id);
    assert.ok(words(ru.lore)>=10 && words(ru.lore)<=60,`${id}: ${words(ru.lore)} words for players`);
    assert.doesNotMatch(open,/реконструкц|сохраняем|допускаем|принимаем|ведущий|\bMMO\b|Вики /iu,id);
    assert.doesNotMatch(open+' '+closed,/\b(?:14[89]\d|15\d\d)\b/,id+' mentions a later year');
  }
  for(const {id,ru} of canon){
    assert.ok(ru.gm.history && ru.gm.reconstruction,id);
    assert.ok(words(ru.gm.description)>=30 && words(ru.gm.description)<=200,`${id}: ${words(ru.gm.description)} words for the GM`);
  }
  const armory=page('hf-dlardrageth-armory').text.content,[open,closed]=armory.split('<section class="secret"');
  assert.doesNotMatch(open,/фей’ри|демон|Аривандаар/);assert.match(closed,/<strong>Описание<\/strong>.*Аривандаар.*<strong>История<\/strong>/s);
});
test('the forest is written in Russian, Ukrainian shows the same texts',()=>{
  assert.ok(places.every(({uk})=>uk.name && Object.keys(uk).length===1));
  assert.equal(journalOperations(places,'high-forest').filter(({key})=>key.startsWith('!journal!')).length,1);
  const [place]=canon;assert.equal(pageText(place,'uk'),'');assert.equal(proseFor(place,'uk'),pageText(place,'ru'));assert.match(guideText(place,'uk'),/<strong>Опис<\/strong>/);
});
test('places of the High Forest have their own ids and stay on the map',async()=>{
  const others=(await Promise.all(['places.json','underground.json','baldurs-gate.json','everlund.json'].map(read))).flat().map(place=>place.id);
  assert.equal(new Set([...others,...ids]).size,others.length+places.length);
  for(const place of places){
    assert.ok(place.id.startsWith('hf-') && place.layer==='high-forest',place.id);
    for(const [x,y] of [[place.x,place.y],...(place.shape?.points ?? [])])assert.ok(x>=0 && x<=100 && y>=0 && y<=100,place.id);
    for(const id of [...place.related,...(place.district?[place.district]:[])])assert.ok(ids.has(id) && id!==place.id,place.id+' → '+id);
    assert.doesNotMatch(pageText(place,'ru')+guideText(place,'ru'),/wiki\/[^"]*(?:Neverwinter|Baldur)/,place.id);
  }
});
test('canon names its sources, the owner’s own places carry none',()=>{
  const bookOnly=canon.filter(place=>!place.article),authored=places.filter(place=>place.authored);assert.ok(bookOnly.length && authored.length);
  for(const place of bookOnly)assert.ok(place.en && place.sources.every(source=>source.label),place.id);
  for(const place of authored)assert.ok(!place.en && place.omitEnglish && !place.article && !place.sources?.length && !place.ru.gm?.history && !place.ru.gm?.reconstruction,place.id);
  assert.match(page('hf-lhuve').text.content,/Источники.*High Forest Factbook/s);assert.doesNotMatch(page('hf-lhuve').text.content,/undefined/);
  assert.match(page('hf-loudwater').text.content,/wiki\/Loudwater/);
  assert.equal(page('hf-fao').name,'Деревня Фао');assert.doesNotMatch(page('hf-fao').text.content,/Источники/);assert.match(page('hf-fao').text.content,/class="secret"/);
  const changed=(id,extra)=>places.map(place=>place.id===id?{...place,...extra}:place);
  assert.throws(()=>journalOperations(changed('hf-lhuve',{sources:[]}),'high-forest'),/marked differently/);
  assert.throws(()=>journalOperations(changed('hf-fao',{en:'Fao'}),'high-forest'),/marked differently/);
});
test('the lists of wild country speak of regions and settlements',()=>{
  const groups=groupedPlaces(places,'ru',true);
  assert.deepEqual(groups.slice(0,3).map(({title})=>title),['Области леса','Города и поселения','Руины и подземелья']);
  assert.equal(groups.reduce((sum,group)=>sum+group.places.length,0),places.length);
  assert.ok(captionsOf('high-forest').length>=15);
});
