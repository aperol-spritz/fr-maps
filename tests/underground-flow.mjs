// The undercity layer: picture without text, captions, notes, access and fog.
import assert from 'node:assert/strict';
const MAP='modules/gem-maps/assets/under-neverwinter.webp';
export async function undergroundFlow({gm,player,shot,report}) {
  const layer=async(page,id)=>{await page.locator(`.nw-atlas [data-layer=${id}]`).first().click();await page.locator(`.nw-atlas[data-layer=${id}]`).waitFor();};
  await layer(gm,'underground');const atlas=gm.locator('.nw-atlas'),card=atlas.locator('article');
  await gm.waitForFunction(()=>document.querySelector('.nw-stage>img')?.naturalWidth===3200);
  assert.equal(await atlas.locator('.nw-pin').count(),24);assert.equal(await atlas.locator('.nw-region-label').count(),11);
  assert.equal(await gm.evaluate(MAP=>game.journal.some(j=>j.flags['gem-maps']?.map?.image===MAP),MAP),false,'Looking does not create a journal');
  await gm.waitForTimeout(500);await shot(gm,'gm-underground');
  await atlas.locator('.nw-region-label[data-region-label=under-kraken]').click();await card.locator('.nw-summary',{hasText:'восьминога'}).or(card.locator('.nw-summary',{hasText:'осьминога'})).first().waitFor();
  assert.equal(await card.locator('.nw-gm-reference a[href^="https://forgottenrealms.fandom.com/"]').first().getAttribute('target'),'_blank','The GM sees where a place comes from');
  // A place that was never saved still opens with its text.
  await card.locator('[data-open-journal]').click();const reader=gm.locator('.nw-public-reader');assert.match(await reader.locator('.nw-rich-text').innerText(),/осьминог|восьминог/i);await reader.locator('[data-dialog-close]').click();
  await gm.evaluate(async MAP=>{const {updateMap,recordFor}=await import('/modules/gem-maps/state.mjs'),{encodeCells,emptyCells,brush}=await import('/modules/gem-maps/fog.mjs'),places=await (await fetch('/modules/gem-maps/data/underground.json')).json();
    await updateMap(MAP,map=>{map.ownership={default:2};for(const place of places)map.points[place.id]={...recordFor(place,MAP),ownership:{default:2}};map.fog={enabled:true,cells:encodeCells(brush(emptyCells(),23.5,43,8,true))};});},MAP);
  await layer(player,'underground');const view=player.locator('.nw-atlas');
  await view.locator('.nw-region-label[data-region-label=under-kraken]').waitFor();
  assert.deepEqual(await view.locator('.nw-region-label').evaluateAll(list=>list.map(el=>el.dataset.regionLabel)),['under-kraken']);assert.equal(await view.locator('.nw-pin').count(),0);
  assert.equal(await player.evaluate(()=>document.querySelector('.nw-atlas').innerText.includes('Мёртвых Крыс')),false,'Names under the fog are not listed');
  await player.waitForTimeout(500);await shot(player,'player-underground-fog');
  report.checks.push('undercity-captions-are-a-layer','undercity-notes-and-unsaved-texts','undercity-fog-hides-unexplored-names');
  await layer(gm,'city');await layer(player,'city');
}
