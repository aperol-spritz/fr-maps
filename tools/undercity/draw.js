// Runs in the browser: draws the undercity on the same 3200x2256 sheet as the city map.
window.draw=(shapes,labelled)=>{
const W=3200,H=2256,X=x=>x/100*W,Y=y=>y/100*H;let s=20261224;const R=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;},r=(a,b)=>a+(b-a)*R();
const layer=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.lineCap=g.lineJoin='round';return g;};
const ink='#33241a',floor='#efe3c4',water='#6f9a96';
const smooth=(g,pts,closed)=>{const p=pts.map(([x,y])=>[X(x),Y(y)]);g.beginPath();if(closed){p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();return;}g.moveTo(...p[0]);for(let i=0;i<p.length-1;i++){const a=p[i-1]??p[i],b=p[i],c=p[i+1],d=p[i+2]??c;g.bezierCurveTo(b[0]+(c[0]-a[0])/7,b[1]+(c[1]-a[1])/7,c[0]-(d[0]-b[0])/7,c[1]-(d[1]-b[1])/7,...c);}};
// network: w = width in px, wet = channel in the middle
const T=[];const t=(w,wet,...pts)=>T.push({w,wet,pts});
t(30,1,[21,36.2],[24,36],[28,35.5],[33,34],[36,35],[41,36],[45,37.6],[48,37],[53,34.5],[57,31.5],[61,33],[67,32.8],[73,35.5],[78,36],[81,41]);
t(26,1,[21,36.2],[17.6,40.2],[15.6,43]);t(26,1,[45,37.6],[42.5,41.5],[41.6,46.3]);
t(24,1,[28,35.5],[28.3,30],[29.3,25],[32,21.5],[37,18.5],[43,15],[48,16],[52,19],[57,17],[62,16.5],[66,16.8],[71,18],[77,22.5],[81,27],[80,32],[78,36]);
t(20,1,[48,37],[50,31],[49.3,25],[48,16]);t(18,1,[61,33],[60.3,26],[62,16.5]);t(18,1,[67,32.8],[68.2,26],[66,16.8]);t(18,1,[73,35.5],[73.7,29],[77,22.5]);t(16,1,[50,31],[55,26],[60.3,26]);
t(24,1,[61,33],[60.4,38],[58,42],[58,47.4]);t(20,1,[73,35.5],[73,41],[72,48]);t(14,0,[81,41],[86.6,40.4]);
t(30,1,[16.3,61.2],[19.5,62],[23,61.6],[28,62],[32,61.3],[37,59.8],[41,57.5],[45,57.5],[48.5,59.4],[50.5,61]);
t(22,1,[28,62],[28,66],[26.5,70],[27.5,75],[31,79],[35,81]);t(20,1,[32,61.3],[32.5,66.5],[34.6,73],[35.5,78],[35,81]);
t(20,1,[37,59.8],[38.5,65],[40.5,69],[41,74],[46.6,74]);t(16,1,[32.5,66.5],[38.5,65]);t(20,1,[40.5,69],[45,68],[48.5,64.5],[48.5,59.4]);t(16,1,[26.5,70],[34.6,73],[41,74]);
t(24,1,[41,57.5],[39.6,51.6]);t(14,0,[45,57.5],[44.6,53.5],[47,52]);
t(26,1,[50.5,61],[55,60],[60,58],[65,58.5],[70,57],[76,55.5]);t(20,1,[55,60],[56,67],[58.6,71.5]);t(18,1,[65,58.5],[65,63],[67,66]);t(22,1,[70,57],[71,51.4]);
t(20,1,[76,55.5],[83,57.5],[87,63],[85,71],[81,77],[76,79],[73,75]);t(20,1,[76,79],[70,83.5],[63,84],[58.5,84.5]);t(14,1,[85,71],[78,70],[76,68]);t(14,1,[60,58],[61,64],[56,67]);
t(12,0,[31,44.4],[30.5,40],[31,34.6]);t(12,0,[32.6,30.4],[31.4,33],[31.3,34.4]);t(11,0,[36.4,69.4],[38.2,67.5],[39.6,67.4]);t(12,0,[43.8,82.4],[44.4,78],[44.8,74]);
// octopus of the Kraken Society
const kx=23.4,ky=41.6;const arms=[[-2.9,-3.6],[-4.6,-.6],[-3.6,2.6],[.6,4.4],[3.4,3.4],[4.3,.3],[3,-3.2],[.4,-5.2]];
arms.forEach(([dx,dy],i)=>{const n=i%2?1:-1;t(13,0,[kx,ky],[kx+dx*.45-dy*.12*n,ky+dy*.45+dx*.16*n],[kx+dx*.8+dy*.1*n,ky+dy*.8-dx*.12*n],[kx+dx,ky+dy]);});
t(11,0,[26.4,38.4],[27.4,36.6]);
const blobs=[];const chain=(w,...pts)=>{const p=pts.map(([x,y])=>[X(x),Y(y)]),o=r(0,9);let d=0;for(let i=0;i<p.length-1;i++){const a=p[i-1]??p[i],m=p[i],c=p[i+1],e=p[i+2]??c,len=Math.hypot(c[0]-m[0],c[1]-m[1]),n=Math.ceil(len/7);for(let k=0;k<n;k++){const u=k/n,u2=u*u,u3=u2*u,q=[0,1].map(j=>.5*(2*m[j]+(c[j]-a[j])*u+(2*a[j]-5*m[j]+4*c[j]-e[j])*u2+(3*m[j]-a[j]-3*c[j]+e[j])*u3));d+=7;const wob=Math.sin(d/31+o)*7+Math.sin(d/13+o*2)*4;blobs.push([q[0]+Math.cos(d/40+o)*9+r(-2,2),q[1]+Math.sin(d/27+o)*9+r(-2,2),Math.max(7,w+wob*w/22+r(-2,2))]);}}};
const hall=(x,y,q,n=9)=>{blobs.push([X(x),Y(y),q*.72]);for(let i=0;i<n;i++){const a=i/n*6.2832+r(-.25,.25);blobs.push([X(x)+Math.cos(a)*q*r(.55,.8)*1.15,Y(y)+Math.sin(a)*q*r(.55,.8),q*r(.3,.46)]);}};
chain(17,[80.6,58.4],[84.6,55.2],[88,56.8],[91.4,55.6]);hall(91.6,56,62);chain(18,[91.6,56],[95,54],[99,54.6],[103,54]);
chain(17,[75.4,65.6],[78.6,63.4],[82,65.4],[86.6,64.4],[90.4,66.4],[92,71]);hall(78.8,63.6,66);hall(82.4,66.6,40);hall(92.2,71.4,92,11);
chain(17,[92.2,72],[90,79],[91.6,85],[89.6,91],[90.4,97],[90,103]);hall(91,84.6,42);chain(14,[91,84.6],[86.4,87.4],[81.6,86.6],[77.4,89.4]);hall(81.6,87,54);hall(77.2,89.6,30);chain(12,[81.6,87],[80.6,82],[81,77]);
chain(15,[69,72.6],[70.4,76.6],[66.6,79],[62.6,79.6]);hall(70.2,76.4,56);hall(65.4,79.2,34);chain(12,[70.2,76.4],[73.4,79.6],[76,79]);
chain(15,[66.4,67.8],[62.4,67.6],[59.4,69.6],[56.2,73.6],[54.8,77.4],[56,81]);hall(62,67.2,44);hall(55.8,74,50);chain(11,[54.8,77.4],[52.6,78.8],[51,79.4]);
chain(12,[73,60],[73,57.2],[74.6,55.8]);chain(11,[82.4,66.6],[80.4,69.6],[78,70]);
const rooms=[];const circ=(x,y,rad)=>rooms.push({c:[X(x),Y(y)],rad}),rect=(x,y,w,h,a=0)=>rooms.push({x:X(x),y:Y(y),w,h,a}),cave=(x,y,rad)=>{const p=[];const n=18,o=r(0,6);for(let i=0;i<n;i++){const a=i/n*6.2832,k=rad*(.86+.16*Math.sin(a*3+o)+r(-.06,.06));p.push([X(x)+Math.cos(a)*k,Y(y)+Math.sin(a)*k]);}rooms.push({p});};
circ(kx,ky,46);arms.forEach(([dx,dy],i)=>i!==6&&circ(kx+dx,ky+dy,i%3?17:21));
[[36.4,34.3,34],[38.2,33.2,40],[40.1,34.2,33],[37.4,36.4,31],[39.3,36.6,34],[41.3,36.3,27],[35.2,36.6,22],[38.7,31.7,17]].forEach(a=>cave(...a));
circ(31,48.8,112);rect(32.8,29,62,46,.1);rect(42.7,34.9,54,34,0);rect(48.2,51.4,104,58,-.15);rect(45.6,51.1,40,34,-.15);circ(86.9,40,54);
cave(36.2,70,30);cave(35.2,68.6,20);
rect(48.7,74,120,60);rect(48.7,78.3,150,86);rect(51.4,78.2,48,42);rect(46.7,79.6,40,40);for(let i=0;i<4;i++)rect(47.1+i*1.1,70.9,24,30);t(9,0,[46.9,72.2],[50.6,72.2]);t(9,0,[48.7,74],[48.7,72.2]);for(let i=0;i<4;i++)t(8,0,[47.1+i*1.1,70.9],[47.1+i*1.1,72.2]);rect(49.6,82.4,62,40);t(12,0,[48.7,74],[48.7,80.4],[49.6,82.4]);t(12,0,[46.7,79.6],[45,80.4],[44,81]);t(12,0,[46.6,74],[48.7,74]);t(12,0,[48.7,78.3],[51,78.3]);
rect(43.4,82.4,46,34);rect(41.2,83.6,46,46);rect(44.8,86,42,36);t(11,0,[43.4,82.4],[41.2,83.6]);t(11,0,[43.4,82.4],[44.8,86]);
// places known from the lore: temple vaults, tombs, cellars and the prison
rect(23.4,58.8,112,50);rect(20.4,58.6,46,40);t(11,0,[23.4,58.8],[20.4,58.6]);t(12,0,[24.4,59],[24.4,61.6]);
circ(30,64.9,34);rect(30,67,40,30);t(10,0,[30,64.9],[30,67]);t(11,0,[30,64.9],[30,61.6]);
rect(64.8,22.2,78,50);t(11,0,[64.8,22.2],[60.8,22.4]);
rect(35.8,46.2,84,40);t(11,0,[35.8,46.4],[33.6,47.4]);
circ(28,53.4,24);t(10,0,[28,53.4],[29.4,51.6]);cave(34.6,52.8,34);t(10,0,[34.6,52.8],[33,51]);
rect(43.4,18.6,66,42);t(11,0,[43.4,18.6],[43,15]);
rect(18,58.4,58,36);t(11,0,[18,58.4],[18.4,61.6]);
rect(72.2,25.4,58,38);t(11,0,[72.2,25.4],[74.8,26.4]);rect(54.6,71.8,44,30,.2);t(10,0,[54.6,71.8],[55.8,74]);
for(const [x,y,q] of [[28.3,30,16],[48,16,22],[62,16.5,20],[77,22.5,20],[61,33,26],[73,35.5,22],[48,37,24],[28,62,24],[41,57.5,24],[38.5,65,18],[41,74,18],[35,81,20],[60,58,20],[70,57,22],[76,79,20],[50.5,61,24]])circ(x,y,q);
cave(56,67,26);cave(83,57.5,30);cave(70,83.5,28);cave(65,58.5,26);
{const samples=[];for(const q of T)for(let i=0;i<q.pts.length-1;i++){const [a,c]=[q.pts[i],q.pts[i+1]];for(let k=0;k<=12;k++)samples.push([X(a[0]+(c[0]-a[0])*k/12),Y(a[1]+(c[1]-a[1])*k/12)]);}
const things=[...blobs.map(q=>[q[0],q[1],q[2]]),...rooms.map(q=>q.c?[...q.c,q.rad]:q.p?[q.p.reduce((a,p)=>a+p[0],0)/q.p.length,q.p.reduce((a,p)=>a+p[1],0)/q.p.length,45]:[q.x,q.y,Math.max(q.w,q.h)/2])],ends=[];
for(const q of T.filter(q=>q.wet&&q.w>=18))for(let i=0;i<q.pts.length-1;i++){const [a,c]=[q.pts[i],q.pts[i+1]].map(([x,y])=>[X(x),Y(y)]),len=Math.hypot(c[0]-a[0],c[1]-a[1]);for(let d=60;d<len-40;d+=r(62,120)){const side=R()<.5?1:-1,u=d/len,nx=-(c[1]-a[1])/len*side,ny=(c[0]-a[0])/len*side,l=r(46,118),x=a[0]+(c[0]-a[0])*u,y=a[1]+(c[1]-a[1])*u,ex=x+nx*l+r(-24,24),ey=y+ny*l+r(-24,24);
const far=[.45,.75,1].every(t=>{const px=x+(ex-x)*t,py=y+(ey-y)*t;return samples.every(([m,n])=>Math.hypot(m-px,n-py)>(t<.5?14:44))&&things.every(([m,n,k])=>Math.hypot(m-px,n-py)>k+34)&&ends.every(([m,n])=>Math.hypot(m-px,n-py)>46);});
const inRiver=[.5,1].some(t=>{const px=(x+(ex-x)*t)/W*100,py=(y+(ey-y)*t)/H*100;return ['river','lake'].some(k=>{let z=false;const g=shapes[k];for(let i=0,j=g.length-1;i<g.length;j=i++)if((g[i][1]>py)!==(g[j][1]>py)&&px<(g[j][0]-g[i][0])*(py-g[i][1])/(g[j][1]-g[i][1])+g[i][0])z=!z;return z;});});
if(!far||inRiver)continue;ends.push([ex,ey]);T.push({w:10,wet:0,drain:1,pts:[[x/W*100,y/H*100],[(x+(ex-x)*.55+r(-9,9))/W*100,(y+(ey-y)*.55+r(-9,9))/H*100],[ex/W*100,ey/H*100]]});if(R()<.55)rooms.push(R()<.5?{c:[ex,ey],rad:r(11,17)}:{x:ex,y:ey,w:r(24,40),h:r(18,30),a:Math.atan2(ny,nx)});}}}
const room=(g,q,grow=0)=>{g.beginPath();if(q.c)g.arc(...q.c,q.rad+grow,0,7);else if(q.p){q.p.forEach((a,i)=>i?g.lineTo(...a):g.moveTo(...a));g.closePath();}else{g.save();g.translate(q.x,q.y);g.rotate(q.a);g.rect(-q.w/2-grow,-q.h/2-grow,q.w+grow*2,q.h+grow*2);g.restore();}};
const caves=(g,color,grow)=>{g.fillStyle=color;for(const [x,y,q] of blobs){if(q+grow<=0)continue;g.beginPath();g.arc(x,y,q+grow,0,7);g.fill();}};
const all=(g,color,grow)=>{caves(g,color,grow);g.strokeStyle=g.fillStyle=color;for(const q of T){g.lineWidth=q.w+grow*2;smooth(g,q.pts);g.stroke();}for(const q of rooms){room(g,q,q.p?0:grow);g.fill();if(q.p&&grow){g.lineWidth=grow*2;g.stroke();}}};
// sheet
const out=layer();out.fillStyle='#d9c59a';out.fillRect(0,0,W,H);
const city=document.images[0];out.save();out.globalAlpha=.34;out.filter='sepia(.85) saturate(.45) contrast(.8) brightness(1.18)';out.drawImage(city,0,0,W,H);out.restore();
out.fillStyle='#d9c59a88';out.fillRect(0,0,W,H);
// what lies above: river and lake as ghosts
const ghost=(k,f,st)=>{smooth(out,shapes[k],true);out.fillStyle=f;out.fill();out.setLineDash([16,12]);out.lineWidth=3;out.strokeStyle=st;out.stroke();out.setLineDash([]);};ghost('river','#7fa3a033','#4c706f77');ghost('lake','#7fa3a044','#4c706faa');
// hatching around everything dug out
const mask=layer(),near=layer();all(mask,'#fff',0);all(near,'#fff',34);const M=mask.getImageData(0,0,W,H).data,K=near.getImageData(0,0,W,H).data;
const hatch=layer();hatch.strokeStyle=ink;
for(let y=6;y<H;y+=13)for(let x=6;x<W;x+=13){const px=x+r(-5,5)|0,py=y+r(-5,5)|0,i=(Math.max(0,Math.min(H-1,py))*W+Math.max(0,Math.min(W-1,px)))*4;if(!K[i+3])continue;const a=r(0,3.1416),l=r(7,10);for(const o of [-4.6,0,4.6]){hatch.lineWidth=r(1.1,2);const cx=px-Math.sin(a)*o,cy=py+Math.cos(a)*o;hatch.globalAlpha=.8;hatch.beginPath();hatch.moveTo(cx-Math.cos(a)*l,cy-Math.sin(a)*l);hatch.lineTo(cx+Math.cos(a)*l,cy+Math.sin(a)*l);hatch.stroke();}}
const halo=layer();halo.filter='blur(16px)';all(halo,'#a98c5c',26);out.globalAlpha=.75;out.drawImage(halo.canvas,0,0);out.globalAlpha=1;out.drawImage(hatch.canvas,0,0);
all(out,ink,4.5);caves(out,'#cdb588',0);
{ // cave floor: rock steps, stalagmites, faint glow by the Chasm
const f=layer();caves(f,'#fff',-9);f.globalCompositeOperation='source-in';f.fillStyle='#dcc79c';f.fillRect(0,0,W,H);out.drawImage(f.canvas,0,0);
for(const [x,y,q] of blobs){if(R()<.32){const a=r(0,6.28),d=q*.62,m=x+Math.cos(a)*d,n=y+Math.sin(a)*d,k=r(2.2,5);out.fillStyle='#8f7750';out.strokeStyle=ink;out.lineWidth=1.3;out.beginPath();out.arc(m,n,k,0,7);out.fill();out.stroke();}}}
{const save=T.splice(0),sr=rooms.splice(0);const g=out;g.strokeStyle=g.fillStyle=floor;for(const q of save){g.lineWidth=q.w;smooth(g,q.pts);g.stroke();}for(const q of sr){room(g,q);g.fill();}T.push(...save);rooms.push(...sr);}
// water in the middle of the sewers, clipped by the dug space
const wet=layer();for(const q of T)if(q.wet){wet.strokeStyle='#4c706f';wet.lineWidth=q.w*.46+3;smooth(wet,q.pts);wet.stroke();}for(const q of T)if(q.wet){wet.strokeStyle=water;wet.lineWidth=q.w*.46;smooth(wet,q.pts);wet.stroke();}
wet.globalCompositeOperation='destination-in';wet.drawImage(mask.canvas,0,0);out.drawImage(wet.canvas,0,0);
const stone=(x,y,q,c='#cbb98f')=>{out.beginPath();const o=r(0,6);for(let i=0;i<6;i++){const a=o+i*1.047,k=q*r(.7,1.15);out.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k);}out.closePath();out.fillStyle=c;out.fill();out.lineWidth=1.8;out.strokeStyle=ink;out.stroke();};
const rubble=(x,y,rad,n)=>{for(let i=0;i<n;i++){const a=r(0,6.28),d=rad*Math.sqrt(R());stone(X(x)+Math.cos(a)*d,Y(y)+Math.sin(a)*d,r(4,11));}};
// the sealed Chasm
const scar=[[52.6,84.6],[55,80.6],[58.6,76.4],[62.5,71.6],[66.4,67.6],[69.8,62.4],[73.2,58.8],[77,57],[82.3,54.2],[82.8,55.6],[79.6,60],[76.6,64.4],[73.5,68.6],[69.8,72],[65,75.6],[60.6,79.4],[56.6,83.8],[53.4,86]];
const jag=[];scar.forEach(([x,y],i)=>{const [a,b]=scar[(i+1)%scar.length];for(let k=0;k<5;k++)jag.push([x+(a-x)*k/5+r(-.35,.35),y+(b-y)*k/5+r(-.5,.5)]);});
const cx=jag.reduce((a,p)=>a+p[0],0)/jag.length;
smooth(out,jag,true);out.fillStyle='#8b7557';out.fill();
out.save();smooth(out,jag,true);out.clip();
// steps of the slope going down to fused rock
const spine=[[53.4,84.8],[57.4,80.2],[62,75],[66.8,70.4],[70.6,66],[74.2,61.8],[78.4,58.4],[82,55.2]];
const lens=(k,c)=>{const top=[],bot=[];for(let i=0;i<=70;i++){const f=i/70*(spine.length-1),n=Math.min(spine.length-2,f|0),u=f-n,x=spine[n][0]+(spine[n+1][0]-spine[n][0])*u,y=spine[n][1]+(spine[n+1][1]-spine[n][1])*u,h=(Math.sin(Math.PI*i/70)**.6)*k*r(.86,1.12);top.push([x-h*.62,y-h]);bot.unshift([x+h*.62,y+h]);}smooth(out,[...top,...bot],true);out.fillStyle=c;out.fill();out.lineWidth=2.5;out.strokeStyle='#2a1c14';out.stroke();};
lens(4,'#715c44');lens(3,'#584636');lens(2.1,'#40332b');lens(1.25,'#2b2422');
for(let i=0;i<300;i++){const n=R()*7|0,u=R(),x=spine[n][0]+(spine[n+1][0]-spine[n][0])*u,y=spine[n][1]+(spine[n+1][1]-spine[n][1])*u,d=r(-1,1);stone(X(x+d*3),Y(y+d*4.6),r(4,14),['#7d6a50','#94805f','#6a5947'][R()*3|0]);}
// the seal: thin blue cracks
for(const [w,c] of [[11,'#4fb4dc38'],[3,'#8fdcf5']]){const keep=s;s=77;out.lineWidth=w;out.strokeStyle=c;out.beginPath();spine.forEach(([x,y],i)=>{if(!i||i===7)return;out.moveTo(X(x),Y(y));for(let k=1;k<7;k++){const q=spine[i+1]??spine[i];out.lineTo(X(x+(q[0]-x)*k/7)+r(-15,15),Y(y+(q[1]-y)*k/7)+r(-15,15));}out.moveTo(X(x),Y(y));out.lineTo(X(x)+r(20,50),Y(y)+r(5,40));out.lineTo(X(x)+r(50,80),Y(y)+r(10,60));out.moveTo(X(x),Y(y));out.lineTo(X(x)-r(20,45),Y(y)-r(10,40));});out.stroke();s=keep;}
out.restore();smooth(out,jag,true);out.lineWidth=7;out.strokeStyle=ink;out.stroke();
// collapses
[[58.4,71.6],[67,66.2],[73.2,75.2],[58.8,84.5],[76.1,68.1]].forEach(([x,y])=>rubble(x,y,34,24));[[55.6,63.6],[62.6,58.2],[79.4,56.4],[86.2,67],[66,84],[52.6,60.6],[50,27.6],[70,57]].forEach(([x,y])=>rubble(x,y,15,8));
// Neverneath: a maze of rings around the Vault of the Nine
{const [a,b]=[X(31),Y(48.8)];out.strokeStyle=ink;[98,80,62,44].forEach((q,i)=>{const gaps=[r(0,6.28)];gaps.push(gaps[0]+r(1.6,3.6));gaps.sort((m,n)=>m-n);const g=11/q;out.lineWidth=5;let from=gaps[0]+g;for(const to of [gaps[1]-g,gaps[0]+6.2832-g]){out.beginPath();out.arc(a,b,q,from,to);out.stroke();from=gaps[1]+g;}for(let k=0;k<4-i*.5;k++){const an=r(0,6.28);out.beginPath();out.moveTo(a+Math.cos(an)*q,b+Math.sin(an)*q);out.lineTo(a+Math.cos(an)*(q-18),b+Math.sin(an)*(q-18));out.stroke();}});
out.beginPath();out.arc(a,b,26,0,7);out.fillStyle='#e9cf86';out.fill();out.lineWidth=5;out.stroke();for(let i=0;i<9;i++){out.save();out.translate(a,b);out.rotate(i*.698);out.fillStyle='#fff6dd';out.fillRect(11,-2.6,11,5.2);out.lineWidth=1.3;out.strokeRect(11,-2.6,11,5.2);out.restore();}out.beginPath();out.arc(a,b,5,0,7);out.fillStyle='#b98a2c';out.fill();}
// kraken pools
const pool=(x,y,q)=>{out.beginPath();out.arc(X(x),Y(y),q,0,7);out.fillStyle='#2f5257';out.fill();out.lineWidth=2.5;out.strokeStyle=ink;out.stroke();out.beginPath();out.arc(X(x),Y(y),q*.6,.4,2.4);out.strokeStyle='#8fb3ae';out.lineWidth=2;out.stroke();};
pool(kx,ky,25);arms.forEach(([dx,dy],i)=>i!==6&&pool(kx+dx,ky+dy,i%3?8:10));
out.setLineDash([12,9]);out.lineWidth=13;out.strokeStyle='#2f5257aa';smooth(out,[[kx-3.6,ky+2.6],[18.2,46],[15.4,47.4]]);out.stroke();
{const lake=layer();lake.fillStyle='#2f5257';lake.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.2832,k=58*(1+.13*Math.sin(a*3+1)+.07*Math.sin(a*5));lake.lineTo(X(92.4)+Math.cos(a)*k*1.12,Y(71.6)+Math.sin(a)*k*.86);}lake.fill();lake.lineWidth=2.5;lake.strokeStyle=ink;lake.stroke();lake.globalCompositeOperation='source-atop';lake.strokeStyle='#7fa5a4';lake.lineWidth=2;for(let i=0;i<16;i++){const x=X(92.4)+r(-55,45),y=Y(71.6)+r(-42,42);lake.beginPath();lake.moveTo(x,y);lake.quadraticCurveTo(x+8,y-4,x+17,y);lake.stroke();}out.drawImage(lake.canvas,0,0);}
for(const [x,y,q,n] of [[78.8,63.6,52,26],[82.4,66.6,30,10],[62,67.2,34,10],[70.2,76.4,42,14],[55.8,74,34,7]])for(let i=0;i<n;i++){const a=r(0,6.28),d=q*Math.sqrt(R()),m=X(x)+Math.cos(a)*d,k=Y(y)+Math.sin(a)*d,v=r(2.5,5.5),g=out.createRadialGradient(m,k,0,m,k,v*4);g.addColorStop(0,'#58bfe066');g.addColorStop(1,'#58bfe000');out.fillStyle=g;out.fillRect(m-v*4,k-v*4,v*8,v*8);out.fillStyle='#3f9dc0';out.beginPath();out.arc(m,k,v,Math.PI,0);out.fill();out.lineWidth=1.4;out.strokeStyle=ink;out.stroke();out.beginPath();out.moveTo(m,k);out.lineTo(m,k+v);out.stroke();}
// flooded passages under the river
for(const q of [[[41.6,46.3],[41,48.8],[39.6,51.6]],[[58,47.4],[58.6,51],[60,58]]]){out.lineWidth=13;out.strokeStyle='#2f5257aa';smooth(out,q);out.stroke();}
out.lineWidth=9;smooth(out,[[38.7,31.7],[38.9,30.4]]);out.stroke();out.setLineDash([]);
// sluice, junk of the Rats, gears and tombs, books
{const a=X(38.8),b=Y(31.1);out.lineWidth=5;out.strokeStyle='#6b2a1c';out.beginPath();out.moveTo(a-17,b-5);out.lineTo(a+17,b-5);out.moveTo(a-17,b+4);out.lineTo(a+17,b+4);out.stroke();}
for(const [x,y,q] of [[36.4,34.3,24],[38.2,33.2,30],[40.1,34.2,24],[37.4,36.4,22],[39.3,36.6,24]])for(let i=0;i<13;i++){const a=r(0,6.28),d=q*Math.sqrt(R()),c=['#8c5a34','#b48a4a','#6f6a5a','#a4553c'][R()*4|0];out.save();out.translate(X(x)+Math.cos(a)*d,Y(y)+Math.sin(a)*d);out.rotate(a);const w=r(4,9);out.fillStyle=c;out.fillRect(-w/2,-w/2,w,r(4,8));out.lineWidth=1;out.strokeStyle=ink;out.strokeRect(-w/2,-w/2,w,5);out.restore();}
const gear=(x,y,q,n)=>{out.save();out.translate(X(x),Y(y));out.beginPath();for(let i=0;i<n*4;i++){const a=i/(n*4)*6.2832,k=i%4<2?q:q*.78;out.lineTo(Math.cos(a)*k,Math.sin(a)*k);}out.closePath();out.fillStyle='#b9914a';out.fill();out.lineWidth=2;out.strokeStyle=ink;out.stroke();out.beginPath();out.arc(0,0,q*.35,0,7);out.fillStyle=floor;out.fill();out.stroke();out.restore();};
// benches of tombs, cells, casks and the garden
out.fillStyle='#a99a7c';out.strokeStyle=ink;out.lineWidth=2;for(const [x,y] of [[22.2,58.2],[23.4,58.2],[24.6,58.2],[22.2,59.4],[23.4,59.4],[20.4,58.6],[30,64.4],[29.4,65.4],[30.6,65.4],[63.8,21.7],[64.8,21.7],[65.8,21.7],[63.8,22.8],[65.8,22.8],[46.7,79.6],[51.4,78.2],[49.6,82.4],[41.2,83.6],[44.8,86],[28,53.4]]){out.fillRect(X(x)-10,Y(y)-5,20,10);out.strokeRect(X(x)-10,Y(y)-5,20,10);}
for(let i=-3;i<4;i++){out.beginPath();out.moveTo(X(35.8)+i*13,Y(46.2)-20);out.lineTo(X(35.8)+i*13,Y(46.2)-3);out.stroke();}
for(const [x,y] of [[17.5,58.1],[18.1,58.1],[18.6,58.7],[71.7,25],[72.2,25],[72.7,25],[71.7,25.8],[72.2,25.8]]){out.beginPath();out.arc(X(x),Y(y),6.5,0,7);out.fillStyle='#8c5a34';out.fill();out.stroke();}
for(let i=0;i<34;i++){const a=r(0,6.28),q=46*Math.sqrt(R()),m=X(86.9)+Math.cos(a)*q,n=Y(40)+Math.sin(a)*q,v=r(3,8);out.fillStyle=['#5d8a4a','#7da35a','#b5654a','#d9b65a'][R()*4|0];out.beginPath();out.arc(m,n,v,0,7);out.fill();out.lineWidth=1.2;out.stroke();}
out.beginPath();out.arc(X(34.6),Y(52.8),15,0,7);out.lineWidth=4;out.strokeStyle='#7a5a3a';out.stroke();
gear(47.7,78,24,10);gear(49.2,78.9,17,8);gear(49.9,77.4,13,7);gear(48.7,74,18,9);
out.fillStyle='#a99a7c';out.strokeStyle=ink;for(const [x,y] of [[47.3,73.5],[47.3,74.6],[50.1,73.5],[50.1,74.6],[50.4,82.4]]){out.lineWidth=2;out.fillRect(X(x)-11,Y(y)-6,22,12);out.strokeRect(X(x)-11,Y(y)-6,22,12);}
for(let i=-3;i<4;i++){out.fillStyle=['#7a4a2c','#8d6a3a','#5c4632'][Math.abs(i)%3];out.fillRect(X(48.2)+i*13-3,Y(51.4)-18-i*2,6,34);}
for(const [x,y,q] of [[43.4,82.4,14],[55.8,74,20]])for(let i=0;i<12;i++){const a=r(0,6.28),d=q*Math.sqrt(R()),m=X(x)+Math.cos(a)*d,n=Y(y)+Math.sin(a)*d,l=r(3,6);out.strokeStyle='#8a7a60';out.lineWidth=2.4;out.beginPath();out.moveTo(m-l,n-l/2);out.lineTo(m+l,n+l/2);out.stroke();}
// grates at the outfalls
for(const [x,y,a] of [[15.8,42.6,.5],[41.6,46,1.57],[58,47,1.57],[72,47.6,1.57],[16.6,61.3,0],[39.7,52,1.4],[71,51.8,1.57]]){out.save();out.translate(X(x),Y(y));out.rotate(a);out.strokeStyle='#26201c';out.lineWidth=3.5;for(let i=-2;i<3;i++){out.beginPath();out.moveTo(-3,i*6);out.lineTo(9,i*6);out.stroke();}out.beginPath();out.moveTo(3,-16);out.lineTo(3,16);out.stroke();out.restore();}
// ways up
for(const [x,y] of [[24,36],[29.3,25],[43,15],[53,34.5],[66,16.8],[80,32],[23,61.6],[32.5,66.5],[27.5,75],[45,57.5],[48.5,64.5],[55,60],[81,77],[63,84],[60.4,38],[37,18.5]]){out.fillStyle='#fff7df';out.strokeStyle=ink;out.lineWidth=2.6;out.beginPath();out.arc(X(x),Y(y),11,0,7);out.fill();out.stroke();for(const k of [-4,0,4]){out.beginPath();out.moveTo(X(x)-6,Y(y)+k);out.lineTo(X(x)+6,Y(y)+k);out.stroke();}}
// age and frame
const n=out.getImageData(0,0,W,H),D=n.data;for(let i=0;i<D.length;i+=4){const k=r(-9,9);D[i]+=k;D[i+1]+=k;D[i+2]+=k;}out.putImageData(n,0,0);
const v=out.createRadialGradient(W/2,H/2,H*.45,W/2,H/2,W*.62);v.addColorStop(0,'#0000');v.addColorStop(1,'#4a2c10aa');out.fillStyle=v;out.fillRect(0,0,W,H);
out.strokeStyle='#3b2817';out.lineWidth=7;out.strokeRect(48,48,W-96,H-96);out.lineWidth=2;out.strokeRect(62,62,W-124,H-124);
if(labelled){const L=(x,y,text,size=34,anchor='center')=>{out.font=`600 ${size}px Georgia`;out.textAlign=anchor;out.lineJoin='round';text.split('\n').forEach((q,i)=>{out.lineWidth=size/3.4;out.strokeStyle='#f3e6c6';out.strokeText(q,X(x),Y(y)+i*size*1.12);out.fillStyle='#2b1a10';out.fillText(q,X(x),Y(y)+i*size*1.12);});};
out.font='60px Georgia';L(16,12,'Под Невервинтером',74);L(16,15,'пробный набросок',34);
L(19,32.8,'Туннели Кракена',38);L(39,39.6,'Логово Мёртвых Крыс',38);L(40.6,27.2,'Голубое озеро\n(над сводом)',26);L(31,55.4,'Неверниз и Склеп Девяти',32);L(48.6,55.2,'Хранилища\nДома знаний',28);L(57.5,75.5,'',1);L(74.6,66.8,'Запечатанный\nРазлом',36,'left');L(49.6,86.4,'Гробницы Гильдии\nводяных часов',26);L(40.6,90.4,'Общие могилы',26);L(62,30.5,'',1);L(64.5,42.6,'Коллекторы Речного района',34);L(24.4,66.6,'Коллекторы\nАнклава',32);L(81.4,63.5,'',1);L(84.6,81.6,'Обрушенные ходы',34);L(47.4,47.9,'река (над сводом)',26);L(44.2,32.6,'подвал Арфистов',24);L(32.4,26.4,'подвалы Веллгарда',24);L(86.9,45,'подвал Башни Плаща',24);L(36.4,73.8,'пещеры Чумной башни',22);
const y0=80.5;out.fillStyle='#ead9b0ee';out.fillRect(X(4),Y(76),560,390);out.strokeStyle=ink;out.lineWidth=3;out.strokeRect(X(4),Y(76),560,390);const row=(i,f,text)=>{const yy=Y(76)+48+i*62;f(X(4)+60,yy);L(7.8,(yy+11)/H*100,text,28,'left');};
row(0,(a,b)=>{out.fillStyle='#fff7df';out.beginPath();out.arc(a,b,13,0,7);out.fill();out.lineWidth=3;out.strokeStyle=ink;out.stroke();for(const k of [-5,0,5]){out.beginPath();out.moveTo(a-7,b+k);out.lineTo(a+7,b+k);out.stroke();}},'выход на улицу');
row(1,(a,b)=>{out.lineWidth=26;out.strokeStyle=ink;out.beginPath();out.moveTo(a-32,b);out.lineTo(a+32,b);out.stroke();out.lineWidth=20;out.strokeStyle=floor;out.stroke();out.lineWidth=9;out.strokeStyle=water;out.stroke();},'канализация');
row(2,(a,b)=>{out.setLineDash([12,9]);out.lineWidth=12;out.strokeStyle='#2f5257';out.beginPath();out.moveTo(a-32,b);out.lineTo(a+32,b);out.stroke();out.setLineDash([]);},'затопленный проход');
row(3,(a,b)=>{for(let i=0;i<9;i++)stone(a+r(-26,26),b+r(-9,9),r(5,10));},'обвал');
row(4,(a,b)=>{out.strokeStyle='#26201c';out.lineWidth=4;for(let i=-2;i<3;i++){out.beginPath();out.moveTo(a+i*9,b-12);out.lineTo(a+i*9,b+12);out.stroke();}out.beginPath();out.moveTo(a-24,b);out.lineTo(a+24,b);out.stroke();},'решётка у воды');
row(5,(a,b)=>{out.lineWidth=5;out.strokeStyle='#6b2a1c';out.beginPath();out.moveTo(a-24,b-5);out.lineTo(a+24,b-5);out.moveTo(a-24,b+5);out.lineTo(a+24,b+5);out.stroke();},'шлюз озера');}
return out.canvas.toDataURL(labelled?'image/jpeg':'image/webp',.86);};
