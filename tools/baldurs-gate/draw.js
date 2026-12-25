window.draw=(S=1.5,type='image/webp')=>{
 const P=window.plan,[X0,Y0,W,H]=P.frame,c=document.createElement('canvas');c.width=W*S;c.height=H*S;const g=c.getContext('2d');g.scale(S,S);g.translate(-X0,-Y0);g.lineJoin=g.lineCap='round';
 let seed=1492;const r=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;},R=(a,b)=>a+(b-a)*r(),pick=a=>a[Math.floor(r()*a.length)];
 const path=(p,close)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));if(close)g.closePath();};
 // A hand-drawn line: every stretch is broken into small uneven steps.
 const rough=(p,amp=3,step=14,close=false)=>{const o=[],n=p.length;for(let i=0;i<(close?n:n-1);i++){const a=p[i],b=p[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.round(l/step));for(let j=0;j<k;j++){const t=j/k,m=j?amp:0;o.push([a[0]+(b[0]-a[0])*t+R(-m,m),a[1]+(b[1]-a[1])*t+R(-m,m)]);}}if(!close)o.push(p[n-1]);return o;};
 const inside=(x,y,p)=>{let f=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])f=!f;return f;};
 const dist=(x,y,p)=>{let m=1e9;for(let i=1;i<p.length;i++){const[a,b]=p[i-1],[q,s]=p[i],dx=q-a,dy=s-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-a-dx*t,y-b-dy*t));}return m;};
 const box=p=>{const x=p.map(q=>q[0]),y=p.map(q=>q[1]);return[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];};
 const area=p=>Math.abs(p.reduce((s,q,i)=>{const n=p[(i+1)%p.length];return s+q[0]*n[1]-n[0]*q[1];},0)/2),mid=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
 const ink='#33261c';
 // Ground.
 g.fillStyle='#a9bb84';g.fillRect(X0,Y0,W,H);
 const blot=(n,cols,a,s0,s1)=>{for(let i=0;i<n;i++){const x=R(X0,X0+W),y=R(Y0,Y0+H),s=R(s0,s1),q=g.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,pick(cols)+a);q.addColorStop(1,pick(cols)+'00');g.fillStyle=q;g.fillRect(x-s,y-s,2*s,2*s);}};
 blot(420,['#8fae74','#c9c593','#b9b57f','#7fa56c','#d3c79c'],'66',50,190);
 g.lineWidth=.6;for(let i=0;i<26000;i++){const x=R(X0,X0+W),y=R(Y0,Y0+H),l=R(3,12);g.strokeStyle=pick(['#5f7a4633','#6f7f4a40','#e0dcae44','#4d683a30']);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l/2,y-R(0,2),x+l,y+R(-1,1));g.stroke();}
 // Fields beside the suburbs.
 for(const [x,y,w,h,a]of[[430,165,90,48,-8],[2380,455,70,44,25],[1960,170,90,46,8],[2660,1530,70,50,10],[250,440,80,40,20],[2150,340,90,40,10],[1330,365,90,40,-6],[2560,1660,80,46,-10]]){g.save();g.translate(x,y);g.rotate(a*Math.PI/180);g.fillStyle='#c8bb7a88';g.fillRect(-w/2,-h/2,w,h);g.strokeStyle='#6d6a3b99';g.lineWidth=.8;for(let k=-h/2;k<=h/2;k+=5){g.beginPath();g.moveTo(-w/2,k);g.lineTo(w/2,k+R(-1,1));g.stroke();}g.restore();}
 // Dusthawk Hill: hachures run down from the top.
 g.save();g.filter='blur('+16*S+'px)';path(P.hill,true);g.fillStyle='#cfc08a';g.fill();g.restore();
 {const[sx,sy]=P.summit,edge=rough(P.hill,8,26,true),q=g.createRadialGradient(sx-40,sy-40,10,sx,sy,480);q.addColorStop(0,'#f3e8bd');q.addColorStop(.4,'#dccb93cc');q.addColorStop(1,'#b5a56a00');g.save();path(P.hill,true);g.clip();g.fillStyle=q;g.fillRect(1400,350,1100,800);g.restore();
 // Spurs run from the crest to the foot; the south-east side of each lies in shade.
 const count=30;for(let k=0;k<count;k++){const e=edge[Math.floor((k+R(.2,.8))/count*edge.length)],x0=sx+(e[0]-sx)*.06+R(-34,34),y0=sy+(e[1]-sy)*.05+R(-6,6),end=R(.72,.95),len=Math.hypot(e[0]-x0,e[1]-y0),nx=-(e[1]-y0)/len,ny=(e[0]-x0)/len,w1=R(-14,14),w2=R(-9,9),l=[],m=Math.round(len*end/9),begin=k%2?R(.18,.4):0;
  for(let i=0;i<=m;i++){const f=begin+(end-begin)*i/m,o=Math.sin(f*5)*w1+Math.sin(f*13)*w2+R(-2,2);l.push([x0+(e[0]-x0)*f+nx*o,y0+(e[1]-y0)*f+ny*o]);}
  const sd=nx*.6+ny*.8>0?1:-1;
  for(let i=1;i<l.length;i++){const[u,v]=l[i],f=i/l.length,wide=8+34*f;for(let h=0;h<5;h++){const d=wide*R(.4,1),a=R(0,9);g.strokeStyle=pick(['#6a542c66','#7a653a55','#5c482544']);g.lineWidth=R(.6,1.3);g.beginPath();g.moveTo(u+a*ny,v-a*nx);g.lineTo(u+nx*sd*d+ny*d*.55,v+ny*sd*d-nx*d*.55);g.stroke();if(h<2){g.strokeStyle='#fff6d355';g.beginPath();g.moveTo(u,v);g.lineTo(u-nx*sd*d*.7+ny*d*.5,v-ny*sd*d*.7-nx*d*.5);g.stroke();}}}
  g.strokeStyle='#4c3a1fbb';for(let i=1;i<l.length;i++){g.lineWidth=2-1.4*i/l.length;path([l[i-1],l[i]]);g.stroke();}}
 }
 // Water.
 const n=rough(P.north,3,13),s=rough(P.south,5,18),water=[...n,[2990,1010],[2990,1310],...s,[230,1930],[60,1930],[60,1410]];
 for(const [w,col]of[[26,'#8d805522'],[17,'#8d7b5240'],[9,'#7c694577']]){path(water,true);g.strokeStyle=col;g.lineWidth=w;g.stroke();}
 path(water,true);g.fillStyle='#2f7089';g.fill();g.save();path(water,true);g.clip();
 for(const [w,col]of[[190,'#4f9db01f'],[130,'#5cabb92b'],[84,'#6cb9c23b'],[50,'#86cacb4a'],[25,'#aadfd860'],[10,'#e0f4e88a']]){path(water,true);g.strokeStyle=col;g.lineWidth=w;g.stroke();}
 for(let i=0;i<60;i++){const x=R(X0,X0+W),y=R(700,1800),q=g.createRadialGradient(x,y,0,x,y,120);q.addColorStop(0,'#1d566f38');q.addColorStop(1,'#1d566f00');g.fillStyle=q;g.fillRect(x-120,y-120,240,240);}
 for(let i=0;i<1900;i++){const x=R(X0,X0+W),y=R(560,1800);if(!inside(x,y,water)||dist(x,y,n)<12||dist(x,y,s)<14)continue;const l=R(10,34),b=R(2,6);g.strokeStyle=pick(['#174a6077','#174a6055','#cfeeee77']);g.lineWidth=R(.7,1.5);g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+l*.3,y-b,x+l*.6,y+b,x+l,y-b*.4);g.stroke();}
 g.restore();path(n);g.strokeStyle=ink;g.lineWidth=2;g.stroke();path(s);g.stroke();
 // Cliffs where the bank is steep: west of the walls, below the hill and the south bank.
 const cliff=(p,side,from,to)=>{for(let i=1;i<p.length;i++){const[a,b]=p[i-1],[q,t]=p[i];if(a<from||a>to)continue;const l=Math.hypot(q-a,t-b),nx=-(t-b)/l*side,ny=(q-a)/l*side;g.fillStyle='#a58a6066';g.beginPath();g.moveTo(a,b);g.lineTo(q,t);g.lineTo(q+nx*20,t+ny*20);g.lineTo(a+nx*20,b+ny*20);g.fill();for(let k=0;k<l;k+=3){const u=a+(q-a)*k/l,v=b+(t-b)*k/l,d=R(6,24);g.strokeStyle=pick(['#4a3522aa','#6b4f3388','#f1dfb766']);g.lineWidth=R(.7,1.6);g.beginPath();g.moveTo(u,v);g.lineTo(u+nx*d+R(-2,2),v+ny*d);g.stroke();}}};
 cliff(n,-1,160,526);cliff(n,-1,1440,2190);cliff(n,-1,2530,2860);cliff(s,-1,296,2410);
 for(const p of P.scarps)cliff(rough(p,7,22),1,-1e9,1e9);
 // Paved ground inside the walls.
 const outline=[...P.outer,...P.north.slice(6,P.north.findIndex(q=>q[0]===1440)).reverse(),...P.outer2.slice(1,-1).reverse()];
 g.save();path(outline,true);g.clip();path(water,true);g.fillStyle='#e3d5b2';g.fillRect(X0,Y0,W,H);for(let i=0;i<3000;i++){g.fillStyle=pick(['#cbb98d44','#f3e8cb55','#b8a67a33']);const x=R(340,1470),y=R(330,1200);g.beginPath();g.ellipse(x,y,R(3,16),R(2,8),R(0,3),0,7);g.fill();}g.restore();
 for(const b of P.suburbs){g.save();g.filter='blur('+9*S+'px)';path(b.p,true);g.fillStyle='#cfc294aa';g.fill();g.restore();}
 // Roads.
 const roads=()=>{for(const [k,col]of[[1.6,'#7d6a4588'],[0,'#efe3c3']])for(const q of lanes){path(q.p);g.strokeStyle=col;g.lineWidth=q.w+k;g.stroke();}};
 for(const q of P.piers)for(const[w,col]of[[8,ink],[5.4,'#a98256']]){path(q);g.lineCap='butt';g.strokeStyle=col;g.lineWidth=w;g.stroke();g.lineCap='round';}
 for(const q of P.piers)for(let i=1;i<q.length;i++){const[a,b]=q[i-1],[u,v]=q[i],l=Math.hypot(u-a,v-b),nx=-(v-b)/l*2.5,ny=(u-a)/l*2.5;g.strokeStyle='#5a3f2788';g.lineWidth=.5;for(let k=2;k<l;k+=2.6){const x=a+(u-a)*k/l,y=b+(v-b)*k/l;g.beginPath();g.moveTo(x-nx,y-ny);g.lineTo(x+nx,y+ny);g.stroke();}}
 const walls=[P.outer,P.outer2,P.inner,P.citadelWall];
 // Landmarks keep their plots free: x, y, radius.
 const marks=[[550,578,37],[612,662,22],[622,486,9],[1128,494,15],[795,772,13],[820,714,10],[690,552,14],[656,641,10],[572,634,13],[1142,630,13],[578,914,13],[1412,985,18],[540,1160,9]];
 const lanes=[...P.roads,...P.streets.map(p=>({w:4,p}))];
 const free=(x,y,m=5)=>!inside(x,y,water)&&dist(x,y,n)>m&&!inside(x,y,P.plaza)&&!inside(x,y,P.calimshan)&&dist(x,y,[...P.calimshan,P.calimshan[0]])>m+4&&!inside(x,y,P.hill)&&walls.every(w=>dist(x,y,w)>m+4)&&lanes.every(q=>dist(x,y,q.p)>q.w/2+(q.w<7?m*.8:m))&&marks.every(([a,b,d])=>!d||Math.hypot(x-a,y-b)>d+m-3);
 const roofs={rich:['#3f5f86','#4d6c90','#58708a','#9c4f34','#b06a3c','#66707c','#b98a3c'],mix:['#a2583a','#8a4b33','#49617c','#7a5a42','#b26b45','#5d6b78','#93694a'],poor:['#8a6a4c','#76593f','#94704b','#6c5846','#8f5b3e','#6a6f74'],slate:['#54687e','#64788c','#4a5d72']};
 const shade=(h,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(h.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
 // A house: shadow, two slopes of the roof and the ridge.
 const house=(x,y,w,h,a,col)=>{if(h>w){[w,h]=[h,w];a+=Math.PI/2;}g.save();g.translate(x,y);g.fillStyle='#2b1d1455';g.save();g.translate(1.8,2.2);g.rotate(a);g.fillRect(-w/2,-h/2,w,h);g.restore();g.rotate(a);const up=Math.cos(a)>=0;g.fillStyle=shade(col,up?1.14:.78);g.fillRect(-w/2,-h/2,w,h/2);g.fillStyle=shade(col,up?.78:1.14);g.fillRect(-w/2,0,w,h/2);g.strokeStyle='#2a1c13';g.lineWidth=.75;g.strokeRect(-w/2,-h/2,w,h);g.lineWidth=.45;g.beginPath();g.moveTo(-w/2,0);g.lineTo(w/2,0);for(let k=-w/2+2.6;k<w/2;k+=2.6){g.moveTo(k,-h/2);g.lineTo(k,h/2);}g.globalAlpha=.55;g.stroke();g.globalAlpha=1;if(r()<.4){g.fillStyle='#3c2e25';g.fillRect(R(-w/3,w/3),-1.6,1.7,1.7);}g.restore();};
 const tree=(x,y,d)=>{g.fillStyle='#22301c55';g.beginPath();g.arc(x+1.6,y+2,d,0,7);g.fill();g.fillStyle=pick(['#4e8048','#5d8f4d','#3f7146']);g.beginPath();for(let i=0;i<=10;i++){const a=i/10*6.283,q=d*R(.85,1.1);g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();g.fill();g.strokeStyle='#24381f';g.lineWidth=.6;g.stroke();g.fillStyle='#a5c87566';g.beginPath();g.arc(x-d*.3,y-d*.3,d*.45,0,7);g.fill();};
 // Cut a district into blocks, streets between them, and every block into houses.
 const cut=(p,x,y,a,side)=>{const nx=-Math.sin(a)*side,ny=Math.cos(a)*side,o=[],f=q=>(q[0]-x)*nx+(q[1]-y)*ny;for(let i=0;i<p.length;i++){const q=p[i],t=p[(i+1)%p.length],u=f(q),v=f(t);if(u>=0)o.push(q);if(u*v<0){const k=u/(u-v);o.push([q[0]+(t[0]-q[0])*k,q[1]+(t[1]-q[1])*k]);}}return o;};
 const axis=p=>{let l=0,a=0;for(let i=0;i<p.length;i++){const q=p[i],t=p[(i+1)%p.length],d=Math.hypot(t[0]-q[0],t[1]-q[1]);if(d>l){l=d;a=Math.atan2(t[1]-q[1],t[0]-q[0]);}}return a;};
 const span=(p,a)=>{const u=p.map(q=>q[0]*Math.cos(a)+q[1]*Math.sin(a)),v=p.map(q=>-q[0]*Math.sin(a)+q[1]*Math.cos(a));return[Math.min(...u),Math.max(...u),Math.min(...v),Math.max(...v)];};
 // Houses stand along the edges of a block with their backs to a yard; a narrow
 // block is filled with rows. One or two roof colours prevail in each block.
 const plot=(x,y,w,h,a,b,tone,p)=>{if(!inside(x,y,p)||!free(x,y,4.2))return;if(r()<(b.green||.03)*.5)tree(x,y,R(3,5.5));else if(r()>(b.gaps||.035))house(x,y,w*R(.86,.98),h*R(.78,.96),a+R(-.04,.04),r()<.62?tone:pick(roofs[b.roofs]));};
 const block=(p,b)=>{const a=axis(p),[u0,u1,v0,v1]=span(p,a),z=b.size,C=Math.cos(a),Q=Math.sin(a),deep=z*.62,tone=pick(roofs[b.roofs]),narrow=Math.min(u1-u0,v1-v0)<deep*2.9;
  if(!b.gaps){g.save();path(p,true);g.globalAlpha=.75;g.fillStyle=narrow?'#cdbb8f':r()<(b.green?.7:.3)?'#a5b578':'#cbb88b';g.fill();g.restore();}
  if(narrow){const rows=Math.max(1,Math.round((v1-v0)/deep)),h=(v1-v0)/rows;for(let i=0;i<rows;i++){let u=u0;while(u<u1-3){const w=R(z*.6,z*1.25);plot((u+w/2)*C-(v0+h*(i+.5))*Q,(u+w/2)*Q+(v0+h*(i+.5))*C,w,h,a,b,tone,p);u+=w;}}return;}
  const [mx,my]=mid(p);for(let i=0;i<p.length;i++){const q=p[i],t=p[(i+1)%p.length],l=Math.hypot(t[0]-q[0],t[1]-q[1]);if(l<z*.8)continue;const ux=(t[0]-q[0])/l,uy=(t[1]-q[1])/l,s=(mx-q[0])*-uy+(my-q[1])*ux>0?1:-1,e=Math.atan2(uy,ux);let k=deep*.1;while(k<l-deep*.9){const w=Math.min(R(z*.65,z*1.35),l-deep*.8-k);if(w<z*.4)break;const h=deep*R(.85,1.1),o=h/2+.6;plot(q[0]+ux*(k+w/2)-uy*s*o,q[1]+uy*(k+w/2)+ux*s*o,w,h,e,b,tone,p);k+=w;}}
  for(let i=0;i<area(p)/330;i++){const x=mx+R(-1,1)*(u1-u0)*.16,y=my+R(-1,1)*(v1-v0)*.16;if(!inside(x,y,p)||!free(x,y,6))continue;if(r()<.5)tree(x,y,R(2.6,4.6));else if(r()<.6)house(x,y,z*R(.5,.8),z*R(.4,.55),a,pick(roofs[b.roofs]));}};
 const split=(p,b,d=0)=>{const A=area(p);if(p.length<3||A<60)return;if(A<b.size*b.size*(b.gaps?R(6,11):R(8,17))||d>9)return block(p,b);const a=axis(p),[u0,u1,v0,v1]=span(p,a),long=u1-u0>v1-v0,e=(long?a+Math.PI/2:a)+R(-.2,.2),t=R(.4,.6),u=long?u0+(u1-u0)*t:(u0+u1)/2,v=long?(v0+v1)/2:v0+(v1-v0)*t,x=u*Math.cos(a)-v*Math.sin(a),y=u*Math.sin(a)+v*Math.cos(a),w=(d<3?3.4:2.2)*(b.gaps?1.9:1),nx=-Math.sin(e)*w,ny=Math.cos(e)*w;split(cut(p,x+nx,y+ny,e,1),b,d+1);split(cut(p,x-nx,y-ny,e,-1),b,d+1);};
 // Main streets part a district into faces; each face is then cut into blocks.
 const faces=b=>{const[x0,y0,x1,y1]=box(b.p),k=2,w=Math.ceil((x1-x0)*k)+4,h=Math.ceil((y1-y0)*k)+4,m=new Uint8Array(w*h),o=[],near=lanes.filter(q=>{const[a,c,d,e]=box(q.p);return a<x1+9&&d>x0-9&&c<y1+9&&e>y0-9;});
  const at=(i,j)=>[x0+(i-2)/k,y0+(j-2)/k];for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const[x,y]=at(i,j);if(inside(x,y,b.p)&&near.every(q=>dist(x,y,q.p)>q.w/2+.6))m[j*w+i]=1;}
  let id=1;for(let s=0;s<m.length;s++){if(m[s]!==1)continue;id++;let n=0;const st=[s];m[s]=id;while(st.length){const q=st.pop();n++;for(const d of[1,-1,w,-w])if(m[q+d]===1){m[q+d]=id;st.push(q+d);}}
   if(n<160){for(let q=0;q<m.length;q++)if(m[q]===id)m[q]=0;id--;continue;}
   // Walk along the border of the face, keeping it on the right, then drop needless points.
   const D=[[1,0],[0,1],[-1,0],[0,-1]],on=(i,j)=>m[j*w+i]===id;let i=s%w,j=Math.floor(s/w),d=0;const si=i,sj=j,ring=[];do{ring.push([i,j]);const L=[[0,-1],[0,0],[-1,0],[-1,-1]][d],Rr=[[0,0],[-1,0],[-1,-1],[0,-1]][d];if(on(i+L[0],j+L[1]))d=(d+3)%4;else if(!on(i+Rr[0],j+Rr[1]))d=(d+1)%4;i+=D[d][0];j+=D[d][1];}while((i!==si||j!==sj)&&ring.length<20000);
   const slim=p=>{if(p.length<3)return p;let f=0,g0=0;const a=p[0],z=p[p.length-1];for(let q=1;q<p.length-1;q++){const e=dist(p[q][0],p[q][1],[a,z]);if(e>f){f=e;g0=q;}}return f<2.4?[a,z]:[...slim(p.slice(0,g0+1)).slice(0,-1),...slim(p.slice(g0))];},c=ring.length>>1;
   o.push([...slim(ring.slice(0,c+1)).slice(0,-1),...slim([...ring.slice(c),ring[0]]).slice(0,-1)].map(q=>at(...q)));}
  return o;};
 for(const b of P.districts)if(!b.own)for(const f of faces(b))split(f,b);
 // The yards of the blocks reach over the streets: draw these again.
 roads();
 // Suburbs are looser: wide lanes and empty plots.
 for(const b of P.suburbs)split(b.p,{size:b.s*1.25,roofs:'poor',green:.12,gaps:.3});
 // Walls and towers.
 const wall=(p,w,close)=>{for(const[k,col,o]of[[w+5,'#2b1d1433',3],[w+1.6,ink,0],[w,'#8d8a82',0],[w*.45,'#b9b5a9',0]]){g.save();g.translate(o,o);path(p,close);g.strokeStyle=col;g.lineWidth=k;g.stroke();g.restore();}};
 const tower=(x,y,d,col='#a5a196')=>{g.fillStyle='#2b1d1455';g.beginPath();g.arc(x+2,y+2.5,d,0,7);g.fill();g.fillStyle=col;g.beginPath();g.arc(x,y,d,0,7);g.fill();g.strokeStyle=ink;g.lineWidth=1.1;g.stroke();g.lineWidth=.7;g.beginPath();g.arc(x,y,d*.62,0,7);g.stroke();};
 const cone=(x,y,d,col)=>{g.fillStyle='#2b1d1466';g.beginPath();g.arc(x+3,y+4,d,0,7);g.fill();for(let i=0;i<12;i++){g.fillStyle=shade(col,.75+.45*(.5+.5*Math.cos(i/12*6.283-3.9)));g.beginPath();g.moveTo(x,y);g.arc(x,y,d,i/12*6.283,(i+1)/12*6.283);g.fill();}g.strokeStyle=ink;g.lineWidth=.9;g.beginPath();g.arc(x,y,d,0,7);g.stroke();};
 wall(P.inner,5);wall(P.citadelWall,4);wall(P.outer,6);wall(P.outer2,6);
 const along=(p,step,d)=>{for(let i=1;i<p.length;i++){const[a,b]=p[i-1],[q,t]=p[i],l=Math.hypot(q-a,t-b),k=Math.max(1,Math.round(l/step));for(let j=0;j<=k;j++)tower(a+(q-a)*j/k,b+(t-b)*j/k,d);}};
 along(P.outer,75,5.6);along(P.outer2,60,5.6);along(P.inner,90,4.2);
 for(const[x,y,a,z=1]of P.gates){g.save();g.translate(x,y);g.rotate(a*Math.PI/180);g.scale(z,z);g.fillStyle='#2b1d1455';g.fillRect(-10,-6,24,17);g.fillStyle='#b5b0a3';g.fillRect(-12,-8,24,16);g.strokeStyle=ink;g.lineWidth=1.2;g.strokeRect(-12,-8,24,16);g.fillStyle='#3a2a1e';g.fillRect(-3.5,-8,7,16);g.restore();const t=a*Math.PI/180;tower(x-Math.cos(t)*12*z,y-Math.sin(t)*12*z,6.6*z);tower(x+Math.cos(t)*12*z,y+Math.sin(t)*12*z,6.6*z);}
 // Little Calimshan has its own wall and flat roofs.
 g.save();path(P.calimshan,true);g.fillStyle='#e2cd9d';g.fill();g.restore();{const[x0,y0,x1,y1]=box(P.calimshan),put=[];for(let i=0;i<3000;i++){const x=R(x0,x1),y=R(y0,y1);if(!inside(x,y,P.calimshan)||dist(x,y,[...P.calimshan,P.calimshan[0]])<9||Math.hypot(x-1593,y-226)<13||put.some(([u,v])=>Math.hypot(x-u,y-v)<12))continue;put.push([x,y]);const w=R(8,12);g.fillStyle='#2b1d1455';g.fillRect(x-w/2+2,y-w/2+2,w,w);g.fillStyle=pick(['#d8b98a','#caa677','#e2cda3','#bf9568']);g.fillRect(x-w/2,y-w/2,w,w);g.strokeStyle=ink;g.lineWidth=.7;g.strokeRect(x-w/2,y-w/2,w,w);g.strokeRect(x-w/2+2,y-w/2+2,w-4,w-4);}cone(1593,226,8,'#5b9a99');}
 wall(P.calimshan,3.5,true);for(const[x,y]of P.calimshan)tower(x,y,4.4,'#d0b88b');
 // The Wide: a paved square full of stalls.
 path(rough(P.plaza,1.5,12,true),true);g.fillStyle='#eadfc2';g.fill();g.strokeStyle='#8a764f';g.lineWidth=1;g.stroke();g.save();g.clip();g.strokeStyle='#b7a47a66';g.lineWidth=.5;for(let k=600;k<900;k+=9){g.beginPath();g.moveTo(k,380);g.lineTo(k-60,560);g.stroke();g.beginPath();g.moveTo(620,k-220);g.lineTo(830,k-250);g.stroke();}g.restore();
 {const put=[[728,470]];for(let i=0;i<4000&&put.length<130;i++){const x=R(645,812),y=R(404,546);if(!inside(x,y,P.plaza)||dist(x,y,[...P.plaza,P.plaza[0]])<6||put.some(([u,v],k)=>Math.hypot(x-u,y-v)<(k?9.5:20)))continue;put.push([x,y]);g.save();g.translate(x,y);g.rotate(R(-.4,.4));g.fillStyle='#2b1d1444';g.fillRect(-2.4,-1,6.4,5.6);const col=pick(['#b8433a','#3f6f86','#c8963e','#5b7f4b','#8a4d72','#d8c9a4']);g.fillStyle=col;g.fillRect(-3.3,-2.6,6.6,5.2);g.fillStyle='#f2e8cf';g.fillRect(-1.1,-2.6,2.2,5.2);g.strokeStyle=ink;g.lineWidth=.5;g.strokeRect(-3.3,-2.6,6.6,5.2);g.restore();}tower(728,470,8,'#cfc8b4');cone(728,470,3.5,'#c49a4a');}
 // High Hall: a castle of yellow stone.
 const poly=(x,y,p,col,a=0)=>{g.save();g.translate(x,y);g.rotate(a);g.save();g.translate(2.5,3);path(p,true);g.fillStyle='#2b1d1466';g.fill();g.restore();path(p,true);g.fillStyle=col;g.fill();g.strokeStyle=ink;g.lineWidth=1.1;g.stroke();g.restore();};
 poly(550,578,[[-24,-19],[22,-22],[25,18],[-20,21]],'#e4d6a8');wall([[526,559],[572,556],[575,596],[530,599]],4,true);poly(550,577,[[-13,-11],[12,-12],[13,10],[-12,11]],'#d3b465');house(550,577,20,11,.02,'#b08a45');for(const[x,y]of[[526,559],[572,556],[575,596],[530,599]])cone(x,y,6.5,'#c4a052');cone(550,565,5,'#d9b862');
 // High House of Wonders: the great cross of Gond's temple, with the museum near it.
 for(const[w,h,a]of[[44,13,.35],[13,38,.35]]){house(612,662,w,h,a,'#6b7c86');}cone(612,662,8,'#c39345');for(const k of[0,1,2,3])cone(612+Math.cos(.35+k*1.571)*(k%2?16:20),662+Math.sin(.35+k*1.571)*(k%2?16:20),4,'#8a979d');
 poly(656,641,[[-10,-7],[10,-7],[10,7],[-10,7]],'#c9bd9c',.3);cone(656,641,5,'#7d8b94');
 // Ramazith's Tower, the Unrolling Scroll with its pool, Helm and Cloak.
 cone(622,486,8,'#a23f34');cone(622,486,3.6,'#d06a4c');
 poly(690,552,[[-10,-8],[10,-8],[10,8],[-10,8]],'#e7ddc4',-.55);poly(688,553,[[-6,-3],[4,-3],[4,3],[-6,3]],'#7fc0c8',-.55);
 house(566,634,14,10,.1,'#7e4a36');house(579,635,10,12,.1,'#6b4c6c');
 // Sorcerous Sundries: a dome. Elfsong. Mandorcai's black mansion.
 tower(1128,494,10,'#cbbfa5');cone(1128,494,7.5,'#5a5aa0');cone(1128,494,2.6,'#d8b65a');house(1142,630,16,11,.3,'#3f7c74');poly(578,914,[[-9,-7],[9,-7],[9,7],[-9,7]],'#4a4048',-.3);
 // Counting House and the Water Queen's House on their quays.
 poly(817,713,[[-10,-6],[8,-7],[9,6],[-9,7]],'#a9a59a',-.3);poly(795,772,[[-9,-12],[9,-12],[11,10],[-11,10]],'#4f7f8b',-.3);cone(795,772,6,'#73b3b4');
 // Seatower of Balduran on its islet.
 const isle=rough([[757,965],[760,942],[775,937],[797,941],[810,960],[815,985],[809,1011],[795,1016],[778,1008],[763,990]],2.5,8,true);path(isle,true);g.strokeStyle='#c9ece8aa';g.lineWidth=9;g.stroke();g.fillStyle='#a59372';g.fill();g.strokeStyle=ink;g.lineWidth=1.8;g.stroke();const sea=[[768,952],[790,954],[801,973],[799,998],[776,993],[766,973]];path(sea,true);g.fillStyle='#d1c6a7';g.fill();wall(sea,5,true);for(const[x,y]of sea)tower(x,y,6.5);tower(784,974,8);cone(784,974,5,'#6b7078');
 // Watch Citadel, Sewer Keep.
 // The citadel is a long keep along the north-west wall of its own small quarter,
 // with a drill yard, the stable of the Watch and the row of shops and taverns.
 {const a=-.68,C=Math.cos(a),Q=Math.sin(a),at=(u,v)=>[437+u*C-v*Q,562+u*Q+v*C];path([[461,536],[475,524],[474,560],[462,602],[448,626],[422,611],[409,576]],true);g.fillStyle='#dcb878';g.fill();path([[471,594],[456,589],[443,571]]);g.strokeStyle='#efe3c3';g.lineWidth=4;g.stroke();
 poly(437,562,[[-15,-7],[15,-7],[15,7],[-15,7]],'#a5a196',a);house(437,562,22,8,a,'#5d6b78');for(const[u,v]of[[-15,-7],[15,-7],[15,7],[-15,7]])tower(...at(u,v),3.4);
 for(const[x,y,w,h,b,col]of[[473,535,10,6,1.6,'#54687e'],[472,547,10,6,1.6,'#7a5a42'],[470,559,10,6,1.45,'#64788c'],[466,571,10,6,1.3,'#54687e'],[447,614,9,6,.47,'#7a5a42'],[416,588,16,6.5,1.25,'#8a4b33'],[424,604,10,6,.47,'#64788c'],[435,609,10,6,.47,'#54687e']])house(x,y,w,h,b,col);}
 wall([[533,1186],[552,1172]],4);tower(533,1186,8);tower(552,1172,6);
 // Insight Park.
 for(let i=0;i<42;i++){const x=R(1396,1438),y=R(966,1004);if(inside(x,y,outline)&&dist(x,y,P.outer)>8&&dist(x,y,n)>5)tree(x,y,R(4,7));}
 // Cliffside Cemetery and the great head that looks out to sea.
 for(let i=0;i<260;i++){const x=R(1462,1592),y=R(948,1062);if(inside(x,y,water)||dist(x,y,n)<14||P.roads.some(q=>dist(x,y,q.p)<6)||P.suburbs.some(b=>inside(x,y,b.p))||[[1480,975],[1560,985],[1535,1015],[1500,1020],[1575,960]].some(([u,v])=>Math.hypot(x-u,y-v)<9))continue;g.fillStyle='#2b1d1455';g.fillRect(x+1,y+1,3,4);g.fillStyle=pick(['#d6d2c4','#b6b2a5','#c5bfae']);g.fillRect(x,y,3,4);g.strokeStyle='#4b433a';g.lineWidth=.4;g.strokeRect(x,y,3,4);}
 for(const[x,y]of[[1480,975],[1560,985],[1535,1015],[1500,1020],[1575,960]])house(x,y,10,8,R(-.4,.4),'#8c8b85');
 tower(1552,1070,8,'#c8c0ac');cone(1552,1070,4.5,'#9f998a');
 // Wyrm's Crossing: two spans crowded with houses, the fortress in the middle.
 {const[[a,b],[q,t]]=P.bridge,l=Math.hypot(q-a,t-b),ux=(q-a)/l,uy=(t-b)/l,an=Math.atan2(uy,ux);for(let k=20;k<l;k+=26){g.fillStyle='#8f897c';g.strokeStyle=ink;g.lineWidth=.9;g.beginPath();g.ellipse(a+ux*k,b+uy*k,6,16,an,0,7);g.fill();g.stroke();}for(const[w,col]of[[15,ink],[12.5,'#c2a87c']]){path(P.bridge);g.lineCap='butt';g.strokeStyle=col;g.lineWidth=w;g.stroke();}g.lineCap='round';for(let k=8;k<l-6;k+=9.5)for(const o of[-7,7])if(r()<.86)house(a+ux*k-uy*o,b+uy*k+ux*o,R(7,9.5),R(6,8.5),an+R(-.06,.06),pick(roofs.poor));
 const[x,y]=P.rock,is=rough([[x-30,y-14],[x-12,y-30],[x+18,y-28],[x+32,y-6],[x+26,y+22],[x-2,y+32],[x-26,y+18]],3,9,true);path(is,true);g.strokeStyle='#c9ece8aa';g.lineWidth=9;g.stroke();g.fillStyle='#8d8068';g.fill();g.strokeStyle=ink;g.lineWidth=1.8;g.stroke();const f=[[x-14,y-19],[x+13,y-22],[x+20,y+12],[x-7,y+20]];path(f,true);g.fillStyle='#b5b0a3';g.fill();wall(f,5,true);for(const[u,v]of f)tower(u,v,7);house(x+3,y-2,19,13,an,'#5f656e');}
 // Stables with their paddocks, slaughterhouse, church.
 for(const[x,y,d]of[[241,313,17],[276,352,14],[1440,547,15]]){g.fillStyle='#c4b27a';g.beginPath();g.ellipse(x,y,d,d*.75,0,0,7);g.fill();g.strokeStyle='#5a4228';g.lineWidth=1.3;g.setLineDash([3,1.6]);g.stroke();g.setLineDash([]);}
 house(2316,580,24,13,.35,'#7a4336');house(2458,948,17,11,.9,'#6b7078');
 for(const[x,y,d]of P.trees)tree(x,y,d);
 // Woods in the open country.
 for(let k=0;k<62;k++){const x=R(180,2840),y=R(100,1780);for(let i=0;i<R(2,9);i++){const u=x+R(-26,26),v=y+R(-18,18);if(inside(u,v,water)||dist(u,v,n)<26||dist(u,v,s)<30||inside(u,v,outline)||inside(u,v,P.hill)||P.suburbs.some(b=>inside(u,v,b.p))||P.roads.some(q=>dist(u,v,q.p)<14)||walls.some(w=>dist(u,v,w)<18)||inside(u,v,P.calimshan))continue;tree(u,v,R(4,8.5));}}
 // Ships.
 const ship=(x,y,a,k)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);g.fillStyle='#cfeeee55';g.beginPath();g.ellipse(-3,0,18,7,0,0,7);g.fill();g.fillStyle=pick(['#7b5333','#8a6240','#65452c']);g.strokeStyle=ink;g.lineWidth=.9;g.beginPath();g.moveTo(14,0);g.quadraticCurveTo(5,-6.5,-11,-4.6);g.lineTo(-11,4.6);g.quadraticCurveTo(5,6.5,14,0);g.fill();g.stroke();g.lineWidth=.6;g.beginPath();g.moveTo(-10,0);g.lineTo(12,0);g.stroke();g.fillStyle='#f0e6cd';for(const m of[-5,4]){g.beginPath();g.moveTo(m,-8);g.quadraticCurveTo(m+5,0,m,8);g.quadraticCurveTo(m+1.6,0,m,-8);g.fill();g.stroke();}g.restore();};
 for(const[x,y,a]of P.ships)ship(x,y,a*Math.PI/180,1);
 // Ships moored on both sides of the piers, bows to the planks.
 {const put=P.ships.map(q=>[q[0],q[1]]);for(const q of P.piers)for(let i=1;i<q.length;i++){const[a,b]=q[i-1],[u,v]=q[i],l=Math.hypot(u-a,v-b),ux=(u-a)/l,uy=(v-b)/l;for(const o of[-1,1])for(let k=9;k<l-3;k+=R(9,15)){const d=13,x=a+ux*k-uy*o*d,y=b+uy*k+ux*o*d;if(!inside(x,y,water)||dist(x,y,n)<12||P.piers.some(w=>dist(x,y,w)<9)||put.some(([c,e])=>Math.hypot(c-x,e-y)<11.5)||r()<.2||Math.hypot(x-785,y-976)<46)continue;put.push([x,y]);ship(x,y,Math.atan2(-ux*o,uy*o)+R(-.08,.08),R(.55,.75));}}}
 // Compass without letters: the lily shows north.
 g.save();g.translate(2660,300);g.strokeStyle='#4a3522';g.lineWidth=1.6;for(const d of[30,25]){g.beginPath();g.arc(0,0,d,0,7);g.stroke();}g.rotate(-.3);for(let i=0;i<8;i++){g.save();g.rotate(i*Math.PI/4);const l=i%2?28:i?44:62;for(const k of[-1,1]){g.beginPath();g.moveTo(0,0);g.lineTo(k*(i%2?4:7),-(i%2?9:12));g.lineTo(0,-l);g.closePath();g.fillStyle=k<0?'#f1e4c1':'#4a3522';g.fill();g.lineWidth=.8;g.stroke();}g.restore();}g.fillStyle='#a3402f';g.beginPath();g.moveTo(0,-86);g.quadraticCurveTo(9,-72,0,-60);g.quadraticCurveTo(-9,-72,0,-86);g.fill();g.stroke();g.restore();
 // Aged edge and a plain double frame.
 const v=g.createRadialGradient(X0+W/2,Y0+H/2,H*.55,X0+W/2,Y0+H/2,W*.6);v.addColorStop(0,'#5a3d1a00');v.addColorStop(1,'#3f290fa0');g.fillStyle=v;g.fillRect(X0,Y0,W,H);
 g.strokeStyle='#2e2015';for(const[o,w]of[[16,3],[23,1]]){g.lineWidth=w;g.strokeRect(X0+o,Y0+o,W-2*o,H-2*o);}for(const[x,y,a,b]of[[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]]){g.save();g.translate(X0+x,Y0+y);g.scale(a,b);g.lineWidth=2;for(const d of[14,24]){g.beginPath();g.arc(23,23,d*1.4,0,Math.PI/2);g.stroke();}g.beginPath();g.moveTo(23,23);g.quadraticCurveTo(60,30,72,60);g.moveTo(23,23);g.quadraticCurveTo(30,60,60,72);g.stroke();g.beginPath();g.arc(56,56,4,0,7);g.fillStyle='#2e2015';g.fill();g.restore();}
 return c.toDataURL(type,.86);
};
