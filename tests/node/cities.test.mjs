import assert from 'node:assert/strict';
import test from 'node:test';
import {cityIds,cityEntry,cityLayers,layerIds,layerCity,layerName,bundledMaps} from '../../layers.mjs';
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
