'use strict';

let mapPick = null, meadowMapOpen = false, meadowMapAt = -Infinity, meadowMapBase = null;
function roomBuild() { return cleanBuild(Object.fromEntries(Object.entries(readStore('slimeMeadowRoomBuild', WORLD.starterBuild)||{}).filter(([key])=>!Object.hasOwn(WORLD.spells,key)))); }
function toggleMeadowMap() { meadowMapOpen = !meadowMapOpen; }
// Map scale, shared by drawing and tapping.
const MAP_FIT = .47 / 1.36; // The capes reach further out than the old edge.
const mapPlace = canvas => ({ x: x => canvas.width/2+x/WORLD.x*(canvas.width*MAP_FIT), z: z => canvas.height/2+z/WORLD.z*(canvas.height*MAP_FIT), back: { x: x => (x-canvas.width/2)/(canvas.width*MAP_FIT)*WORLD.x, z: z => (z-canvas.height/2)/(canvas.height*MAP_FIT)*WORLD.z } });
function guideTo(x,z,name,color) { SlimoGuide.set({x,z,name,color,near:name===WORLD.town.name?6:WORLD.inTown(x,z)?2.5:10}); meadowMapOpen=false; toast('Follow the arrows to '+name+'.'); }
function prepareMeadowMapControls() {
  $('fieldMap').onclick=toggleMeadowMap;
  $('mapClose').onclick=()=>{meadowMapOpen=false;(document.body.classList.contains('in-land')?$('landMap'):$('fieldMap')).focus({preventScroll:true});};
  // Pick a place on the map, then travel there at once or follow the arrow. Travel works for places you have visited.
  $('mapRing').onclick=()=>{const q=globalThis.SlimoCityMap?.open&&SlimoCityMap.M.pick;if(q)return guideTo(q.go.x,q.go.z,q.name);const p=mapTarget();guideTo(p.x,p.z||(p.id?0:WORLD.spawn.z),p.name);};
  $('mapGo').onclick=()=>{const p=mapTarget(),L=globalThis.SlimoLand;if(!L?.canTravel(p.id||'town'))return;meadowMapOpen=false;mapPick=null;L.travel(p.id||'town');};
  $('ringCompass').onclick=()=>{SlimoGuide.set(null);};
  $('meadowMapCanvas').onclick=event=>{
    const canvas=$('meadowMapCanvas'),box=canvas.getBoundingClientRect(),to=mapPlace(canvas),x=(event.clientX-box.left)/box.width*canvas.width,z=(event.clientY-box.top)/box.height*canvas.height;
    if(globalThis.SlimoCityMap?.open)return SlimoCityMap.tap(canvas,x,z);if(globalThis.SlimoSeaUI?.chart)return SlimoSeaUI.tapChart(canvas,x,z);
    const spots=[WORLD.town,...WORLD.zones,...(globalThis.SlimoLand?.canTravel('castle')?[castleSpot]:[])],best=spots.reduce((a,b)=>Math.hypot(to.x(b.x)-x,to.z(b.z)-z)<Math.hypot(to.x(a.x)-x,to.z(a.z)-z)?b:a);
    mapPick=best;meadowMapAt=-Infinity;playSound('ui');
  };
}
// What only the boss of the chosen land drops, with pictures. Drawn again only when you choose another land.
const castleSpot={id:'castle',name:globalThis.SlimoWorld.castle.name,...globalThis.SlimoWorld.castle.at(350),r:26};
let dropsFor=null;
function showBossDrops(id){
  if(dropsFor===id)return;dropsFor=id;const box=$('bossDrops'),R=globalThis.SlimoRealm,G=globalThis.SlimoGear,kind=id&&R?.roster[id]?.at(-1),list=G?.bossItems[kind];box.hidden=!list;if(!list)return;box.replaceChildren();
  const name=document.createElement('b'),row=document.createElement('div'),say=document.createElement('small');name.textContent='Only from the '+R.kinds[kind].name;
  for(const b of list){const f=document.createElement('figure'),i=document.createElement('img'),t=document.createElement('figcaption');i.alt=G.bases[b].name;i.src=SlimoArmory.photo({b,r:4,l:1,u:0,a:[]});t.textContent=Math.round(G.SPECIAL[G.bases[b].slot]*100)+'%';f.append(i,t);f.title=G.bases[b].name;row.append(f);}
  say.textContent='Within '+G.SURE+' wins you always get one.';box.append(name,row,say);
}
globalThis.SlimoMainMap=canvas=>paintMap({width:canvas.width,height:Math.round(canvas.width*WORLD.z/WORLD.x)});
const mapTarget=()=>{if(globalThis.SlimoCityMap?.open)return WORLD.town;if(globalThis.SlimoSeaUI?.chart)return SlimoSeaUI.chartTarget();if(mapPick)return mapPick;const p=state.p[0];if(!WORLD.inTown(p.x,p.z))return WORLD.town;if(globalThis.SlimoLand?.canTravel('castle')&&!globalThis.SlimoSave.get().world.story?.end)return castleSpot;return WORLD.zones.filter(z=>z.level<=(globalThis.SlimoSave?.get().world.level||1)).pop();};
// Ground, zones, roads, water and buildings never change, so they are painted once.
function paintMap(canvas) {
  const base=document.createElement('canvas');base.width=canvas.width;base.height=canvas.height;const c=base.getContext('2d'),to=mapPlace(canvas),w=canvas.width,h=canvas.height,k=w*MAP_FIT/WORLD.x,U=w/512,TOWN=WORLD.town.half;
  let seed=91;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const INK={meadow:[112,168,84],hollow:[98,122,70],lake:[226,238,246],ruins:[206,128,88],crystals:[158,128,200],obsidian:[104,88,94]},DARK={meadow:'#4c7f3f',hollow:'#5d6b36',lake:'#8fb0c8',ruins:'#9a4f30',crystals:'#6b4aa0',obsidian:'#5a3430'};
  // Land: soft borders that wander a little, as if painted.
  { const n=160,small=document.createElement('canvas');small.width=n;small.height=Math.round(n*h/w);const g=small.getContext('2d'),img=g.createImageData(small.width,small.height);
    for(let j=0;j<small.height;j++)for(let i=0;i<n;i++){const x=to.back.x((i+.5)/n*w),z=to.back.z((j+.5)/small.height*h),wob=(Math.sin(x*.07+Math.sin(z*.05)*2)+Math.sin(z*.083+Math.sin(x*.047)*2))*6,d=WORLD.zones.map(q=>Math.hypot(q.x-x-wob,q.z-z+wob)),least=Math.min(...d),rgb=[0,0,0];let sum=0;WORLD.zones.forEach((q,e)=>{const f=Math.exp((least-d[e])/4);sum+=f;for(let v=0;v<3;v++)rgb[v]+=INK[q.id][v]*f;});const s0=WORLD.sea.coast(x,z),rk=WORLD.sea.rocky(x,z),beach=Math.max(0,Math.min(1,(44-s0)/9))*(1-rk),bare=rk*Math.max(0,Math.min(1,(70-s0)/30))*.6;for(let v=0;v<3;v++){const m=rgb[v]/sum;rgb[v]=sum*(m+([240,224,178][v]-m)*beach);rgb[v]+=sum*([128,124,112][v]-rgb[v]/sum)*bare;}const tone=.95+Math.sin(x*.2+z*.13)*.025+(rnd()-.5)*.05*1,o=(j*n+i)*4;for(let v=0;v<3;v++)img.data[o+v]=rgb[v]/sum*tone;img.data[o+3]=255;}
    g.putImageData(img,0,0);c.imageSmoothingQuality='high';c.drawImage(small,0,0,w,h); }
  // Light from the upper left on the hills, and a thin line at every five metres of height.
  if(globalThis.SlimoHills){const n=340,small=document.createElement('canvas');small.width=n;small.height=Math.round(n*h/w);const g=small.getContext('2d'),img=g.createImageData(n,small.height),step=WORLD.x/(MAP_FIT*n);
    for(let j=0;j<small.height;j++)for(let i=0;i<n;i++){const x=to.back.x((i+.5)/n*w),z=to.back.z((j+.5)/small.height*h),[gx,gz]=SlimoHills.slope(x,z),lit=Math.max(-1,Math.min(1,(gx+gz)*1.25)),o=(j*n+i)*4,a=SlimoHills.at(x,z)/5,line=a>.2&&Math.floor(a)!==Math.floor(SlimoHills.at(x+step,z+step)/5);
      const up=lit>0;img.data[o]=up?255:40;img.data[o+1]=up?250:28;img.data[o+2]=up?215:60;img.data[o+3]=line?95:Math.abs(lit)*(up?120:135);if(line)img.data[o]=img.data[o+1]=img.data[o+2]=45;}
    g.putImageData(img,0,0);c.drawImage(small,0,0,w,h); }
  // The land ends in a beach, and round it lies the sea. The castle has its own cape.
  { const n=Math.min(700,w),m=Math.round(n*h/w),sea=document.createElement('canvas');sea.width=n;sea.height=m;const g=sea.getContext('2d'),img=g.createImageData(n,m),mix=(a,b,t)=>a+(b-a)*t;
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const x=to.back.x((i+.5)/n*w),z=to.back.z((j+.5)/m*h),s=WORLD.sea.coast(x,z),o=(j*n+i)*4,t=Math.min(1,Math.max(0,-s/70)),q=Math.floor(t*5)/5*.7+t*.3;const wet=s<-1?0:s<2.5?1:-1;if(wet<0)continue;img.data[o]=wet?255:mix(126,40,q);img.data[o+1]=wet?250:mix(212,122,q);img.data[o+2]=wet?236:mix(206,150,q);img.data[o+3]=255;}
    g.putImageData(img,0,0);c.imageSmoothingQuality='high';c.drawImage(sea,0,0,w,h); }
  const X=o=>to.x(o.x),Z=o=>to.z(o.z),path=(pts,width,color)=>{c.strokeStyle=color;c.lineWidth=width*U;c.lineCap=c.lineJoin='round';c.beginPath();for(const p of pts)c.lineTo(X(p),Z(p));c.stroke();},spot=(x,y,r,fill,ry=r)=>{c.fillStyle=fill;c.beginPath();c.ellipse(x,y,r*U,ry*U,0,0,TAU);c.fill();},poly=(x,y,pts,fill)=>{c.fillStyle=fill;c.beginPath();pts.forEach(([a,b])=>c.lineTo(x+a*U,y+b*U));c.closePath();c.fill();};
  path(WORLD.stream,6.5,'#2f7f9f');path(WORLD.stream,4.2,'#62c4dc');for(const rim of [1,0])for(const p of WORLD.ponds){const q=Math.max(2.2,p.r*k/U),bog=p.zone==='hollow';spot(X(p),Z(p),q+rim,rim?(bog?'#3f5a34':'#2f7f9f'):bog?'#5f8a4a':'#62c4dc');}
  // What makes each land its own: ice, rivers of lava, glowing cracks, and boardwalks over the swamp.
  for(const q of WORLD.ice)spot(X(q),Z(q),q.r*k/U,'#8fd0ea');for(const q of WORLD.ice)spot(X(q)-2*U,Z(q)-2*U,q.r*k/U*.72,'#bfe8f6');
  path(WORLD.lava,5.4,'#5a1c10');path(WORLD.lava,3.4,'#ff7a1e');path(WORLD.lava,1.4,'#ffd45c');for(const q of WORLD.banks){c.strokeStyle='#ff7a1e';c.lineWidth=3*U;c.beginPath();c.arc(X(q),Z(q),q.r*k,0,TAU);c.stroke();}
  for(const f of WORLD.fissures)path(f.points.map(([x,z])=>({x,z})),1.8,'#d9a0ff');
  for(const road of [...WORLD.roads,...WORLD.spurs])path(road.points,5.4,'#7a5a3a66');for(const road of [...WORLD.roads,...WORLD.spurs])path(road.points,3.2,'#f0dcae');for(const b of WORLD.boards)spot(X(b),Z(b),1.6,'#c89a5c');
  // Scenery: little drawings where the real things stand, and more of them past the edge of the world.
  { const free=(x,z)=>Math.max(Math.abs(x),Math.abs(z))>TOWN+5&&WORLD.zones.every(q=>Math.hypot(x-q.base.x,z-q.base.z)>24&&Math.hypot(x-q.arena.x,z-q.arena.z)>22&&q.areas.every(a=>Math.hypot(x-a.x,z-a.z)>7)),list=[];
    WORLD.trees.forEach((t,i)=>{if(!t.city&&i%3===0&&free(t.x,t.z))list.push([{snowpine:'pine',pine:t.land==='lake'?'pine':'fir',willow:'willow',mangrove:'willow',bogoak:'willow',blossom:'blossom',maple:'maple',scrub:'scrub',violet:'violet',charred:'charred'}[t.look]||'tree',t.x,t.z,.8+rnd()*.3]);});
    for(const o of WORLD.structures)if(['mountain','mesa','bigcrystal','crystal','basalt','watchtower','obelisk','islet'].includes(o.kind)&&free(o.x,o.z)&&(o.kind!=='basalt'||o.x*7%3<1))list.push([o.kind==='mesa'&&o.zone==='obsidian'?'basalt':o.kind==='islet'?'bigcrystal':o.kind==='mesa'&&o.zone==='crystals'?'crystal':o.kind,o.x,o.z,o.kind==='mountain'?1.5:o.kind==='mesa'?1.15:1]);
    for(const [kind,wx,wz,s] of list.sort((a,b)=>a[2]-b[2])){const x=to.x(wx),y=to.z(wz),m=p=>p.map(([a,b])=>[a*s,b*s]);spot(x+1*U,y+1*U,4.5*s,'#1d2a1a33',1.8*s);
      if(['tree','blossom','maple','scrub','violet','charred'].includes(kind)){const [dark,light]={tree:['#3f7a38','#62a24c'],blossom:['#d57fae','#ffc2da'],maple:['#c04a24','#f08a3c'],scrub:['#a8742c','#e0aa4a'],violet:['#7a3fd0','#b98cff'],charred:['#3a2a2c','#ff7a3c']}[kind];poly(x,y,m([[-.8,0],[.8,0],[.6,-4],[-.6,-4]]),'#6a4a30');spot(x,y-6.5*s*U,4.1*s,dark);spot(x-1*s*U,y-7.6*s*U,2.7*s,light);}
      else if(kind==='fir'){poly(x,y,m([[-3.2,-1],[3.2,-1],[0,-7]]),'#2f6a44');poly(x,y,m([[-2.4,-4.5],[2.4,-4.5],[0,-10]]),'#4a8a56');}
      else if(kind==='basalt'){for(const [a,h,t] of [[-4,6,'#5a505c'],[-1,9,'#6c6270'],[2,5,'#4c444e']])poly(x,y,m([[a,0],[a+3,0],[a+3,-h],[a+1.5,-h-1],[a,-h]]),t);}
      else if(kind==='watchtower'){poly(x,y,m([[-2,0],[2,0],[1.4,-8],[-1.4,-8]]),'#6a5040');poly(x,y,m([[-3,-8],[3,-8],[0,-12]]),'#d0443a');}
      else if(kind==='obelisk'){poly(x,y,m([[-1.2,0],[1.2,0],[.9,-8],[0,-10],[-.9,-8]]),'#5a4a80');}
      else if(kind==='willow'){poly(x,y,m([[-.8,0],[.8,0],[.6,-4],[-.6,-4]]),'#5a4630');spot(x,y-5.6*s*U,4.4*s,'#4f6630',3.2*s);spot(x-.8*s*U,y-6.6*s*U,3*s,'#7a9044',1.9*s);}
      else if(kind==='pine'){poly(x,y,m([[-3.4,-1],[3.4,-1],[0,-7]]),'#3f7288');poly(x,y,m([[-2.6,-4.5],[2.6,-4.5],[0,-10]]),'#5c93a8');poly(x,y,m([[-1.4,-7.2],[1.4,-7.2],[0,-10.4]]),'#f4fbff');}
      else if(kind==='mountain'){poly(x,y,m([[-9,1],[9,1],[1,-14]]),'#8199b2');poly(x,y,m([[-9,1],[0,1],[1,-14]]),'#a9bed2');poly(x,y,m([[-3.3,-5.6],[-1,-6.800],[1,-5],[3,-7],[4.6,-6.400],[1,-14]]),'#ffffff');}
      else if(kind==='mesa'){poly(x,y,m([[-6,1],[6,1],[4.2,-8],[-4.2,-8]]),'#a4583a');poly(x,y,m([[-6,1],[-1,1],[-1,-8],[-4.2,-8]]),'#c87a50');poly(x,y,m([[-5,-3.4],[5,-3.4],[4.800,-4.6],[-4.800,-4.6]]),'#8a4630');spot(x,y-8*s*U,4.2*s,'#e0a070',1.2*s);}
      else{const c2=kind==='bigcrystal'?'#45ccff':'#a866ff';poly(x,y,m([[-2,0],[2,0],[2.6,-5],[0,-9],[-2.6,-5]]),c2);poly(x,y,m([[-2,0],[0,0],[0,-9],[-2.6,-5]]),'#ffffff55');poly(x,y,m([[2,0],[4.600,0],[4.800,-3],[3.6,-5.5],[2.4,-3]]),c2);}} }
  // Trade: small houses with a coin on them, and the pier.
  // Where the three great ones of the sea sleep: a whirl in the water with an arm, a crest or a lantern in it.
  if(globalThis.SlimoSeafoes)for(const [i,q] of SlimoSeafoes.lairs.entries()){const x=to.x(q.x),y=to.z(q.z);c.save();c.lineCap='round';c.lineWidth=2.2*U;c.strokeStyle='#eaf6fb99';for(let k=0;k<3;k++){c.beginPath();c.ellipse(x,y+2*U,(17-k*5)*U,(9-k*2.6)*U,0,k*1.9,k*1.9+4.4);c.stroke();}c.lineWidth=5*U;c.strokeStyle=['#8a2f5c','#3aa89c','#4fd89a'][i];c.beginPath();if(i===0){c.moveTo(x-3*U,y+2*U);c.quadraticCurveTo(x-9*U,y-16*U,x+3*U,y-19*U);c.quadraticCurveTo(x+11*U,y-19*U,x+8*U,y-11*U);}else if(i===1){c.moveTo(x-13*U,y+1*U);c.quadraticCurveTo(x-8*U,y-15*U,x-3*U,y+1*U);c.moveTo(x+2*U,y+1*U);c.quadraticCurveTo(x+4*U,y-22*U,x+14*U,y-15*U);}else{c.moveTo(x-10*U,y-2*U);c.lineTo(x+10*U,y-2*U);c.moveTo(x,y-3*U);c.lineTo(x,y-19*U);}c.stroke();if(i===2){c.fillStyle='#b8ffdc';c.beginPath();c.moveTo(x+1*U,y-19*U);c.lineTo(x+11*U,y-7*U);c.lineTo(x+1*U,y-7*U);c.fill();}c.restore();}
  if(WORLD.trade)for(const [o,roof,q] of [[WORLD.trade.house,'#4f7cc0',1.35],[WORLD.trade.harbour,'#e8d4a8',1.1],[WORLD.trade.yard,'#4a9ac8',1.5],...WORLD.trade.depots.map(d=>[d,'#d8743c',.85])]){const x=to.x(o.x),y=to.z(o.z),m=p=>p.map(([a,b])=>[a*q,b*q]);if(o===WORLD.trade.harbour){const a=o.world(0,26);c.strokeStyle='#8a5f3a';c.lineWidth=4*U;c.beginPath();c.moveTo(x,y);c.lineTo(to.x(a.x),to.z(a.z));c.stroke();}poly(x,y,m([[-4,1],[4,1],[4,-4],[-4,-4]]),'#f0e2c4');poly(x,y,m([[-5.2,-3.6],[5.2,-3.6],[3.4,-8],[-3.4,-8]]),roof);poly(x,y,m([[-1.2,1],[1.2,1],[1.2,-2.6],[-1.2,-2.6]]),'#5a3c26');spot(x+4.6*q*U,y-7.4*q*U,2.5*q,'#8a5a10');spot(x+4.6*q*U,y-7.4*q*U,1.9*q,'#ffd45c');}
  // The town: wall, towers, blocks and roofs.
  const rect=(o,ww,dd,fill,edge,wide=1.5)=>{c.fillStyle=fill;c.fillRect(X(o)-ww*k/2,Z(o)-dd*k/2,ww*k,dd*k);if(edge){c.strokeStyle=edge;c.lineWidth=wide*U;c.strokeRect(X(o)-ww*k/2,Z(o)-dd*k/2,ww*k,dd*k);}};
  c.save();c.shadowColor='#0007';c.shadowBlur=8*U;rect({x:0,z:0},TOWN*2,TOWN*2,'#eedbb0');c.restore();for(const q of WORLD.blocks)rect(q,q.x1-q.x0,q.z1-q.z0,'#9cc474');
  for(const b of WORLD.houses){rect(b,b.w,b.d,'#c8513a');c.fillStyle='#e07a5a';c.fillRect(X(b)-b.w*k/2,Z(b)-b.d*k/2,b.w*k,b.d*k/2);}for(const b of WORLD.buildings){rect(b,b.w,b.d,'#3f6fb0');c.fillStyle='#6a9ad8';c.fillRect(X(b)-b.w*k/2,Z(b)-b.d*k/2,b.w*k,b.d*k/2);}
  spot(X(WORLD.ring),Z(WORLD.ring),5.2,'#b9852e');spot(X(WORLD.ring),Z(WORLD.ring),3.8,'#ffd76a');rect({x:0,z:0},TOWN*2,TOWN*2,'#0000','#7d7666',4.4);rect({x:0,z:0},TOWN*2,TOWN*2,'#0000','#d9d2be',2.6);
  for(const a of [-1,0,1])for(const e of [-1,0,1])if(a||e){if(a&&e){rect({x:a*TOWN,z:e*TOWN},14,14,'#d9d2be','#7d7666');}else rect({x:a*TOWN,z:e*TOWN},a?9:11,a?11:9,'#f0dcae','#7d7666');}
  // Enemy bases are small forts with a flag, bosses a skull.
  for(const q of WORLD.zones){const U=w/512*1.3,x=X(q.base),y=Z(q.base),d=DARK[q.id],spot=(x,y,r,fill,ry=r)=>{c.fillStyle=fill;c.beginPath();c.ellipse(x,y,r*U,ry*U,0,0,TAU);c.fill();},poly=(x,y,pts,fill)=>{c.fillStyle=fill;c.beginPath();pts.forEach(([a,b])=>c.lineTo(x+a*U,y+b*U));c.closePath();c.fill();};spot(x,y+7*U,12,'#0004',4);poly(x,y,[[-10,7],[10,7],[10,-3],[7,-3],[7,-6],[4,-6],[4,-3],[-4,-3],[-4,-6],[-7,-6],[-7,-3],[-10,-3]],'#3a322c');poly(x,y,[[-8.500,5.5],[8.500,5.5],[8.500,-1.500],[-8.500,-1.500]],'#e6dcc2');poly(x,y,[[-2.200,5.500],[2.200,5.500],[2.200,1.500],[0,0],[-2.200,1.500]],'#3a322c');poly(x,y,[[-.6,-3],[.6,-3],[.6,-14],[-.6,-14]],'#3a322c');poly(x,y,[[.6,-14],[8,-11.500],[.6,-9]],d);
    const ax=X(q.arena),ay=Z(q.arena);spot(ax,ay,9.600,'#3a1512');spot(ax,ay,8,'#d8412f');spot(ax,ay-1.2*U,4.6,'#fff6e6',4.200);poly(ax,ay,[[-2.6,1.6],[2.6,1.6],[2.2,5],[-2.2,5]],'#fff6e6');for(const e of [-1,1])spot(ax+e*1.8*U,ay-.8*U,1.3,'#3a1512');}
  // Frame, then the names on dark ribbons so they read on any colour.
  const edge=c.createRadialGradient(w/2,h/2,w*.36,w/2,h/2,w*.72);edge.addColorStop(0,'#3a240000');edge.addColorStop(1,'#3a2400a0');c.fillStyle=edge;c.fillRect(0,0,w,h);
  c.textAlign='center';c.textBaseline='middle';const plates=[],plate=(title,sub,x,y,color)=>{c.font=`800 ${14*U}px "Slimo Sans", Roboto, sans-serif`;const a=c.measureText(title).width;c.font=`700 ${11.5*U}px "Slimo Sans", Roboto, sans-serif`;const b=sub?c.measureText(sub).width:0,half=Math.max(a,b)/2+9*U,tall=(sub?32:21)*U;x=clamp(x,half+6*U,w-half-6*U);y=clamp(y,tall/2+6*U,h-tall/2-6*U);c.fillStyle='#14221ce6';c.beginPath();const q=8*U,L=x-half,T=y-tall/2;plates.push([L,L+half*2,T,T+tall]);c.moveTo(L+q,T);c.arcTo(L+half*2,T,L+half*2,T+tall,q);c.arcTo(L+half*2,T+tall,L,T+tall,q);c.arcTo(L,T+tall,L,T,q);c.arcTo(L,T,L+half*2,T,q);c.fill();c.font=`800 ${14*U}px "Slimo Sans", Roboto, sans-serif`;c.fillStyle='#fff6dc';c.fillText(title,x,sub?y-6.2*U:y+.5*U);if(sub){c.font=`700 ${11.5*U}px "Slimo Sans", Roboto, sans-serif`;c.fillStyle=color;c.fillText(sub,x,y+7.2*U);}};
  for(const z of WORLD.zones){const up=Math.abs(z.x)<40,mx=(X(z.base)+X(z.arena))/2,my=(Z(z.base)+Z(z.arena))/2;plate(z.name,'Level '+z.level+'+',mx,up?my+(z.z<0?-40:36)*U:my,{meadow:'#b6f08a',hollow:'#d6e08a',lake:'#bfe6ff',ruins:'#ffb48a',crystals:'#dcbcff',obsidian:'#ffc08a'}[z.id]);}
  plate(WORLD.town.name,'',w/2,to.z(TOWN)+17*U);
  // The named places of every land: a small dot, its name below.
  c.textAlign='center';c.textBaseline='middle';for(const q of WORLD.zones)for(const a of q.areas){let x=X(a);const y=Z(a);spot(x,y,2.6,'#2a1c12');spot(x,y,1.5,'#ffe27a');c.font=`700 ${8.5*U}px "Slimo Sans", Roboto, sans-serif`;c.lineWidth=2.6*U;c.lineJoin='round';c.strokeStyle='#20160ecc';{const half=c.measureText(a.name).width/2+3*U;for(const b of plates)if(y+14*U>b[2]&&y<b[3]&&x+half>b[0]&&x-half<b[1])x=x<(b[0]+b[1])/2?b[0]-half:b[1]+half;}c.strokeText(a.name,x,y+8*U);c.fillStyle='#fff4d8';c.fillText(a.name,x,y+8*U);}
  return base;
}
function drawMeadowMapHud() {
  const room=publicRoom,self=state.p[0],now=performance.now();
  $('fieldMap').hidden=false;
  const way=self.hp>0&&!globalThis.SlimoLand?.busy?SlimoGuide.update(self,now):null;
  $('ringCompass').hidden=!way;
  if(way){
    const turn=angleDiff(view.yaw,way.yaw),arrow=Math.abs(turn)<.4?'↑':Math.abs(turn)>2.5?'↓':turn>0?'←':'→';
    setText($('ringCompass'),arrow+' '+way.name+' · '+Math.round(way.d)+' m');
  }
  if(!meadowMapOpen||now-meadowMapAt<100)return;meadowMapAt=now;
  const canvas=$('meadowMapCanvas'),c=canvas.getContext('2d');if(!c)return;const to=mapPlace(canvas);
  c.clearRect(0,0,canvas.width,canvas.height);if(globalThis.SlimoSeaUI?.chart)return SlimoSeaUI.drawChart(canvas);if(globalThis.SlimoCityMap?.open){SlimoCityMap.draw(canvas,c,now);$('mapGo').disabled=!globalThis.SlimoLand?.canTravel('town')||WORLD.inTown(self.x,self.z);setText($('mapGo'),'Travel to Slimo City');return;}c.drawImage(meadowMapBase||=paintMap(canvas),0,0);
  for(const p of room.frames.at(-1)?.poses.values()||[]){if(p.id===room.id)continue;c.fillStyle='#8fd8ff';c.beginPath();c.arc(to.x(p.x),to.z(p.z),canvas.width/73,0,TAU);c.fill();}
  globalThis.SlimoLegendUI?.map(c,to,canvas.width/512);
  const x=to.x(self.x),z=to.z(self.z);c.save();c.translate(x,z);c.rotate(Math.PI-view.yaw);{const u=canvas.width/512,beat=1+Math.sin(now/260)*.12;c.fillStyle='#58ddba55';c.beginPath();c.arc(0,0,20*u*beat,0,TAU);c.fill();c.scale(u,u);}c.fillStyle='#fff';c.strokeStyle='#0f1a13';c.lineWidth=3;c.beginPath();c.moveTo(0,-15);c.lineTo(11,11);c.lineTo(0,5);c.lineTo(-11,11);c.closePath();c.fill();c.stroke();c.restore();
  const zone=WORLD.inTown(self.x,self.z)?WORLD.town:WORLD.zoneAt(self.x,self.z);
  const R0=globalThis.SlimoRealm||{roster:{}};const to2=mapTarget(),can=globalThis.SlimoLand?.canTravel(to2.id||'town');c.strokeStyle='#fff';c.lineWidth=canvas.width/150;c.setLineDash([canvas.width/60,canvas.width/75]);c.lineDashOffset=-now/40;c.beginPath();c.ellipse(to.x(to2.x),to.z(to2.z),(to2.r+3)*canvas.width*.47/WORLD.x,(to2.r+3)*canvas.height*.47/WORLD.z,0,0,TAU);c.stroke();c.setLineDash([]);
  showBossDrops(R0.roster[to2.id]?to2.id:zone?.id||null);
  $('mapGo').disabled=!can;setText($('mapGo'),can?'Travel to '+to2.name:'Walk to '+to2.name+' once');
  setText($('meadowLocation'),'You are '+(zone?'in '+zone.name:'on the road')+'. Tap a place to choose it.');
}
