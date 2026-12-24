import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const read=async name=>JSON.parse(await fs.readFile(new URL('../../data/'+name,import.meta.url),'utf8'));

test('undercity places carry their own captions instead of text on the picture',async()=>{
  const places=await read('underground.json'),city=new Set((await read('places.json')).map(p=>p.id)),ids=new Set(places.map(p=>p.id));
  assert.equal(ids.size,places.length);assert.equal(places.length,35);
  for(const place of places) {
    assert.ok(!city.has(place.id),place.id);assert.equal(place.layer,'underground');assert.ok(place.en);
    for(const id of place.related)assert.ok(ids.has(id) && id!==place.id,place.id+' -> '+id);
    for(const [x,y]of [[place.x,place.y],...(place.shape?.points ?? [])])assert.ok(x>=0&&x<=100&&y>=0&&y<=100,place.id);
    // An area is named by a movable caption, a single spot by a marker.
    assert.equal(Boolean(place.shape),Boolean(place.regionLabel?.enabled),place.id);assert.equal(Boolean(place.shape),Boolean(place.territoryOnly),place.id);
    // Only places with a basis in published lore get a card; plain caves do not.
    assert.ok(place.sources.length && place.sources.every(source=>source.url.startsWith('https://') && source.label),place.id);
    // The book gives no plan: every place says what was chosen for this map.
    for(const language of ['ru','uk'])assert.ok(place[language].gm.assumed.length && place[language].gm.facts.length && place[language].gm.hooks.length,place.id);
    for(const language of ['ru','uk'])assert.doesNotMatch(place[language].lore+place[language].description,/источник|джерел|придуман|вигадан|1479/i,place.id);
  }
});
