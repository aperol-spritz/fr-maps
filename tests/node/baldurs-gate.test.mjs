import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pageText,guideText} from '../../records.mjs';

const read=async name=>JSON.parse(await fs.readFile(new URL('../../data/'+name,import.meta.url)));
const places=await read('baldurs-gate.json');
const links=html=>new Set([...html.matchAll(/href="(https:\/\/forgottenrealms[^"]+)"/g)].map(match=>match[1]));

test('Baldur’s Gate cards follow the text rules of the first city',()=>{
  assert.ok(places.length>=20);
  for(const place of places)for(const language of ['ru','uk']){
    const text=place[language],prose=[text.lore,text.gm.description,text.services].filter(Boolean).join(' '),words=prose.split(/\s+/u).length,summary=text.lore.split(/\s+/u).length;
    assert.ok(words>=60 && words<=200,`${place.id}/${language}: ${words} words`);
    assert.equal(text.description,undefined,place.id+' keeps the full description for the GM');
    assert.ok(summary>=10 && summary<=110,`${place.id}/${language}: summary of ${summary} words`);
    assert.ok(text.gm.history && text.gm.reconstruction && place.sources.length,place.id);
    assert.doesNotMatch(prose,/реконструкц|сохраняем|допускаем|принимаем|ведущий|ведучий|\bMMO\b|Вики |Вікі |\b(?:149[3-9]|15\d\d)\b/iu,place.id);
    assert.doesNotMatch(Object.values(text.gm).join(' '),/\b(?:149[3-9]|15\d\d)\b/,place.id+' contains a later event');
  }
});
test('Baldur’s Gate places have their own ids, stay on their map and link the same articles in both languages',async()=>{
  const others=(await Promise.all(['places.json','underground.json'].map(read))).flat().map(place=>place.id);
  assert.equal(new Set([...others,...places.map(place=>place.id)]).size,others.length+places.length);
  for(const place of places){
    assert.ok(place.id.startsWith('bg-') && place.layer==='baldurs-gate',place.id);
    for(const [x,y] of [[place.x,place.y],...(place.shape?.points ?? [])])assert.ok(x>=0 && x<=100 && y>=0 && y<=100,place.id);
    for(const text of [pageText,guideText])assert.deepEqual(links(text(place,'ru')),links(text(place,'uk')),place.id);
  }
});
test('the same word links to the article of its own city',()=>{
  const wide=places.find(place=>place.id==='bg-wide'),html=pageText(wide,'ru')+guideText(wide,'ru');
  assert.match(html,/wiki\/The_Watch"/);assert.doesNotMatch(html,/Neverwinter_Guard/);
  // No card of this city may send the reader to an article about Neverwinter.
  for(const place of places)for(const language of ['ru','uk'])assert.doesNotMatch(pageText(place,language)+guideText(place,language),/wiki\/[^"]*Neverwinter/,place.id);
});
test('a suburb surrounds the places that stand in it',()=>{
  const inside=({x,y},points)=>points.reduce((hit,[a,b],i)=>{const [c,d]=points.at(i-1);return (b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a?!hit:hit;},false),find=id=>places.find(place=>place.id===id);
  for(const [place,district] of [['whitkeep-hostel','whitkeep'],['hamhocks','sows-foot'],['last-hope','twin-songs'],['rivington-general','rivington'],['garynmor','stonyeyes'],['watch-citadel','citadel'],['oasis','little-calimshan'],['scarred-alley','norchapel'],['alabaster','tumbledown'],['wyrms-rock','wyrms-crossing'],['high-hall','temples'],['beloved-ranger','wide'],['elfsong','eastway']])
    assert.ok(inside(find('bg-'+place),find('bg-'+district).shape.points),place+' is outside '+district);
});
