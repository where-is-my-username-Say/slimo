'use strict';
globalThis.SlimoNetwork=(()=>{
  function stationary(input,p){return Math.hypot(input.x||0,input.z||0)<.001&&Math.hypot(p?.vx||0,p?.vz||0,p?.kx||0,p?.kz||0)<.02&&
    !(p?.air>0||p?.vy>0||p?.attackTime>0||p?.stun>0||p?.dashTime>0||p?.emote);}
  function inputKey(input){return [input.ready?1:0,Math.round((input.assist||0)*255),Math.round(input.x*16000),Math.round(input.z*16000),Math.round((input.aim||0)*10000),
    ...['slap','spit','dash','nova','jump'].map(k=>input.a[k]&65535),Math.round((input.spitCharge||0)*255),input.slapHeld?1:0].join(',');}
  function inputDue(now,last,key,previousKey,input,p,force=false){return force||now-last>=(key===previousKey&&stationary(input,p)?180:33);}
  function movingPlayer(p){return Math.hypot(p.vx||0,p.vz||0,p.kx||0,p.kz||0)>.02||p.attack||p.air>0||p.vy>0||p.dashTime>0||p.stun>0||p.hit>0||p.emote;}
  function interestSnapshot(data,players,bullets,receiver,playerBytes=34,bulletBytes=22){
    const near=(p)=>{const dx=p.x-receiver.x,dz=p.z-receiver.z;return dx*dx+dz*dz<=80*80;};
    const pi=[],bi=[];players.forEach((p,i)=>{if(p.id===receiver.id||near(p))pi.push(i);});bullets.forEach((q,i)=>{if(q.owner===receiver.id||near(q))bi.push(i);});
    let packet;if(pi.length===players.length&&bi.length===bullets.length)packet=data.slice(0);
    else{packet=new ArrayBuffer(12+pi.length*playerBytes+bi.length*bulletBytes);const out=new Uint8Array(packet),source=new Uint8Array(data);out.set(source.subarray(0,12));let at=12;
      for(const i of pi){out.set(source.subarray(12+i*playerBytes,12+(i+1)*playerBytes),at);at+=playerBytes;}
      const base=12+players.length*playerBytes;for(const i of bi){out.set(source.subarray(base+i*bulletBytes,base+(i+1)*bulletBytes),at);at+=bulletBytes;}
    }
    const view=new DataView(packet);view.setUint32(6,receiver.seq);view.setUint8(10,pi.length);view.setUint8(11,bi.length);return packet;
  }
  // Plays snapshots back at the pace they were made, not the pace they arrived. A snapshot's number says when it
  // happened (one number = 50 ms), so a late or early packet no longer speeds anyone up or slows them down.
  function playback(step=50){
    let offset=null,wobble=8,delay=95,last=-Infinity;
    return {
      push(tick,now){
        const raw=now-tick*step,off=offset===null?0:raw-offset;
        if(offset===null||Math.abs(off)>900){offset=raw;wobble=8;last=-Infinity;return tick*step;}
        wobble+=(Math.abs(off)-wobble)*(Math.abs(off)>wobble?.2:.02);
        offset+=off*(off<0?.12:.03); // Follow the quickest packets: those waited in no queue.
        return tick*step;
      },
      // The moment to draw right now, in the sender's time. Never runs backwards.
      at(now){
        if(offset===null)return -Infinity;
        const want=Math.min(240,Math.max(80,step+20+wobble*2.2));delay+=(want-delay)*.02;
        last=Math.max(last,now-offset-delay);return last;
      },
      reset(){offset=null;wobble=8;delay=95;last=-Infinity;},
      get delay(){return delay;}
    };
  }
  // Where someone is at moment t: between two snapshots, or up to a tenth of a second past the newest one.
  function between(frames,id,t,ahead=100){
    let a=null,b=null;
    for(const f of frames){if(!f.poses.has(id))continue;if(f.at<=t)a=f;else{b=f;break;}}
    if(!a&&!b)return null;
    if(!a||!b){const f=a||b,p=f.poses.get(id),gone=a?Math.min(ahead,Math.max(0,t-f.at))/1000:0;return {from:p,to:p,f:1,gone};}
    return {from:a.poses.get(id),to:b.poses.get(id),f:Math.min(1,Math.max(0,(t-a.at)/Math.max(1,b.at-a.at))),gone:0};
  }
  return Object.freeze({playback,between,stationary,inputKey,inputDue,movingPlayer,interestSnapshot});
})();
