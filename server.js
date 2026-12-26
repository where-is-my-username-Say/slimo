// What Cloudflare runs (see wrangler.jsonc). Cloudflare gives a server one second to start, and making the game world takes a good
// part of that. So nothing here touches the world: rooms and accounts load it when the first one of them is needed.
import { DurableObject } from 'cloudflare:workers';
import { serveLiveClient } from './slimo-live-client.generated.js';
export { DuelRelay } from './slimo-duel-relay.js';
export { WorldRelay } from './slimo-world-relay.js';
const PROTOCOL=46, DUEL_PROTOCOL=8, CAP=50; // The same numbers as in slimo-world.js and worker.js. server.test.mjs compares them.
const cors={ 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Methods':'GET, OPTIONS', 'Content-Type':'application/json' };
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:cors});
// A stand-in with the name Cloudflare knows. It hands everything on to the real class as soon as that is loaded.
const later=load=>class extends DurableObject {
  constructor(ctx,env){super(ctx,env);ctx.blockConcurrencyWhile(async()=>{const Real=await load();this.real=new Real(ctx,env);});}
  fetch(req){return this.real.fetch(req);}
  webSocketMessage(ws,raw){return this.real.webSocketMessage?.(ws,raw);}
  webSocketClose(ws,...more){return this.real.webSocketClose?.(ws,...more);}
  webSocketError(ws,...more){return this.real.webSocketError?.(ws,...more);}
};
export class GameRoom extends later(async()=>(await import('./worker.js')).GameRoom) {}
export class SlimoAccounts extends later(async()=>(await import('./accounts.mjs')).SlimoAccounts) {}
export default {
  async fetch(req,env){
    const u=new URL(req.url), origin=req.headers.get('Origin');
    if(u.pathname==='/health')return response({ok:true,service:'slimo-meadow',protocol:PROTOCOL,duelProtocol:DUEL_PROTOCOL,maxPlayers:CAP});
    if(u.pathname==='/api/slimo/play'||u.pathname.startsWith('/api/slimo/play/'))return serveLiveClient(req);
    // Friends in your world: slimo-world-relay.js. The website and the Android app may use it.
    if(u.pathname.startsWith('/world/')){
      const code=u.pathname.slice(7).toUpperCase();
      if(!/^[A-Z0-9]{4,9}$/.test(code)||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return response({error:'Not found'},404);
      if(![env.SLIMO_ORIGIN,'https://appassets.androidplatform.net'].includes(origin))return response({error:'Origin is not allowed'},403);
      return env.WORLD_RELAY.getByName(code,{locationHint:env.MEADOW_REGION||'me'}).fetch(req);
    }
    const accounts=env.ACCOUNTS.getByName('slimo-accounts');
    if(u.pathname.startsWith('/internal/'))return response({error:'Not found'},404);
    if(u.pathname.startsWith('/api/slimo/'))return accounts.fetch(req);
    if(u.pathname==='/duel'&&req.headers.get('Upgrade')?.toLowerCase()==='websocket'){
      if(origin!==env.SLIMO_ORIGIN)return response({error:'Origin is not allowed'},403);
      const auth=await accounts.fetch('https://slimo.internal/internal/duel-relay',{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ticket:u.searchParams.get('ticket')})
      });
      if(!auth.ok)return response({error:'Duel login expired'},401);
      const {grant}=await auth.json();
      const headers=new Headers(req.headers);headers.set('X-Slimo-Duel',JSON.stringify(grant));
      return env.DUEL_RELAY.getByName(grant.room).fetch(new Request('https://slimo.internal/duel',{headers}));
    }
    if(u.pathname==='/api/room' && req.method==='GET' && !req.headers.has('Upgrade')){
      if(origin && origin!==env.SLIMO_ORIGIN)return response({error:'Origin is not allowed'},403);
      return env.GAME_ROOM.getByName('OPEN-MEADOW-regional-v2',{locationHint:env.MEADOW_REGION||'me'}).fetch(req);
    }
    if(u.pathname!=='/room/OPEN-MEADOW'||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')
      return response({error:'Not found'},404);
    if(origin!==env.SLIMO_ORIGIN)return response({error:'Origin is not allowed'},403);
    const grant=await accounts.fetch('https://slimo.internal/internal/meadow',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ticket:u.searchParams.get('ticket')})
    });
    if(!grant.ok)return response({error:'Meadow login expired'},401);
    const {profile}=await grant.json();
    u.search='';
    const headers=new Headers(req.headers);
    headers.set('X-Slimo-Profile',JSON.stringify(profile));
    return env.GAME_ROOM.getByName('OPEN-MEADOW-regional-v2',{locationHint:env.MEADOW_REGION||'me'}).fetch(new Request(u,{headers}));
  }
};
