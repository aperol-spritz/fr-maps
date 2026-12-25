// Animated marker pictures stand still on the map: a marker shows a small copy
// of the first frame, and the original file plays only while it is hovered.
const SIZE=192,loaded=new Map();
async function firstFrame(image) {
  await image.decode();
  const {naturalWidth:width,naturalHeight:height}=image,scale=Math.min(1,SIZE/Math.max(width,height));
  return createImageBitmap(image,{resizeWidth:Math.max(1,Math.round(width*scale)),resizeHeight:Math.max(1,Math.round(height*scale)),resizeQuality:'high'});
}
function show(pin,frame) {
  const canvas=document.createElement('canvas');canvas.width=frame.width;canvas.height=frame.height;
  canvas.getContext('2d').drawImage(frame,0,0);
  pin.append(canvas);pin.classList.add('nw-animated');
}
export function stillMarker(pin,image,url) {
  if(!/\.(gif|webp|apng|avif)(?:[?#]|$)/i.test(url))return;
  const known=loaded.get(url);if(known?.frame){show(pin,known.frame);return;}
  const entry=known ?? {frame:null,ready:null};
  if(!known){loaded.set(url,entry);entry.ready=firstFrame(image).then(frame=>{entry.frame=frame;},()=>loaded.delete(url));}
  entry.ready.then(()=>{if(entry.frame && image.isConnected && image.parentElement===pin && !pin.classList.contains('nw-animated'))show(pin,entry.frame);});
}
