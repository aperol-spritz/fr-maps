import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {journalOperations} from '../../tools/build-pack.mjs';
import {loreCases} from '../lore-summaries.mjs';

// Players read lore and services: what is obvious or commonly known. The full
// description belongs to the GM notes, which the compendium keeps secret.
test('player lore is developed prose, retains identities and excludes editorial instructions and later events',async()=>{
 const places=JSON.parse(await fs.readFile(new URL('../../data/places.json',import.meta.url)));
 const pages=journalOperations(places).filter(row=>row.key.startsWith('!journal.pages!'));
 for(const place of places)for(const language of ['ru','uk']){
  const local=place[language],prose=[local.lore,local.gm.description,local.services].filter(Boolean).join(' ');
  const words=prose.trim().split(/\s+/u).length;
  assert.ok(words>=60&&words<=200,`${place.id}/${language}: ${words} words`);
  assert.ok(local.gm.description,place.id+' needs developed location prose');
  for(const field of ['description','reconstruction','details','organizations'])assert.equal(local[field],undefined,place.id+' keeps editorial fields out of player copy');
  assert.doesNotMatch(prose,/реконструкц|сохраняем|допускаем|принимаем|ведущий|ведучий|MMORPG|\bMMO\b|Вики |Вікі |не (?:установлен|встановлен|подтвержд|підтвердж)|2026-\d\d-\d\d/iu);
  assert.doesNotMatch(prose,/\b(?:149[3-9]|15\d\d)\b/,place.id+' contains a later event');
  const journalId=createHash('sha256').update(language).digest('hex').slice(0,16);
  const compiled=pages.find(row=>row.key.startsWith('!journal.pages!'+journalId+'.')&&row.value.flags['gem-maps'].key===place.id);
  const html=compiled.value.text.content,paragraphs=local.gm.description.split('\n\n'),plain=html.replace(/<\/?a\b[^>]*>/g,''),open=html.replace(/<section class="secret"[\s\S]*?<\/section>/,'').replace(/<\/?a\b[^>]*>/g,'');
  assert.ok(open.includes('<p>'+local.lore+'</p>'),place.id+' summary');
  for(const paragraph of paragraphs)assert.ok(plain.includes('<p>'+paragraph+'</p>') && !open.includes(paragraph),place.id+' description');
  assert.ok(plain.indexOf(paragraphs[0])<plain.indexOf('<footer'));
  assert.equal(html.includes('<section class="secret"'),Boolean(local.gm),place.id+' GM notes');
  assert.doesNotMatch(open,/<strong>История<|<strong>Історія<|Реконструкция для 1492|Реконструкція для 1492/,place.id+' shows GM notes openly');
  assert.match(html,/<footer class="nw-journal-notes" style="font-size:0\.8em;/);
  assert.doesNotMatch(open,/<h3>|2026-\d\d-\d\d/);
 }
 const castle=places.find(p=>p.id==='castle');assert.doesNotMatch(castle.ru.lore+castle.ru.gm.description,/принимают в Зале|дела власти решают в Зале/);
 assert.match(places.find(p=>p.id==='lake').ru.lore,/1489/);
 assert.match(places.find(p=>p.id==='chasm-rift').ru.lore,/запечатан магией/);
 assert.match(places.find(p=>p.id==='shining-serpent').ru.lore,/разрушена.*1451/);
});

test('every city location has a short summary in each language and a stable compiled page',async()=>{
  const places=JSON.parse(await fs.readFile(new URL('../../data/places.json',import.meta.url)));
  assert.equal(places.length,101);
  const rows=journalOperations(places).filter(r=>r.key.startsWith('!journal.pages!'));
  assert.equal(rows.length,202);
  for(const place of places)for(const language of ['ru','uk']){
    const summary=place[language].lore;
    assert.ok(summary.trim().split(/\s+/u).length>=10,place.id+' needs actual lore');
    assert.ok(summary.trim().split(/\s+/u).length<=110,place.id+' should remain a short summary');
    assert.equal(rows.filter(r=>r.value.flags['gem-maps'].key===place.id).length,2);
  }
  for(const item of loreCases){
    const p=places.find(p=>p.id===item.id);assert.equal(p.period.status==='historical',item.historical);assert.equal(p.position.status,'overview');
    for(const language of ['ru','uk']){assert.match(p[language].lore,item.fact[language]);assert.match(p.period[language],item.era);assert.ok(p.period[language]);}
  }
  assert.ok(places.find(p=>p.id==='shining-serpent').y>50,'Reject northern website coordinate conflicting with historical district');
  const candidates=JSON.parse(await fs.readFile(new URL('../../data/forgottenmaps-candidates.json',import.meta.url)));
  for(const item of loreCases)if(!item.outsideCatalogue)assert.equal(candidates.features.find(f=>f.moduleId===item.id)?.status,'included');
  assert.equal(candidates.features.filter(f=>f.status!=='included').length,10);
});

test('historical school and replacement temple share only an overview; unsupported shops stay candidates',async()=>{
  const places=JSON.parse(await fs.readFile(new URL('../../data/places.json',import.meta.url))),get=id=>places.find(p=>p.id===id);
  const academy=get('magic-academy'),temple=get('waukeen-temple');
  // Neighbours, not one point: each marker can be clicked.
  const apart=Math.hypot(academy.x-temple.x,academy.y-temple.y);assert.ok(apart>1&&apart<3);
  assert.ok(academy.related.includes(temple.id)&&temple.related.includes(academy.id));
  for(const place of [academy,temple]){assert.equal(place.position.status,'overview');assert.equal(place.coordinateApproximate,true);}
  // The school is gone; the temple on its site is described as working.
  assert.equal(academy.period.status,'historical');assert.equal(temple.period.status,'uncertain');
  assert.notDeepEqual([get('neverwinter-academy').x,get('neverwinter-academy').y],[academy.x,academy.y]);
  assert.ok(get('sand-shop').related.includes('sunken-flagon'));
  const registry=JSON.parse(await fs.readFile(new URL('../../data/forgottenmaps-candidates.json',import.meta.url)));
  for(const name of ["Claven's General Supplies and Armory",'Astorio Arms',"Buckman's Emporium",'Brandis Vrye Rookery','Temple of Amaunator',"Hazel's Apothecary"]){
    const candidate=registry.features.find(f=>f.name===name);assert.equal(candidate.review.decision,'needs-source');assert.equal(candidate.moduleId,null);assert.notEqual(candidate.status,'included');assert.equal(places.some(p=>p.en===name),false);
  }
});

test('player journals omit development caveats and retain expanded animated-location lore',async()=>{
 const places=JSON.parse(await fs.readFile(new URL('../../data/places.json',import.meta.url)));
 const pages=journalOperations(places).filter(r=>r.key.startsWith('!journal.pages!')).map(r=>r.value);
 for(const page of pages)assert.doesNotMatch(page.text.content,/Расположение —|Розташування —|Период сведений —|Період відомостей —|подложк|підклад/);
 for(const place of places.filter(p=>p.asset?.endsWith('.gif')))for(const lang of ['ru','uk'])assert.ok(place[lang].gm.description.length>200);
});

test('markers named on the campaign book map are confirmed and stay where the book puts them',async()=>{
  // Label or drawn object on page 139, turned so that north is up (percent).
  const book={castle:[31.5,48.7],justice:[23.7,59.2],knowledge:[48.6,50.6],mask:[12.5,55.6],wyvern:[35,56.6],driftwood:[21.5,44],beached:[18.5,42.5],faces:[42.9,36.9],vellgard:[32.1,29.3],shard:[62.3,24.2],fallen:[76.2,27.3],cloak:[86.9,40.4],tarmalune:[19.5,55.9],wall:[49.8,60],paupers:[42.6,82.8],neverdeath:[48.9,77]};
  const places=JSON.parse(await fs.readFile(new URL('../../data/places.json',import.meta.url))),get=id=>places.find(p=>p.id===id);
  for(const [id,[x,y]]of Object.entries(book)){const p=get(id);assert.equal(p.position.status,'confirmed',id);assert.ok(Math.hypot(p.x-x,(p.y-y)*.705)<3,id);}
  assert.equal(places.filter(p=>p.position.status==='confirmed').length,28);
});
