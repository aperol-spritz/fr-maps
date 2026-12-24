// Upgrade from the pre-0.21.0 package ID in a disposable Foundry world.
// Usage: node tests/migration.mjs build/local-…/module.zip
// ATLAS_MIGRATION_FIXTURE may point to a JSON list of {key,value,user} rows
// copied from a real world; that file must stay outside the repository.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createServer} from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {unzipSync} from 'fflate';
import {environment} from './environment.mjs';
import {login} from './foundry-helpers.mjs';
import {playwright} from '../../gem/tools/integration/server.mjs';

const ID='gem-maps',OLD='neverwinter-atlas',MAP='modules/gem-maps/assets/neverwinter.webp',OLD_MAP='modules/neverwinter-atlas/assets/neverwinter.webp';
const synthetic=[
  {key:OLD+'.atlasState',value:JSON.stringify({version:7,maps:{[OLD_MAP]:{color:'#123456',size:30,ownership:{default:2},calibration:{a:[0,0],b:[10,0],feet:500},points:{
    castle:{id:'castle',custom:false,map:OLD_MAP,x:12,y:34,en:'Castle',category:'landmark',asset:'modules/neverwinter-atlas/assets/journals/pins/castle.gif',ownership:{default:2},ru:{name:'Замок',lore:'Текст кампании'},uk:{name:'Замок',lore:'Текст кампанії'}}}}}})},
  {key:OLD+'.baseMap',value:'""'},
  {key:OLD+'.drawings',value:JSON.stringify({[OLD_MAP]:[{id:'strokeA',points:[[10,10],[20,20]],color:'#b12e21',width:3,group:''}]}),user:true}
];
const rows=process.env.ATLAS_MIGRATION_FIXTURE?JSON.parse(await fs.readFile(process.env.ATLAS_MIGRATION_FIXTURE,'utf8')):synthetic;
const renamed=value=>JSON.parse(value.replaceAll('modules/'+OLD+'/','modules/'+ID+'/').replaceAll('Compendium.'+OLD+'.','Compendium.'+ID+'.'));
const entries=unzipSync(await fs.readFile(process.argv[2])),env=await environment();
const root=await fs.mkdtemp(path.join(os.tmpdir(),'gem-maps-migration-')),token=randomUUID(),world='maps-'+token.slice(0,8),server={...env,world,token};
const shots=process.env.ATLAS_SCREENSHOTS;if(shots)await fs.mkdir(shots,{recursive:true});
const report={status:'failed',rows:rows.length,checks:[]},json=(file,value)=>fs.writeFile(file,JSON.stringify(value));
let child,browser,log;
try {
  const probe=createServer();await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(env.port,'127.0.0.1',resolve);});await new Promise(resolve=>probe.close(resolve));
  for(const dir of ['Config','Data/worlds/'+world,'Data/modules','Data/systems'])await fs.mkdir(path.join(root,dir),{recursive:true});
  for(const [name,bytes]of Object.entries(entries)){const target=path.join(root,'Data/modules',ID,name);await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,bytes);}
  await fs.cp(env.system,path.join(root,'Data/systems/dnd5e'),{recursive:true,filter:file=>!['LOCK','LOG','LOG.old'].includes(path.basename(file))});
  await fs.copyFile(env.license,path.join(root,'Config/license.json'));
  await json(path.join(root,'Data/worlds',world,'world.json'),{id:world,title:'Disposable maps migration',system:'dnd5e',coreVersion:env.foundryVersion,systemVersion:env.systemVersion,compatibility:{minimum:'14',verified:env.foundryVersion}});
  await json(path.join(root,'Config/options.json'),{port:env.port,hostname:'127.0.0.1',localHostname:'127.0.0.1',upnp:false,telemetry:false,language:'en'});
  await fs.writeFile(path.join(root,'Data/gem-integration-marker.txt'),token);
  log=await fs.open(path.join(root,'server.log'),'w');let ready=false;
  child=spawn(process.execPath,['--import',new URL('../../gem/tools/integration/server-ready.mjs',import.meta.url).href,path.join(env.app,'main.js'),'--dataPath='+root,'--port='+env.port,'--world='+world,'--noupnp','--noipdiscovery','--noupdate'],{windowsHide:true,stdio:['ignore',log.fd,log.fd,'ipc']});
  child.on('message',message=>{if(message==='gem-integration:addresses-ready')ready=true;});
  for(let i=0;i<360&&!ready;i++){if(child.exitCode!==null)throw Error('Disposable Foundry exited');await delay(250);}
  assert.ok(ready,'Foundry readiness timeout');
  browser=await playwright().chromium.launch({executablePath:process.env.GEM_BROWSER_EXECUTABLE,headless:true});
  const errors=[];
  async function open(){
    const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),page=await context.newPage();
    await context.addInitScript(()=>localStorage.setItem('core.tourProgress',JSON.stringify({core:{welcome:3}})));
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>route.request().url().startsWith(env.baseURL)||!/^https?:/.test(route.request().url())?route.continue():route.abort());
    return page;
  }
  const shot=async(page,name)=>{if(shots){await page.waitForLoadState('networkidle');await page.waitForFunction(()=>document.querySelector('.nw-stage>img')?.naturalWidth>0);await page.waitForTimeout(600);await page.screenshot({path:path.join(shots,name+'.png')});}};
  const keyM=async page=>{await page.locator('body').click({position:{x:500,y:20}});await page.keyboard.press('KeyM');await page.locator('.nw-atlas').waitFor();};
  const gm=await open();await login(gm,server);
  // Previous data exists before the renamed module is enabled for the first time.
  await gm.evaluate(async({rows,OLD})=>{
    for(const row of rows)await Setting.implementation.create({key:row.key,value:row.value,user:row.user?game.user.id:null});
    await JournalEntry.create({name:'Старая мастерская',ownership:{default:0},flags:{[OLD]:{point:{map:'modules/'+OLD+'/assets/neverwinter.webp',x:26,y:68,name:'Старая мастерская',en:'Old Workshop',category:'landmark'}}},pages:[{name:'Запись',type:'text',text:{format:1,content:'<p>Секрет</p>'}}]});
    localStorage.setItem(OLD+'.language',JSON.stringify('uk'));
    await game.settings.set('core','moduleConfiguration',{'gem-maps':true});
  },{rows,OLD});
  const start=async()=>{await gm.reload();await gm.waitForFunction(()=>game.ready&&game.modules.get('gem-maps')?.active);await keyM(gm);await gm.locator('.nw-pin').first().waitFor();};
  await start();await gm.locator('.nw-atlas [data-close]').click();
  const read=()=>gm.evaluate(({ID,OLD})=>{const all=game.settings.storage.get('world').contents,pick=id=>Object.fromEntries(all.filter(d=>d.key.startsWith(id+'.')).map(d=>[d.key.slice(id.length+1),d._source.value]));return {next:pick(ID),old:pick(OLD),language:game.settings.get(ID,'language'),journals:game.journal.map(j=>j.flags)};},{ID,OLD});
  const first=await read();
  for(const row of rows){
    const key=row.key.slice(OLD.length+1);
    assert.equal(first.old[key],row.value,'Old record untouched: '+key);
    const actual=JSON.parse(first.next[key]),expected=renamed(row.value);
    if(key==='atlasState'){
      // Opening the map as GM may add newly bundled paragraphs; authored values must survive.
      for(const [map,state]of Object.entries(expected.maps)){
        for(const field of Object.keys(state).filter(k=>k!=='points'))assert.deepEqual(actual.maps[map][field],state[field],map+' '+field);
        assert.deepEqual(Object.keys(actual.maps[map].points).sort(),Object.keys(state.points).sort());
        for(const [id,point]of Object.entries(state.points))for(const field of ['x','y','color','size','asset','ownership'])assert.deepEqual(actual.maps[map].points[id][field],point[field],id+'.'+field);
        for(const [id,point]of Object.entries(state.points))for(const language of ['ru','uk'])assert.equal(actual.maps[map].points[id][language].lore,point[language].lore,id+' prose');
        report.points=Object.keys(state.points).length;
      }
    }else assert.deepEqual(actual,expected,key);
    assert.ok(!first.next[key].includes('modules/'+OLD+'/'),'No old paths: '+key);
  }
  assert.equal(first.language,'uk');assert.equal(first.journals[0][ID].point.map,MAP);assert.equal(first.journals[0][OLD].point.map,OLD_MAP);
  report.checks.push('world-user-client-settings-and-journal-flags-copied','old-records-untouched');
  await start();
  const second=await read();assert.deepEqual(second,first,'Second start changes nothing');report.checks.push('second-start-idempotent');
  const atlas=gm.locator('.nw-atlas');
  // Language switch reaches dialogs that are already open.
  await atlas.locator('[data-lang=ru]').click();await atlas.locator('[data-territories]').click();
  const manager=gm.locator('.nw-territory-manager');await manager.locator('[data-new-region]').filter({hasText:'Создать территорию'}).waitFor();
  await atlas.locator('[data-lang=uk]').click();await manager.locator('[data-new-region]').filter({hasText:'Створити територію'}).waitFor({timeout:3000});
  await atlas.locator('[data-lang=ru]').click();await manager.locator('[data-dialog-close]').click();report.checks.push('open-dialog-follows-language');
  await shot(gm,'gm-map');
  // An empty character list explains itself.
  await atlas.locator('[data-characters]').click();await gm.locator('[data-character-hint]').waitFor();await shot(gm,'gm-characters');
  await gm.locator('.nw-settings [data-cancel]').click();report.checks.push('character-list-hint');
  // Ctrl+Z with an empty history keeps strokes saved earlier.
  const strokeCount=()=>gm.evaluate(({ID,MAP})=>(game.settings.get(ID,'drawings')[MAP]??[]).length,{ID,MAP});
  await gm.evaluate(({ID,MAP})=>game.settings.set(ID,'drawings',{[MAP]:[{id:'saved',points:[[10,10],[20,20]],color:'#b12e21',width:3,group:''}]}),{ID,MAP});
  await atlas.locator('.nw-viewport').focus();await gm.keyboard.press('Control+z');await gm.waitForTimeout(500);assert.equal(await strokeCount(),1);report.checks.push('undo-keeps-earlier-strokes');
  // Backups made by the previous package version remain readable.
  const restored=await gm.evaluate(async({MAP})=>{const {snapshot,readBackup,validateBackup}=await import('/modules/gem-maps/backup.mjs');const text=JSON.stringify(snapshot(MAP)).replaceAll('gem-maps','neverwinter-atlas');return validateBackup(readBackup(text),MAP).format;},{MAP});
  assert.equal(restored,ID);report.checks.push('old-backup-files-accepted');
  await atlas.locator('.nw-pin[data-place="castle"]').click();await shot(gm,'gm-location');
  await atlas.locator('[data-settings]').click();await shot(gm,'gm-settings');await gm.locator('.nw-settings [data-cancel]').click();
  const shown=await gm.evaluate(({ID,MAP})=>{const points=game.settings.get(ID,'atlasState').maps[MAP].points;return points.castle?'castle':Object.values(points).find(p=>p.keepMarker||!(p.shape?.points?.length>=3)).id;},{ID,MAP});
  // Player: closed map, then live publication without reloading.
  const user=await gm.evaluate(async({ID,MAP})=>{const [u]=await User.createDocuments([{name:'Reader',role:CONST.USER_ROLES.PLAYER}]);const s=foundry.utils.deepClone(game.settings.get(ID,'atlasState'));s.maps[MAP].ownership={default:0};await game.settings.set(ID,'atlasState',s);return u.name;},{ID,MAP});
  const player=await open();await login(player,server,{user,gm:false});
  await player.locator('.user-config [data-action=close]').click({timeout:10000}).catch(()=>{});
  await player.locator('body').click({position:{x:500,y:20}});await player.keyboard.press('KeyM');await player.waitForTimeout(500);assert.equal(await player.locator('.nw-atlas').count(),0);
  await gm.evaluate(async({ID,MAP,shown})=>{const s=foundry.utils.deepClone(game.settings.get(ID,'atlasState')),m=s.maps[MAP];m.ownership={default:2};for(const [id,p]of Object.entries(m.points))p.ownership={default:id===shown?2:0};await game.settings.set(ID,'atlasState',s);},{ID,MAP,shown});
  await player.waitForFunction(({ID,MAP})=>game.settings.get(ID,'atlasState').maps[MAP].ownership.default===2,{ID,MAP});
  await keyM(player);await player.locator(`.nw-pin[data-place="${shown}"]`).waitFor();assert.equal(await player.locator('.nw-pin').count(),1);
  await player.locator(`.nw-pin[data-place="${shown}"]`).click();await shot(player,'player-map');report.checks.push('player-sees-only-published-location');
  report.hiddenPointsInPlayerClient=await player.evaluate(({ID,MAP})=>Object.values(game.settings.get(ID,'atlasState').maps[MAP].points).filter(p=>p.ownership.default===0).length,{ID,MAP});
  assert.deepEqual(errors,[]);report.status='passed';
} finally {
  await browser?.close();if(child&&child.exitCode===null){const exited=once(child,'exit');child.kill();await exited;}await log?.close();
  assert.ok(path.basename(root).startsWith('gem-maps-migration-'));await fs.rm(root,{recursive:true,force:true});
  console.log(JSON.stringify(report,null,2));
}
