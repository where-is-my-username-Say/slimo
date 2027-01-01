import { DurableObject } from 'cloudflare:workers';
import './slimo-bug.js'; import './slimo-bakery.js'; import './slimo-giant.js'; import './slimo-tall.js'; import './slimo-farlands.js'; import './slimo-capital.js'; import './slimo-fair.js'; import './slimo-lake.js'; import './slimo-winterfront.js'; import './slimo-farzone.js'; import './slimo-isles.js'; import './slimo-firm.js'; import './slimo-world.js';
import './slimo-wilds-sets.js'; import './slimo-isle-sets.js'; import './slimo-recipes.js'; import './slimo-gear.js';
import './slimo-jet.js'; import './slimo-auto.js'; import './slimo-legend.js';
import './slimo-secrets.js'; import './slimo-plays.js'; import './slimo-fights.js'; import './slimo-story.js';import './slimo-coral.js'; import './slimo-candy.js'; import './slimo-carnival.js'; import './slimo-clock.js'; import './slimo-sky.js'; import './slimo-dark.js'; import './slimo-wilds.js'; import './slimo-spice-wreck.js'; import './slimo-salt-honey.js'; import './slimo-canyon-bamboo.js'; import './slimo-thunder-temple.js'; import './slimo-tall-lands.js'; import './slimo-tale.js'; import './slimo-maestro.js'; import './slimo-seas.js'; import './slimo-market.js'; import './slimo-games.js'; import './slimo-fishing.js'; import './slimo-trade.js'; import './slimo-guns.js'; import './slimo-sealife.js'; import './slimo-fleet.js'; import './slimo-farboss.js'; import './slimo-cheese.js'; import './slimo-chick.js'; import './slimo-coop.js'; import './slimo-happen.js'; import './slimo-finds.js'; import './slimo-eggball.js'; import './slimo-deeds.js'; import './slimo-zimovey.js'; import './slimo-warlords.js'; import './slimo-boss.js';import './slimo-paths.js'; import './slimo-farhand.js'; import './slimo-ascend.js';
// Whatever keeps something in the save must be here too: a part the server does not know is dropped from the online save (account-save.test.mjs).
import './slimo-treasure.js';
import './slimo-solo.js';
import './slimo-gifts.js'; import './slimo-count.js';
import { AuthError, hash, opaque, verifyGoogleIdToken } from './google-token.mjs';

