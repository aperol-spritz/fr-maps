import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fakeFoundry} from './fake-journals.mjs';
import {mapState,updateMap,accessiblePlaces,removePoint,patchPoint,fillJournal} from '../../state.mjs';
import {mapJournal,readOwnership} from '../../storage.mjs';
import {convertRecord,clean} from '../../records.mjs';
const ID='gem-maps',MAP='modules/gem-maps/assets/neverwinter.webp';
const gm={id:'gm',isGM:true},alice={id:'alice',name:'Alice'},users=[gm,alice];
const point=(id,extra={})=>({id,custom:true,x:10,y:20,en:'',category:'inn',aliases:[],related:[],ownership:{default:0},ru:{name:id,text:'<p>'+id+'</p>'},uk:{name:id,text:''},...extra});
const world=()=>fakeFoundry({users,user:gm});

test('the first change creates one journal; later changes write only what differs',async()=>{
  const db=world();assert.equal(mapJournal(MAP),undefined);
  await updateMap(MAP,map=>{map.points.a=point('a');map.points.b=point('b');});
  assert.equal(db.journals.length,1);assert.equal(db.journals[0].name,'Невервинтер (Neverwinter)');assert.equal(db.journals[0].pages.length,2);assert.equal(db.batches.length,0);
  await patchPoint({id:'a'},MAP,{x:50});
  assert.equal(db.batches.length,1);assert.equal(db.batches[0].length,1);
  const [operation]=db.batches[0];assert.equal(operation.updates.length,1);assert.deepEqual(Object.keys(operation.updates[0]).sort(),['_id','flags']);
  assert.equal(mapState(MAP).points.a.x,50);assert.equal(mapState(MAP).points.b.x,10);
  await updateMap(MAP,()=>{});assert.equal(db.batches.length,1,'No change, no write');
});
test('a removed key disappears instead of being merged back',async()=>{
  world();await updateMap(MAP,map=>{map.publicDrawings={one:{id:'1'},two:{id:'2'}};map.points.a=point('a',{ownership:{default:0,alice:3},regionLabel:{enabled:true,x:5}});});
  await updateMap(MAP,map=>{delete map.publicDrawings.one;map.points.a.ownership={default:2};map.points.a.regionLabel={enabled:false};});
  const saved=mapState(MAP);assert.deepEqual(Object.keys(saved.publicDrawings),['two']);assert.deepEqual(saved.points.a.ownership,{default:2});assert.deepEqual(saved.points.a.regionLabel,{enabled:false});
});
test('GM notes live on a closed page and leave together with the location',async()=>{
  const db=world();await updateMap(MAP,map=>{map.points.a=point('a',{notes:'<p>Секрет</p>',ownership:{default:3}});map.points.b=point('b');});
  const notes=()=>db.journals[0].pages.filter(page=>page.flags[ID].notesFor);
  assert.equal(notes().length,1);assert.deepEqual(notes()[0].ownership,{default:0});assert.equal(mapState(MAP).points.a.notes,'<p>Секрет</p>');
  game.user=alice;assert.equal(mapState(MAP).points.a.notes,undefined,'Players never read notes');game.user=gm;
  await patchPoint({id:'b'},MAP,{notes:'<p>Второй</p>'});assert.equal(notes().length,2);
  await patchPoint({id:'a'},MAP,{notes:'<p>Правка</p>'});assert.equal(notes().length,2);assert.equal(mapState(MAP).points.a.notes,'<p>Правка</p>');
  await removePoint('a',MAP);assert.deepEqual(db.journals[0].pages.map(page=>page.name),['b','b — заметки ведущего']);
});
test('access set in Foundry dialogs is respected, including inherited access',()=>{
  world();const parent={ownership:{default:2,alice:0,gm:3}},page=ownership=>readOwnership({parent,ownership});
  assert.deepEqual(page({default:-1}),{default:2,alice:0});assert.deepEqual(page({default:0,alice:-1}),{default:0,alice:0});
  assert.deepEqual(page({default:-1,alice:3}),{default:2,alice:3});assert.deepEqual(page({default:1}),{default:0});assert.deepEqual(readOwnership(parent),{default:2,alice:0});
});
test('pages renamed, duplicated or added in Foundry stay consistent with the map',async()=>{
  const db=world();await updateMap(MAP,map=>{map.points.castle=point('castle',{custom:false,en:'Castle Never'});});
  const [journal]=db.journals,[page]=journal.pages;assert.equal(page.name,'castle (Castle Never)');assert.equal(mapState(MAP).points.castle.ru.name,'castle');
  page.name='Старый замок';journal.pages.push(Object.assign(Object.create(Object.getPrototypeOf(page)),structuredClone(page.toObject()),{id:'duplicate0000000',sort:page.sort+1,parent:journal}),{id:'ordinary00000000',name:'Записки',flags:{},ownership:{default:-1},sort:9,parent:journal});
  const points=mapState(MAP).points;assert.deepEqual(Object.keys(points).sort(),['castle','custom-duplicate0000000']);assert.equal(points.castle.ru.name,'Старый замок');assert.equal(points['custom-duplicate0000000'].custom,true);
  const listed=accessiblePlaces([{id:'castle',x:1,y:1,en:'Castle Never',category:'landmark',ru:{name:'castle',services:'Стража'},uk:{name:'castle'}}],MAP);
  assert.equal(listed.length,2);assert.equal(listed[0].ru.name,'Старый замок');assert.equal(listed[0].ru.services,'Стража');
});
test('the oldest journal of an image stays in charge of the map',async()=>{
  const db=world();await updateMap(MAP,map=>{map.points.a=point('a');});const first=db.journals[0];
  db.journal({name:'Копия',flags:structuredClone(first.flags),pages:[]});db.journals.reverse();assert.equal(mapJournal(MAP),first);
});
test('data are not written before the conversion of older records',async()=>{
  const db=world();db.values.storageVersion=0;await assert.rejects(updateMap(MAP,()=>{}),/не перенесены/);assert.equal(db.journals.length,0);
});
test('older records keep authored text and receive only missing paragraphs',()=>{
  world();const converted=convertRecord({id:'castle',map:'x',lastMove:{nonce:'1'},x:1,ru:{name:'Замок',lore:'Моё'},uk:{name:'Замок',lore:''}},{ru:{lore:'Чужое',description:'История'},uk:{lore:'Чуже',description:'Історія'}});
  assert.equal(converted.ru.text,'<p>Моё</p><p>История</p>');assert.equal(converted.uk.text,'<p>Історія</p>');assert.ok(!('lastMove'in converted)&&!('map'in converted));
  assert.deepEqual(convertRecord(converted).ru,converted.ru,'Converting twice changes nothing');
});
test('damaged page data cannot break the map',()=>{
  world();const point=clean({id:'__proto__',x:'a',y:900,category:'?',aliases:'no',shape:{points:[[1,'x']]},asset:'https://example.com/a.png',period:'no'});
  assert.equal(point.id,'');assert.equal(point.x,50);assert.equal(point.y,100);assert.equal(point.category,'landmark');assert.deepEqual(point.aliases,[]);assert.equal(point.shape,null);assert.equal(point.asset,'');assert.ok(!('period'in point));assert.equal(clean('text'),undefined);
});
const bundled=(id,extra={})=>({id,x:10,y:20,en:id,category:'inn',ru:{name:id,lore:'Текст',gm:{history:'Было'}},uk:{name:id,lore:'Текст',gm:{history:'Було'}},sources:[],...extra});
test('every bundled place gets a closed page and a notes page once',async()=>{
  const db=world(),base=[bundled('a'),bundled('b')];
  assert.equal(await fillJournal(base,MAP),2);const [journal]=db.journals;
  assert.equal(journal.pages.length,4);assert.ok(journal.pages.every(page=>page.ownership.default===0));
  const {a}=mapState(MAP).points;assert.match(a.notes,/История.*Было/);assert.match(a.notesUk,/Історія.*Було/);
  const batches=db.batches.length;assert.equal(await fillJournal(base,MAP),0);assert.equal(db.batches.length,batches,'Opening again writes nothing');
  await removePoint('a',MAP);assert.equal(await fillJournal(base,MAP),1);assert.equal(journal.pages.length,4,'A deleted place returns');
  // Only the location's page deleted in Foundry: it returns next to its notes.
  journal.pages.splice(journal.pages.findIndex(page=>page.flags[ID].point?.id==='b'),1);
  assert.equal(await fillJournal(base,MAP),1);assert.equal(journal.pages.length,4);
  assert.equal(await fillJournal([],'modules/gem-maps/assets/evernight.jpg'),0);assert.equal(db.journals.length,1,'No journal for a map without places');
});
test('existing pages keep text, place and access and receive the notes only',async()=>{
  world();await updateMap(MAP,map=>{map.points.a=point('a',{custom:false,x:33,ownership:{default:2}});map.points.b=point('b',{custom:false,notes:'<p>Своё</p>'});});
  assert.equal(await fillJournal([bundled('a',{x:77}),bundled('b')],MAP),0);const {a,b}=mapState(MAP).points;
  assert.equal(a.x,33);assert.equal(a.ru.text,'<p>a</p>');assert.deepEqual(a.ownership,{default:2});assert.match(a.notes,/Было/);assert.equal(b.notes,'<p>Своё</p>');
});
test('a newer module corrects a position only where the world did not change it',async()=>{
  world();await fillJournal([bundled('a'),bundled('b')],MAP);await patchPoint({id:'b'},MAP,{x:55});
  const next=[bundled('a',{x:70}),bundled('b',{x:70,y:30})];await fillJournal(next,MAP);const {a,b}=mapState(MAP).points;
  assert.equal(a.x,70);assert.equal(b.x,55);assert.equal(b.y,30);
});
