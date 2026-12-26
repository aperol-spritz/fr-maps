import assert from 'node:assert/strict';
import test from 'node:test';
import {guideText} from '../../records.mjs';
import {cityIds,cityEntry,cityLayers,layerIds,layerCity,layerName,bundledMaps,cityYear} from '../../layers.mjs';
test('every layer belongs to one city and keeps its own picture',()=>{
  assert.deepEqual(cityIds.flatMap(cityLayers).sort(),[...layerIds].sort());
  assert.equal(new Set(Object.values(bundledMaps)).size,layerIds.length);
  for(const id of layerIds)assert.ok(layerName(id,'ru') && layerName(id,'uk') && cityIds.includes(layerCity(id)));
});
test('a city opens on the last layer, then the main one, then any open one',()=>{
  assert.equal(cityEntry('neverwinter','underground',()=>true),'underground');
  assert.equal(cityEntry('neverwinter',undefined,()=>true),'city');
  assert.equal(cityEntry('neverwinter','underground',id=>id==='evernight'),'evernight');
  assert.equal(cityEntry('neverwinter','baldurs-gate',()=>true),'city');
  assert.equal(cityEntry('neverwinter','constructor',()=>true),'city');
  assert.equal(cityEntry('baldurs-gate','city',()=>false),undefined);
});
test('every city has its own year, and its notes name it',()=>{
  assert.deepEqual(cityIds.map(cityYear),[1492,1492,1479,1479]);
  const notes=layer=>guideText({layer,ru:{gm:{reconstruction:'Так.'}},uk:{gm:{reconstruction:'Так.'}}},'ru');
  assert.match(notes('everlund'),/Реконструкция для 1479/);assert.match(notes('underground'),/Реконструкция для 1492/);assert.match(notes(undefined),/Реконструкция для 1492/);
});
