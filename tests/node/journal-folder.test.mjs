import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMap,collectJournals} from '../../storage.mjs';
import {fakeFoundry} from './fake-journals.mjs';
const map=name=>'modules/gem-maps/assets/'+name+'.webp',value={ownership:{default:0},points:{}};
const world=(user={id:'gm',isGM:true})=>fakeFoundry({users:[user],user});
test('the journals of all maps are created in one folder',async()=>{
  const {journals,folders}=world();
  await Promise.all([createMap(map('neverwinter'),value),createMap(map('everlund'),value)]);
  await createMap(map('baldurs-gate'),value);
  assert.deepEqual([...folders.values()].map(({name,type})=>[name,type]),[['GEM · Maps','JournalEntry']]);
  assert.deepEqual(new Set(journals.map(({folder})=>folder)),new Set(folders.keys()));
});
test('journals of an earlier version move out of the root once, other journals stay',async()=>{
  const {journals,folders,journal}=world(),flags={'gem-maps':{map:{image:map('neverwinter')}}};
  const loose=journal({name:'Невервинтер',flags}),placed=journal({name:'Своя карта',folder:'chronicle',flags:{'gem-maps':{map:{image:'own.webp'}}}}),diary=journal({name:'Дневник'});
  assert.equal(await collectJournals(),1);
  const [folder]=folders.keys();assert.equal(loose.folder,folder);assert.equal(placed.folder,'chronicle');assert.equal(diary.folder,undefined);
  // The GM takes the journal out again, or removes the folder: nothing brings it back.
  loose.folder=null;assert.equal(await collectJournals(),0);assert.equal(loose.folder,null);
  folders.clear();await createMap(map('everlund'),value);assert.equal(folders.size,0);assert.equal(journals.at(-1).folder,null);
});
test('a world without map journals gets no empty folder',async()=>{
  const {folders}=world();assert.equal(await collectJournals(),0);assert.equal(folders.size,0);
});
