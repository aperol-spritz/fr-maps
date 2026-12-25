// Workflows on map journals: rich texts, own locations, access, backups.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fogFlow,otherOnM} from './fog-flow.mjs';
import {undergroundFlow} from './underground-flow.mjs';
import {cityFlow} from './city-flow.mjs';
const ID='gem-maps',MAP='modules/gem-maps/assets/neverwinter.webp';
export async function journalFlow({gm,atlas,open,login,server,shot,keyM,report,OWN,renamedState}) {
  const state=page=>page.evaluate(async MAP=>(await import('/modules/gem-maps/state.mjs')).mapState(MAP),MAP);
  const change=(page,body,data={})=>page.evaluate(async({MAP,body,data})=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');const mutate=new Function('map','data',body);await updateMap(MAP,map=>mutate(map,data));},{MAP,body,data});
  const settle=async(page,expression,data)=>page.waitForFunction(expression,data,{timeout:8000});
  const pin=(page,id)=>page.locator(`.nw-pin[data-place="${id}"]`);
  // Neighbouring pins overlap: address the marker itself, not a screen position.
  const select=(page,id)=>pin(page,id).dispatchEvent('click');
  const dialog=gm.locator('.nw-settings'),card=atlas.locator('article');
  const pageOf=(page,id)=>page.evaluate(async({MAP,id})=>(await import('/modules/gem-maps/storage.mjs')).locationPage(MAP,id)?.toObject(),{MAP,id});
  const before=await state(gm),target=before.points.castle?'castle':Object.values(before.points).find(p=>!p.custom && (p.keepMarker||!(p.shape?.points?.length>=3))).id;

  // Text of a location: Foundry's editor, both languages, shown on the card.
  await select(gm,target);await card.locator('[data-point-settings]').click();
  const editors=dialog.locator('prose-mirror');await dialog.locator('prose-mirror.active').nth(1).waitFor();assert.equal(await editors.count(),2);
  await shot(gm,'gm-location-editor');
  for(const [index,text]of [[0,'Новый текст кампании'],[1,'Новий текст кампанії']]){
    const area=editors.nth(index).locator('.ProseMirror');await area.click();await gm.keyboard.press('Control+a');await gm.keyboard.type(text);
  }
  await gm.keyboard.press('Escape');assert.equal(await dialog.count(),1,'Escape keeps unsaved text');
  await dialog.locator('[type=submit]').click();await dialog.waitFor({state:'detached'});
  assert.equal((await state(gm)).points[target].ru.text,'<p>Новый текст кампании</p>');assert.equal((await pageOf(gm,target)).text.content,'<p>Новый текст кампании</p>');
  await card.locator('.nw-summary',{hasText:'Новый текст кампании'}).waitFor();await atlas.locator('[data-lang=uk]').click();await card.locator('.nw-summary',{hasText:'Новий текст кампанії'}).waitFor();await atlas.locator('[data-lang=ru]').click();
  report.checks.push('foundry-editor-saves-both-languages');
  // Links and images from the journal page appear on the card.
  const link=await gm.evaluate(async({MAP,target})=>{const actor=await Actor.create({name:'Капитан',type:'npc'});const page=(await import('/modules/gem-maps/storage.mjs')).locationPage(MAP,target);await page.update({'text.content':'<p>Спросите @UUID['+actor.uuid+']{капитана}.</p><p><img src="icons/svg/castle.svg" alt=""></p><section class="secret" id="secret-aaaaaaaaaaaaaaaa"><p>Тайный ход</p></section>'});return actor.uuid;},{MAP,target});
  await card.locator('.nw-summary a.content-link',{hasText:'капитана'}).waitFor();assert.equal(await card.locator('.nw-summary img').count(),1);assert.equal(await card.locator('.nw-summary section.secret').count(),1);
  await card.locator('.nw-summary a.content-link').click();await settle(gm,uuid=>[...foundry.applications.instances.values()].some(app=>app.document?.uuid===uuid),link);
  await gm.evaluate(async uuid=>{for(const app of foundry.applications.instances.values())if(app.document?.uuid===uuid)await app.close();},link);
  await shot(gm,'gm-rich-card');report.checks.push('card-shows-links-images-and-secrets');
  // The heading opens the page in Foundry's journal.
  await card.locator('[data-open-journal]').click();await settle(gm,()=>[...foundry.applications.instances.values()].some(app=>app.rendered && app.document?.flags?.['gem-maps']?.map));
  await gm.waitForTimeout(500);await shot(gm,'gm-journal');
  await gm.evaluate(async()=>{for(const app of foundry.applications.instances.values())if(app.document?.documentName==='JournalEntry')await app.close();});report.checks.push('heading-opens-journal-page');

  // Own location: created on the map with notes, edited, deleted with its pages.
  await atlas.locator('[data-add]').click();const box=await atlas.locator('.nw-stage').boundingBox();await gm.mouse.click(box.x+box.width*.9,box.y+box.height*.9);
  const own=gm.locator('.nw-custom-editor');await own.locator('[name=name]').fill('Лавка алхимика');await own.locator('prose-mirror.active').waitFor();await own.locator('.ProseMirror').click();await gm.keyboard.type('Хозяин — шпион');await shot(gm,'gm-own-location');
  await own.locator('[type=submit]').click();await own.waitFor({state:'detached'});
  const created=Object.values((await state(gm)).points).find(p=>p.ru.name==='Лавка алхимика');assert.equal(created.notes,'<p>Хозяин — шпион</p>');assert.deepEqual(created.ownership,{default:0});
  const count=()=>gm.evaluate(({MAP})=>game.journal.find(j=>j.flags['gem-maps']?.map?.image===MAP).pages.size,{MAP});const pages=await count();
  await select(gm,created.id);await card.locator('.nw-gm-notes',{hasText:'Хозяин — шпион'}).waitFor();assert.equal((await card.locator('.nw-summary').textContent()).trim(),'');await shot(gm,'gm-own-card');
  await card.locator('[data-delete]').click();await gm.locator('.application.dialog button[data-action=yes]').click();await pin(gm,created.id).waitFor({state:'detached'});assert.equal(await count(),pages-2);
  report.checks.push('own-location-with-closed-notes','deletion-removes-location-and-notes');

  // Changes made in Foundry itself reach the open map.
  await gm.evaluate(async({MAP,OWN})=>{const page=(await import('/modules/gem-maps/storage.mjs')).locationPage(MAP,'custom-'+OWN);await page.update({name:'Кузница (Old Workshop)',ownership:{default:2}});},{MAP,OWN});
  await settle(gm,id=>document.querySelector(`.nw-pin[data-place="${id}"]`)?.getAttribute('aria-label')==='Кузница (Old Workshop)'&&document.querySelector(`.nw-pin[data-place="${id}"] .nw-access-icon`)?.dataset.access==='view','custom-'+OWN);
  report.checks.push('native-rename-and-access-reach-the-map');

  // A new module version: an untouched earlier text follows it, a rewritten one stays.
  const refreshed=await gm.evaluate(async({MAP,OLD,earlier})=>{
    const {updateMap,recordFor,mapState}=await import('/modules/gem-maps/state.mjs'),{composeText,pageText,guideText}=await import('/modules/gem-maps/records.mjs'),{syncReferenceTexts}=await import('/modules/gem-maps/migration.mjs');
    const place=(await (await fetch('/modules/gem-maps/data/places.json')).json()).find(place=>place.id==='justice');
    await updateMap(MAP,map=>{map.points.justice ??= recordFor(place,MAP);map.points.justice.ru.text='<p>'+OLD+'</p>';map.points.justice.uk.text='<p>Свій текст ведучого</p>';});
    const count=await syncReferenceTexts(),again=await syncReferenceTexts(),{ru,uk}=mapState(MAP).points.justice;
    // Pages of 0.31 (kept as shipped) have no links; a link of the GM is a change.
    const own=composeText(place.uk,'uk').replace('</p>',' <a href="https://example.com/">ссылка</a></p>'),notes=guideText(place,'ru');
    await updateMap(MAP,map=>{map.points.justice.ru.text=earlier.text;map.points.justice.uk.text=own;map.points.justice.notes=earlier.notes;});
    const links=[await syncReferenceTexts(),await syncReferenceTexts()],after=mapState(MAP).points.justice;
    return {count,again,ru:ru.text===pageText(place,'ru'),uk:uk.text,links,linked:after.ru.text===pageText(place,'ru') && after.notes===notes && after.uk.text===own};
  },{MAP,earlier:JSON.parse(await readFile(new URL('./justice-0.31.json',import.meta.url),'utf8')),OLD:'Храм Тира, возвращённый его служителям около 1489 года. Неверембер прежде правил отсюда, затем переехал в частную виллу.'});
  assert.deepEqual(refreshed,{count:1,again:0,ru:true,uk:'<p>Свій текст ведучого</p>',links:[1,0],linked:true});report.checks.push('earlier-module-text-follows-new-version','untouched-pages-receive-wiki-links');
  // Canon names lead to the wiki from the card.
  await select(gm,'justice');const wiki=card.locator('.nw-summary a[href="https://forgottenrealms.fandom.com/wiki/Dagult_Neverember"]');await wiki.waitFor();
  assert.equal(await wiki.count(),1);assert.equal(await wiki.getAttribute('target'),'_blank');await shot(gm,'gm-wiki-links');report.checks.push('canon-names-open-the-wiki');
  // Notes that come with the module are shown to the GM on the card.
  const guided=await gm.evaluate(async()=>(await (await fetch('/modules/gem-maps/data/places.json')).json()).filter(place=>place.ru.gm).map(place=>({id:place.id,fact:place.ru.gm.history.split('\n\n')[0],text:place.ru.description.split('\n').pop()})));
  const example=guided.find(place=>place.id!==target && place.id!=='justice');
  if(example){
    await select(gm,example.id);await card.locator('.nw-gm-reference',{hasText:example.fact}).waitFor();
    if(!(await state(gm)).points[example.id])await card.locator('.nw-summary',{hasText:example.text.slice(0,40)}).waitFor();
    await card.locator('.nw-gm-reference').scrollIntoViewIfNeeded();await gm.mouse.move(5,5);await shot(gm,'gm-module-notes');report.checks.push('module-notes-for-the-gm');
  }
  // Backup of the journal map: remove, restore, compare. Old files stay readable.
  const kept=await state(gm);
  const result=await gm.evaluate(async({MAP,OWN,old})=>{
    const backup=await import('/modules/gem-maps/backup.mjs'),{mapState,updateMap}=await import('/modules/gem-maps/state.mjs'),{publicDrawings,requestAcks,...expected}=mapState(MAP);
    const file=JSON.stringify(backup.snapshot(MAP));
    await updateMap(MAP,map=>{map.points={};map.color='#000000';});const empty=Object.keys(mapState(MAP).points).length;
    await backup.restoreBackup(backup.validateBackup(await backup.readBackup(file),MAP),MAP,true);
    const {publicDrawings:_a,requestAcks:_b,...actual}=mapState(MAP);
    // Version 1 as written by 0.19.0–0.21.0, with the previous package ID.
    const v1={format:'neverwinter-atlas',version:1,sourceWorld:game.world.id,sourceWorldName:'Old',sourceUser:game.user.id,map:MAP,created:'',settings:{color:'#123456',size:30,ownership:{default:0},points:old},customPoints:[{sourceId:OWN,map:MAP,name:'Старая мастерская',en:'Old Workshop',category:'shop',district:null,x:27,y:69,description:'Строка один\nСтрока <два>'}],drawings:[]};
    const legacy=backup.validateBackup(await backup.readBackup(JSON.stringify(v1).replaceAll('gem-maps','neverwinter-atlas')),MAP);
    return {empty,expected,actual,legacy:{format:legacy.format,notes:legacy.settings.points['custom-'+OWN].notes,count:Object.keys(legacy.settings.points).length}};
  },{MAP,OWN,old:renamedState[MAP]?.points ?? {}});
  assert.equal(result.empty,0);
  const comparable=value=>Object.fromEntries(Object.entries(value.points).map(([id,p])=>[id,[p.x,p.y,p.category,p.en,p.ru,p.uk,p.notes,p.ownership,p.asset||'',p.shape??null,p.color??null,p.size??null]]));
  assert.deepEqual(comparable(result.actual),comparable(result.expected),'Restored map equals the saved one');assert.equal(result.actual.color,result.expected.color);
  assert.equal(result.legacy.format,ID);assert.equal(result.legacy.notes,'<p>Строка один<br>Строка &lt;два&gt;</p>');
  report.checks.push('backup-restores-locations-texts-notes-access','old-backup-files-accepted');
  assert.deepEqual(Object.keys((await state(gm)).points).sort(),Object.keys(kept.points).sort());

  // Player: closed map, then live publication without reloading.
  const shown=target;
  const user=await gm.evaluate(async()=>{const [u]=await User.createDocuments([{name:'Reader',role:CONST.USER_ROLES.PLAYER}]);return {name:u.name,id:u.id};});
  await change(gm,"map.ownership={default:0};");
  const player=await open();await login(player,server,{user:user.name,gm:false});
  await player.locator('.user-config [data-action=close]').click({timeout:10000}).catch(()=>{});
  await otherOnM(player);await player.locator('body').click({position:{x:500,y:20}});await player.keyboard.press('KeyM');await player.waitForTimeout(500);assert.equal(await player.locator('.nw-atlas').count(),0);assert.equal(await player.evaluate(()=>window.otherM),1,'Without a map to open the key is left to others');
  await change(gm,"map.ownership={default:2};for(const [id,p]of Object.entries(map.points))p.ownership={default:id===data.shown?2:0};",{shown});
  await settle(player,MAP=>game.journal.find(j=>j.flags['gem-maps']?.map?.image===MAP)?.ownership.default===2,MAP);
  // Nobody has touched the fog here: the map starts covered.
  await keyM(player);await player.locator('.nw-fog').waitFor({state:'attached'});await player.waitForTimeout(400);
  assert.equal(await player.locator('.nw-pin').count(),0,'A new map is covered');assert.equal(await gm.locator('.nw-fog').count(),1);assert.equal(await gm.locator('[data-fog-enabled]').isChecked(),true);
  await shot(gm,'gm-covered');await shot(player,'player-covered');report.checks.push('maps-start-under-fog');
  await change(gm,"map.fog={enabled:false,cells:''};");
  await pin(player,shown).waitFor();assert.equal(await player.locator('.nw-pin').count(),1);
  await select(player,shown);const view=player.locator('.nw-atlas article');await view.locator('.nw-summary',{hasText:'капитана'}).waitFor();
  assert.equal(await view.locator('section.secret').count(),0,'Secrets stay hidden');assert.equal(await view.locator('.nw-gm-notes,[data-open-reference],[data-point-settings]').count(),0);
  await view.locator('[data-open-journal]').click();const reader=player.locator('.nw-public-reader');await reader.locator('.nw-rich-text',{hasText:'капитана'}).waitFor();await shot(player,'player-reader');
  report.checks.push('player-sees-only-published-location-without-secrets');
  // The wiki is linked for the GM; the player reads plain names everywhere.
  const fandom='a[href*="forgottenrealms.fandom.com"]';await gm.evaluate(async({MAP})=>{const {pageText}=await import('/modules/gem-maps/records.mjs'),{updateMap}=await import('/modules/gem-maps/state.mjs'),place=(await (await fetch('/modules/gem-maps/data/places.json')).json()).find(place=>place.id==='justice');
    await updateMap(MAP,map=>{Object.assign(map.points.justice,{ownership:{default:2}});map.points.justice.ru.text=pageText(place,'ru')+'<p><a href="https://example.invalid/">Сайт кампании</a></p>';map.points.justice.uk.text=pageText(place,'uk');});},{MAP});
  await pin(player,'justice').waitFor();await player.evaluate(()=>document.querySelector('.nw-public-reader').close());await reader.waitFor({state:'detached'});
  for(const language of ['ru','uk']) {
    await atlas.locator(`[data-lang=${language}]`).click();await player.locator(`.nw-atlas [data-lang=${language}]`).click();await select(gm,'justice');await select(player,'justice');
    const name='Неверембер';await view.locator('.nw-summary',{hasText:name}).waitFor();await card.locator('.nw-summary '+fandom).first().waitFor();
    assert.equal(await view.locator(fandom).count(),0,'No wiki on the card, '+language);
    await player.evaluate(async MAP=>{const page=(await import('/modules/gem-maps/storage.mjs')).locationPage(MAP,'justice');await page.parent.sheet.render({force:true,pageId:page.id});},MAP);
    const sheet=player.locator('.journal-sheet .journal-page-content:visible, .journal-entry .journal-page-content:visible',{hasText:name}).first();await sheet.waitFor();await player.waitForTimeout(500);
    if(language==='ru'){assert.equal(await sheet.locator('a[href="https://example.invalid/"]').count(),1,'Other links stay');await shot(player,'player-journal');}
    assert.equal(await player.locator('.journal-entry '+fandom).count(),0,'No wiki in the journal, '+language);
    await player.evaluate(async()=>{for(const app of [...foundry.applications.instances.values()])if(app.document?.documentName?.startsWith('JournalEntry'))await app.close();});
  }
  await atlas.locator('[data-lang=ru]').click();await player.locator('.nw-atlas [data-lang=ru]').click();
  // A library page that the GM has imported and shared.
  const library=await gm.evaluate(async()=>{const pack=game.packs.get('gem-maps.city'),source=(await pack.getDocuments()).find(entry=>entry.flags['gem-maps']?.language==='ru').toObject();source.pages=source.pages.filter(page=>page.flags['gem-maps'].key==='justice');source.ownership={default:2};delete source._id;const entry=await JournalEntry.create(source),page=entry.pages.contents[0];
    await entry.sheet.render({force:true,pageId:page.id});return {id:entry.id,linked:page.text.content.includes('forgottenrealms.fandom.com')};});
  assert.equal(library.linked,true);await gm.locator('.journal-entry .nw-journal-notes '+fandom).first().waitFor();
  await settle(player,id=>game.journal.has(id),library.id);await player.evaluate(async id=>{const entry=game.journal.get(id);await entry.sheet.render({force:true});},library.id);
  await player.locator('.journal-entry .journal-page-content',{hasText:'Неверембер'}).first().waitFor();await player.waitForTimeout(400);
  assert.equal(await player.locator('.journal-entry '+fandom).count(),0);assert.doesNotMatch(await player.locator('.journal-entry .journal-page-content').first().innerText(),/Источники/);
  await gm.evaluate(id=>game.journal.get(id).delete(),library.id);await change(gm,"map.points.justice.ownership={default:0};");
  await select(player,shown);await view.locator('[data-open-journal]').click();await reader.waitFor();report.checks.push('wiki-links-for-the-gm-only');
  // Islands are areas with a marker, in worlds made before the markers too.
  const islands=await state(gm);for(const [id,x,y] of [['fisher',5.4,92],['pirates-skyhold',7.3,7.6]]) {
    assert.deepEqual([islands.points[id].keepMarker,islands.points[id].x,islands.points[id].y],[true,x,y],id);assert.equal(await pin(gm,id).count(),1,id+' marker');
  }
  if(process.env.ATLAS_SCREENSHOTS)await gm.locator('.nw-atlas').screenshot({path:`${process.env.ATLAS_SCREENSHOTS}/islands.png`});
  report.checks.push('island-markers-reach-existing-worlds');
  // The launcher sits with the scenes; a player has no scenes tab and keeps it in the journals.
  for(const [client,tab,other] of [[gm,'scenes','journal'],[player,'journal',null]]) {
    await client.locator(`#sidebar-tabs [data-tab="${tab}"]`).click();const button=client.locator(`#${tab} .nw-launch`);await button.waitFor();await client.waitForTimeout(400);
    assert.equal(await client.locator('#sidebar .nw-launch').count(),1);if(other)assert.equal(await client.locator(`#${other} .nw-launch`).count(),0);
    const [box,side,native]=await Promise.all([button.boundingBox(),client.locator(`#${tab}`).boundingBox(),client.locator(`#${tab} .create-entry`).boundingBox().catch(()=>null)]);
    assert.ok(box.x-side.x>=8&&side.x+side.width-box.x-box.width>=8&&box.width<=side.width*.6,'Launcher keeps clear of the edges');
    if(native)assert.ok(Math.abs(native.height-box.height)<2,'Launcher is as tall as the native buttons');
    if(process.env.ATLAS_SCREENSHOTS)await client.screenshot({path:`${process.env.ATLAS_SCREENSHOTS}/launch-${tab}.png`,clip:{x:side.x-60,y:side.y,width:side.width+60,height:260}});
  }
  report.checks.push('launcher-in-scenes-for-gm-and-journals-for-player');
  // Foundry refuses a change by a player who only views the page.
  assert.equal(await player.evaluate(async({MAP,shown})=>{const page=(await import('/modules/gem-maps/storage.mjs')).locationPage(MAP,shown);return page.update({name:'Взлом'}).then(()=>'saved',()=>'refused');},{MAP,shown}),'refused');
  assert.notEqual((await pageOf(gm,shown)).name,'Взлом');
  await change(gm,"map.points[data.shown].ownership={default:0};",{shown});await reader.waitFor({state:'detached'});await pin(player,shown).waitFor({state:'detached'});
  report.checks.push('viewer-cannot-edit','reader-closes-when-access-ends');
  // The owner moves and edits a location on their own, access stays the GM's.
  await change(gm,"map.points[data.shown].ownership={default:0,[data.user]:3};",{shown,user:user.id});await pin(player,shown).waitFor();
  const spot=await pin(player,shown).boundingBox(),from=(await state(gm)).points[shown];
  await player.mouse.move(spot.x+spot.width/2,spot.y+spot.height/2);await player.mouse.down();await player.mouse.move(spot.x+60,spot.y+50,{steps:6});await player.mouse.up();
  await settle(gm,async({MAP,shown,x})=>{const {mapState}=await import('/modules/gem-maps/state.mjs');return Math.abs(mapState(MAP).points[shown].x-x)>.5;},{MAP,shown,x:from.x});
  await select(player,shown);await view.locator('[data-point-settings]').click();const settings=player.locator('.nw-settings');await settings.locator('prose-mirror.active').nth(1).waitFor();
  const text=settings.locator('.ProseMirror').first();await text.click();await player.keyboard.press('Control+a');await player.keyboard.type('Правка игрока');await settings.locator('[type=submit]').click();await settings.waitFor({state:'detached'});
  await settle(gm,async({MAP,shown})=>(await import('/modules/gem-maps/state.mjs')).mapState(MAP).points[shown].ru.text==='<p>Правка игрока</p>',{MAP,shown});
  assert.deepEqual((await state(gm)).points[shown].ownership,{default:0,[user.id]:3});report.checks.push('owner-moves-and-edits-location');
  // Markup written past the module's dialogs cannot run in the GM's client.
  await player.evaluate(async({MAP,shown})=>{const page=(await import('/modules/gem-maps/storage.mjs')).locationPage(MAP,shown);await page.update({'flags.gem-maps.point.uk.text':'<p>Чужий<img src="x" onerror="window.hacked=true"></p><script>window.hacked=true<\/script>','flags.gem-maps.point.aliases':'broken'});},{MAP,shown});
  await atlas.locator('[data-lang=uk]').click();await select(gm,shown);await card.locator('.nw-summary',{hasText:'Чужий'}).waitFor();await gm.waitForTimeout(500);assert.equal(await gm.evaluate(()=>window.hacked),undefined);await atlas.locator('[data-lang=ru]').click();
  report.checks.push('foreign-markup-is-inert');await shot(player,'player-map');
  // Characters still go through the connected GM: the map journal is the GM's.
  const actor=await gm.evaluate(async({MAP,user})=>{const a=await Actor.create({name:'Разведчица',type:'character',ownership:{default:0,[user]:3}});const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(MAP,map=>{map.allowCharacters=true;});return a.id;},{MAP,user:user.id});
  await settle(player,id=>game.actors.has(id),actor);
  const place=(x,y)=>player.evaluate(async({MAP,actor,x,y})=>(await import('/modules/gem-maps/characters.mjs')).changeCharacter(MAP,'place',actor,x,y),{MAP,actor,x,y});
  await place(30,40);await player.locator(`.nw-character[data-character="${actor}"]`).waitFor();await gm.locator(`.nw-character[data-character="${actor}"]`).waitFor();
  assert.match(await place(300,40).then(()=>'saved',error=>error.message),/Неверное положение/);assert.equal((await state(gm)).characters[actor].x,30);report.checks.push('player-places-character-through-gm');
  // A published drawing reaches the player, hiding it removes the copy.
  await gm.evaluate(async MAP=>(await import('/modules/gem-maps/state.mjs')).shareStroke(MAP,'saved',true),MAP);await player.locator('.nw-drawings [data-stroke=saved]').waitFor({state:'attached'});
  await gm.evaluate(async MAP=>(await import('/modules/gem-maps/state.mjs')).shareStroke(MAP,'saved',false),MAP);await player.locator('.nw-drawings [data-stroke=saved]').waitFor({state:'detached'});report.checks.push('published-drawings-follow-the-gm');
  await fogFlow({gm,player,shot,report});
  await undergroundFlow({gm,player,shot,report});
  await cityFlow({gm,player,shot,report});
  // Another layer is another journal with its own locations and access.
  const EVER='modules/gem-maps/assets/evernight.jpg',journals=()=>gm.evaluate(()=>game.journal.filter(j=>j.flags['gem-maps']?.map).length),known=await journals();
  const existed=await gm.evaluate(EVER=>game.journal.some(j=>j.flags['gem-maps']?.map?.image===EVER),EVER);
  await gm.evaluate(async EVER=>{const {updateMap}=await import('/modules/gem-maps/state.mjs');await updateMap(EVER,map=>{map.ownership={default:2};map.fog={enabled:false,cells:''};map.points['custom-shade']={id:'custom-shade',custom:true,x:40,y:40,en:'',category:'landmark',aliases:[],related:[],ownership:{default:2},ru:{name:'Тень',text:'<p>Иной город</p>'},uk:{name:'Тінь',text:''}};});},EVER);
  assert.equal(await journals(),known+(existed?0:1));assert.ok(!(await state(gm)).points['custom-shade']);
  await player.locator('.nw-atlas [data-layer=evernight]').click();await player.locator('.nw-atlas[data-layer=evernight]').waitFor();await select(player,'custom-shade');
  await player.locator('.nw-atlas .nw-summary',{hasText:'Иной город'}).waitFor();await player.locator('.nw-atlas [data-lang=uk]').click();await player.locator('.nw-atlas .nw-summary',{hasText:'Иной город'}).waitFor();report.checks.push('layers-keep-separate-journals','missing-translation-falls-back');
}
