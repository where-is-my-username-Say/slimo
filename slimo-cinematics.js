const SLIMO_ACCENTS = {mint:0x52f3c3,gold:0xffcc5e,violet:0xbb78ff,ice:0xb3e9ff};
let slimoFinish = null;
let slimoImpact = null;
let atomicRequested = -Infinity;
let ownerWave = null;
let royalRequested = -Infinity;

const IMPACT_FRAME_COOLDOWN = 450; // At most about two flashes a second.
let lastImpactFrame = -Infinity;

// Level 1 to 3 gives one to three drawn frames of black-and-white or inverted colour.
function slimoImpactFrame(level) {
  const now=performance.now();
  if(settings.reduced || !settings.frames || now-lastImpactFrame<IMPACT_FRAME_COOLDOWN) return;
  lastImpactFrame=now;
  slimoImpact={frames:SlimoMotion.impactFrames(Math.min(3,Math.max(1,level))),step:0,at:now};
}
function drawSlimoImpact(now) {
  const element=$('slimoImpact'), impact=slimoImpact;
  // Each step stays for one drawn frame, or 15 ms on faster screens.
  if(impact && impact.shown && now-impact.at>=15) { impact.step++; impact.at=now; }
  const frame=impact && !settings.reduced ? impact.frames[impact.step] : null;
  if(!frame) {
    if(slimoImpact || !element.hidden) { element.hidden=true; delete document.body.dataset.impactFrame; }
    slimoImpact=null;
    return;
  }
  impact.shown=true;
  element.hidden=frame==='invert';
  if(document.body.dataset.impactFrame!==frame) document.body.dataset.impactFrame=frame;
}
function slimoSmoke(x,y,z,color,count=18) {
  particles(x,y,z,count,color,7.1,2.6,.72,'dust');
  particles(x,y/2,z,Math.round(count*.65),0xe5c7b6,5.4,1.4,.89,'dust');
}
let slimoLookAssets;
function slimoLook(m,p,time) {
  slimoLookAssets ||= {
    halo:new T.TorusGeometry(.68,.032,8,35),
    horn:new T.ConeGeometry(.18,.62,12),
    aura:new T.TorusGeometry(1.25,.035,8,48),
    auraMaterial:new T.MeshBasicMaterial({color:0xffda7e,transparent:true,opacity:.69}),
    accents:Object.fromEntries(Object.entries(SLIMO_ACCENTS).map(([key,color])=>[key,
      new T.MeshStandardMaterial({color,emissive:color,metalness:.35,roughness:.24,emissiveIntensity:.75})]))
  };
  const assets=slimoLookAssets, sheen=assets.accents[p.accent]||assets.accents.mint;
  if(!m.slimoAccessories){
    const group=new T.Group();
    const halo=new T.Mesh(assets.halo,sheen);
    halo.rotation.x=Math.PI/2;
    halo.position.y=2.03;
    group.add(halo);
    const horns=new T.Group();
    for(const side of [-1,1]){
      const tip=new T.Mesh(assets.horn,sheen);
      tip.position.set(side*.59,1.53,.1);
      tip.rotation.z=-side*.39;
      horns.add(tip);
    }
    group.add(horns);
    (m.tilt||m.jelly).add(group);
    const aura=new T.Mesh(assets.aura,assets.auraMaterial);
    aura.rotation.x=Math.PI/2;
    aura.position.y=.12;
    m.root.add(aura);
    m.slimoAccessories={halo,horns,aura};
  }
  const {halo,horns,aura}=m.slimoAccessories;
  const hat=p.hat||'none';
  m.crown.visible=hat==='crown'||p.hat===undefined;
  const plain=mode==='host'||mode==='guest'; // Duels keep the tinted account hats.
  halo.visible=plain&&hat==='halo';horns.visible=plain&&hat==='horns';aura.visible=!!(p.owner||p.boss);
  halo.material=sheen;
  for(const horn of horns.children) horn.material=sheen;
  halo.position.y=2.03+Math.sin(time*2.2)*.075;
  aura.scale.setScalar(1+Math.sin(time*3)*.082);
  assets.auraMaterial.opacity=.54+Math.sin(time*4)*.14;
  globalThis.SlimoHooks?.look?.(m,p,time);
}
function slimoActivateEmote(key) {
  if(!slimoAccount?.username || !['fight','round','over'].includes(state.phase)) return;
  if(['atomic','bow','meteor'].includes(key)&&!slimoAccount.atomic || key==='wave'&&!slimoAccount.owner) return;
  if(key==='atomic') {
    const now=performance.now();
    if(now-atomicRequested<20000)return;
    atomicRequested=now;
    if(mode==='public')publicRoom.ws?.send(JSON.stringify({t:'emote',key}));
    else if(mode==='guest')send({t:'slimoEmote',key});
    else if(mode==='host'){const castId=startAtomic(0);event('atomic',0,0,{i:0,color:chosen,castId});broadcastState();}
    else startAtomic(localSlot);
  }else if(key!=='wave') {
    if(mode==='public'||performance.now()-royalRequested<1700)return;
    royalRequested=performance.now();
    if(mode==='guest')send({t:'slimoEmote',key});
    else if(mode==='host'){event('ownerWave',0,0,{i:0,color:chosen,style:key});broadcastState();}
    else SlimoMotion.emote(0,key);
  }else{
    if(mode==='guest')send({t:'slimoEmote',key});
    else if(mode==='host'){event('ownerWave',0,0,{i:0,color:chosen});broadcastState();}
    else ownerWave={slot:0,until:performance.now()+1600};
  }
}

