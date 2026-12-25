// Fog of war: which part of a map the players have explored. The explored area
// is a fixed grid, so it never grows however long the GM paints. It hides the
// map in the players' window; the image file itself stays an ordinary file.
import {mapSettingsOf,updateMap} from './state.mjs';
import {tr} from './i18n.mjs';
export const COLS=256,ROWS=180,BYTES=COLS*ROWS/8;
export const emptyCells=()=>new Uint8Array(BYTES);
export const fullCells=()=>new Uint8Array(BYTES).fill(255);
export function encodeCells(cells) {
  let text='';for(const byte of cells)text+=String.fromCharCode(byte);
  return btoa(text);
}
export function decodeCells(text) {
  const cells=emptyCells();
  if(typeof text!=='string' || !text)return cells;
  let raw;try{raw=atob(text);}catch{return cells;}
  if(raw.length!==BYTES)return cells;
  for(let i=0;i<BYTES;i++)cells[i]=raw.charCodeAt(i);
  return cells;
}
const clamp=(value,max)=>Math.max(0,Math.min(max-1,Math.floor(value)));
const has=(cells,col,row)=>{const i=row*COLS+col;return Boolean(cells[i>>3]&1<<(i&7));};
// Positions are percentages of the image, like those of locations.
export const isRevealed=(cells,x,y)=>has(cells,clamp(x/100*COLS,COLS),clamp(y/100*ROWS,ROWS));
// `size` is the radius in percent of the image width; `aspect` is width/height.
export function brush(cells,x,y,size,reveal,aspect=1.42) {
  const rx=size,ry=size*aspect;
  for(let row=clamp((y-ry)/100*ROWS,ROWS);row<=clamp((y+ry)/100*ROWS,ROWS);row++)for(let col=clamp((x-rx)/100*COLS,COLS);col<=clamp((x+rx)/100*COLS,COLS);col++) {
    const dx=((col+.5)/COLS*100-x)/rx,dy=((row+.5)/ROWS*100-y)/ry;
    if(dx*dx+dy*dy>1)continue;
    const i=row*COLS+col;
    if(reveal)cells[i>>3]|=1<<(i&7);else cells[i>>3]&=~(1<<(i&7));
  }
  return cells;
}
// A quick movement leaves gaps between events: fill the way between them.
export function brushLine(cells,from,to,size,reveal,aspect=1.42) {
  const steps=Math.max(1,Math.ceil(Math.hypot(to[0]-from[0],(to[1]-from[1])/aspect)/(size*.4)));
  for(let i=1;i<=steps;i++)brush(cells,from[0]+(to[0]-from[0])*i/steps,from[1]+(to[1]-from[1])*i/steps,size,reveal,aspect);
  return cells;
}
function inside(x,y,points) {
  let result=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++) {
    const [ax,ay]=points[i],[bx,by]=points[j];
    if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax)result=!result;
  }
  return result;
}
export function areaRevealed(cells,points) {
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  for(let row=clamp(Math.min(...ys)/100*ROWS,ROWS);row<=clamp(Math.max(...ys)/100*ROWS,ROWS);row++)for(let col=clamp(Math.min(...xs)/100*COLS,COLS);col<=clamp(Math.max(...xs)/100*COLS,COLS);col++)
    if(has(cells,col,row) && inside((col+.5)/COLS*100,(row+.5)/ROWS*100,points))return true;
  return points.some(([x,y])=>isRevealed(cells,x,y));
}
// A location is found when its marker, or any part of its outline, is explored.
export function placeRevealed(cells,place) {
  const outline=!place.shape?.hidden && place.shape?.points?.length>=3?place.shape.points:null;
  return outline?areaRevealed(cells,outline):isRevealed(cells,place.x,place.y);
}
// Explored rows as rectangles: the clip that keeps hidden outlines unclickable.
export function revealedPath(cells) {
  let path='';
  for(let row=0;row<ROWS;row++)for(let col=0;col<COLS;col++) {
    if(!has(cells,col,row))continue;
    const start=col;while(col<COLS && has(cells,col,row))col++;
    path+='M'+start/COLS+' '+row/ROWS+'H'+col/COLS+'V'+(row+1)/ROWS+'H'+start/COLS+'Z';
  }
  return path;
}
// Every map starts covered; only a GM's own choice takes the fog off a map.
const fogOf=map=>({enabled:true,cells:'',...mapSettingsOf(map).fog});
export function fogState(map) {
  const fog=fogOf(map);
  return fog.enabled===false?null:{cells:decodeCells(fog.cells),key:fog.cells ?? ''};
}
// What the current user may not see yet: nothing for the GM or without fog.
export const playerFog=map=>game.user.isGM?null:fogState(map)?.cells ?? null;

