import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fakeFoundry} from './fake-journals.mjs';
// The interface dictionary loads with the module: give it a Foundry and a file.
fakeFoundry({users:[],user:{isGM:true}});globalThis.fetch=async()=>({ok:true,json:async()=>({})});
const {COLS,ROWS,emptyCells,fullCells,encodeCells,decodeCells,brush,brushLine,isRevealed,areaRevealed,placeRevealed,revealedPath,playerFog,setFog,fogState}=await import('../../fog.mjs');
const {updateMap}=await import('../../state.mjs');

test('the explored area survives saving and damaged data mean nothing is explored',()=>{
  const cells=brush(emptyCells(),50,50,4,true);
  assert.deepEqual(decodeCells(encodeCells(cells)),cells);assert.ok(encodeCells(cells).length<8000);
  for(const bad of [undefined,'','%%%','AAAA',5])assert.deepEqual(decodeCells(bad),emptyCells());
});
test('a brush is round on the picture and hides again',()=>{
  const cells=brush(emptyCells(),50,50,4,true,2);
  assert.ok(isRevealed(cells,50,50)&&isRevealed(cells,53.5,50)&&isRevealed(cells,50,57));assert.ok(!isRevealed(cells,55,50)&&!isRevealed(cells,50,59)&&!isRevealed(cells,53.5,57));
  assert.deepEqual(brush(cells,50,50,6,false,2),emptyCells());
  assert.ok(isRevealed(brush(emptyCells(),100,100,2,true),100,100),'Reaches the corner');
});
test('a quick stroke has no gaps',()=>{
  const cells=brushLine(emptyCells(),[10,50],[90,50],1,true);
  for(let x=11;x<90;x+=.5)assert.ok(isRevealed(cells,x,50),String(x));
});
test('a marker opens at its own point, an outline with any explored part',()=>{
  const cells=brush(emptyCells(),20,20,3,true),shape={points:[[18,18],[60,18],[60,60],[18,60]]};
  assert.ok(!placeRevealed(cells,{x:50,y:50}));assert.ok(placeRevealed(cells,{x:50,y:50,shape}));assert.ok(!placeRevealed(cells,{x:50,y:50,shape:{...shape,hidden:true}}));
  assert.ok(!areaRevealed(cells,[[70,70],[80,70],[80,80]]));assert.ok(areaRevealed(fullCells(),[[70,70],[70.1,70],[70.1,70.1]]),'Smaller than a cell');
});
test('the clip covers explored rows only',()=>{
  assert.equal(revealedPath(emptyCells()),'');assert.equal(revealedPath(fullCells()).split('Z').length-1,ROWS);
  assert.ok(COLS%8===0);
});
test('a map is covered until the GM decides otherwise',async()=>{
  const gm={id:'gm',isGM:true},player={id:'p'};fakeFoundry({users:[gm,player],user:player});
  assert.deepEqual(playerFog('new.webp'),emptyCells());assert.equal(fogState('new.webp').key,'');
  const seen=encodeCells(brush(emptyCells(),50,50,4,true));
  game.user=gm;await setFog('new.webp',fog=>{fog.cells=seen;});assert.equal(fogState('new.webp').key,seen,'The first stroke keeps the fog on');
  await setFog('new.webp',fog=>{fog.enabled=false;});assert.equal(fogState('new.webp'),null);
});
test('fog concerns players only, and only while it is on',async()=>{
  const gm={id:'gm',isGM:true},player={id:'p'};fakeFoundry({users:[gm,player],user:gm});
  await updateMap('a.webp',map=>{map.fog={enabled:true,cells:encodeCells(emptyCells())};});
  assert.equal(playerFog('a.webp'),null);game.user=player;assert.deepEqual(playerFog('a.webp'),emptyCells());
  game.user=gm;await updateMap('a.webp',map=>{map.fog.enabled=false;});game.user=player;assert.equal(playerFog('a.webp'),null);
});
