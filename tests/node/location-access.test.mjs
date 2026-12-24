import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visibility,recordFor,syncTerritoryDefaults,mapState} from '../../state.mjs';
import {createMap} from '../../storage.mjs';
import {fakeFoundry} from './fake-journals.mjs';
// Import the browser UI module with only its dictionary dependency supplied.
globalThis.foundry={utils:{getRoute:value=>value}};
const originalFetch=globalThis.fetch;
globalThis.fetch=async()=>({ok:true,json:async()=>({})});
const {cycleLocationAccess}=await import('../../access.mjs');
globalThis.fetch=originalFetch;
const map='modules/gem-maps/assets/neverwinter.webp';
const users=[{id:'a',name:'Alice'},{id:'b',name:'Bob'},{id:'gm',name:'GM',isGM:true}];
async function fixture(ownership={default:0}){
 const fake=fakeFoundry({users,user:users[2]});
 await createMap(map,{ownership:{default:2},points:{castle:{id:'castle',x:1,y:2,en:'Castle',category:'landmark',ownership,ru:{name:'Замок',text:'<p>Текст кампании</p>'},uk:{name:'Замок',text:'<p>Текст кампанії</p>'}}}});
 const source={id:'castle',x:1,y:2,en:'Castle',category:'landmark',position:{status:'confirmed'},ru:{name:'Замок',lore:'Исходный текст',services:'Стража',reconstruction:'Допущение'},uk:{name:'Замок',lore:'Джерельний текст',reconstruction:'Припущення'}};
 return {source,...fake,read:()=>mapState(map)};
}
test('indicator describes actual player visibility, inherited grants and mixed ownership',()=>{
 fakeFoundry({users,user:users[2]});const status=ownership=>visibility({record:{ownership}}).access;
 assert.equal(status({default:0}),'none');assert.equal(status({default:2}),'view');assert.equal(status({default:3}),'owner');
 assert.equal(status({default:0,a:3}),'partial');assert.equal(status({default:3,b:0}),'partial');
 assert.equal(status({default:3,b:2}),'view');assert.equal(status({default:0,a:2,b:3}),'view');
});
test('quick cycle persists default view, owner, hidden without losing player exceptions or prose',async()=>{
 const f=await fixture({default:2,b:0});
 for(const expected of [3,0,2]){await cycleLocationAccess(f.source,map);assert.deepEqual(f.read().points.castle.ownership,{default:expected,b:0});}
 assert.equal(f.read().points.castle.ru.text,'<p>Текст кампании</p>');assert.deepEqual(f.read().ownership,{default:2});
});
test('quick cycle rejects a player and leaves settings untouched',async()=>{
 const f=await fixture({default:2});game.user=users[0];await assert.rejects(cycleLocationAccess(f.source,map),/права ведущего/);assert.equal(f.read().points.castle.ownership.default,2);
});
test('service defaults reach an existing page without replacing its text, and only once',async()=>{
 const f=await fixture();await syncTerritoryDefaults([f.source],map);
 assert.equal(f.read().points.castle.position.status,'confirmed');assert.equal(f.read().points.castle.ru.text,'<p>Текст кампании</p>');
 const count=f.batches.length;await syncTerritoryDefaults([f.source],map);assert.equal(f.batches.length,count,'Nothing to write again');
});
test('a bundled place becomes a page with all its paragraphs',async()=>{
 const f=await fixture(),record=recordFor({...f.source,id:'gate',ru:{...f.source.ru,lore:'A <b> & B'}},map);
 assert.equal(record.ru.text,'<p>A &lt;b&gt; &amp; B</p><p><strong>Услуги:</strong> <a href="https://forgottenrealms.fandom.com/wiki/Neverwinter_Guard" target="_blank" rel="noopener noreferrer">Стража</a></p><h3>Реконструкция на 1492 год</h3><p>Допущение</p>');
 assert.equal(record.search.ru,'Стража');assert.deepEqual(record.ownership,{default:0});
});