const SCALE=5,PAD=3;
function paint(canvas,cells) {
  const small=document.createElement('canvas');small.width=COLS+PAD*2;small.height=ROWS+PAD*2;
  const context=small.getContext('2d'),image=context.createImageData(small.width,small.height),[r,g,b]=game.user.isGM?[28,34,48]:[30,24,19];
  for(let y=0;y<small.height;y++)for(let x=0;x<small.width;x++) {
    const i=(y*small.width+x)*4;
    image.data[i]=r;image.data[i+1]=g;image.data[i+2]=b;
    image.data[i+3]=has(cells,clamp(x-PAD,COLS),clamp(y-PAD,ROWS))?0:255;
  }
  context.putImageData(image,0,0);
  canvas.width=COLS*SCALE;canvas.height=ROWS*SCALE;
  const out=canvas.getContext('2d');out.filter='blur('+SCALE*.7+'px)';
  out.drawImage(small,-PAD*SCALE,-PAD*SCALE,small.width*SCALE,small.height*SCALE);
}
export function renderFog(stage,map) {
  const fog=fogState(map);let canvas=stage.querySelector('.nw-fog');
  if(!fog){canvas?.remove();stage.querySelector('.nw-territories')?.style.removeProperty('clip-path');stage.querySelector('.nw-fog-clip')?.remove();return;}
  if(!canvas){canvas=document.createElement('canvas');canvas.className='nw-fog';canvas.setAttribute('aria-hidden','true');canvas.dataset.gm=String(game.user.isGM);}
  if(canvas.dataset.key!==fog.key || !canvas.width){paint(canvas,fog.cells);canvas.dataset.key=fog.key;}
  // Drawings are rebuilt on every redraw: keep the fog above them.
  stage.append(canvas);
  if(!game.user.isGM)clipTerritories(stage,fog);
}
function clipTerritories(stage,fog) {
  let holder=stage.querySelector('.nw-fog-clip');
  if(!holder){
    holder=document.createElementNS('http://www.w3.org/2000/svg','svg');holder.classList.add('nw-fog-clip');holder.setAttribute('width','0');holder.setAttribute('height','0');
    holder.innerHTML='<clipPath id="nw-fog-clip" clipPathUnits="objectBoundingBox"><path></path></clipPath>';stage.append(holder);
  }
  if(holder.dataset.key!==fog.key){holder.querySelector('path').setAttribute('d',revealedPath(fog.cells));holder.dataset.key=fog.key;}
  stage.querySelector('.nw-territories').style.clipPath='url(#nw-fog-clip)';
}
export function setFog(map,change) {
  return updateMap(map,current=>{
    const fog=current.fog={enabled:true,cells:'',...current.fog},next=change(fog);
    if(next===false)return false;
  });
}
export const fogControls='<details class="nw-fog-tools"><summary title="Туман войны" aria-label="Туман войны"><i class="fas fa-cloud"></i></summary><div><strong>Туман войны</strong><label class="nw-check"><input type="checkbox" data-fog-enabled>Включить на этой карте</label><button type="button" data-fog="reveal" aria-pressed="false"><i class="fas fa-eye"></i> Открывать</button><button type="button" data-fog="hide" aria-pressed="false"><i class="fas fa-eye-slash"></i> Закрывать</button><label>Размер кисти<input name="fogSize" type="range" min="0.8" max="12" step="0.2" value="3"></label><button type="button" data-fog-all="reveal">Открыть всё</button><button type="button" data-fog-all="hide">Закрыть всё</button><small>Водите мышкой с зажатой левой кнопкой. Игроки не видят карту, метки, подписи и рисунки под туманом. Ctrl+Z отменяет мазок.</small></div></details>';
export function fogTools(stage,viewport,map,getMap,controls,history,onStart) {
  let mode=null,cancel;
  const enabled=controls.querySelector('[data-fog-enabled]'),size=controls.querySelector('[name=fogSize]'),buttons=[...controls.querySelectorAll('[data-fog]')];
  const ring=document.createElement('div');ring.className='nw-fog-brush';ring.hidden=true;stage.append(ring);
  const fail=error=>ui.notifications.error(tr(error.message));
  const aspect=()=>{const rect=stage.getBoundingClientRect();return rect.height?rect.width/rect.height:1.42;};
  function setMode(next) {
    mode=next;ring.hidden=true;viewport.classList.toggle('nw-fogging',Boolean(mode));
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.fog===mode));
  }
  // Every change remembers the previous fog, so one undo returns one stroke.
  const commit=(change)=>history.perform('fog',async()=>{
    const before=fogOf(map);let after;
    await setFog(map,fog=>{if(change(fog)===false)return false;after=fog.cells;});
    if(after===undefined || after===before.cells)return;
    return ()=>setFog(map,fog=>{
      if(fog.cells!==after)throw Error('Туман уже изменён. Отмена этого мазка пропущена.');
      fog.cells=before.cells;
    });
  });
  enabled.onchange=()=>setFog(map,fog=>{fog.enabled=enabled.checked;if(fog.enabled && !fog.cells)fog.cells=encodeCells(emptyCells());}).catch(fail);
  for(const button of buttons)button.onclick=()=>{const next=mode===button.dataset.fog?null:button.dataset.fog;if(next)onStart();setMode(next);};
  for(const button of controls.querySelectorAll('[data-fog-all]'))button.onclick=()=>commit(fog=>{fog.cells=encodeCells(button.dataset.fogAll==='reveal'?fullCells():emptyCells());}).catch(fail);
  const follow=event=>{
    if(!mode || event.target.closest?.('.nw-layer-switch')){ring.hidden=true;return;}
    const [x,y]=getMap().point(event.clientX,event.clientY);
    ring.hidden=false;Object.assign(ring.style,{left:x+'%',top:y+'%',width:Number(size.value)*2+'%'});ring.dataset.mode=mode;
  };
  viewport.addEventListener('pointermove',follow);viewport.addEventListener('pointerleave',()=>{ring.hidden=true;});
  viewport.addEventListener('pointerdown',event=>{
    if(!mode || !game.user.isGM || event.button!==0)return;
    event.preventDefault();event.stopImmediatePropagation();viewport.focus({preventScroll:true});
    const reveal=mode==='reveal',radius=Number(size.value),ratio=aspect(),canvas=stage.querySelector('.nw-fog'),cells=fogState(map)?.cells;
    if(!cells)return;
    let last=getMap().point(event.clientX,event.clientY),frame;const way=[last];
    stage.dataset.gesture='fog';viewport.setPointerCapture(event.pointerId);
    const show=()=>{frame ??= requestAnimationFrame(()=>{frame=null;paint(canvas,cells);canvas.dataset.key='draft';});};
    brush(cells,...last,radius,reveal,ratio);show();
    const move=moved=>{const next=getMap().point(moved.clientX,moved.clientY);brushLine(cells,last,next,radius,reveal,ratio);way.push(next);last=next;show();};
    const finish=async end=>{
      cancel=null;viewport.removeEventListener('pointermove',move);viewport.removeEventListener('pointerup',finish);viewport.removeEventListener('pointercancel',finish);
      if(viewport.hasPointerCapture(event.pointerId))viewport.releasePointerCapture(event.pointerId);
      cancelAnimationFrame(frame);
      // Repeat the stroke on the saved fog: another GM may have painted meanwhile.
      try{if(end.type!=='pointercancel')await commit(fog=>{
        const saved=brush(decodeCells(fog.cells),...way[0],radius,reveal,ratio);
        for(let i=1;i<way.length;i++)brushLine(saved,way[i-1],way[i],radius,reveal,ratio);
        const next=encodeCells(saved);if(next===fog.cells)return false;fog.cells=next;
      });}catch(error){fail(error);}
      finally{delete canvas.dataset.key;delete stage.dataset.gesture;stage.dispatchEvent(new CustomEvent('nw-redraw',{bubbles:true}));}
    };
    cancel=()=>finish({type:'pointercancel'});
    viewport.addEventListener('pointermove',move);viewport.addEventListener('pointerup',finish);viewport.addEventListener('pointercancel',finish);
  },{capture:true});
  const stop=()=>{setMode(null);cancel?.();};
  stop.active=()=>Boolean(mode);
  stop.refresh=()=>{
    const on=Boolean(fogState(map));enabled.checked=on;
    for(const control of [...buttons,...controls.querySelectorAll('[data-fog-all]'),size])control.disabled=!on;
    controls.querySelector('summary').classList.toggle('nw-active',on);
    if(!on && mode)stop();
  };
  return stop;
}
