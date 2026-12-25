// Several cities in one window: the menu, the remembered layer and access.
import assert from 'node:assert/strict';
const MAP='modules/gem-maps/assets/baldurs-gate.webp';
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
  await go(gm,'neverwinter','underground');await gm.locator('.nw-layer-switch [data-layer=city]').click();await at(gm,'city');
  await gm.evaluate(async MAP=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(MAP,map=>{map.ownership={default:2};});},MAP);
  await menu(player).waitFor();await go(player,'baldurs-gate','baldurs-gate');await player.waitForTimeout(500);await shot(player,'player-baldurs-gate');
  await gm.evaluate(async MAP=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(MAP,map=>{map.ownership={default:0};});},MAP);
  await player.locator('.nw-atlas').waitFor({state:'detached'});
  // The remembered city is closed now: the key opens one that is not.
  await player.locator('#board').focus().catch(()=>{});await player.keyboard.press('m');await at(player,'city');
  report.checks.push('city-menu-and-remembered-layer','closed-city-is-hidden-from-players');
}
