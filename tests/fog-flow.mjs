// Fog of war with a GM and a player, and the key that opens and closes the map.
import assert from 'node:assert/strict';
const MAP='modules/gem-maps/assets/neverwinter.webp',ID='knowledge';
// An ordinary action on M, registered before the one of the map.
export const otherOnM=page=>page.evaluate(()=>{
  window.otherM=0;const keys=game.keybindings,own=keys.actions.get('gem-maps.openAtlas');
  keys.actions.set('core.otherM',{...own,namespace:'core',name:'Other',order:-1,precedence:CONST.KEYBINDING_PRECEDENCE.NORMAL,onDown:()=>{window.otherM++;return true;}});keys.initialize();
});
export async function fogFlow({gm,player,shot,report}) {
  const atlas=page=>page.locator('.nw-atlas'),pin=page=>page.locator(`.nw-pin[data-place="${ID}"]`),panel=gm.locator('.nw-fog-tools');
  await gm.evaluate(async({MAP,ID})=>{const {updateMap,recordFor}=await import('/modules/gem-maps/state.mjs'),place=(await (await fetch('/modules/gem-maps/data/places.json')).json()).find(p=>p.id===ID),region=(await (await fetch('/modules/gem-maps/data/places.json')).json()).find(p=>p.id==='protector');
    await updateMap(MAP,map=>{map.points[ID]={...recordFor(place,MAP),...map.points[ID],ownership:{default:2}};map.points.protector={...recordFor(region,MAP),...map.points.protector,ownership:{default:2},regionLabel:{enabled:true,audience:'all',size:16}};});},{MAP,ID});
  await pin(player).waitFor();const label=player.locator('.nw-region-label[data-region-label=protector]');await label.waitFor();
  await panel.locator('summary').click();assert.equal(await panel.locator('[data-fog=reveal]').isDisabled(),true);
  await panel.locator('[data-fog-enabled]').check();
  await player.locator('.nw-fog').waitFor({state:'attached'});await pin(player).waitFor({state:'detached'});await label.waitFor({state:'detached'});
  assert.equal(await player.locator('polygon[data-zone=protector],nav [data-list-place=protector],nav [data-list-place=knowledge]').count(),0,'Unexplored places are not named');
  assert.equal(await pin(gm).count(),1,'The GM keeps every marker');assert.equal(await player.locator('.nw-fog-tools').isVisible(),false);
  const alpha=(page,x,y)=>page.locator('.nw-fog').evaluate((c,[x,y])=>c.getContext('2d').getImageData(Math.round(x/100*c.width),Math.round(y/100*c.height),1,1).data[3],[x,y]);
  assert.equal(await alpha(player,48,51),255);assert.equal(await alpha(player,0,0),255,'Covered up to the edge');
  // One stroke across the temple.
  const paint=async()=>{const box=await pin(gm).boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;await gm.mouse.move(x-50,y);await gm.mouse.down();await gm.mouse.move(x+50,y,{steps:3});await gm.mouse.up();};
  await panel.locator('[data-fog=reveal]').click();await panel.locator('summary').click();
  await paint();await pin(player).waitFor();assert.ok(await alpha(player,48,51.2)<10);assert.equal(await alpha(player,80,70),255);
  // A district opens as soon as a part of it is explored; its caption waits for its own place.
  await player.locator('polygon[data-zone=protector]').waitFor({state:'attached'});assert.equal(await label.count(),0);
  assert.notEqual(await player.evaluate(()=>{const r=document.querySelector('.nw-stage').getBoundingClientRect();return document.elementFromPoint(r.x+r.width*.30,r.y+r.height*.72)?.dataset?.zone;}),'protector','Hidden parts do not react to the mouse');
  await gm.mouse.move(700,500);await shot(gm,'gm-fog');await shot(player,'player-fog');
  await gm.keyboard.press('Control+z');await pin(player).waitFor({state:'detached'});
  await paint();await pin(player).waitFor();
  await panel.locator('summary').click();await panel.locator('[data-fog=hide]').click();await panel.locator('summary').click();await paint();await pin(player).waitFor({state:'detached'});
  await gm.keyboard.press('Escape');assert.equal(await atlas(gm).count(),1,'Escape leaves the brush first');assert.equal(await gm.locator('.nw-viewport.nw-fogging').count(),0);
  await panel.locator('summary').click();await panel.locator('[data-fog-all=reveal]').click();await pin(player).waitFor();await label.waitFor();
  // A backup keeps the explored area; it returns only together with access.
  assert.deepEqual(await gm.evaluate(async MAP=>{const {snapshot,validateBackup}=await import('/modules/gem-maps/backup.mjs'),{mapState}=await import('/modules/gem-maps/state.mjs'),fog=mapState(MAP).fog;return [fog.enabled,validateBackup(JSON.parse(JSON.stringify(snapshot(MAP))),MAP).settings.fog.cells===fog.cells];},MAP),[true,true]);
  await panel.locator('[data-fog-enabled]').uncheck();await player.locator('.nw-fog').waitFor({state:'detached'});await panel.locator('summary').click();
  report.checks.push('fog-hides-places-captions-and-names','fog-brush-undo-hide-and-reveal-all','fog-clips-hidden-outlines');
  // The same key opens and closes, although another module took it earlier; the search takes text only after a click.
  const search=gm.locator('.nw-atlas input[type=search]');
  await otherOnM(gm);await gm.locator('.nw-viewport').focus();await gm.keyboard.press('KeyM');await atlas(gm).waitFor({state:'detached'});
  await gm.keyboard.press('KeyM');await atlas(gm).waitFor();await gm.waitForTimeout(300);
  await gm.keyboard.press('KeyA');await gm.keyboard.press('KeyK');assert.equal(await search.inputValue(),'');
  await search.click();await gm.keyboard.type('am');assert.equal(await search.inputValue(),'am');assert.equal(await atlas(gm).count(),1);await search.fill('');
  // The focus may stay on Foundry itself while the map is open.
  await gm.evaluate(()=>document.activeElement.blur());await gm.keyboard.press('KeyM');await atlas(gm).waitFor({state:'detached'});await gm.keyboard.press('KeyM');await atlas(gm).waitFor();await gm.waitForTimeout(300);
  assert.equal(await gm.evaluate(()=>window.otherM),0,'The map comes first');
  report.checks.push('key-m-toggles-the-map','key-m-goes-to-the-map-first','search-needs-a-click');
}
