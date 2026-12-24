import assert from 'node:assert/strict';
import {readMap,replaceMap} from './map-state.mjs';
export async function bulkAccess(page,report){
 const ID='gem-maps',map='modules/gem-maps/assets/neverwinter.webp';
 const original=await readMap(page,map);
 const others=()=>page.evaluate(map=>game.journal.filter(j=>j.flags['gem-maps']?.map?.image!==map).map(j=>j.toObject()),map),untouched=await others();
 await page.locator('body').click({position:{x:500,y:20}});await page.keyboard.press('KeyM');
 const atlas=page.locator('.nw-atlas'),settings=page.locator('.nw-settings');await atlas.waitFor();
 const ids=await atlas.locator('.nw-pin').evaluateAll(pins=>pins.map(p=>p.dataset.place));assert.ok(ids.length>40);
 // A named override must be removed by the bulk action as well.
 await page.evaluate(async({map,id})=>{const {updateMap,recordFor}=await import('/modules/gem-maps/state.mjs'),place=(await (await fetch('/modules/gem-maps/data/places.json')).json()).find(p=>p.id===id);await updateMap(map,current=>{current.points[id]={...recordFor(place,map),ownership:{default:0,fixturePlayer0000:3}};});},{map,id:ids[0]});
 for(const [level,badge] of [['2','view'],['3','owner'],['0','none']]){
  await atlas.locator('input[type=search]').fill('Castle Never');
  await atlas.locator('[data-settings]').click();assert.equal(await settings.locator('[name=allMarkerAccess]').inputValue(),'');
  await settings.locator('[name=allMarkerAccess]').selectOption(level);await settings.locator('[type=submit]').click();await settings.waitFor({state:'detached'});
  const value=await readMap(page,map),actual={records:ids.map(id=>value.points[id].ownership),others:await others(),ownership:value.ownership};
  for(const grants of actual.records)assert.deepEqual(grants,{default:Number(level)});
  assert.deepEqual(actual.others,untouched);
  assert.deepEqual(actual.ownership,original.ownership);
  assert.equal(await atlas.locator('.nw-access-icon').first().getAttribute('data-access'),badge);
 }
 await atlas.locator('[data-close]').click();await atlas.waitFor({state:'detached'});await page.locator('body').click({position:{x:500,y:20}});await page.keyboard.press('KeyM');await atlas.waitFor();
 assert.equal(await atlas.locator('.nw-access-icon').first().getAttribute('data-access'),'none');
 await atlas.locator('[data-settings]').click();await settings.locator('[name=allMarkerAccess]').selectOption('2');await settings.locator('[data-cancel]').click();
 assert.equal(await atlas.locator('.nw-access-icon').first().getAttribute('data-access'),'none');
 await replaceMap(page,map,original);
 await atlas.locator('[data-close]').click();
 report.checks.push('bulk-marker-view-owner-hide-including-filtered-out-pins','bulk-replaces-individual-grants','bulk-preserves-other-maps-and-map-permissions','bulk-access-persists-and-cancel-does-not-apply');
}
