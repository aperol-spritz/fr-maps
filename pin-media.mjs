// Animated marker pictures. A browser decodes every full-size frame of a GIF
// again and again, even for a marker of 25 pixels. The map plays small copies
// of the frames instead; the original file is shown while a marker is hovered.
const SIZE=128,TICK=80,MAX_FRAMES=240;
const loaded=new Map(),players=new Map();
let timer=null;
async function decode(url,image) {
  const small=(source,width,height)=>{
    const scale=Math.min(1,SIZE/Math.max(width,height));
    return createImageBitmap(source,{resizeWidth:Math.max(1,Math.round(width*scale)),resizeHeight:Math.max(1,Math.round(height*scale)),resizeQuality:'high'});
  };
  // Browsers offer the decoder on https and localhost only. Elsewhere the
  // marker shows a still picture and moves while it is hovered.
  if(typeof ImageDecoder==='undefined') {
    await image.decode();
    return {frames:[await small(image,image.naturalWidth,image.naturalHeight)],ends:[1]};
  }
  const response=await fetch(url);if(!response.ok)return null;
  const decoder=new ImageDecoder({data:await response.arrayBuffer(),type:response.headers.get('content-type')?.split(';')[0] || 'image/gif'});
  try {
    await decoder.tracks.ready;await decoder.completed;
    const count=decoder.tracks.selectedTrack?.frameCount ?? 0;if(count<2)return null;
    const frames=[],ends=[],step=Math.ceil(count/MAX_FRAMES);let end=0;
    for(let i=0;i<count;i+=step) {
      const {image:frame}=await decoder.decode({frameIndex:i});
      end+=Math.max(20,(frame.duration || 100000)/1000)*step;ends.push(end);
      frames.push(await small(frame,frame.displayWidth,frame.displayHeight));frame.close();
    }
    return {frames,ends};
  } finally {decoder.close();}
}
function draw(canvas,player,now) {
  const {frames,ends}=player.media,time=now%ends.at(-1),index=Math.max(0,ends.findIndex(end=>time<end));
  if(index===player.index)return;
  player.index=index;const context=canvas.getContext('2d');
  context.clearRect(0,0,canvas.width,canvas.height);context.drawImage(frames[index],0,0);
}
function tick() {
  timer=null;const now=performance.now();
  for(const [canvas,player]of players)if(canvas.isConnected)draw(canvas,player,now);else players.delete(canvas);
  if(players.size)timer=setTimeout(tick,TICK);
}
function show(pin,media) {
  const canvas=document.createElement('canvas');canvas.width=media.frames[0].width;canvas.height=media.frames[0].height;
  const player={media,index:-1};draw(canvas,player,performance.now());
  pin.append(canvas);pin.classList.add('nw-animated');
  if(media.frames.length>1){players.set(canvas,player);timer ??= setTimeout(tick,TICK);}
}
export function playMarker(pin,image,url) {
  if(!/\.(gif|webp|apng|avif)(?:[?#]|$)/i.test(url))return;
  const known=loaded.get(url);if(known?.media){show(pin,known.media);return;}
  const entry=known ?? {media:null,ready:null};
  if(!known){loaded.set(url,entry);entry.ready=decode(url,image).then(media=>{entry.media=media;},()=>loaded.delete(url));}
  entry.ready.then(()=>{if(entry.media && image.isConnected && image.parentElement===pin && !pin.classList.contains('nw-animated'))show(pin,entry.media);});
}
