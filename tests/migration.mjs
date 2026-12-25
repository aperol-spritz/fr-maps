// Upgrade from the pre-0.21.0 package ID and shared setting to map journals
// in a disposable Foundry world, followed by the journal-based workflows.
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
import {journalFlow} from './journal-flow.mjs';
import {playwright} from '../../gem/tools/integration/server.mjs';

const ID='gem-maps',OLD='neverwinter-atlas',MAP='modules/gem-maps/assets/neverwinter.webp',OLD_MAP='modules/neverwinter-atlas/assets/neverwinter.webp';
const OWN='oldWorkshop00001';
// Areas that gained a marker in 0.37.1; they had none to move before.
const MARKED=['fisher','pirates-skyhold'];
const OLD_TEXT='Храм Тира, возвращённый его служителям около 1489 года. Неверембер прежде правил отсюда, затем переехал в частную виллу.';
const synthetic=[
  {key:OLD+'.atlasState',value:JSON.stringify({version:7,maps:{[OLD_MAP]:{color:'#123456',size:30,ownership:{default:2},calibration:{a:[0,0],b:[10,0],feet:500},points:{
    castle:{id:'castle',custom:false,map:OLD_MAP,x:12,y:34,en:'Castle',category:'landmark',asset:'modules/neverwinter-atlas/assets/journals/pins/castle.gif',ownership:{default:2},ru:{name:'Замок',lore:'Текст кампании'},uk:{name:'Замок',lore:'Текст кампанії'}},
    // A text of an earlier module version, never changed in the world.
    justice:{id:'justice',custom:false,map:OLD_MAP,x:40,y:60,en:'Hall of Justice',category:'temple',ownership:{default:0},ru:{name:'Зал Правосудия',lore:OLD_TEXT},uk:{name:'Зал Правосуддя',lore:''}},
    ['custom-'+OWN]:{id:'custom-'+OWN,custom:true,map:OLD_MAP,x:27,y:69,en:'Old Workshop',category:'shop',ownership:{default:0},ru:{name:'Старая мастерская',lore:'Вывеска <с молотом>'},uk:{name:'Старая мастерская',lore:''}},
    'area-cove':{id:'area-cove',area:true,custom:true,map:OLD_MAP,x:50,y:50,en:'Cove',category:'water',ownership:{default:0},ru:{name:'Бухта',lore:'Тихая вода'},uk:{name:'Затока',lore:''},shape:{points:[[45,45],[55,45],[55,55]],color:'#2266aa',opacity:.2,hidden:false}}}}}})},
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
    page.on('pageerror',error=>errors.push(error.stack||error.message));
    await page.route('**/*',route=>route.request().url().startsWith(env.baseURL)||!/^https?:/.test(route.request().url())?route.continue():route.abort());
    return page;
  }
  const shot=async(page,name)=>{if(shots){await page.waitForLoadState('networkidle');await page.waitForFunction(()=>document.querySelector('.nw-stage>img')?.naturalWidth>0);await page.waitForTimeout(600);await page.screenshot({path:path.join(shots,name+'.png')});}};
  const keyM=async page=>{await page.locator('body').click({position:{x:500,y:20}});await page.keyboard.press('KeyM');await page.locator('.nw-atlas').waitFor();};
  const gm=await open();await login(gm,server);
  // Previous data exists before the renamed module is enabled for the first time.
  await gm.evaluate(async({rows,OLD,OWN})=>{
    for(const row of rows)await Setting.implementation.create({key:row.key,value:row.value,user:row.user?game.user.id:null});
    await JournalEntry.create({_id:OWN,name:'Старая мастерская',ownership:{default:0},flags:{[OLD]:{point:{map:'modules/'+OLD+'/assets/neverwinter.webp',x:26,y:68,name:'Старая мастерская',en:'Old Workshop',category:'landmark'}}},pages:[{name:'Запись',type:'text',sort:1,text:{format:1,content:'<p>Секрет</p>'}},{name:'План',type:'image',sort:2,src:'icons/svg/mystery-man.svg'}]},{keepId:true});
    localStorage.setItem(OLD+'.language',JSON.stringify('uk'));
    await game.settings.set('core','moduleConfiguration',{'gem-maps':true});
  },{rows,OLD,OWN});
  const start=async()=>{await gm.reload();await gm.waitForFunction(()=>game.ready&&game.modules.get('gem-maps')?.active);await keyM(gm);await gm.locator('.nw-pin').first().waitFor();};
  await start();await gm.locator('.nw-atlas [data-close]').click();
  const read=()=>gm.evaluate(async({ID,OLD})=>{
    const {mapState}=await import('/modules/gem-maps/state.mjs');
    const all=game.settings.storage.get('world').contents,pick=id=>Object.fromEntries(all.filter(d=>d.key.startsWith(id+'.')).map(d=>[d.key.slice(id.length+1),d._source.value]));
    const maps=game.journal.filter(j=>j.flags[ID]?.map).map(j=>j.toObject());
    const {pageText}=await import('/modules/gem-maps/records.mjs'),places=await (await fetch('/modules/gem-maps/data/places.json')).json();
    const reference=Object.fromEntries(places.map(place=>[place.id,{ru:pageText(place,'ru'),uk:pageText(place,'uk')}]));
    return {reference,next:pick(ID),old:pick(OLD),language:game.settings.get(ID,'language'),own:game.journal.filter(j=>j.flags[OLD]).map(j=>j.toObject()),maps,states:Object.fromEntries(maps.map(j=>[j.flags[ID].map.image,mapState(j.flags[ID].map.image)]))};
  },{ID,OLD});
  const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const first=await read();
  for(const row of rows){
    const key=row.key.slice(OLD.length+1);
    assert.equal(first.old[key],row.value,'Old record untouched: '+key);
    assert.deepEqual(JSON.parse(first.next[key]),renamed(row.value),key);
    assert.ok(!first.next[key].includes('modules/'+OLD+'/'),'No old paths: '+key);
  }
  const saved=renamed(rows.find(row=>row.key.endsWith('.atlasState')).value).maps,ownId='custom-'+OWN,authored=[];
  assert.deepEqual(Object.keys(first.states).sort(),[...new Set([...Object.keys(saved),MAP])].sort(),'One journal per map');
  for(const [map,state]of Object.entries(saved)){
    const actual=first.states[map];
    for(const field of Object.keys(state).filter(k=>k!=='points'))assert.deepEqual(actual[field],state[field],map+' '+field);
    assert.deepEqual(Object.keys(actual.points).sort(),[...new Set([...Object.keys(state.points),...(map===MAP?[ownId,...Object.keys(first.reference)]:[])])].sort());
    for(const [id,point]of Object.entries(state.points)){
      const page=actual.points[id];
      for(const field of ['x','y','asset','shape','category','en','regionLabel','regionOrder'])if(point[field]!==undefined && !(point.territoryOnly && MARKED.includes(id) && ['x','y'].includes(field)))assert.deepEqual(page[field],point[field],id+'.'+field);
      for(const field of ['color','size'])assert.equal(page[field] ?? null,point[field] ?? null,id+'.'+field);
      assert.deepEqual(page.ownership,point.ownership,id+' access');
      for(const language of ['ru','uk']){
        assert.equal(page[language].name,point[language].name,id+' name');
        // A text that came with an earlier module version follows the module;
        // a text written in the world is kept word for word.
        const texts=['lore','description','details','services','organizations','reconstruction'].map(field=>point[language][field]).filter(Boolean);
        if(first.reference[id] && page[language].text===first.reference[id][language])continue;
        if(first.reference[id] && texts.length)authored.push(id+'/'+language);
        for(const text of texts)assert.ok(page[language].text.replaceAll('&nbsp;',' ').includes(escape(text)),id+' '+language+' prose');
      }
    }
  }
  // All map journals lie in one folder, and nothing else was moved there.
  const shelf=await gm.evaluate(ID=>game.folders.filter(f=>f.type==='JournalEntry' && f.name==='GEM · Maps').map(f=>({id:f.id,known:game.settings.get(ID,'journalFolder')===f.id,only:f.contents.every(j=>j.flags[ID]?.map)})),ID);
  assert.equal(shelf.length,1);assert.ok(shelf[0].known && shelf[0].only);assert.ok(first.maps.every(j=>j.folder===shelf[0].id),'Map journals are in the folder');report.checks.push('map-journals-share-one-folder');
  // Both real worlds hold nothing but earlier module texts.
  assert.deepEqual(authored,process.env.ATLAS_MIGRATION_FIXTURE?[]:['castle/ru','castle/uk'],'Only texts written in the world stay');
  // Every bundled location has its page and its notes; the added ones are closed.
  for(const id of Object.keys(first.reference)){const point=first.states[MAP].points[id];assert.ok(point.notes && point.notesUk,id+' notes');if(!saved[MAP]?.points[id])assert.deepEqual(point.ownership,{default:0},id);}
  report.points=Object.keys(first.states[MAP].points).length;
  // An own location keeps its marker, notes and further pages; its journal stays.
  const city=first.maps.find(j=>j.flags[ID].map.image===MAP),notes=city.pages.filter(p=>p.flags[ID]?.notesFor===ownId);
  assert.equal(first.states[MAP].points[ownId].notes,'<p>Секрет</p>');assert.deepEqual(notes.map(p=>[p.type,p.ownership.default]),[['text',0],['image',0]]);
  assert.equal(first.own.length,1);assert.equal(first.own[0].pages.length,2);assert.equal(first.own[0].flags[OLD].point.map,OLD_MAP);
  assert.equal(first.language,'uk');report.checks.push('settings-copied-and-maps-became-journals','texts-access-shapes-and-own-locations-kept','old-records-untouched');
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
  await journalFlow({gm,atlas,open,login,server,shot,keyM,report,rows,OWN,renamedState:saved});
  assert.deepEqual(errors,[]);report.status='passed';
} finally {
  await browser?.close();if(child&&child.exitCode===null){const exited=once(child,'exit');child.kill();await exited;}await log?.close();
  assert.ok(path.basename(root).startsWith('gem-maps-migration-'));await fs.rm(root,{recursive:true,force:true});
  console.log(JSON.stringify(report,null,2));
}
