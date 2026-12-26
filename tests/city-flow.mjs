// Several cities in one window: the menu, the remembered layer and access.
import assert from 'node:assert/strict';
const MAP='modules/gem-maps/assets/baldurs-gate.webp',EVERLUND='modules/gem-maps/assets/everlund.webp',FOREST='modules/gem-maps/assets/high-forest.webp';
export async function cityFlow({gm,player,shot,report}) {
  const at=(page,id)=>page.locator(`.nw-atlas[data-layer="${id}"]`).waitFor(),menu=page=>page.locator('.nw-atlas .nw-city-tools');
  const go=async(page,city,layer)=>{await menu(page).locator('summary').click();await menu(page).locator(`[data-city="${city}"]`).click();await at(page,layer);};
  const layers=page=>page.locator('.nw-layer-switch [data-layer]').evaluateAll(list=>list.map(el=>el.dataset.layer));
  assert.equal(await menu(player).isVisible(),false,'A player with one city has nothing to choose');
  assert.deepEqual(await layers(gm),['evernight','city','underground']);assert.equal(await menu(gm).locator('[data-city-name]').innerText(),'Невервинтер');
  await gm.locator('.nw-layer-switch [data-layer=underground]').click();await at(gm,'underground');
  await go(gm,'baldurs-gate','baldurs-gate');
  await gm.waitForFunction(()=>document.querySelector('.nw-stage>img')?.naturalWidth===4050);
  assert.deepEqual(await layers(gm),['baldurs-gate']);assert.equal(await gm.locator('.nw-layer-switch').isVisible(),false,'One map needs no levers');
  assert.equal(await menu(gm).locator('[data-city-name]').innerText(),'Врата Балдура');
  assert.equal(await gm.locator('.nw-atlas [data-list-place=castle]').count(),0,'Places of another city stay on their map');
  assert.equal(await gm.locator('.nw-atlas [data-list-place=bg-wide]').count(),1,'The city lists its own places');
  await gm.waitForTimeout(500);await shot(gm,'gm-baldurs-gate');
  await menu(gm).locator('summary').click();await gm.waitForTimeout(200);await shot(gm,'gm-city-menu');await gm.keyboard.press('Escape');
  assert.equal(await gm.locator('.nw-atlas').isVisible(),true,'Escape closes the menu, not the map');
  // Everlund: its own year, names written over the map, the owner's places without English names.
  assert.equal(await gm.locator('.nw-captions').count(),0,'Only a map with street names has them');
  await go(gm,'everlund','everlund');
  await gm.waitForFunction(()=>document.querySelector('.nw-stage>img')?.naturalWidth===4096);
  assert.match(await gm.locator('.nw-atlas footer small').first().innerText(),/1479/);
  const names=page=>page.locator('.nw-captions span').allInnerTexts();
  const written=await names(gm);assert.ok(written.length>=20 && written.includes('улица Алустриэль'),written.join());
  assert.equal(await gm.locator('.nw-atlas [data-list-place]').count(),await gm.evaluate(async()=>(await (await fetch('/modules/gem-maps/data/everlund.json')).json()).length),'Every place of the city is in the list');
  await gm.waitForTimeout(500);await shot(gm,'gm-everlund');
  await gm.locator('.nw-atlas [data-list-place=ev-red-house]').click();
  assert.equal(await gm.locator('.nw-atlas article h3 [data-open-journal]').innerText(),'Красный дом');{const notes=await gm.locator('.nw-atlas article .nw-gm-notes').innerText();assert.match(notes,/Описание/);assert.doesNotMatch(notes,/История|Реконструкция|Источники/,'The owner’s place has nothing but a description');}
  await gm.locator('.nw-atlas [data-list-place=ev-moongleam]').click();await gm.locator('.nw-atlas article .nw-gm-notes',{hasText:'Реконструкция для 1479'}).waitFor();
  assert.match(await gm.locator('.nw-atlas article .nw-gm-notes').innerText(),/1479/);await shot(gm,'gm-everlund-card');
  await gm.locator('.nw-atlas [data-lang=uk]').click();await gm.waitForFunction(()=>[...document.querySelectorAll('.nw-captions span')].some(el=>el.textContent==='вулиця Алустріель'));
  await gm.locator('.nw-atlas [data-lang=ru]').click();await gm.waitForFunction(()=>[...document.querySelectorAll('.nw-captions span')].some(el=>el.textContent==='улица Алустриэль'));
  await gm.evaluate(async MAP=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(MAP,map=>{map.ownership={default:2};});},EVERLUND);
  await menu(player).waitFor();await go(player,'everlund','everlund');await player.waitForTimeout(500);await shot(player,'player-everlund');
  assert.deepEqual(await names(player),[],'Names under the fog stay unknown to the players');
  // An open map shows them the names and only the places they were given.
  await gm.evaluate(async MAP=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(MAP,map=>{map.fog={enabled:false,cells:''};});},EVERLUND);
  await player.waitForFunction(()=>document.querySelectorAll('.nw-captions span').length>=20);assert.equal(await player.locator('.nw-pin').count(),0,'Closed places stay closed');
  for(const page of [player,gm]){await page.locator('.nw-atlas [data-maximize]').click();await page.waitForTimeout(400);}
  await shot(player,'player-everlund-open');await shot(gm,'gm-everlund-open');
  for(const page of [player,gm])await page.locator('.nw-atlas [data-maximize]').click();
  await go(player,'neverwinter','city');
  // The High Forest: a region with a scale of miles, its own list groups and book-only sources.
  await go(gm,'high-forest','high-forest');await gm.waitForFunction(()=>document.querySelector('.nw-stage>img')?.naturalWidth===4096);
  assert.match(await gm.locator('.nw-atlas footer small').first().innerText(),/1479/);
  assert.equal(await gm.locator('.nw-atlas [data-list-place]').count(),await gm.evaluate(async()=>(await (await fetch('/modules/gem-maps/data/high-forest.json')).json()).length),'Every place of the forest is in the list');
  assert.deepEqual((await gm.locator('.nw-atlas .nw-list-group').allInnerTexts()).slice(0,3).map(text=>text.toLowerCase()),['области леса','города и поселения','руины и подземелья']);
  await gm.waitForTimeout(500);await shot(gm,'gm-high-forest');
  await gm.locator('.nw-atlas [data-list-place=hf-lhuve]').click();await gm.locator('.nw-atlas article .nw-gm-notes',{hasText:'Реконструкция для 1479'}).waitFor();
  assert.match(await gm.locator('.nw-atlas article').innerText(),/High Forest Factbook/);await shot(gm,'gm-high-forest-card');
  await gm.evaluate(async MAP=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(MAP,map=>{map.ownership={default:2};map.fog={enabled:false,cells:''};});},FOREST);
  await go(player,'high-forest','high-forest');await player.waitForFunction(()=>document.querySelectorAll('.nw-captions span').length>=15);
  assert.equal(await player.locator('.nw-pin').count(),0,'Closed places of the forest stay closed');
  // An opened place shows players only what is obvious; the full description is for the GM.
  const armory=level=>gm.evaluate(async({MAP,level})=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(MAP,map=>{map.points['hf-dlardrageth-armory'].ownership={default:level};});},{MAP:FOREST,level});
  await armory(2);await player.locator('.nw-atlas .nw-pin').first().waitFor();
  for(const page of [player,gm])await page.locator('.nw-atlas [data-list-place=hf-dlardrageth-armory]').click();
  for(const page of [player,gm])await page.waitForFunction(()=>/каменная арка/.test(document.querySelector('.nw-atlas article')?.innerText));
  const cards=await Promise.all([player,gm].map(page=>page.locator('.nw-atlas article').innerText()));
  assert.match(cards[0],/каменная арка/);assert.doesNotMatch(cards[0],/Длардрагет устроил|Аривандаар/);assert.match(cards[1],/Аривандаар/);await shot(player,'player-high-forest-card');
  await player.locator('.nw-atlas [data-lang=uk]').click();await player.waitForFunction(()=>/каменная арка/.test(document.querySelector('.nw-atlas article')?.innerText));await player.locator('.nw-atlas [data-lang=ru]').click();
  await armory(0);await player.waitForFunction(()=>!document.querySelector('.nw-atlas .nw-pin'));
  for(const page of [player,gm]){await page.locator('.nw-atlas [data-maximize]').click();await page.waitForTimeout(400);}
  await shot(player,'player-high-forest-open');await shot(gm,'gm-high-forest-open');
  for(const page of [player,gm])await page.locator('.nw-atlas [data-maximize]').click();
  await go(player,'neverwinter','city');
  await gm.evaluate(async MAP=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(MAP,map=>{map.ownership={default:0};});},FOREST);
  await gm.evaluate(async MAP=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(MAP,map=>{map.ownership={default:0};});},EVERLUND);
  await go(gm,'neverwinter','underground');await gm.locator('.nw-layer-switch [data-layer=city]').click();await at(gm,'city');
  await gm.evaluate(async MAP=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(MAP,map=>{map.ownership={default:2};});},MAP);
  await menu(player).waitFor();await go(player,'baldurs-gate','baldurs-gate');await player.waitForTimeout(500);await shot(player,'player-baldurs-gate');
  await gm.evaluate(async MAP=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(MAP,map=>{map.ownership={default:0};});},MAP);
  await player.locator('.nw-atlas').waitFor({state:'detached'});
  // The remembered city is closed now: the key opens one that is not.
  await player.locator('#board').focus().catch(()=>{});await player.keyboard.press('m');await at(player,'city');
  report.checks.push('everlund-year-names-and-fog','high-forest-list-sources-and-access','forest-players-read-only-the-short-text','city-menu-and-remembered-layer','closed-city-is-hidden-from-players');
}
