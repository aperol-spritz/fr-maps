import {groupedList} from './grouped-list.mjs';
// Install a ZIP into an entirely new Foundry data directory. No installed pack
// is opened and no campaign/world configuration is read or changed.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {unzipSync} from 'fflate';
import {ROOT,files} from '../tools/build.mjs';
import {sha256,verifyArchive} from '../tools/release/prepare.mjs';
import {verifyPackData} from '../tools/pack-check.mjs';
import {bookOf,journalOperations} from '../tools/build-pack.mjs';
import {environment} from './environment.mjs';
import {playwright} from '../../gem/tools/integration/server.mjs';
import {login,guard} from './foundry-helpers.mjs';
import {bulkAccess} from './bulk-access.mjs';
import {locationPanel} from './location-panel.mjs';
import {loreSummaries} from './lore-summaries.mjs';
import {streetLore} from './lore-streets.mjs';
import {skyholdLore} from './lore-skyhold.mjs';
import {beggarsNestLore} from './lore-beggars-nest.mjs';
import {designFlow} from './design.mjs';
import {unrollFlow} from './unroll.mjs';
import {playerProse} from './player-prose.mjs';

const zipFile=process.argv[2];if(!zipFile)throw Error('Usage: npm run test:foundry:journals -- build/local-…/module.zip');
const designOnly=process.argv.includes('--design-only');
const locationOnly=process.argv.includes('--location-panel-only');
const reportFile=process.env.ATLAS_JOURNAL_REPORT ?? path.join(ROOT,process.env.ATLAS_REPORT_FILE || 'tests/journals-latest.json');
const screenshots=path.join(path.dirname(reportFile),'evidence',path.basename(reportFile,'.json'));
const zip=await fs.readFile(zipFile),entries=unzipSync(zip),checked=verifyArchive(entries['module.json'],zip);
const audit=await verifyPackData(checked),env=await environment();
const root=await fs.mkdtemp(path.join(os.tmpdir(),'neverwinter-journal-test-'));
const token=randomUUID(),world='atlas-journals-'+token.slice(0,8),server={...env,world,token};
const report={status:'failed',foundry:env.foundryVersion,dnd5e:env.systemVersion,zipSha256:sha256(zip),audit,checks:[]};
report.scope=designOnly?'ZIP journals, media and design; other UI scenarios omitted':locationOnly?'ZIP journals, media and location access panel':'Full ZIP journal/UI suite';
let child,browser,log,exited;
const json=async(file,value)=>fs.writeFile(file,JSON.stringify(value,null,2)+'\n');
async function snapshot(directory) {return Object.fromEntries(await Promise.all((await files(directory)).filter(f=>!['LOCK','LOG','LOG.old'].includes(path.basename(f))).map(async f=>[f,sha256(await fs.readFile(path.join(directory,f)))])));}
try {
  // Refuse an occupied port; never attach to another Foundry instance.
  const {createServer}=await import('node:net'),probe=createServer();
  await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(env.port,'127.0.0.1',resolve);});await new Promise(resolve=>probe.close(resolve));
  for(const dir of ['Config',`Data/worlds/${world}`,'Data/modules/gem-maps','Data/systems'])await fs.mkdir(path.join(root,dir),{recursive:true});
  for(const [name,bytes]of Object.entries(entries)) {const target=path.join(root,'Data/modules/gem-maps',name);await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,bytes);}
  const before=await snapshot(env.system),systemCopy=path.join(root,'Data/systems/dnd5e');
  await fs.cp(env.system,systemCopy,{recursive:true,filter:f=>!['LOCK','LOG','LOG.old'].includes(path.basename(f))});
  assert.deepEqual(await snapshot(env.system),before);assert.deepEqual(await snapshot(systemCopy),before);
  await fs.copyFile(env.license,path.join(root,'Config/license.json'));
  await json(path.join(root,`Data/worlds/${world}/world.json`),{id:world,title:'Disposable atlas journal ZIP test',system:'dnd5e',coreVersion:env.foundryVersion,systemVersion:env.systemVersion,compatibility:{minimum:'14',verified:env.foundryVersion}});
  await json(path.join(root,'Config/options.json'),{port:env.port,hostname:'127.0.0.1',localHostname:'127.0.0.1',upnp:false,telemetry:false,language:'en'});
  await fs.writeFile(path.join(root,'Data/gem-integration-marker.txt'),token);
  log=await fs.open(path.join(root,'server.log'),'w');
  child=spawn(process.execPath,['--import',new URL('../../gem/tools/integration/server-ready.mjs',import.meta.url).href,path.join(env.app,'main.js'),`--dataPath=${root}`,`--port=${env.port}`,`--world=${world}`,'--noupnp','--noipdiscovery','--noupdate'],{windowsHide:true,stdio:['ignore',log.fd,log.fd,'ipc']});
  exited=once(child,'exit');let ready=false;child.on('message',m=>{if(m==='gem-integration:addresses-ready')ready=true;});
  for(let i=0;i<360;i++) {if(child.exitCode!==null)throw Error('Disposable Foundry exited; see '+root+'/server.log');if(ready){try{const r=await fetch(env.baseURL+'/gem-integration-marker.txt');if(await r.text()===token)break;}catch{}}await delay(250);}
  assert.ok(ready,'Foundry readiness timeout');
  browser=await playwright().chromium.launch({executablePath:process.env.GEM_BROWSER_EXECUTABLE,headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  await page.addInitScript(()=>localStorage.setItem('core.tourProgress',JSON.stringify({core:{welcome:3}})));
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.request().url().startsWith(env.baseURL)||!/^https?:/.test(route.request().url())?route.continue():route.abort());
  await login(page,server);await page.evaluate(()=>game.settings.set('core','moduleConfiguration',{'gem-maps':true}));await page.reload();
  await page.waitForFunction(()=>game.ready&&game.modules.get('gem-maps')?.active);await guard(page,server);
  const expected=checked.manifest.packs.flatMap(pack=>journalOperations(JSON.parse(Buffer.from(entries[bookOf(pack).file]).toString()),pack.name));
  async function compare(maps=0) {
    const result=await page.evaluate(async()=>{
      const packs=game.packs.filter(pack=>pack.metadata.packageName==='gem-maps'),journals=(await Promise.all(packs.map(pack=>pack.getDocuments()))).flat(),links=[];
      for(const journal of journals)for(const page of journal.pages)for(const match of page.text.content.matchAll(/@UUID\[([^\]]+)\]/g))links.push(match[1]);
      return {worldJournals:game.journal.filter(j=>!j.flags['gem-maps']?.map).length,mapJournals:game.journal.filter(j=>j.flags['gem-maps']?.map).length,locked:packs.every(pack=>pack.locked),journals:journals.map(j=>({id:j.id,name:j.name,pages:j.pages.contents.map(p=>({id:p.id,name:p.name,type:p.type,sort:p.sort,text:p.toObject().text}))})),resolved:(await Promise.all(links.map(link=>fromUuid(link)))).every(Boolean)};
    });
    assert.equal(result.worldJournals,0,'No startup import');assert.equal(result.mapJournals,maps,'A map gets its journal when the GM opens it');assert.equal(result.locked,true);assert.equal(result.journals.length,audit.journals);assert.equal(result.resolved,true);
    for(const journal of result.journals) {
      const source=expected.find(r=>r.key==='!journal!'+journal.id).value;assert.equal(journal.name,source.name);assert.deepEqual(journal.pages.map(p=>p.id),source.pages);
      for(const page of journal.pages) {const source=expected.find(r=>r.key===`!journal.pages!${journal.id}.${page.id}`).value;assert.equal(page.name,source.name);assert.equal(page.type,source.type);assert.equal(page.sort,source.sort);assert.equal(page.text.content,source.text.content);assert.equal(page.text.format,source.text.format);}
    }
  }
  await compare();report.checks.push('ZIP-installed','module-enabled','no-startup-import','titles-page-order-types-rich-text-match','all-UUID-links-resolve');
  await page.locator('#sidebar-tabs [data-tab="compendium"], #sidebar-tabs [data-tab="compendiumDirectory"]').first().click();
  await page.locator('.directory-item.folder:has([data-pack="gem-maps.city"]) > .folder-header').first().click();const pack=page.locator('[data-pack="gem-maps.city"]');await pack.waitFor();await pack.dblclick();
  const first=expected.find(r=>r.key.startsWith('!journal!')).value;
  await page.locator(`[data-entry-id="${first._id}"]`).first().dblclick();
  await page.waitForFunction(id=>[...foundry.applications.instances.values()].some(a=>a.rendered&&a.document?.id===id),first._id);
  report.checks.push('opened-from-compendium-sidebar','opened-journal-sheet');
  await playerProse(page,report,screenshots);
  await page.evaluate(async id=>{await (await game.packs.get('gem-maps.city').getDocument(id)).sheet.render({force:true});},first._id);
  const pinSources=JSON.parse(Buffer.from(entries['data/places.json']).toString()).filter(p=>p.asset);
  if(pinSources.length) {
    await page.waitForFunction(()=>[...document.querySelectorAll('.journal-entry img')].some(img=>img.src.includes('/assets/journals/pins/')&&img.complete&&img.naturalWidth>0));
    await page.evaluate(async()=>{for(const a of foundry.applications.instances.values())if(a.document?.documentName==='JournalEntry')await a.close();});
    await page.locator('body').click({position:{x:500,y:20}});await page.keyboard.press('KeyM');
    await page.waitForFunction(ids=>ids.every(id=>{const img=document.querySelector(`.nw-pin[data-place="${id}"] img`);return img?.complete&&img.naturalWidth>0;}),pinSources.map(p=>p.id));
    for(const source of pinSources)assert.ok((await page.locator(`.nw-pin[data-place="${source.id}"] img`).getAttribute('src')).endsWith(source.asset));
    // The first frame stands still on the map; the original plays on hover.
    await page.waitForFunction(ids=>ids.every(id=>document.querySelector(`.nw-pin[data-place="${id}"].nw-animated>canvas`)?.width<=192),pinSources.map(p=>p.id));
    const animated=page.locator('.nw-pin.nw-animated').first(),still=()=>animated.evaluate(pin=>['img','canvas'].map(tag=>getComputedStyle(pin.querySelector(tag)).display));
    assert.deepEqual(await still(),['none','block']);
    const pixels=()=>animated.locator('canvas').evaluate(canvas=>canvas.toDataURL()),first=await pixels();await delay(1200);assert.equal(await pixels(),first,'A marker stands still until it is hovered');
    await animated.hover();assert.deepEqual(await still(),['block','none']);await page.locator('.nw-atlas nav').hover();
    const portablePlaces=JSON.parse(Buffer.from(entries['data/places.json']).toString());
    for(const source of portablePlaces.filter(p=>['knowledge','mask','chasm-rift'].includes(p.id))) {
      const position=await page.locator(`.nw-pin[data-place="${source.id}"]`).evaluate(el=>[parseFloat(el.style.left),parseFloat(el.style.top)]);
      assert.ok(Math.abs(position[0]-source.x)<.0001&&Math.abs(position[1]-source.y)<.0001,'Captured coordinates: '+source.id);
    }
    assert.equal(await page.locator('.nw-pin[data-place="castle"]').getAttribute('data-base-size'),'25');
    const areaDefaults=await page.evaluate(async()=>{
      const {accessiblePlaces}=await import('/modules/gem-maps/state.mjs');
      const source=await (await fetch('/modules/gem-maps/data/places.json')).json();
      return accessiblePlaces(source,'modules/gem-maps/assets/neverwinter.webp').filter(p=>['lake','river'].includes(p.id)).map(p=>({id:p.id,x:p.x,y:p.y,color:p.color ?? null,size:p.size ?? null}));
    });
    for(const actual of areaDefaults){const source=portablePlaces.find(p=>p.id===actual.id);assert.deepEqual(actual,{id:source.id,x:source.x,y:source.y,color:source.color ?? null,size:source.size ?? null});}
    const defaults=await page.evaluate(async()=>{
      const {mapState}=await import('/modules/gem-maps/state.mjs');
      const {defaultMaps}=await import('/modules/gem-maps/defaults.mjs');
      const map='modules/gem-maps/assets/neverwinter.webp',value=mapState(map);
      const journal=(await game.packs.get('gem-maps.city').getDocuments())[0];
      return {actual:value.calibration,expected:defaultMaps[map].calibration,pack:journal.getFlag('gem-maps','mapDefaults').find(v=>v.map===map).calibration,metadata:journal.pages.find(p=>p.getFlag('gem-maps','key')==='knowledge').getFlag('gem-maps','location').x};
    });
    assert.deepEqual(defaults.actual,defaults.expected);assert.deepEqual(defaults.pack,defaults.expected);assert.equal(defaults.metadata,portablePlaces.find(p=>p.id==='knowledge').x);
    report.checks.push('captured-five-point-coordinates','captured-pin-colors-and-sizes','bundled-calibration-and-compendium-location-metadata');
    // Existing world records without an image inherit the new bundled default;
    // an explicit empty image remains an intentional removal.
    assert.deepEqual(await page.evaluate(async source=>{
      const {accessiblePlaces,recordFor,updateMap,mapState}=await import('/modules/gem-maps/state.mjs'),map='modules/gem-maps/assets/neverwinter.webp';
      await updateMap(map,current=>{const record=recordFor(source,map);delete record.asset;current.points[source.id]=record;});
      const inherited=accessiblePlaces([source],map)[0].asset;
      await updateMap(map,current=>{Object.assign(current.points[source.id],{asset:'',x:7,size:42});current.calibration={a:[0,0],b:[10,0],feet:500};});
      const place=accessiblePlaces([source],map)[0];
      return [inherited,place.asset,place.x,place.size,mapState(map).calibration.feet];
    },pinSources[0]),[pinSources[0].asset,'',7,42,500]);
    await page.locator('.nw-atlas [data-close]').click();report.checks.push('journal-GIF-renders','six-default-pin-GIFs-load','existing-record-image-default-and-explicit-removal');
  }
  for(const item of audit.media)if(item.path!=='embedded data URI')assert.equal((await page.request.get(env.baseURL+'/'+item.path)).ok(),true);
  await page.reload();await page.waitForFunction(()=>game.ready);await compare(pinSources.length?1:0);
  await page.evaluate(()=>game.packs.get('gem-maps.city').render(true));
  await page.locator(`[data-entry-id="${first._id}"]`).first().waitFor();
  if(!designOnly){
    await locationPanel(page,report,server,screenshots);
    if(!locationOnly){
    await loreSummaries(page,report);
    await streetLore(page,report);
    await skyholdLore(page,report);
    await beggarsNestLore(page,report);
    await bulkAccess(page,report);
  await groupedList(page,report);
    }
  }
  if(!locationOnly){await designFlow(page,report,screenshots);await unrollFlow(page,report,screenshots);}
  report.checks.push('pack-reopens-after-reload');assert.deepEqual(errors,[]);report.status='passed';
} catch(error) {report.error=error.stack;throw error;}
finally {
  await browser?.close();if(child&&child.exitCode===null){child.kill();await exited;}await log?.close();
  // Keep diagnostics outside the web-served module. Remove only our owned payload.
  assert.equal(path.dirname(root),path.resolve(os.tmpdir()));assert.ok(path.basename(root).startsWith('neverwinter-journal-test-'));
  for(const name of ['Data','Config','Logs'])await fs.rm(path.join(root,name),{recursive:true,force:true});
  report.cleanup={serverStopped:true,disposablePayloadRemoved:true};report.finished=new Date().toISOString();
  await json(reportFile,report);console.log(JSON.stringify(report,null,2));
}
