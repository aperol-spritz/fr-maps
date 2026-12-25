// The undercity layer: picture without text, captions, notes, access and fog.
import assert from 'node:assert/strict';
const MAP='modules/gem-maps/assets/under-neverwinter.webp';
export async function undergroundFlow({gm,player,shot,report}) {
  const layer=async(page,id)=>{await page.locator(`.nw-atlas [data-layer=${id}]`).first().click();await page.locator(`.nw-atlas[data-layer=${id}]`).waitFor();};
  await layer(gm,'underground');const atlas=gm.locator('.nw-atlas'),card=atlas.locator('article');
  await gm.waitForFunction(()=>document.querySelector('.nw-stage>img')?.naturalWidth===3200);
  assert.equal(await atlas.locator('.nw-pin').count(),24);assert.equal(await atlas.locator('.nw-region-label').count(),11);
  assert.equal(await gm.evaluate(MAP=>game.journal.some(j=>j.flags['gem-maps']?.map?.image===MAP),MAP),true,'The open map has its journal');
  assert.equal(await atlas.locator('.nw-region-label[data-region-label=under-kraken]').innerText(),'Туннели Кракена');assert.equal(await atlas.locator('[data-list-place=under-kraken]').innerText(),'Туннели Кракена (Kraken Tunnels)');
  await gm.waitForTimeout(500);await shot(gm,'gm-underground');
  await atlas.locator('.nw-region-label[data-region-label=under-kraken]').click();await card.locator('.nw-summary',{hasText:'восьминога'}).or(card.locator('.nw-summary',{hasText:'осьминога'})).first().waitFor();
  assert.equal(await card.locator('.nw-gm-reference a[href^="https://forgottenrealms.fandom.com/"]').first().getAttribute('target'),'_blank','The GM sees where a place comes from');
  // The undercity works like the city: the heading opens the page of the journal,
  // which shows the same text, the notes and the related places.
  const saved=await gm.evaluate(async MAP=>{const {mapState}=await import('/modules/gem-maps/state.mjs'),places=await (await fetch('/modules/gem-maps/data/underground.json')).json(),points=mapState(MAP).points;return {missing:places.filter(place=>!points[place.id]?.notes || !points[place.id].ru.text).map(place=>place.id),open:Object.values(points).filter(point=>point.ownership.default).length};},MAP);
  assert.deepEqual(saved,{missing:[],open:0});
  // A world of an earlier version: the journal takes the present title, a canon
  // place its English name, and the outlines drawn by a GM stay.
  const older=await gm.evaluate(async MAP=>{
    const {updateMap,fillJournal,mapState}=await import('/modules/gem-maps/state.mjs'),{mapJournal,locationPage,notesPages,renameJournals}=await import('/modules/gem-maps/storage.mjs'),{textHash}=await import('/modules/gem-maps/records.mjs');
    const places=await (await fetch('/modules/gem-maps/data/underground.json')).json(),drawn=[[1,1],[2,1],[2,2]];
    await updateMap(MAP,map=>{const point=map.points['under-bluelake'];point.omitEnglish=true;point.base.omitEnglish=textHash('true');point.shape.points=drawn;});
    const before=[locationPage(MAP,'under-bluelake').name,notesPages(MAP,'under-bluelake')[0].name];
    await mapJournal(MAP).update({name:'Канализации, тоннели и пещеры'});await renameJournals();await fillJournal(places,MAP);
    const result={before,after:[locationPage(MAP,'under-bluelake').name,notesPages(MAP,'under-bluelake')[0].name],own:locationPage(MAP,'under-wine').name,journal:mapJournal(MAP).name,drawn:JSON.stringify(mapState(MAP).points['under-bluelake'].shape.points)===JSON.stringify(drawn),folder:game.packs.get('gem-maps.city').folder?.name,label:game.packs.get('gem-maps.city').title};
    await updateMap(MAP,map=>{map.points['under-bluelake'].shape=places.find(place=>place.id==='under-bluelake').shape;});return result;
  },MAP);
  assert.deepEqual(older,{before:['Озёрные коллекторы','Озёрные коллекторы — заметки ведущего'],after:['Озёрные коллекторы (Blacklake Sewers)','Озёрные коллекторы (Blacklake Sewers) — заметки ведущего'],own:'Погреба Упавшей башни',journal:'Подземелья',drawn:true,folder:'GEM · Maps',label:'Невервинтер'});
  report.checks.push('undercity-names-follow-the-new-version','library-has-its-folder');
  await card.locator('[data-open-journal]').click();assert.equal(await gm.locator('.nw-public-reader').count(),0);
  const page=gm.locator('.journal-entry-page:visible').filter({has:gm.locator('[data-location-notes=under-kraken]')});await page.waitFor();
  assert.match(await page.innerText(),/осьминог/i);assert.match(await page.locator('[data-location-notes]').innerText(),/История[\s\S]*Реконструкция для 1492[\s\S]*Источники/);
  assert.ok(await page.locator('.nw-journal-related a').count()>0);await gm.waitForTimeout(400);await shot(gm,'gm-underground-journal');
  assert.equal(await gm.locator('.journal-entry .toc [data-page-id]:visible').count(),35,'The contents list each location once');
  const current=()=>gm.locator('.journal-entry .toc [data-page-id].active .page-title').innerText();
  const last=await current();await gm.locator('.journal-entry [data-action=previousPage]').dispatchEvent('click');await gm.waitForFunction(last=>{const title=document.querySelector('.journal-entry .toc [data-page-id].active .page-title')?.textContent;return title && title!==last;},last);
  assert.doesNotMatch(await current(),/заметки/);await gm.locator('.journal-entry [data-action=nextPage]').dispatchEvent('click');await page.waitFor();
  // Notes edited in the journal are the notes on the card.
  await gm.evaluate(async MAP=>{const [notes]=(await import('/modules/gem-maps/storage.mjs')).notesPages(MAP,'under-kraken');await notes.update({'text.content':'<p>Правка в журнале</p>'});},MAP);
  await card.locator('.nw-gm-notes',{hasText:'Правка в журнале'}).waitFor();await page.locator('[data-location-notes]',{hasText:'Правка в журнале'}).waitFor();
  await atlas.locator('[data-lang=uk]').dispatchEvent('click');await page.locator('.journal-page-content',{hasText:'восьминога'}).waitFor();await atlas.locator('[data-lang=ru]').dispatchEvent('click');await page.locator('.journal-page-content',{hasText:'осьминога'}).waitFor();
  await page.locator('[data-location-notes] h3 button').click();await gm.waitForFunction(()=>[...foundry.applications.instances.values()].some(app=>app.rendered && app.document?.flags?.['gem-maps']?.notesFor==='under-kraken' && !app.isView));
  // Foundry's editor builds its menu after the window: close it as a person would.
  await gm.locator('.sheet:not(.journal-entry) prose-mirror .editor-menu').first().waitFor();await gm.waitForTimeout(500);
  await gm.evaluate(async()=>{for(const app of [...foundry.applications.instances.values()])if(app.document?.documentName?.startsWith('JournalEntry'))await app.close();});
  report.checks.push('undercity-opens-the-same-journal-as-the-city');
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