const WEEK = 604800;
const USERNAME = /^[a-z0-9_]{3,16}$/;
const ROOM = /^rome-[a-zA-Z0-9_-]{6,80}$/;
const TOKEN = /^[a-f0-9]{64}$/;
const ACCENTS = ['mint','gold','violet','ice'];
const HATS = ['none','crown','halo','horns'];
const fail = (message, status = 400) => { throw new AuthError(message, status); };
const cookie = (name, value, age) => `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
const readCookie = (req, name) => req.headers.get('Cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1) || '';
function json(data, status = 200, cookies = []) {
  const headers = new Headers({'Content-Type':'application/json','Cache-Control':'private, no-store'});
  for(const value of cookies) headers.append('Set-Cookie', value);
  return new Response(JSON.stringify(data), {status,headers});
}
// The owner's key for numbers.html is not in here, only what it hashes to.
const NUMBERS = '657761438cd199a9bca143955911699b38eb81eeac1758785f3f490f941fc371', sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
async function body(req, most = 14000) {
  if(!req.headers.get('Content-Type')?.startsWith('application/json')) fail('JSON required.',415);
  const reader = req.body?.getReader();
  if(!reader) fail('Missing request body.');
  const decoder = new TextDecoder();
  let count = 0, text = '';
  for (;;) {
    const {value,done} = await reader.read();
    if(done) break;
    count += value.byteLength;
    if(count > most) { await reader.cancel(); fail('Request is too large.',413); }
    text += decoder.decode(value,{stream:true});
  }
  let data;
  try { data = JSON.parse(text + decoder.decode()); } catch { fail('Invalid JSON.'); }
  if(!data || typeof data !== 'object' || Array.isArray(data)) fail('Invalid request.');
  return data;
}

export class SlimoAccounts extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env);
    this.store = ctx.storage;
    this.sql = ctx.storage.sql;
    this.env = env;
    this.run(`CREATE TABLE IF NOT EXISTS players(
      id TEXT PRIMARY KEY, username TEXT UNIQUE, owner INTEGER NOT NULL,
      atomic INTEGER NOT NULL DEFAULT 0, color INTEGER NOT NULL DEFAULT 0,
      hat TEXT NOT NULL DEFAULT 'none', accent TEXT NOT NULL DEFAULT 'mint'
    )`);
    this.run('CREATE TABLE IF NOT EXISTS vault(key TEXT PRIMARY KEY, value TEXT NOT NULL, expires INTEGER NOT NULL)');
    this.run('CREATE INDEX IF NOT EXISTS vault_expiry ON vault(expires)');
    this.run('CREATE TABLE IF NOT EXISTS friends(player TEXT, friend TEXT, PRIMARY KEY(player,friend))');
    this.run('CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY, recipient TEXT, sender TEXT, kind TEXT, room TEXT, created INTEGER)');
    this.run('CREATE INDEX IF NOT EXISTS notifications_target ON notifications(recipient,created)');
    this.run('CREATE TABLE IF NOT EXISTS duels(id TEXT PRIMARY KEY, room TEXT, host TEXT, guest TEXT, expires INTEGER)');
    this.run('CREATE TABLE IF NOT EXISTS saves(player TEXT PRIMARY KEY, value TEXT NOT NULL, rev INTEGER NOT NULL, at INTEGER NOT NULL, old TEXT)');
    this.run('CREATE TABLE IF NOT EXISTS gifts(id TEXT PRIMARY KEY, player TEXT NOT NULL, value TEXT NOT NULL, at INTEGER NOT NULL, taken INTEGER NOT NULL DEFAULT 0)');
    this.run('CREATE TABLE IF NOT EXISTS here(player TEXT PRIMARY KEY, code TEXT, place TEXT, level INTEGER, at INTEGER NOT NULL)');
    if(!this.run('SELECT name FROM pragma_table_info(?)','players').toArray().some(c=>c.name==='seen')) this.run('ALTER TABLE players ADD COLUMN seen INTEGER NOT NULL DEFAULT 0');
    this.run('CREATE INDEX IF NOT EXISTS gifts_player ON gifts(player,taken)');
    this.run('CREATE TABLE IF NOT EXISTS scores(board TEXT, player TEXT, value REAL NOT NULL, sure INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(board,player))');
    this.run('CREATE INDEX IF NOT EXISTS scores_best ON scores(board,value)');
    this.run('CREATE TABLE IF NOT EXISTS steps(day INTEGER, step TEXT, slot INTEGER, fresh INTEGER, phone INTEGER, n INTEGER NOT NULL, PRIMARY KEY(day,step,slot,fresh,phone))'); // Sums only: slimo-count.js.
    this.run('CREATE TABLE IF NOT EXISTS duel_votes(duel TEXT, match INTEGER, player TEXT, vote TEXT, PRIMARY KEY(duel,match,player))');
  }
  run(query,...args){ return this.sql.exec(query,...args); }
  one(query,...args){ return this.run(query,...args).toArray()[0]; }
  get(key, take = false) {
    const row = this.one('SELECT value,expires FROM vault WHERE key=?',key);
    if(take && row) this.run('DELETE FROM vault WHERE key=?',key);
    return row?.expires > Date.now() ? JSON.parse(row.value) : null;
  }
  put(key,value,ttl) {
    this.run('INSERT OR REPLACE INTO vault VALUES(?,?,?)',key,JSON.stringify(value),Date.now()+ttl*1000);
  }
  player(id) { return this.one('SELECT * FROM players WHERE id=?',id); }
  summary(p) {
    return p ? {id:p.id, username:p.username, owner:!!p.owner, atomic:!!(p.atomic || p.owner), beatenOwner:!!p.atomic,
      color:p.color, hat:p.hat, accent:p.accent} : null;
  }
  async session(req) {
    const token = readCookie(req,'slimo_session');
    return TOKEN.test(token) ? this.get('session:'+await hash(token)) : null;
  }
  // Keeps the best result of each player. A time the server measured itself beats the same time sent by a phone.
  score(player,board,value,sure) {
    const LEGEND = globalThis.SlimoLegend, good = LEGEND.cleanScore(board,value); if(good===null) return false;
    const old = this.one('SELECT value,sure FROM scores WHERE board=? AND player=?',board,player);
    if(old && !LEGEND.better(board,good,old.value) && !(good===old.value && sure && !old.sure)) return false;
    this.run('INSERT OR REPLACE INTO scores VALUES(?,?,?,?,?)',board,player,good,Number(!!sure),Date.now()); return true;
  }
  top(board) {
    const most = globalThis.SlimoLegend.boards[board].most;
    return this.run(`SELECT p.username,s.value,s.sure FROM scores s JOIN players p ON p.id=s.player WHERE s.board=? AND p.username IS NOT NULL ORDER BY s.value ${most?'DESC':'ASC'}, s.at ASC LIMIT 10`,board).toArray().map(r=>({name:r.username,value:r.value,sure:!!r.sure}));
  }
  notify(recipient,sender,kind,room = null) {
    this.run('INSERT INTO notifications VALUES(?,?,?,?,?,?)',opaque(),recipient,sender,kind,room,Date.now());
    this.run('DELETE FROM notifications WHERE recipient=? AND id NOT IN (SELECT id FROM notifications WHERE recipient=? ORDER BY created DESC LIMIT 50)',recipient,recipient);
  }
  async relayTicket(room,role,user) {
    const ticket=opaque();
    this.put('relay:'+await hash(ticket),{room,role,user,expires:Date.now()+7200000},60);
    return ticket;
  }
  async fetch(req) {
    try { return await this.route(req); }
    catch(error) {
      if (!(error instanceof AuthError)) console.error('Slimo account operation failed',error?.name);
      return json({error:error instanceof AuthError ? error.message : 'The account service is temporarily unavailable.'},error instanceof AuthError ? error.status : 503);
    }
  }
  async route(req) {
    const path = new URL(req.url).pathname;
    const post = req.method === 'POST', get = req.method === 'GET';
    if(path === '/internal/duel-relay' && post) {
      const {ticket}=await body(req);
      if(!TOKEN.test(ticket||''))fail('Duel login required.',401);
      const grant=this.get('relay:'+await hash(ticket),true);
      if(!grant||grant.expires<=Date.now())fail('Duel login expired.',401);
      return json({grant});
    }
    if(path === '/internal/meadow' && post) {
      const {ticket} = await body(req);
      if(!TOKEN.test(ticket || '')) fail('Meadow login required.',401);
      const digest = await hash(ticket);
      const grant = this.get('meadow:'+digest,true);
      const profile = grant && this.player(grant.id);
      if(!profile?.username) fail('Meadow login expired.',401);
      return json({profile:this.summary(profile)});
    }
    if(path === '/internal/score' && post) {
      const {players,board,value} = await body(req);
      for(const id of (Array.isArray(players) ? players : []).slice(0,50)) if(typeof id==='string' && this.player(id)) this.score(id,board,value,true);
      return json({ok:true});
    }
    if(get && path === '/api/slimo/boards') {
      const board = new URL(req.url).searchParams.get('board') || '';
      if(!Object.hasOwn(globalThis.SlimoLegend.boards,board)) fail('No such board.',404);
      return json({board,top:this.top(board)});
    }
    if(post && req.headers.get('Origin') !== this.env.SLIMO_ORIGIN) fail('Open the Slimo website to sign in.',403);
    if (get && path === '/api/slimo/config') return json({clientId:this.env.GOOGLE_CLIENT_ID || '',workerOrigin:this.env.WORKER_ORIGIN,protocols:{meadow:globalThis.SlimoWorld.protocol,duel:globalThis.SlimoWorld.duelProtocol}});
    if (post && path === '/api/slimo/count') {
      // Sums per day. Who sent it is neither looked at nor kept. At most 300 visits a minute are counted, so nobody can fill the storage.
      const q = globalThis.SlimoCount.clean(await body(req,2000)), minute = Math.floor(Date.now()/60000), day = Math.floor(minute/1440);
      if(this.countMinute !== minute) { this.countMinute = minute; this.counted = 0; }
      if(q.list.length && ++this.counted <= 300) for(const [step,slot] of q.list) this.run('INSERT INTO steps VALUES(?,?,?,?,?,1) ON CONFLICT(day,step,slot,fresh,phone) DO UPDATE SET n=n+1',day,step,slot,q.fresh,q.phone);
      return json({ok:true});
    }
    if (post && path === '/api/slimo/bug') {
      // What the BUG? button sends. Who sent it is neither looked at nor kept. The maker reads it in the storage of the account; nobody can ask for it from here.
      if(!this.env.BUGS) fail('Reports cannot be taken right now.',503);
      const q = globalThis.SlimoBug.clean(await body(req,560000)), now = Date.now(), minute = Math.floor(now/60000), day = Math.floor(minute/1440); if(!q.text) fail('Write a few words first.');
      if(this.bugMinute !== minute) { this.bugMinute = minute; this.bugs = 0; } if(this.bugDay !== day) { this.bugDay = day; this.bugsToday = 0; }
      if(++this.bugs > 6 || ++this.bugsToday > 250) fail('Too many reports at once. Try again in a minute.',429);
      await this.env.BUGS.put(`bug:${now}:${crypto.randomUUID().slice(0,6)}`,JSON.stringify({at:now,...q}),{expirationTtl:90*86400,metadata:{text:q.text.slice(0,300)}});
      return json({ok:true});
    }
    if (get && path === '/api/slimo/numbers') {
      const key = (req.headers.get('Authorization') || '').replace(/^Bearer /,'');
      if(await sha(key) !== NUMBERS) fail('This page is for the owner.',403);
      const days = Math.min(90,Math.max(1,Number(new URL(req.url).searchParams.get('days')) || 7)), from = Math.floor(Date.now()/86400000)-days+1;
      return json({days,rows:this.run('SELECT step,slot,fresh,phone,SUM(n) AS n FROM steps WHERE day>=? GROUP BY step,slot,fresh,phone',from).toArray()});
    }
    if (post && path === '/api/slimo/challenge') {
      if(!this.env.GOOGLE_CLIENT_ID) fail('Google sign-in has not been configured.',503);
      const nonce = opaque();
      this.run('DELETE FROM vault WHERE expires<=?',Date.now());
      return json({nonce},200,[cookie('slimo_nonce',nonce,300)]);
    }
    if (post && path === '/api/slimo/login') {
      if(!this.env.GOOGLE_CLIENT_ID) fail('Google sign-in has not been configured.',503);
      const {credential} = await body(req);
      const nonce = readCookie(req,'slimo_nonce');
      if(!TOKEN.test(nonce)) fail('The sign-in challenge expired.',401);
      const [identity,digest] = await Promise.all([verifyGoogleIdToken(credential,this.env.GOOGLE_CLIENT_ID,nonce),hash(nonce)]);
      const id = await hash('google:'+identity.sub);
      const token = opaque(), sessionKey = 'session:'+await hash(token);
      const owner = identity.email.toLowerCase() === (this.env.OWNER_EMAIL || '').toLowerCase() && !!identity.email;
      const result = this.store.transactionSync(()=>{
        if(this.get('used:'+digest)) fail('That sign-in challenge was already used.',401);
        this.put('used:'+digest,true,600);
        this.run('INSERT INTO players(id,owner) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner',id,Number(owner));
        this.put(sessionKey,{id},WEEK);
        return this.summary(this.player(id));
      });
      return json({profile:result},200,[cookie('slimo_session',token,WEEK),cookie('slimo_nonce','',0)]);
    }
    const session = await this.session(req);
    const p = session && this.player(session.id);
    if(get && path === '/api/slimo/session') return json({profile:this.summary(p)});
    // A gift link works for everybody who has it, signed in or not, and only once.
    if(post && path === '/api/slimo/gifts/open') {
      const {code} = await body(req);
      if(!/^[a-f0-9]{20}$/.test(code||'')) fail('That is not a gift link.',404);
      return this.store.transactionSync(()=>{
        const row = this.one("SELECT value,taken FROM gifts WHERE id=? AND player='link'",code);
        if(!row) fail('That is not a gift link.',404);
        if(row.taken) fail('This gift was already opened.',409);
        this.run('UPDATE gifts SET taken=1 WHERE id=?',code);
        return json({gift:JSON.parse(row.value)});
      });
    }
    if(!p) fail('Sign in to continue.',401);
    if(post && path === '/api/slimo/logout') {
      this.run('DELETE FROM vault WHERE key=?','session:'+await hash(readCookie(req,'slimo_session')));
      return json({ok:true},200,[cookie('slimo_session','',0)]);
    }
    // Cloud saves. Every upload names the version it started from, so two phones can never overwrite each other unnoticed.
    if(path === '/api/slimo/save' && get) {
      const row = this.one('SELECT value,rev,at FROM saves WHERE player=?',p.id);
      return json(row ? {save:JSON.parse(row.value),rev:row.rev,at:row.at} : {save:null,rev:0,at:0});
    }
    if(path === '/api/slimo/save' && post) {
      const sent = await body(req,120000), SOLO = globalThis.SlimoSolo;
      if(!sent.save || typeof sent.save !== 'object' || Array.isArray(sent.save) || !Number.isSafeInteger(sent.rev) || sent.rev < 0) fail('That save is not valid.');
      const day = sent.save.daily?.day, clean = SOLO.readSave(sent.save, /^\d{4}-\d\d-\d\d$/.test(day) ? day : undefined), value = JSON.stringify(clean); if(value.length > 100000) fail('That save is too large.',413);
      return this.store.transactionSync(()=>{
        const row = this.one('SELECT value,rev,at FROM saves WHERE player=?',p.id);
        if((row?.rev || 0) !== sent.rev) return json({error:'Another device saved in the meantime.',conflict:true,save:JSON.parse(row?.value || 'null'),rev:row?.rev || 0,at:row?.at || 0},409);
        const at = Date.now(); this.run('INSERT OR REPLACE INTO saves VALUES(?,?,?,?,?)',p.id,value,sent.rev+1,at,row?.value || null);
        return json({ok:true,rev:sent.rev+1,at});
      });
    }
    const data = post ? await body(req) : {};
    if(post && path === '/api/slimo/username') {
      const name = typeof data.username==='string' ? data.username.trim().toLowerCase() : '';
      if(!USERNAME.test(name)) fail('Use 3–16 letters, numbers or underscores.');
      if(p.username) fail('Your username is already set.',409);
      this.store.transactionSync(()=>{
        if(this.player(p.id)?.username) fail('Your username is already set.',409);
        if(this.one('SELECT id FROM players WHERE username=?',name)) fail('That username is taken.',409);
        this.run('UPDATE players SET username=? WHERE id=?',name,p.id);
      });
      return json({profile:this.summary(this.player(p.id))});
    }
    if(!p.username) fail('Choose a username first.',403);
    if(post && path === '/api/slimo/score') {
      if(globalThis.SlimoLegend.cleanScore(data.board,data.value)===null) fail('That score is not valid.');
      const key = 'score:'+p.id; if(this.get(key)) fail('One score at a time.',429); this.put(key,true,3);
      return json({best:this.score(p.id,data.board,data.value,false),top:this.top(data.board)});
    }
    if(post && path === '/api/slimo/appearance') {
      if(!Number.isInteger(data.color)||data.color<0||data.color>3||!HATS.includes(data.hat)||!ACCENTS.includes(data.accent)) fail('Invalid appearance.');
      this.run('UPDATE players SET color=?,hat=?,accent=? WHERE id=?',data.color,data.hat,data.accent,p.id);
      return json({profile:this.summary(this.player(p.id))});
    }
    if(get && path === '/api/slimo/social') {
      if(Date.now()-p.seen>20000) this.run('UPDATE players SET seen=? WHERE id=?',Date.now(),p.id);
      // Only who has added you too shows you that they are online, and where.
      const now = Date.now(), friends = this.run('SELECT p.username,p.owner,p.seen,b.player AS both,h.code,h.place,h.level,h.at FROM players p JOIN friends f ON f.friend=p.id LEFT JOIN friends b ON b.player=p.id AND b.friend=f.player LEFT JOIN here h ON h.player=p.id WHERE f.player=? ORDER BY p.username LIMIT 100',p.id).toArray().map(r=>{
        if(!r.both) return {username:r.username,owner:r.owner,both:false};
        const on = now-r.seen<40000, fresh = on && now-(r.at||0)<150000;
        return {username:r.username,owner:r.owner,both:true,on,...(fresh?{code:r.code||'',place:r.place||'',level:r.level||0}:{})};
      });
      const notifications = this.run('SELECT n.id,n.kind,n.room,p.username FROM notifications n JOIN players p ON p.id=n.sender WHERE n.recipient=? AND n.created>? AND (n.kind<>? OR n.created>?) ORDER BY n.created DESC LIMIT 30',p.id,now-86400000,'world',now-300000).toArray();
      return json({profile:this.summary(p),friends,notifications,gifts:this.one('SELECT COUNT(*) AS n FROM gifts WHERE player=? AND taken=0',p.id).n});
    }
    if(post && path === '/api/slimo/friend') {
      const target = this.one('SELECT id FROM players WHERE username=?',String(data.username||'').toLowerCase());
      if(!target || target.id===p.id) fail('That friend could not be found.',404);
      if(!this.one('SELECT 1 FROM friends WHERE player=? AND friend=?',p.id,target.id)) {
        if(this.one('SELECT COUNT(*) AS total FROM friends WHERE player=?',p.id).total>=100) fail('Your friends list is full.',409);
        this.run('INSERT INTO friends VALUES(?,?)',p.id,target.id);
        this.run('DELETE FROM notifications WHERE recipient=? AND sender=? AND kind=?',p.id,target.id,'friend');
        if(!this.one('SELECT 1 FROM friends WHERE player=? AND friend=?',target.id,p.id) && !this.get('befriend:'+p.id+':'+target.id)) { this.put('befriend:'+p.id+':'+target.id,true,86400); this.notify(target.id,p.id,'friend'); }
      }
      return json({ok:true});
    }
    if(post && path === '/api/slimo/friend/remove') {
      const target = this.one('SELECT id FROM players WHERE username=?',String(data.username||'').toLowerCase());
      if(target) this.run('DELETE FROM friends WHERE player=? AND friend=?',p.id,target.id);
      return json({ok:true});
    }
    // Where you are, for your friends: the code of the world you are in (empty when it is closed), the place and your level.
    if(post && path === '/api/slimo/here') {
      const code = /^[A-Z0-9]{4,9}$/.test(String(data.code||'')) ? data.code : '', place = String(data.place||'').replace(/[^\p{L}\p{N} '’-]/gu,'').slice(0,32), level = Number.isInteger(data.level) ? Math.max(1,Math.min(250,data.level)) : 1;
      this.run('INSERT INTO here VALUES(?,?,?,?,?) ON CONFLICT(player) DO UPDATE SET code=excluded.code,place=excluded.place,level=excluded.level,at=excluded.at',p.id,code,place,level,Date.now());
      return json({ok:true});
    }
    // Asks a friend into the world you are in. Both must have added each other, and one friend is asked once in fifteen seconds.
    if(post && path === '/api/slimo/ask') {
      const friend = this.one('SELECT p.id FROM players p JOIN friends f ON f.friend=p.id AND f.player=? JOIN friends b ON b.player=p.id AND b.friend=? WHERE p.username=?',p.id,p.id,String(data.username||'').toLowerCase()), at = this.one('SELECT code,at FROM here WHERE player=?',p.id);
      if(!friend) fail('You must both add each other first.',404);
      if(!at?.code || Date.now()-at.at>150000) fail('Open your world to friends first.',409);
      const key = 'ask:'+p.id+':'+friend.id; if(this.get(key)) fail('An invite was just sent.',429); this.put(key,true,15);
      this.run('DELETE FROM notifications WHERE recipient=? AND sender=? AND kind=?',friend.id,p.id,'world'); this.notify(friend.id,p.id,'world',at.code);
      return json({ok:true});
    }
    // Gifts. Only the owner may give: this is asked of the account behind the session, never of what the page says.
    if(path.startsWith('/api/slimo/admin/')) {
      if(p.owner !== 1) fail('Only the owner can do that.',403);
      if(get && path === '/api/slimo/admin/players') {
        const q = (new URL(req.url).searchParams.get('q') || '').toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,16);
        const players = this.run('SELECT p.username,p.seen,s.value,s.at FROM players p LEFT JOIN saves s ON s.player=p.id WHERE p.username IS NOT NULL AND instr(p.username,?)>0 ORDER BY (p.username=?) DESC, p.seen DESC, s.at DESC, p.username LIMIT 12',q,q).toArray().map(r=>{ let v = null; try { v = r.value && JSON.parse(r.value); } catch {} return {name:r.username,level:v?.world?.level || 0,coins:v?.coins || 0,on:Date.now()-r.seen<40000}; });
        const sent = this.run('SELECT p.username,g.value,g.at,g.taken FROM gifts g LEFT JOIN players p ON p.id=g.player ORDER BY g.at DESC LIMIT 12').toArray().map(r=>({to:r.username || 'Gift link',gift:JSON.parse(r.value),at:r.at,taken:!!r.taken}));
        return json({players,sent});
      }
      if(post && path === '/api/slimo/admin/gift') {
        const target = data.link===true ? {id:'link',username:''} : this.one('SELECT id,username FROM players WHERE username=?',String(data.username||'').toLowerCase()), gift = globalThis.SlimoGifts.clean(data.gift);
        if(!target) fail('That player could not be found.',404);
        if(!gift) fail('That gift is not valid.');
        if(this.one('SELECT COUNT(*) AS n FROM gifts WHERE player=? AND taken=0',target.id).n>=(data.link===true?500:50)) fail('Too many gifts are still waiting.',409);
        const code = data.link===true ? opaque().slice(0,20) : opaque();
        this.run('INSERT INTO gifts(id,player,value,at) VALUES(?,?,?,?)',code,target.id,JSON.stringify(gift),Date.now());
        this.run('DELETE FROM gifts WHERE taken=1 AND at<?',Date.now()-90*86400000);
        return json(data.link===true ? {ok:true,code} : {ok:true,to:target.username});
      }
      fail('Unknown account endpoint.',404);
    }
    if(get && path === '/api/slimo/gifts') return json({gifts:this.run('SELECT id FROM gifts WHERE player=? AND taken=0 ORDER BY at LIMIT 20',p.id).toArray().map(r=>r.id)});
    if(post && path === '/api/slimo/gifts/take') {
      const id = String(data.id||'');
      return this.store.transactionSync(()=>{
        const row = this.one('SELECT value FROM gifts WHERE id=? AND player=? AND taken=0',id,p.id);
        if(!row) fail('That gift was already taken.',409);
        this.run('UPDATE gifts SET taken=1 WHERE id=?',id);
        return json({gift:JSON.parse(row.value)});
      });
    }
    if(post && path === '/api/slimo/notify/read') {
      this.run('DELETE FROM notifications WHERE recipient=? AND id=?',p.id,String(data.id||''));
      return json({ok:true});
    }
    if(post && path === '/api/slimo/meadow') {
      const ticket = opaque();
      this.put('meadow:'+await hash(ticket),{id:p.id},30);
      return json({ticket});
    }
    if(post && path === '/api/slimo/duel/open') {
      if(!ROOM.test(data.room || '')) fail('Room code is invalid.');
      const existing = this.get('room:'+data.room);
      if(existing && existing.host!==p.id) fail('Room is already registered.',409);
      this.put('room:'+data.room,{host:p.id},7200);
      return json({ok:true,relayTicket:await this.relayTicket(data.room,'host',p.id)});
    }
    if(post && path === '/api/slimo/duel/close') {
      if(this.get('room:'+data.room)?.host===p.id)this.run('DELETE FROM vault WHERE key=?','room:'+data.room);
      return json({ok:true});
    }
    if(post && path === '/api/slimo/duel/invite') {
      const room = this.get('room:'+data.room);
      if(room?.host!==p.id) fail('Start a friend duel first.',409);
      const friend = this.one('SELECT p.id FROM players p JOIN friends f ON f.friend=p.id WHERE p.username=? AND f.player=?',String(data.username||'').toLowerCase(),p.id);
      if(!friend) fail('Add that player as a friend first.',404);
      const key = 'invite:'+p.id+':'+friend.id;
      if(this.get(key)) fail('An invite was just sent.',429);
      this.put(key,true,15);
      this.notify(friend.id,p.id,'duel',data.room);
      return json({ok:true});
    }
    if(post && path === '/api/slimo/duel/join') {
      const room = this.get('room:'+data.room);
      if(!room || room.host===p.id) fail('Ask your friend for a fresh invite.',404);
      const id = opaque(), pass = opaque();
      const passKey = 'duel:'+await hash(pass);
      this.store.transactionSync(()=>{
        this.run('DELETE FROM duel_votes WHERE duel IN (SELECT id FROM duels WHERE expires<=?)',Date.now());
        this.run('DELETE FROM duels WHERE expires<=?',Date.now());
        this.run('INSERT INTO duels(id,room,host,guest,expires) VALUES(?,?,?,?,?)',id,data.room,room.host,p.id,Date.now()+7200000);
        this.put(passKey,{id,host:room.host,guest:p.id,room:data.room},45);
      });
      return json({pass,id,host:this.summary(this.player(room.host)),relayTicket:await this.relayTicket(data.room,'guest',p.id)});
    }
    if(post && path === '/api/slimo/duel/accept') {
      if(!TOKEN.test(data.pass || '')) fail('The guest must sign in to Slimo.',403);
      const key = 'duel:'+await hash(data.pass);
      const grant = this.get(key);
      if(grant?.host!==p.id || grant.room!==data.room) fail('The guest’s duel authorization expired.',403);
      this.get(key,true);
      return json({id:grant.id,guest:this.summary(this.player(grant.guest))});
    }
    if(post && path === '/api/slimo/duel/result') {
      const id = String(data.id || ''), vote = data.winner, match = data.match;
      if(!Number.isInteger(match)||match<1||match>1000) fail('Invalid duel number.');
      this.store.transactionSync(()=>{
        const duel = this.one('SELECT * FROM duels WHERE id=? AND expires>?',id,Date.now());
        if(!duel||![duel.host,duel.guest].includes(p.id)||![duel.host,duel.guest,'draw'].includes(vote)) fail('Invalid duel result.',403);
        this.run('INSERT OR IGNORE INTO duel_votes VALUES(?,?,?,?)',id,match,p.id,vote);
        const votes = this.run('SELECT vote FROM duel_votes WHERE duel=? AND match=?',id,match).toArray();
        if(votes.length!==2 || votes[0].vote!==votes[1].vote || votes[0].vote==='draw') return;
        const winner = this.player(votes[0].vote), loser = this.player(votes[0].vote===duel.host?duel.guest:duel.host);
        if(!winner.atomic && loser.owner) {
          this.run('UPDATE players SET atomic=1 WHERE id=?',winner.id);
          this.notify(winner.id,loser.id,'achievement');
        }
      });
      return json({profile:this.summary(this.player(p.id))});
    }
    return json({error:'Unknown account endpoint.'},404);
  }
}
