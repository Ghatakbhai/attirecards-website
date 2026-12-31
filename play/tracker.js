/* Cricket League Legends: score tracker for the physical game.
   This file: first screen, snake draft, auction and single matches. showdown.js and tournament.js hold the other two ways of playing. They load before this file and get its helpers through T (near the end).
   State lives in S (saved on the phone), screens are drawn by render(), every tap runs one function in A.
   The scoring part between the two "engine" lines is unchanged since the first version. */
(function(){
'use strict';
const {CARDS, PIT, PH, img, pimg, BASE} = window.CLL, LOG = window.CLL.log;
const C = {}; CARDS.forEach(c => C[c.id] = c);
const CAP = {bat:3, bowl:3, ar:1};
const RN = {bat:'Batter', bowl:'Bowler', ar:'Allrounder'};
const RNS = {bat:'Batters', bowl:'Bowlers', ar:'Allrounders'};
const low1 = s => s.charAt(0).toLowerCase()+s.slice(1);
const SEAT = ['#c96a00','#5a2ea6','#d41200','#1a67b0','#2c7a34','#b8246a'];
const KEY = 'cll-tracker-v2', HKEY = 'cll-history-v2';   // same names as the first version, so saved matches carry over
const OPEN = 2, STEP = 2, PER = 20;
const wide = matchMedia('(min-width:1000px)'), D = () => wide.matches;

/* ---------- icons ---------- */
const ic = (p,w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w||2.4}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  book:ic('<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5"/><path d="M19 17v4H6.5"/><path d="M9 7h6"/>'),
  home:ic('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
  plus:ic('<path d="M12 5v14M5 12h14"/>',3), minus:ic('<path d="M5 12h14"/>',3), x:ic('<path d="M5 5l14 14M19 5L5 19"/>',3), tick:ic('<path d="M4 13l5 5L20 6"/>',3.4),
  lock:ic('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  share:ic('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>'),
  copy:ic('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
  snake:ic('<path d="M4 6h13a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h13"/><path d="M17 15l3 3-3 3"/>',2.2),
  gavel:ic('<path d="M14 5l5 5M11 8l5 5M12.500 6.500l-6 6 5 5 6-6"/><path d="M8.500 14.500L3 20"/><path d="M13 21h8"/>',2.2),
  duel:ic('<rect x="3" y="5" width="10" height="14" rx="1.500" transform="rotate(-9 8 12)"/><rect x="11" y="5" width="10" height="14" rx="1.500" transform="rotate(9 16 12)"/>',2),
  cup:ic('<path d="M7 4h10v6a5 5 0 0 1-10 0z"/><path d="M7 6H3.500c0 3 1.500 5 4 5M17 6h3.500c0 3-1.500 5-4 5"/><path d="M12 15v4M8 20h8"/>',2.2),
  undo:ic('<path d="M4 9h10a6 6 0 0 1 0 12h-4"/><path d="M8 5L4 9l4 4"/>'),
  wa:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.200-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.3-.4.7-1.300.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.200 5.200 5.200 0 0 0 1.100 2.700 11.800 11.800 0 0 0 4.500 4c1.700.7 2.300.8 3.200.6a2.700 2.700 0 0 0 1.800-1.300 2.200 2.200 0 0 0 .2-1.300c-.1-.1-.3-.2-.5-.3z"/></svg>'
};

/* ---------- utils ---------- */
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isNum = v => typeof v === 'number' && isFinite(v);
const sum = a => a.reduce((x,y)=>x+y,0);
const app = document.getElementById('app');
const cimg = id => img(id);
const seat = (p,s) => { const q = S.m && S.m.seats ? S.m.seats[p] : p;   // inside a tournament everyone keeps their own number and colour
  return `<span class="seat ${s===2?'m':s?'s':''}" style="--c:${SEAT[q%6]}" aria-hidden="true">${s===1?'':q+1}</span>`; };   // 1 = only the colour, 2 = small with its number
const pchip = k => k ? `<span class="pchip ${k}">${PIT[k].name} pitch</span>` : `<span class="pchip H">Pitch hidden</span>`;
const roleOf = id => C[id].role;
const fmtName = f => ({snake:'Snake draft', auction:'Auction', showdown:'Showdown', tour:'Tournament'})[f];
const modes = {};   // showdown and tour, filled near the end of this file
const sub = () => !!S.t;   // true while a match inside a tournament is open: S.m is that match, S.t the tournament
const s1 = (n,w) => `${n} ${w}${n===1?'':'s'}`;
const names = a => a.length<2 ? a.join('') : a.slice(0,-1).join(', ')+' and '+a[a.length-1];
function today(){ return new Date().toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}); }

/* ---------- state ---------- */
let S, H = [];
const ui = {f:'all', sel:null, tab:'cards', kp:0, kf:'all', blk:null, qrole:null, qname:'', who:null, price:OPEN, sheet:null, view:'over', err:''};
function load(){ try{ const r = localStorage.getItem(KEY); if(r){ const o = JSON.parse(r); if(o && o.v===2) return o; } }catch(e){} return null; }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
function loadH(){ try{ H = JSON.parse(localStorage.getItem(HKEY)||'[]')||[]; }catch(e){ H = []; } }
function saveH(){ try{ localStorage.setItem(HKEY, JSON.stringify(H.slice(0,40))); }catch(e){} }
const M = () => S.m;
const N = () => S.m.players.length;
const pn = p => S.m.players[p].name || ('Player '+(p+1));

function newMatch(format){
  return {id:Date.now(), date:today(), format, mode:'cards', overs:format==='tour'?3:6, title:'', players:Array.from({length:format==='tour'?6:4},()=>({name:''})),
    stage:'setup', pitch:null, picks:[], keep:[], sales:[], recycled:{}, retired:[], plays:[], rt:[], done:[], ov:0, saved:false, sample:false, flipSeen:false};
}

/* ============================== engine, unchanged ============================== */
/* ---------- squads ---------- */
function squad(p){
  const m = M();
  if(m.format==='snake') return m.picks.filter(x=>x.p===p).map(x=>x.c);
  const k = m.keep[p]; const kept = (k && k.kept) ? k.kept : [];
  return kept.concat(m.sales.filter(s=>s.who===p && s.c).map(s=>s.c));
}
function counts(p){
  const m = M(), o = {bat:0,bowl:0,ar:0};
  if(m.format==='auction' && m.mode==='quick'){
    const k = m.keep[p]; if(k){ o.bat+=k.cnt.bat; o.bowl+=k.cnt.bowl; o.ar+=k.cnt.ar; }
    m.sales.filter(s=>s.who===p).forEach(s=>o[s.r]++);
  } else squad(p).forEach(id=>o[roleOf(id)]++);
  o.total = o.bat+o.bowl+o.ar; return o;
}
const need = (p,r) => CAP[r] - counts(p)[r];
const isFull = p => counts(p).total >= 7;
/* ---------- snake draft ---------- */
const totalPicks = () => N()*7;
function drafter(i){ const n = N(), r = Math.floor(i/n), pos = i % n; return r%2===0 ? pos : n-1-pos; }
const taken = () => new Set(M().picks.map(x=>x.c));
const canDraft = (p,id) => need(p, roleOf(id)) > 0;

/* ---------- auction ---------- */
function keptCount(p){ const k = M().keep[p]; if(!k) return 0; return M().mode==='quick' ? k.cnt.bat+k.cnt.bowl+k.cnt.ar : k.kept.length; }
function keptCnt(p){ const m=M(), k=m.keep[p], o={bat:0,bowl:0,ar:0}; if(!k) return o; if(m.mode==='quick') return Object.assign(o,k.cnt); k.kept.forEach(id=>o[roleOf(id)]++); return o; }
const perfect = p => { const c = keptCnt(p); return c.bat===3 && c.bowl===3 && c.ar===1; };
const cashOf = p => M().keep[p].optout ? 0 : Math.min(100, PER*(7-keptCount(p)));
const spent = p => sum(M().sales.filter(s=>s.who===p).map(s=>s.price));
const left = p => cashOf(p) - spent(p);
const optout = p => !!(M().keep[p] && M().keep[p].optout);
const eligible = (p,r) => !optout(p) && need(p,r) > 0;
function keepValid(p){
  const k = M().keep[p], c = keptCnt(p), n = keptCount(p);
  if(k.optout) return perfect(p) ? '' : 'Only 3 batters, 3 bowlers and 1 allrounder can sit out.';
  if(c.bat>3 || c.bowl>3 || c.ar>1) return 'At most 3 batters, 3 bowlers and 1 allrounder.';
  if(n<2) return 'Keep at least 2 cards.';
  if(n>6) return perfect(p) ? 'Keeping all 7? Then sit out the auction.' : 'Keep at most 6 cards.';
  return '';
}
function poolIds(){
  const m = M(), used = new Set();
  m.keep.forEach(k => k && k.kept && k.kept.forEach(id=>used.add(id)));
  m.sales.forEach(s => s.c && used.add(s.c));
  m.retired.forEach(id => used.add(id));
  return CARDS.map(c=>c.id).filter(id=>!used.has(id));
}
function neediest(r){
  const cand = M().players.map((_,p)=>p).filter(p=>eligible(p,r));
  cand.sort((a,b)=> counts(a).total-counts(b).total || left(a)-left(b) || a-b);
  return cand;
}
const auctionDone = () => M().players.every((_,p)=> optout(p) || isFull(p));

/* ---------- match engine ---------- */
const O = () => M().overs;
const maxUses = () => M().overs===6 ? 2 : 1;
const revealIdx = () => M().overs===6 ? 2 : 1;
const phaseOf = o => M().overs===6 ? Math.floor(o/2) : o;
const blind = o => M().format==='snake' && o < revealIdx();
function ensureOver(o){
  const m = M();
  if(!m.plays[o]) m.plays[o] = m.players.map(()=>({bat:null,bwl:null}));
  if(!m.rt[o]) m.rt[o] = m.players.map(()=>({bat:null,bwl:null}));
}
function usesOf(p,id,skipO,skipSlot){
  let n = 0; const m = M();
  m.plays.forEach((ov,o)=>{ if(!ov) return; const x = ov[p]; if(!x) return;
    ['bat','bwl'].forEach(s=>{ if(x[s]===id && !(o===skipO && s===skipSlot)) n++; }); });
  return n;
}
function cardRating(id,slot,o){
  const m = M(); if(!id || !m.pitch) return null;
  const c = C[id], pi = PIT[m.pitch].i, ph = phaseOf(o);
  if(slot==='bat') return c.bat ? c.bat[pi][ph] : null;
  return c.bowl ? c.bowl[pi][ph] : null;
}
function rating(o,p,slot){
  const m = M();
  if(m.mode==='quick'){ const r = m.rt[o] && m.rt[o][p]; const v = r ? r[slot] : null; return isNum(v) ? v : null; }
  const x = m.plays[o] && m.plays[o][p]; return x ? cardRating(x[slot],slot,o) : null;
}
function filled(o){
  const m = M();
  if(m.mode==='quick') return m.players.every((_,p)=>rating(o,p,'bat')!=null && rating(o,p,'bwl')!=null);
  return !!m.plays[o] && m.players.every((_,p)=>m.plays[o][p].bat && m.plays[o][p].bwl);
}
function slotScore(o,slot){
  const v = M().players.map((_,p)=>rating(o,p,slot));
  if(v.some(x=>x==null)) return null;
  const low = Math.min(...v);          // lowest rating (ties included) scores 0
  return {v, low, pts:v.map(x=>x-low)};
}
function overScore(o){ const a = slotScore(o,'bat'), b = slotScore(o,'bwl'); return (a && b) ? {bat:a,bwl:b} : null; }
function totals(){
  const m = M(), t = m.players.map(()=>({bat:0,bwl:0,total:0,last:0}));
  let pending = 0, lastDone = -1;
  for(let o=0;o<O();o++){
    if(!m.done[o]) continue;
    const s = overScore(o);
    if(!s){ pending++; continue; }
    lastDone = o;
    m.players.forEach((_,p)=>{ t[p].bat += s.bat.pts[p]; t[p].bwl += s.bwl.pts[p]; t[p].total += s.bat.pts[p]+s.bwl.pts[p]; });
  }
  if(lastDone>=0){ const s = overScore(lastDone); m.players.forEach((_,p)=> t[p].last = s.bat.pts[p]+s.bwl.pts[p]); }
  return {t, pending};
}
const allDone = () => { for(let o=0;o<O();o++){ if(!M().done[o] || !overScore(o)) return false; } return true; };
const needFlip = () => M().format==='snake' && !M().pitch && M().ov >= revealIdx();
/* ============================== end of engine ============================== */

/* ---------- player of the match ----------
   The card that earned the most points for its owner over the whole match.
   Level on points: the card in the winning squad, then the one with the bigger single score, then the one that got there first.
   When ratings were typed in, the cards are not known: the best single score wins, and the card is found from its rating. */
function matchCards(){
  const m = M(), by = {}, list = [];
  if(m.mode!=='cards') return list;
  for(let o=0;o<O();o++){ const sc = overScore(o); if(!sc) continue;
    m.players.forEach((_,p)=>['bat','bwl'].forEach(s=>{ const id = m.plays[o][p][s], k = p+'|'+id;
      if(!by[k]) list.push(by[k] = {p, id, v:0, n:0, best:0, plays:[]});
      const c = by[k], pts = sc[s].pts[p]; c.v += pts; c.n++; c.best = Math.max(c.best,pts); c.plays.push({o, s, r:sc[s].v[p], pts}); })); }
  return list;
}
function sameRating(o,s,r){ return CARDS.filter(c=>cardRating(c.id,s,o)===r).map(c=>c.id); }
function potmOf(winners, cards){
  const m = M(), rank = (a,b) => b.v-a.v || winners.includes(b.p)-winners.includes(a.p) || b.best-a.best;
  if(m.mode==='cards'){ const l = cards.slice().sort(rank); return l.length && l[0].v>0 ? Object.assign({next:l.slice(1,4).filter(x=>x.v>0)}, l[0]) : null; }
  const l = [];
  for(let o=0;o<O();o++){ const sc = overScore(o); if(!sc) continue;
    m.players.forEach((_,p)=>['bat','bwl'].forEach(s=>l.push({p, v:sc[s].pts[p], best:sc[s].pts[p], plays:[{o, s, r:sc[s].v[p], pts:sc[s].pts[p]}]}))); }
  l.sort(rank); const t = l[0]; if(!t || t.v<=0) return null;
  const x = t.plays[0], ids = sameRating(x.o, x.s, x.r);
  return Object.assign({next:[], ids, id: ids.length===1 ? ids[0] : ids.includes(m.potmCard) ? m.potmCard : null}, t);
}

/* ---------- drawing ----------
   Every screen is written as text, then only the parts that differ are changed on the page. So pictures never reload, lists keep their place and small transitions can run. */
function patch(o,n){
  if(o.nodeType===3){ if(o.nodeValue!==n.nodeValue) o.nodeValue = n.nodeValue; return; }
  if(o.nodeType!==1) return;
  for(const a of [...o.attributes]) if(!n.hasAttribute(a.name)) o.removeAttribute(a.name);
  for(const a of n.attributes) if(o.getAttribute(a.name)!==a.value) o.setAttribute(a.name, a.value);
  if(o.nodeName==='INPUT'){ const v = n.getAttribute('value')||''; if(o.value!==v) o.value = v; }
  if(o.nodeName!=='svg') morph(o,n); else if(o.innerHTML!==n.innerHTML) o.innerHTML = n.innerHTML;
}
function morph(from,to){
  const b = [...to.childNodes];
  b.forEach((n,i)=>{ const o = from.childNodes[i];
    if(!o) from.appendChild(n);
    else if(o.nodeType===n.nodeType && o.nodeName===n.nodeName && (o.nodeType!==1 || (o.dataset.k===n.dataset.k && (o.nodeName!=='IMG' || o.getAttribute('src')===n.getAttribute('src'))))) patch(o,n);
    else from.replaceChild(n,o); });
  while(from.childNodes.length>b.length) from.lastChild.remove();
}
function draw(el,h){ const t = document.createElement('template'); t.innerHTML = h; morph(el,t.content); }

const TINT = {night:'#14224a',felt:'#8c1708',draft:'#3b1a78',auction:'#1a130f',G:'#9bcb52',D:'#d9a453',F:'#ecd3a2',win:'#ffc527'};
function sceneOf(){
  const m = S.m; if(S.view==='home' || !m || m.stage==='setup') return 'night';
  if(m.stage==='draft') return 'draft'; if(m.stage==='keep'||m.stage==='auction') return 'auction'; if(m.stage==='result') return 'win';
  if(modes[m.format]) return modes[m.format].scene(m);
  return m.pitch || 'night';
}
function render(){
  const m = S.m, sc = sceneOf();
  document.body.dataset.scene = sc; document.querySelector('meta[name=theme-color]').content = document.documentElement.style.background = TINT[sc];
  let h;
  if(S.view==='home' || !m) h = renderHome();
  else if(m.stage==='setup') h = renderSetup();
  else if(m.stage==='draft') h = renderDraft();
  else if(m.stage==='keep') h = renderKeep();
  else if(m.stage==='auction') h = renderAuction();
  else if(m.stage==='match') h = renderMatch();
  else if(modes[m.format]) h = modes[m.format].render(m);
  else h = renderResult();
  draw(app, topbar()+h);
  renderSheet();
  save();
  afterRender();
}
function topbar(){
  const m = S.m, inPlay = S.view!=='home' && m;
  const brand = `<img src="${BASE}img/icon.webp" width="111" height="141" alt=""><i></i>`;
  return `<header class="top">${inPlay
      ? `<button class="logo" data-k="in" data-a="home" aria-label="Score tracker home">${brand}</button><p class="ttl">${fmtName(sub()?'tour':m.format)}<small>${m.stage==='setup'?'New game':sub()?esc(m.where):m.format==='showdown'?`Hand ${m.handNo}`:m.format==='tour'?'6 players':m.overs+' overs'}</small></p>`
      : `<a class="logo" data-k="out" href="https://attirecards.com/" aria-label="ATTIRE Cards website">${brand}</a><p class="ttl">Score tracker</p>`}
    <button class="tbtn" data-a="rules">${I.book}<span>Rules</span></button>
    ${inPlay?`<button class="tbtn ic" data-a="home" aria-label="Home">${I.home}</button>`:''}
  </header>`;
}
function foot(){
  const log = LOG.exists() ? `<br>We count matches to improve the game, never names. <button data-a="logtoggle">${LOG.isOff()?'Count my matches again':'Don’t count mine'}</button>` : '';
  return `<footer class="foot">Scores save on this phone.${log}<br>Cricket League Legends™ by <a href="https://attirecards.com/">ATTIRE Cards</a>. Cash and points in the game have no money value.</footer>`;
}
const page = (k,h) => `<main class="wrap" data-k="${k}">${h}${foot()}</main>`;

/* ---------- home ---------- */
const tile = (f,cls,icon,t,d) => `<button class="fmt ${cls}" data-a="new" data-f="${f}">${icon}<b>${t}</b><small>${d}</small></button>`;
const histLine = x => x.format==='tour' ? 'Tournament, 6 players' : x.format==='showdown' ? `Showdown, ${s1(x.hands||0,'hand')}` : `${fmtName(x.format)}, ${x.overs} overs${x.pitch?', '+low1(PIT[x.pitch].full):''}`;
function renderHome(){
  const m = S.t || S.m, live = m && m.stage!=='setup' && m.stage!=='result';
  const hist = H.length ? `<section class="panel"><div class="spread"><h2>Finished games</h2><button class="link" data-a="histclear">Clear all</button></div><div>${H.map((x,i)=>`<button class="histrow" data-a="histopen" data-i="${i}">
      <span><b>${esc(x.winner)} won${x.title?`: ${esc(x.title)}`:''}</b><small>${esc(x.date)}. ${histLine(x)}</small></span><span class="sc num">${x.top==null?'':x.top}</span></button>`).join('')}</div></section>` : '';
  return page('home', `<div class="homegrid"><div class="hero"><h1><span>You play.</span> <span>We count.</span></h1><img src="${BASE}img/stadium.webp" width="720" height="593" alt="A paper stadium filled with Cricket League Legends cards" fetchpriority="high"></div>
    <div class="stack">
      ${live?`<section class="panel"><div><h2>Game in progress</h2><p class="hint" style="margin-top:6px">${fmtName(m.format)} with ${esc(names(m.players.map((x,p)=>x.name||'Player '+(p+1))))}</p></div><button class="btn go big wide" data-a="resume">Continue</button></section>`:''}
      <div class="stack tight"><p class="lead">Play with the real cards. The tracker adds the points and names the winner.</p>
      <div class="pickfmt">${tile('snake','snake',I.snake,'Snake draft','Pick your 7, one by one')}${tile('auction','auction',I.gavel,'Auction','Keep, sell and outbid')}${tile('showdown','showdown',I.duel,'Showdown','Raise, bluff or fold')}${tile('tour','tour',I.cup,'Tournament','6 players, one cup')}</div></div>
      ${hist}
    </div></div>`);
}

/* ---------- set-up ---------- */
const segb = (a,v,cur,t,d) => `<button data-a="${a}" data-v="${v}" aria-pressed="${cur}">${t}<small>${d}</small></button>`;
function renderSetup(){
  const m = M(), f = m.format, sn = f==='snake', tour = f==='tour', fixed = tour;
  const order = sn ? 'Player 1 picks first. The order turns around every round.' : f==='showdown' ? 'Enter the players in the order they sit. Player 1 deals first.' : tour ? 'A tournament always has 6 players. The groups are drawn next.' : '';
  const go = {snake:m.mode==='cards'?'Start the draft':'Start the match', auction:'Deal the cards', showdown:'Start the game', tour:'Draw the groups'}[f];
  return page('setup', `<div class="stack narrow"><section class="panel"><h2>New ${low1(fmtName(f))}</h2>
      <div><p class="lab">${sn?'Players, in pick order':'Players'}</p>
      <div class="stack tight">${m.players.map((pl,i)=>`<div class="prow ${fixed?'fixed':''}">${seat(i)}
        <input class="t" id="pn-${i}" data-in="pname" data-i="${i}" maxlength="16" placeholder="Player ${i+1}" value="${esc(pl.name)}" autocomplete="off" aria-label="Name of player ${i+1}">
        ${fixed?'':`<button class="xbtn" data-a="delp" data-i="${i}" aria-label="Remove player ${i+1}" ${m.players.length<=2?'disabled':''}>${I.x}</button>`}</div>`).join('')}
      ${ui.err?`<p class="err" role="alert">${esc(ui.err)}</p>`:''}${m.players.length<6&&!fixed?`<div><button class="btn sm" data-a="addp">${I.plus}Add player</button></div>`:''}</div>
      ${order?`<p class="hint" style="margin-top:10px">${order}</p>`:''}</div>
      ${modes[f] ? modes[f].setup(m) : `<div><p class="lab">Length</p><div class="seg" role="group" aria-label="Overs">${segb('seto',3,m.overs===3,'3 overs','Each card once')}${segb('seto',6,m.overs===6,'6 overs','Each card twice')}</div></div>
      <div><p class="lab">How do you want to score?</p><div class="seg" role="group" aria-label="Scoring">${segb('setm','cards',m.mode==='cards','Tap the cards','Ratings filled in')}${segb('setm','quick',m.mode==='quick','Type ratings','Read off the card')}</div>
      <p class="hint" style="margin-top:9px">${m.mode==='cards'
        ? (sn?'Log each pick once, then tap the two cards each player puts down every over.':'Log what each player keeps and buys, then tap the cards played every over.')
        : (sn?'Skip the draft log. Every over, type each player’s two ratings.':'Enter how many cards each player kept, run the auction, then type the ratings.')}</p></div>`}
      <label><span class="lab" style="display:block">Game name, if you want one</span><input class="t" data-in="title" maxlength="40" placeholder="Diwali night decider" value="${esc(m.title)}"></label>
      <button class="btn go big wide" data-a="start">${go}</button>
      <div><button class="link" data-a="sample">See a sample ${f==='tour'?'tournament':'game'} first</button></div>
    </section></div>`);
}

/* ---------- draft ---------- */
const chips = (act,cur,a) => `<div class="chips">${a.map(([k,l,n])=>`<button class="chip" data-a="${act}" data-v="${k}" aria-pressed="${cur===k}">${l}${n==null?'':` <small>${n}</small>`}</button>`).join('')}</div>`;
const cols = (main,side) => `<div class="cols"><div class="stack">${main}</div><aside class="aside">${side}</aside></div>`;
function needsHTML(p){
  const c = counts(p);
  return `<div class="needs">${['bat','bowl','ar'].map(r=>`<span class="need ${c[r]>=CAP[r]?'full':''}">${RNS[r]} ${c[r]}/${CAP[r]}</span>`).join('')}</div>`;
}
function renderDraft(){
  const m = M(), i = m.picks.length, done = i >= totalPicks(), tk = taken();
  if(done){
    const b = `<section class="panel"><h2>Every squad is ready</h2><p>Draw one pitch card and place it <b>face down</b>. You flip it at the start of over ${revealIdx()+1}.</p>
      <img class="back" src="${BASE}img/back.webp" width="300" height="424" alt="Back of a Cricket League Legends card">
      <button class="btn go big wide" data-a="tomatch">Start the match</button><button class="link" data-a="undopick">Undo the last pick</button></section>`;
    return page('drafted', D() ? cols(b, squadsPanel(-1)) : `<div class="stack">${b}${squadsPanel(-1)}</div>`);
  }
  const p = drafter(i), n = N(), round = Math.floor(i/n)+1;
  const nxt = [1,2].map(k=>i+k<totalPicks()?pn(drafter(i+k)):null).filter(Boolean);
  const avail = CARDS.filter(c=>!tk.has(c.id)), cnt = r => avail.filter(c=>c.role===r).length;
  const list = avail.filter(c=>ui.f==='all'||c.role===ui.f);
  if(ui.sel && (tk.has(ui.sel) || !canDraft(p,ui.sel))) ui.sel = null;
  const c0 = counts(p);
  const clock = `<div class="clock"><p class="meta">Round ${round} of 7, pick ${i+1} of ${totalPicks()}</p><h2>${esc(pn(p))} to pick</h2><div class="bar"><i style="transform:scaleX(${(i/totalPicks()).toFixed(3)})"></i></div>
      <p class="meta">${nxt.length?`Next: ${esc(nxt.join(', then '))}`:'Last pick of the draft'}</p></div>`;
  const grid = `<section class="panel">${chips('filt',ui.f,[['all','All',avail.length],['bat','Batters',cnt('bat')],['bowl','Bowlers',cnt('bowl')],['ar','Allrounders',cnt('ar')]])}
      <div class="cgrid">${list.map(c=>{const ok=canDraft(p,c.id);return `<button class="cbtn ${ok?'':'off'}" data-k="${c.id}" data-a="dsel" data-id="${c.id}" aria-pressed="${ui.sel===c.id}" ${ok?'':`aria-disabled="true"`} aria-label="${esc(c.nick)}, ${low1(RN[c.role])}">${cimg(c.id)}${ok?'':`<span class="tag">${RNS[c.role]} full</span>`}</button>`;}).join('')}</div>
      <p class="hint">The pitch is still hidden, so cards that are strong on every row are safest. Press and hold a card to see it bigger.</p></section>`;
  const selbar = ui.sel ? `<div class="selbar" data-k="sel">${cimg(ui.sel)}<span><b>${esc(C[ui.sel].nick)}</b><small>for ${esc(pn(p))}</small></span><button class="btn go" data-a="dpick">Draft</button></div>`
    : `<div class="selbar" data-k="idle">${seat(p)}<span><b>${esc(pn(p))}, tap a card</b><small>Needs ${needText(c0)}</small></span>${i>0?`<button class="btn sm" data-a="undopick" aria-label="Undo ${esc(C[m.picks[i-1].c].nick)} for ${esc(pn(m.picks[i-1].p))}">Undo</button>`:'<span></span>'}</div>`;
  if(D()) return page('draft', cols(clock+grid+selbar, squadsPanel(p)));
  const tabs = tabbar('tab',ui.tab==='squads'?'squads':'cards',[['cards','Pick a card'],['squads','Squads']]);
  return page('draft', `<div class="stack">${clock}${tabs}${ui.tab==='squads'?squadsPanel(p):grid+selbar}</div>`);
}
const needText = c => { const a = [['bat','batter'],['bowl','bowler'],['ar','allrounder']].filter(([r])=>c[r]<CAP[r]).map(([r,w])=>s1(CAP[r]-c[r],w)); return a.length ? names(a) : 'nothing more'; };
const tabbar = (act,cur,a) => `<div class="tabs" role="tablist">${a.map(([k,l])=>`<button role="tab" data-a="${act}" data-v="${k}" aria-selected="${cur===k}">${l}</button>`).join('')}</div>`;
const ROWS = 'bat ar bowl';
function squadsPanel(cur){
  return `<section class="panel" data-k="squads"><div class="spread"><h2>Squads</h2><span class="hint">Open to everyone</span></div><div>${M().players.map((_,p)=>{
    const sq = squad(p).slice().sort((a,b)=>ROWS.indexOf(roleOf(a))-ROWS.indexOf(roleOf(b)));
    return `<div class="sq ${p===cur?'on':''}"><div class="hd">${seat(p)}<b>${esc(pn(p))}</b><span class="num">${counts(p).total}/7</span></div>
      <div class="minis">${sq.map(id=>`<button data-a="zoom" data-id="${id}" aria-label="See ${esc(C[id].nick)}">${cimg(id)}</button>`).join('')}${'<span class="empty"></span>'.repeat(Math.max(0,7-sq.length))}</div>
      ${counts(p).total<7?needsHTML(p):''}</div>`;}).join('')}</div></section>`;
}

/* ---------- keep and discard ---------- */
const homeList = () => `<div class="homes">${M().players.map((_,p)=>`<span>${seat(p,1)}<b>${esc(pn(p))}</b>${pchip(M().home[p])}</span>`).join('')}</div>`;
function pitchPicker(act){
  const m = M();
  return `<div class="pitches">${['G','D','F'].map(k=>`<button data-a="${act}" data-v="${k}" aria-pressed="${m.pitch===k}" aria-label="${PIT[k].full}">${pimg(k)}</button>`).join('')}</div>`;
}
function renderKeep(){
  const m = M(), tour = m.format==='tour', doneN = m.players.filter((_,q)=>m.keep[q].done).length, allK = doneN===N();
  const step1 = tour ? `<section class="panel"><h2>Deal 7 cards each</h2><p>All 42 cards go out. You play on your own pitch and on both rivals’ pitches.</p>${homeList()}</section>` : `<section class="panel"><h2>Which pitch is it?</h2><p>Deal 7 cards to every player. Then flip one pitch card and tap it here.</p>${pitchPicker('kpitch')}${m.pitch?`<p class="hint"><b>${PIT[m.pitch].full}.</b> ${PIT[m.pitch].note}</p>`:''}</section>`;
  const p = Math.min(ui.kp, N()-1), k = m.keep[p];
  let body, kbar = '';
  if(m.mode==='quick'){
    body = `<div>${m.players.map((_,q)=>{const kk=m.keep[q], e=keepValid(q);return `<div class="krow">
      <div class="spread"><span class="row">${seat(q)}<b>${esc(pn(q))}</b></span><span class="need ${kk.done?'full':''}">${kk.optout?'Sits out':`${cashOf(q)} cash`}</span></div>
      <div class="steppers">${['bat','bowl','ar'].map(r=>`<div class="stp"><span>${kk.cnt[r]} ${low1(kk.cnt[r]===1?RN[r]:RNS[r])}</span><button data-a="qk" data-p="${q}" data-r="${r}" data-d="-1" aria-label="One ${low1(RN[r])} less" ${kk.optout||!kk.cnt[r]?'disabled':''}>${I.minus}</button><button data-a="qk" data-p="${q}" data-r="${r}" data-d="1" aria-label="One ${low1(RN[r])} more" ${kk.optout||kk.cnt[r]>=CAP[r]?'disabled':''}>${I.plus}</button></div>`).join('')}</div>
      <p class="hint">${keptCount(q)} kept, ${kk.optout?0:7-keptCount(q)} discarded.${e&&!kk.optout?` <b>${esc(e)}</b>`:''}</p>
      ${perfect(q)?`<div><button class="btn sm" data-a="optout" data-p="${q}">${kk.optout?'Join the auction after all':'Sit out the auction'}</button></div>`:''}</div>`;}).join('')}</div>`;
  } else {
    const others = new Set(); m.players.forEach((_,q)=>{ if(q!==p) m.keep[q].kept.forEach(id=>others.add(id)); });
    const list = CARDS.filter(c=>!others.has(c.id) && (ui.kf==='all'||c.role===ui.kf)), kc = keptCnt(p), e = keepValid(p);
    body = `<div class="chips">${m.players.map((_,q)=>`<button class="chip" data-a="kp" data-v="${q}" aria-pressed="${q===p}">${esc(pn(q))}${m.keep[q].done?' <small>done</small>':''}</button>`).join('')}</div>
      <p>Tap the 2 to 6 cards <b>${esc(pn(p))}</b> keeps. Every discard earns 20 cash.${tour?` Home: <b>${low1(PIT[m.home[p]].full)}</b>.`:''}</p>
      ${chips('kfilt',ui.kf,[['all','All'],['bat',`Batters`,`${kc.bat}/3`],['bowl','Bowlers',`${kc.bowl}/3`],['ar','Allrounders',`${kc.ar}/1`]])}
      <div class="cgrid">${list.map(c=>{const on=k.kept.includes(c.id), full=!on&&kc[c.role]>=CAP[c.role];return `<button class="cbtn ${full||k.optout?'off':''}" data-k="${c.id}" data-a="ktog" data-id="${c.id}" aria-pressed="${on}" aria-label="${esc(c.nick)}">${cimg(c.id)}${on?`<span class="tick">${I.tick}</span>`:''}${full?`<span class="tag">${RNS[c.role]} full</span>`:''}</button>`;}).join('')}</div>
      ${e&&keptCount(p)>0&&!k.optout?`<p class="err">${esc(e)}</p>`:''}
      ${perfect(p)?`<div><button class="btn sm" data-a="optout" data-p="${p}">${k.optout?'Join the auction after all':'Sit out the auction'}</button></div>`:''}`;
    kbar = `<div class="selbar">${seat(p)}<span><b>${esc(pn(p))}: ${k.optout?'sits out':cashOf(p)+' cash'}</b><small>${keptCount(p)} kept, ${k.optout?0:7-keptCount(p)} discarded</small></span>
        <button class="btn ${k.done?'':'go'}" data-a="kdone" ${keepValid(p)?'disabled':''}>${k.done?'Saved':'Done'}</button></div>`;
  }
  const step2 = `<section class="panel"><div class="spread"><h2>Keep and discard</h2><span class="hint">${doneN} of ${N()} done</span></div>${body}</section>`;
  const ready = (tour || !!m.pitch) && allK;
  const go = `<button class="btn go big wide" data-a="toauction" ${ready?'':'disabled'}>${!tour&&!m.pitch?'Tap the pitch card first':!allK?`${s1(N()-doneN,'player')} still to finish`:'Start the auction'}</button>`;
  return page('keep', `<div class="stack narrow"><img class="scene" src="${BASE}img/table.webp" width="900" height="621" alt="Five friends around the auction table">${step1}${step2}${kbar}${go}</div>`);
}

/* ---------- auction ---------- */
/* one tile per player: number, name, cards, cash left of the starting cash, and what is still needed.
   Between lots the tiles are only for reading. While a card is for sale the same tiles are the buttons to tap the winner, so nothing is shown twice. */
const KIND = {bat:'bat',bowl:'bowl',ar:'allrounder'};
function purse(p,role){
  const m = M(), out = optout(p), full = isFull(p), l = left(p), c = counts(p), home = m.home ? `<i class="hp ${m.home[p]}">${PIT[m.home[p]].name}</i>` : '';
  const needs = ['bat','bowl','ar'].filter(r=>need(p,r)>0).map(r=>need(p,r)+' '+KIND[r]).join(', ');
  const can = role && eligible(p,role) && l>=OPEN, on = role && ui.who===p;
  const line = out ? 'Sits out' : full ? 'Squad is full' : role && !eligible(p,role) ? `Has enough ${low1(RNS[role])}` : role && l<OPEN ? 'Out of cash' : `Needs ${needs}`;
  const after = on && ui.price!=null && ui.price<=l;   // the chosen winner's tile shows what is left after paying
  const body = `<span class="nm">${seat(p,2)}<b>${esc(pn(p))}</b><span class="num">${c.total}/7</span></span><span class="tt num">${after?l-ui.price:l}<small>${after?'left after this':`of ${cashOf(p)} cash`}</small></span><span class="nd"><span>${line}</span>${home}</span>`;
  return role ? `<button class="purse" data-a="who" data-p="${p}" aria-pressed="${!!on}" ${can?'':'disabled'}>${body}</button>` : `<div class="purse ${out||full?'done':l<OPEN?'low':''}">${body}</div>`;
}
const purses = role => `<div class="purses n${N()}">${M().players.map((_,p)=>purse(p,role)).join('')}</div>`;
function renderAuction(){
  const m = M(), done = auctionDone(), q = m.mode==='quick';
  if(ui.blk && !poolIds().includes(ui.blk)) ui.blk = null;
  const role = q ? ui.qrole : (ui.blk ? roleOf(ui.blk) : null);
  let block;
  if(done){
    block = `<section class="panel" data-k="over"><h2>Every squad is full</h2><p>The auction is over. Leftover cash has no use in the match.${m.pitch?` You play on the ${low1(PIT[m.pitch].full)}.`:' These squads stay the same for the whole tournament.'}</p><button class="btn go big wide" data-a="tomatch">${m.format==='tour'?'Go to the matches':'Start the match'}</button></section>`;
  } else if(!role && q){
    block = `<section class="panel" data-k="type"><h2>What was turned over?</h2><div class="seg">${['bat','bowl','ar'].map(r=>`<button data-a="qrole" data-v="${r}" aria-pressed="false">${RN[r]}<small>${m.players.filter((_,p)=>eligible(p,r)).length} can bid</small></button>`).join('')}</div></section>`;
  } else if(!role){
    const pool = poolIds(), list = pool.filter(id=>ui.f==='all'||roleOf(id)===ui.f), cnt = r => pool.filter(id=>roleOf(id)===r).length;
    const un = pool.filter(id=>!m.players.some((_,p)=>eligible(p,roleOf(id)))).length;
    block = `<section class="panel" data-k="pool"><h2>Turn over a card</h2><p>Shuffle the pool face down, turn over the top card and tap it here.</p>
      ${un?`<div class="note spread"><span>Nobody can use ${s1(un,'card')} in the pool.</span><button class="btn sm" data-a="retireall">Set aside</button></div>`:''}
      ${chips('filt',ui.f,[['all','All',pool.length],['bat','Batters',cnt('bat')],['bowl','Bowlers',cnt('bowl')],['ar','Allrounders',cnt('ar')]])}
      <div class="cgrid">${list.map(id=>{const any=m.players.some((_,p)=>eligible(p,roleOf(id))), rc=m.recycled[id]||0;
        return `<button class="cbtn ${any?'':'off'}" data-k="${id}" data-a="blk" data-id="${id}" aria-label="${esc(C[id].nick)}">${cimg(id)}${!any?'<span class="tag">Nobody needs it</span>':rc?`<span class="tag">Unsold ${rc===1?'once':rc+' times'}</span>`:''}</button>`;}).join('')}</div></section>`;
  } else {
    const elig = m.players.map((_,p)=>p).filter(p=>eligible(p,role)), afford = elig.filter(p=>left(p)>=OPEN);
    const rc = (!q && m.recycled[ui.blk]) || 0, nd = neediest(role), who = nd.length ? esc(pn(nd[0])) : '';
    let sug = '';
    if(!elig.length) sug = `<div class="note"><p>Every squad already has enough ${low1(RNS[role])}.</p><button class="btn sm" style="margin-top:8px" data-a="retire">Set the card aside</button></div>`;
    else if(!afford.length) sug = `<div class="note"><p>Nobody has ${OPEN} cash left. <b>${who}</b> needs it most and gets it free.</p><button class="btn sm go" style="margin-top:8px" data-a="assign" data-p="${nd[0]}" data-v="0">Give it to ${who}</button></div>`;
    else if(rc>=1){ const pay = left(nd[0])>=OPEN?OPEN:0; sug = `<div class="note"><p>Unsold before. If nobody bids again, <b>${who}</b> needs it most and takes it ${pay?`for ${pay}`:'free'}.</p><button class="btn sm" style="margin-top:8px" data-a="assign" data-p="${nd[0]}" data-v="${pay}">Give it to ${who}</button></div>`; }
    if(ui.who!=null && !elig.includes(ui.who)) ui.who = null;
    const sp = saleProblem(role), c = q ? null : C[ui.blk];
    const rates = (a,w) => `<div class="rt num">${a[PIT[m.pitch].i].map((v,k)=>`<span><b>${v}</b>${PH[k]}</span>`).join('')}</div>${w?`<p class="hint">${w}</p>`:''}`;
    block = `<section class="panel" data-k="lot"><div class="block ${N()>4?'sm':''}">${q?`<span class="noart"></span>`:`<button data-a="zoom" data-id="${ui.blk}" aria-label="See ${esc(c.nick)} bigger">${cimg(ui.blk)}</button>`}
        <div><p class="hint">Lot ${m.sales.length+1}, ${low1(RN[role])}</p><h2>${q?RN[role]+' for sale':esc(c.nick)}</h2>${!q&&m.pitch?(c.bat?rates(c.bat,c.bowl?'batting':''):'')+(c.bowl?rates(c.bowl,c.bat?'bowling':''):''):''}<button class="link" data-a="unblk">Not this card</button></div></div>
      ${q?`<label><span class="lab" style="display:block">Card name, if you want it in the list</span><input class="t" data-in="qname" maxlength="24" placeholder="Boom" value="${esc(ui.qname)}"></label>`:''}
      ${sug}
      ${elig.length?`<div><p class="lab">1. Tap who won</p>${purses(role)}</div>
      <div class="stack tight"><p class="lab" style="margin:0">2. Set the price</p>
      <div class="price"><button data-a="pr" data-d="-${STEP}" aria-label="${STEP} less">${I.minus}</button><input id="price" class="num" data-in="price" inputmode="numeric" maxlength="3" value="${ui.price==null?'':ui.price}" aria-label="Winning bid"><button data-a="pr" data-d="${STEP}" aria-label="${STEP} more">${I.plus}</button></div>
      <div class="quick">${[10,20,30,40].map(v=>`<button class="chip" data-a="prs" data-v="${v}">${v}</button>`).join('')}<button class="chip" data-a="prs" data-v="all" ${ui.who==null?'disabled':''}>All</button></div>
      ${sp.msg?`<p class="err" role="alert">${esc(sp.msg)}</p>`:''}${sp.after?`<p class="hint">${sp.after}</p>`:''}
      <div class="cta ${sp.ok?'':'off'}"><button class="btn go big wide" data-a="sell" ${sp.ok?'':'disabled'}>${esc(sp.label)}</button></div>
      <button class="btn wide" data-a="nobid">Nobody bid, back to the pool</button></div>`:''}</section>`;
  }
  const log = `<section class="panel" data-k="log"><div class="spread"><h2>Sold</h2><span class="hint">${s1(m.sales.length,'card')}</span></div>${m.sales.length?`<div>${m.sales.map((s,k)=>({s,k})).reverse().map(({s,k})=>`<div class="sale">${s.c?cimg(s.c):`<span class="rimg">${({bat:'Bat',bowl:'Bowl',ar:'AR'})[s.r]}</span>`}<span><b>${esc(s.c?C[s.c].nick:(s.nm||RN[s.r]))}</b><small>${seat(s.who,1)} ${esc(pn(s.who))}${s.how==='free'?', nobody could pay':s.how==='floor'?', needed it most':''}</small></span><span class="p num">${s.price===0?'Free':s.price}</span><button class="xbtn" style="height:44px" data-a="unsell" data-k="u${k}" data-n="${k}" aria-label="Undo this sale">${I.x}</button></div>`).join('')}</div>`:`<p class="hint">Sold cards are listed here. You can undo any of them.</p>`}
    ${m.retired.length?`<p class="hint">Set aside: ${esc(names(m.retired.map(id=>C[id].nick)))}. <button class="link" data-a="unretire">Undo</button></p>`:''}</section>`;
  const back = `<div><button class="btn sm line" data-a="tokeep">Back to keep and discard</button></div>`;
  const board = role && !done ? '' : purses();   // while a card is for sale, the tiles are inside the panel
  if(D()) return page('auction', cols(block+log+back, board+(!q?squadsPanel(-1):'')));
  const tab = ui.tab==='squads' && !q;
  return page('auction', `<div class="stack">${!q?tabbar('tab',tab?'squads':'cards',[['cards','Auction'],['squads','Squads']]):''}${tab?squadsPanel(-1):board+block+log+back}</div>`);
}
function saleProblem(role){
  const w = ui.who, pr = ui.price;
  if(w==null) return {ok:false,label:'Tap who won the bid'};
  if(pr==null) return {ok:false,label:'Enter the winning bid'};
  const l = left(w);
  if(pr>l) return {ok:false,label:'Too much',msg:`${pn(w)} has only ${l} cash left. The previous top bidder wins.`};
  if(pr<OPEN) return {ok:false,label:'Too low',msg:`Bidding opens at ${OPEN}.`};
  const after = l-pr, n = 7-counts(w).total-1;
  const aft = n>0&&after<OPEN*n ? `<b>${esc(pn(w))}</b> would have ${after} cash left for ${s1(n,'more card')}. That may not be enough.` : '';
  return {ok:true,label:`Sold to ${pn(w)} for ${pr}`,after:aft,msg:pr%2!==0?`Raises are at least ${STEP}, so the price is usually an even number. Check it.`:''};
}

/* ---------- match ---------- */
function standings(strip){
  const {t,pending} = totals(), m = M(), mx = Math.max(...t.map(x=>x.total)), any = m.done.some(Boolean) && t.some(x=>x.total>0);
  if(strip) return `<div class="standbar" id="standbox" data-k="stand"><div class="tagrow" aria-label="Totals so far">${m.players.map((_,p)=>`<div class="tag2 ${any&&t[p].total===mx?'lead':''}"><span class="nm">${esc(pn(p))}</span><span class="tt num">${t[p].total}${t[p].last?`<small>+${t[p].last}</small>`:''}</span></div>`).join('')}</div></div>`;
  const order = m.players.map((_,p)=>p).sort((a,b)=>t[b].total-t[a].total||a-b);
  return `<section class="panel" id="standbox" data-k="stand"><h2>Totals so far</h2><div>${order.map((p,k)=>`<div class="lrow"><span class="rk">${k+1}</span>${seat(p,1)}<b>${esc(pn(p))}<small>${t[p].bat} batting, ${t[p].bwl} bowling</small></b><span class="tt num">${t[p].total}</span></div>`).join('')}</div>
    ${pending?`<p class="hint">${s1(pending,'over')} locked until the pitch is flipped.</p>`:''}</section>`;
}
function pitchNav(){
  const m = M();
  return `<div class="pitch ${m.pitch||''}" style="--n:${O()};--o:${m.ov}"><span class="covers ${m.pitch?'off':''}"></span><span class="ball"></span><div class="overs">${Array.from({length:O()},(_,o)=>{const d=m.done[o], s=overScore(o), lock=d&&!s;
    return `<button class="ovb ${d&&s?'done':lock?'lock':''}" data-a="gov" data-o="${o}" ${o===m.ov?'aria-current="true"':''} aria-label="Over ${o+1}, ${low1(PH[phaseOf(o)])}${lock?', locked':d?', scored':''}"><b>${lock?I.lock:o+1}</b><i class="ph${phaseOf(o)}"></i></button>`;}).join('')}</div></div>`;
}
function renderMatch(){
  const m = M();
  if(m.ov>=O()) m.ov = O()-1;
  m.done.forEach((d,k)=>{ if(d && !filled(k)) m.done[k] = false; });   // a card or rating taken back: that over is open again
  const o = m.ov; ensureOver(o);
  const flip = needFlip(), grid = !flip && ui.view==='grid';
  const head = `<div class="ovhead"><div class="spread"><h2>Over ${o+1}</h2>${pchip(m.pitch)}</div><p>${PH[phaseOf(o)]}${phaseOf(o)?' overs':''}${m.pitch||flip?'':'. The covers come off at over '+(revealIdx()+1)}</p></div>`;
  const main = flip ? flipGate() : grid ? scoreGrid() : overPanel(o);
  const tabs = flip ? '' : tabbar('view',grid?'grid':'over',[['over','Over by over'],['grid','Full scorecard']]);
  const back = sub() ? `<div><button class="btn sm line" data-a="tleave">Back to the tournament</button></div>` : m.format==='snake'&&m.mode==='quick' ? '' : `<div><button class="btn sm line" data-a="backstage">${m.format==='snake'?'Back to the draft':'Back to the auction'}</button></div>`;
  if(D()) return page('match', cols(head+pitchNav()+tabs+main, standings(false)+(m.mode==='cards'?usesPanel():'')+back));
  return page('match', `${standings(true)}<div class="stack" style="margin-top:10px">${head}${pitchNav()}${tabs}${main}${back}</div>`);
}
function flipGate(){
  return `<section class="panel" data-k="flip"><h2>Take the covers off</h2><p>The powerplay is done. Flip the pitch card on the table and tap it here. Your locked scores appear right away.</p>${pitchPicker('flip')}</section>`;
}
function overPanel(o){
  const m = M(), bl = blind(o) && !m.pitch, d = m.done[o], sc = overScore(o), last = o===O()-1;
  const mx = d&&sc ? Math.max(...m.players.map((_,p)=>sc.bat.pts[p]+sc.bwl.pts[p])) : null;
  const who = (p,extra) => { const v = d&&sc ? sc.bat.pts[p]+sc.bwl.pts[p] : null; return `<div class="who">${seat(p)}<b>${esc(pn(p))}</b><span class="got num ${v!=null&&v===mx&&v>0?'top':''}" ${extra||''}>${v==null?'':'+'+v}</span></div>`; };
  let rows, foot2;
  if(m.mode==='cards'){
    const nxt = d ? null : nextEmpty(o);
    rows = m.players.map((_,p)=>{const x=m.plays[o][p]; return `<div class="orow">${who(p)}<div class="slots">${slotBtn(o,p,'bat',x.bat,sc,d,nxt)}${slotBtn(o,p,'bwl',x.bwl,sc,d,nxt)}</div></div>`;}).join('');
  } else {
    rows = m.players.map((_,p)=>{const r=m.rt[o][p]; return `<div class="orow">${who(p,`data-qtot="${p}"`)}<div class="slots">${['bat','bwl'].map(s=>`<label class="qslot"><small>${s==='bat'?'Batting':'Bowling'} <b data-qp="${s}-${p}"></b></small><input class="rin num" data-in="rt" data-o="${o}" data-p="${p}" data-s="${s}" inputmode="numeric" maxlength="2" autocomplete="off" value="${isNum(r[s])?r[s]:''}" aria-label="${esc(pn(p))}, ${s==='bat'?'batting':'bowling'} rating"></label>`).join('')}</div></div>`;}).join('');
  }
  const cta = (a,t,dis) => `<div class="cta ${dis?'off':''}"><button class="btn go big wide" data-a="${a}" ${dis?'disabled':''}>${t}</button></div>`;
  if(!d && m.mode==='quick' && bl && !filled(o)) foot2 = `<p class="lockmsg">${I.lock}<span>The pitch is still hidden. Play this over, keep the cards face up, and type the ratings once the pitch is flipped.</span></p>${cta('skipblind','Next over, type later')}`;
  else if(!d){ const f = filled(o); foot2 = cta('reveal', f?(bl?'Lock this over':'Reveal and score'):m.mode==='cards'?`Tap ${s1(missingCount(o),'more card')}`:'Fill in every rating', !f); }
  else if(!sc) foot2 = `<p class="lockmsg">${I.lock}<span>Locked in. These scores appear when the pitch is flipped at the start of over ${revealIdx()+1}.</span></p>${cta('next','Next over')}`;
  else foot2 = `<p class="lows"><span>Lowest batting ${sc.bat.low}</span><span>Lowest bowling ${sc.bwl.low}</span></p>${cta('next', last?(allDone()?'See who won':'Finish the missing overs'):'Next over')}`;
  return `<section class="panel" data-k="over"><div>${rows}</div>${m.mode==='quick'?'<p class="hint" id="qwarn"></p>':''}${foot2}</section>`;
}
function topOf(sc){ const pts = M().players.map((_,p)=>sc.bat.pts[p]+sc.bwl.pts[p]), mx = Math.max(...pts); return {who:names(M().players.map((_,p)=>p).filter(p=>pts[p]===mx).map(pn)), mx}; }
function missingCount(o){ const m=M(); let n=0; m.players.forEach((_,p)=>{ if(!m.plays[o][p].bat) n++; if(!m.plays[o][p].bwl) n++; }); return n; }
function nextEmpty(o){ const m=M(); for(let p=0;p<N();p++) for(const s of ['bat','bwl']) if(!m.plays[o][p][s]) return p+'-'+s; return null; }
function slotBtn(o,p,s,id,sc,d,nxt){
  const lbl = s==='bat'?'Batting':'Bowling', at = `data-a="pick" data-o="${o}" data-p="${p}" data-s="${s}"`;
  if(!id) return `<button class="slot ${nxt===p+'-'+s?'next':''}" ${at} aria-label="${esc(pn(p))}, ${low1(lbl)}: tap to choose the card"><span class="phd">${I.plus}</span><span><small>${lbl}</small><span class="nk">Tap card</span></span></button>`;
  const r = cardRating(id,s,o), part = sc ? sc[s] : null, pts = part ? part.pts[p] : null, mx = part ? Math.max(...part.pts) : null;
  return `<button class="slot ${d&&part&&pts===mx&&pts>0?'best':''}" ${at} aria-label="${esc(pn(p))}, ${low1(lbl)}: ${esc(C[id].nick)}">${cimg(id)}<span><small>${lbl}</small><span class="nk">${esc(C[id].nick)}</span><span class="rt num">${r==null?'?':r}${d&&part?`<i class="${pts?'':'zero'}">+${pts}</i>`:''}</span></span></button>`;
}
function usesPanel(){
  return `<section class="panel"><div class="spread"><h2>Cards left</h2><span class="hint">Each card ${maxUses()===2?'twice':'once'}</span></div><div>${M().players.map((_,p)=>`<div class="sq"><div class="hd">${seat(p,1)}<b>${esc(pn(p))}</b></div><div class="minis">${squad(p).map(id=>{const u=usesOf(p,id);return `<button class="${u>=maxUses()?'spent':''}" data-a="zoom" data-id="${id}" aria-label="${esc(C[id].nick)}, played ${u===1?'once':u===2?'twice':'not yet'}">${cimg(id)}</button>`;}).join('')}</div></div>`).join('')}</div></section>`;
}
function scoreGrid(){
  const m = M(), {t} = totals();
  let h = `<div class="tablewrap"><table class="sc"><thead><tr><th></th><th></th>${m.players.map(p=>`<th colspan="2">${esc(p.name)}</th>`).join('')}<th>Lowest</th></tr></thead><tbody>`;
  for(let o=0;o<O();o++){
    ensureOver(o);
    ['bat','bwl'].forEach((s,k)=>{
      const part = m.done[o] ? slotScore(o,s) : null;
      h += `<tr>${k===0?`<td class="ov" rowspan="2">${o+1}<small>${PH[phaseOf(o)]}</small></td>`:''}<td class="sl">${s==='bat'?'Bat':'Bowl'}</td>`;
      m.players.forEach((_,p)=>{ const r = rating(o,p,s), id = m.mode==='cards' ? m.plays[o][p][s] : null;
        h += `<td>${id?`<span class="cn">${esc(C[id].nick)}</span>`:''}<b class="num">${r==null?(id?'?':'–'):r}</b></td><td class="pt num">${part?'+'+part.pts[p]:''}</td>`; });
      h += `<td class="num">${part?part.low:'–'}</td></tr>`;
    });
  }
  h += `<tr class="tot"><td colspan="2">Total</td>${m.players.map((_,p)=>`<td colspan="2" class="num">${t[p].total}</td>`).join('')}<td></td></tr></tbody></table></div>`;
  return `<section class="panel" data-k="grid"><h2>Full scorecard</h2>${h}<p class="hint">To change a card or rating, go back to <b>Over by over</b> and tap the over.</p>${allDone()?`<button class="btn go big wide" data-a="finish">See who won</button>`:''}</section>`;
}

/* ---------- result ---------- */
function resultData(){
  const m = M(), {t} = totals();
  const order = m.players.map((_,p)=>p).sort((a,b)=>t[b].total-t[a].total||a-b);
  const top = t[order[0]].total, winners = order.filter(p=>t[p].total===top), second = order.find(p=>t[p].total<top);
  const cards = matchCards();
  return {t, order, top, winners, second, cards, potm:potmOf(winners, cards)};
}
/* write the finished match into the list on the first screen; a corrected match replaces its old entry */
function keepResult(R){
  const m = M(), e = {id:m.id,date:m.date,title:m.title,format:m.format,overs:m.overs,pitch:m.pitch,winner:R.winners.map(pn).join(' & '),top:R.top,
    players:R.order.map(p=>({n:pn(p),t:R.t[p].total,b:R.t[p].bat,w:R.t[p].bwl})), star:R.potm?{id:R.potm.id||null,p:pn(R.potm.p),v:R.potm.v}:null};
  const at = H.findIndex(x=>x.id===m.id), first = !m.saved, sig = JSON.stringify(e);
  if(first && at<0) H.unshift(e); else if(at>-1) H[at] = e;
  saveH(); m.saved = true;
  if(m.sig!==sig){ m.sig = sig; LOG.end(m,R); }
  if(first) setTimeout(bits,120);
}
function renderResult(){
  const m = M(), R = resultData(); if(sub()) return modes.tour.matchResult(m,R); keepResult(R);
  let rank=0, prev=null;
  const ranks = R.order.map((p,k)=>{ if(R.t[p].total!==prev){ rank=k+1; prev=R.t[p].total; } return rank; });
  const who = names(R.winners.map(pn)), lw = Math.max(...who.split(/\s+/).map(w=>w.length));
  const win = `<div class="win"><p class="k">${R.winners.length>1?'It’s a tie':'The winner is'}</p><h1 style="--fs:${Math.min(25,Math.round(168/lw))}vw">${esc(who)}</h1>
    <p><b>${R.top} points</b>${R.winners.length>1?' each. They share the win.':R.second!=null?`, ${R.top-R.t[R.second].total} ahead of ${esc(pn(R.second))}`:''}</p>${m.title?`<p>${esc(m.title)}</p>`:''}</div>`;
  const table = `<section class="panel"><div class="spread"><h2>Final table</h2>${pchip(m.pitch)}</div><div>${R.order.map((p,k)=>`<div class="lrow"><span class="rk">${ranks[k]}</span>${seat(p,1)}<b>${esc(pn(p))}<small>${R.t[p].bat} batting, ${R.t[p].bwl} bowling</small></b><span class="tt num">${R.t[p].total}</span></div>`).join('')}</div></section>`;
  const share = `<section class="panel"><h2>Tell the group</h2><button class="btn go big wide" data-a="wa">${I.wa}Send on WhatsApp</button><div class="seg"><button data-a="shr">Share</button><button data-a="cpy">Copy text</button></div></section>`;
  const btns = `<div class="stack tight"><button class="btn big wide" data-a="again">Play again, same players</button><div class="row"><button class="btn sm line" data-a="toscore">Check the scorecard</button><button class="btn sm line" data-a="home">Home</button></div></div>`;
  if(D()) return page('result', cols(win+potmPanel(R)+btns, table+share));
  return page('result', `<div class="stack">${win}${potmPanel(R)}${table}${share}${btns}</div>`);
}
function potmPanel(R){
  const m = M(), b = R.potm; if(!b) return '';
  const quick = m.mode==='quick', x = b.plays[0];
  const art = b.id ? `<button class="cardbox" data-k="${b.id}" data-a="zoom" data-id="${b.id}" aria-label="See ${esc(C[b.id].nick)} bigger">${cimg(b.id)}</button>` : `<span class="noart"></span>`;
  const name = b.id ? esc(C[b.id].nick) : `Rated ${x.r}`;
  const what = quick ? `for one ${x.s==='bat'?'batting':'bowling'} card in over ${x.o+1}` : '';
  const pick = quick && !b.id && b.ids.length ? `<div class="ask"><p>Which card was it?</p><div>${b.ids.map(id=>`<button data-a="potm" data-id="${id}" aria-label="${esc(C[id].nick)}">${cimg(id)}</button>`).join('')}</div></div>` : '';
  return `<section class="potm" data-k="potm"><h2>Player of the match</h2><div class="who">${art}<div><h3>${name}</h3><p class="by">Played by <b>${esc(pn(b.p))}</b></p><p class="pts num">+${b.v}<small>points</small></p>${what?`<p class="by">${what}</p>`:''}</div></div>
    ${quick?pick:`<ul class="haul">${b.plays.map(y=>`<li><b class="num">+${y.pts}</b>Over ${y.o+1}, ${y.s==='bat'?'batting':'bowling'} ${y.r}</li>`).join('')}</ul>`}
    ${b.next.length?`<div class="next3"><p><b>Also in the running</b></p>${b.next.map(c=>`<span>${esc(C[c.id].nick)}, ${esc(pn(c.p))}<b>+${c.v}</b></span>`).join('')}</div>`:''}</section>`;
}
function shareText(){
  if(modes[M().format]) return modes[M().format].share(M());
  const m = M(), R = resultData();
  let s = `🏏 *Cricket League Legends*\n${fmtName(m.format)}, ${m.overs} overs${m.pitch?', '+low1(PIT[m.pitch].full):''}${m.title?'\n'+m.title:''}\n\n`;
  s += R.winners.length>1 ? `🏆 ${names(R.winners.map(pn))} tied on ${R.top}\n` : `🏆 ${pn(R.winners[0])} won with ${R.top} points${R.second!=null?`, ${R.top-R.t[R.second].total} ahead`:''}\n`;
  if(R.potm) s += `⭐ Player of the match: ${R.potm.id?C[R.potm.id].nick:'a card rated '+R.potm.plays[0].r} (${pn(R.potm.p)}) +${R.potm.v}\n`;
  s += '\n'+R.order.map((p,k)=>`${k+1}. ${pn(p)}  ${R.t[p].total}`).join('\n');
  return s+`\n\nattirecards.com`;
}
/* 26 bits of paper, once, then gone */
function bits(){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const box = document.createElement('div'); box.className='paper-bits'; box.setAttribute('aria-hidden','true');
  const c = ['#d41200','#3b1a78','#fff8ea','#14224a','#9bcb52'];
  box.innerHTML = Array.from({length:26},(_,i)=>`<i style="left:${(i*3.9+Math.random()*3).toFixed(1)}%;background:${c[i%5]};--x:${Math.round(Math.random()*90-45)}px;--r:${Math.round(Math.random()*900-450)}deg;animation-delay:${(Math.random()*.7).toFixed(2)}s"></i>`).join('');
  document.body.appendChild(box); setTimeout(()=>box.remove(),3600);
}

/* ---------- sheets: card picker, bigger card, rules, questions, a past match ---------- */
let sheetKind = null;
function renderSheet(){
  let el = document.getElementById('sheet'); const s = ui.sheet;
  if(!s){ if(el) el.remove(); sheetKind = null; document.body.style.overflow=''; return; }
  if(!el){ el = document.createElement('div'); el.id='sheet'; document.body.appendChild(el); }
  document.body.style.overflow='hidden';
  const fresh = sheetKind!==s.t; sheetKind = s.t;
  let title='', sub='', body='', footer='', bar='';
  if(s.t==='pick') ({title,sub,body,footer} = pickSheet(s));
  else if(s.t==='zoom'){ const c=C[s.id]; title=c.nick; sub=`${c.tier==='GOAT'?'GOAT':'Legend'} ${low1(RN[c.role])}`; body=`<div class="zoomcard">${cimg(s.id)}</div>`; }
  else if(s.t==='rules'){ title='Rules'; bar=chips('rtab',s.tab,window.CLL.chapters.map(c=>[c.k,c.t])); body=`<div class="rules" data-k="${s.tab}">${window.CLL.rulesHTML(s.tab)}</div>`; }
  else if(s.t==='ask'){ title=s.title; body=`<p>${s.msg}</p>`; footer=`<button class="btn sm" data-a="close">Cancel</button><button class="btn sm go" data-a="askyes">${s.yes}</button>`; }
  else if(s.t==='hist'){ const x=H[s.i], st=x.star; title=`${x.winner} won`; sub=`${x.date}. ${histLine(x)}`;
    body=`${x.title?`<p><b>${esc(x.title)}</b></p>`:''}${x.note?`<p>${esc(x.note)}</p>`:''}<div>${x.players.map((pl,k)=>`<div class="lrow nos"><span class="rk">${k+1}</span><b>${esc(pl.n)}<small>${pl.s!=null?esc(pl.s):`${pl.b} batting, ${pl.w} bowling`}</small></b><span class="tt num">${pl.t}</span></div>`).join('')}</div>
      ${st?`<div class="opt" style="grid-template-columns:54px minmax(0,1fr) auto">${st.id&&C[st.id]?cimg(st.id):'<span class="noart"></span>'}<span><small>Player of the ${x.format==='tour'?'tournament':'match'}</small><b>${st.id&&C[st.id]?esc(C[st.id].nick):'Best single card'}</b><small>Played by ${esc(st.p)}</small></span><span class="rt num">+${st.v}</span></div>`:''}`;
    footer=`<button class="btn sm" data-a="histdel" data-i="${s.i}">Delete</button><button class="btn sm go" data-a="close">Close</button>`; }
  else for(const k in modes) if(modes[k].sheet && modes[k].sheet[s.t]) ({title,sub='',body,footer='',bar=''} = modes[k].sheet[s.t](s));
  draw(el, `<div class="scrim ${fresh?'in':''}" data-a="scrim"><div class="sheet ${fresh?'in':''}" data-k="${s.t}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="sh"><h3>${esc(title)}${sub?`<small>${esc(sub)}</small>`:''}</h3><button class="x" data-a="close" aria-label="Close">${I.x}</button></div>${bar}
    <div class="sb">${body}</div>${footer?`<div class="sf">${footer}</div>`:''}</div></div>`);
  if(fresh){ const x = el.querySelector('.x'); x && x.focus({preventScroll:true}); }
  const on = s.t==='rules' && el.querySelector('.chips [aria-pressed=true]'); if(on) on.parentNode.scrollLeft = on.offsetLeft-on.parentNode.clientWidth/2+on.clientWidth/2;
}
function pickSheet(s){
  const m = M(), {o,p,slot} = s, cur = m.plays[o][p][slot], other = m.plays[o][p][slot==='bat'?'bwl':'bat'];
  const ids = squad(p).filter(id => slot==='bat' ? C[id].role!=='bowl' : C[id].role!=='bat'), known = !!m.pitch;
  const items = ids.map(id=>{ const u = usesOf(p,id,o,slot), r = cardRating(id,slot,o);
    const why = id===other ? `Already ${slot==='bat'?'bowling':'batting'} this over` : u>=maxUses() ? (maxUses()===2?'Played twice already':'Already played') : '';
    return {id,u,r,why}; }).sort((a,b)=> (a.why?1:0)-(b.why?1:0) || (known?(b.r-a.r):0));
  const body = `${!known?`<p class="note">The pitch is hidden, so the ratings are too. Just tap the card ${esc(pn(p))} put down.</p>`:''}
    <div class="optgrid">${items.map(x=>`<button class="opt" data-k="${x.id}" data-a="choose" data-id="${x.id}" aria-pressed="${cur===x.id}" ${x.why?'disabled':''}>${cimg(x.id)}<span><b>${esc(C[x.id].nick)}</b><small>${x.why||(maxUses()===1?RN[C[x.id].role]:x.u?'Can play once more':'Can play twice')}</small></span><span class="rt num">${x.r==null?'?':x.r}</span></button>`).join('')}</div>`;
  return {title:`${pn(p)}, ${slot==='bat'?'batting':'bowling'} card`, sub:`Over ${o+1}, ${low1(PH[phaseOf(o)])}${known?', '+low1(PIT[m.pitch].full):''}`, body, footer:cur?`<button class="btn sm" data-a="clearslot">Take it back</button><button class="btn sm go" data-a="close">Done</button>`:''};
}

/* ---------- actions ---------- */
let askCb = null;
function ask(title,msg,yes,cb){ askCb = cb; ui.sheet = {t:'ask',title,msg,yes}; renderSheet(); }
function toast(msg, undoAct){
  let t = document.getElementById('toast'); if(t) t.remove();
  t = document.createElement('div'); t.id='toast'; t.className='toast'; t.setAttribute('role','status');
  t.innerHTML = `<span>${msg}</span>${undoAct?`<button data-a="${undoAct}">Undo</button>`:''}`;
  document.body.appendChild(t); clearTimeout(toast._t); toast._t = setTimeout(()=>t.remove(), 3200);
}
function goTop(){ window.scrollTo(0,0); }
function untoast(){ const t = document.getElementById('toast'); t && t.remove(); }   // an old Undo must not reach into another game
function warm(){ // fetch the card pictures quietly, so they are there even if the signal drops at the table
  if(warm.done || (navigator.connection && navigator.connection.saveData)) return; warm.done = 1;
  let i = 0; const next = () => { if(i>=CARDS.length) return; const x = new Image(); x.onload = x.onerror = () => setTimeout(next,40); x.src = `${BASE}cards/${window.CLL.file(CARDS[i++].nick)}.webp`; };
  setTimeout(next,1500);
}
const A = {
  rules(){ const m=S.m; ui.sheet = {t:'rules', tab: (S.view!=='home'&&m&&m.stage!=='setup') ? (S.t?'scoring':modes[m.format]?modes[m.format].rules(m):m.stage==='match'||m.stage==='result'?'scoring':m.format) : 'basics'}; renderSheet(); },
  rtab(d){ ui.sheet.tab = d.v; renderSheet(); const sb=document.querySelector('.sheet .sb'); if(sb) sb.scrollTop=0; },
  close(){ ui.sheet = null; renderSheet(); },
  scrim(d,el,e){ if(e.target===el){ ui.sheet=null; renderSheet(); } },
  askyes(){ const cb = askCb; ui.sheet = null; askCb = null; renderSheet(); cb && cb(); },
  home(){ S.view='home'; ui.err=''; untoast(); render(); goTop(); },
  resume(){ S.view='play'; render(); goTop(); },
  logtoggle(){ LOG.toggle(); render(); toast(LOG.isOff()?'Your matches are no longer counted.':'Thank you. Your matches are counted.'); },
  new(d){
    untoast(); const go = () => { S.m = newMatch(d.f); S.t = null; S.view='play'; ui.err=''; ui.f='all'; ui.tab='cards'; render(); goTop(); };
    const m = S.t || S.m;
    if(m && m.stage!=='setup' && m.stage!=='result') ask('Start a new game?',`The ${low1(fmtName(m.format))} in progress will be lost.`,'Start new',go); else go();
  },
  histopen(d){ ui.sheet={t:'hist',i:+d.i}; renderSheet(); },
  histdel(d){ H.splice(+d.i,1); saveH(); ui.sheet=null; render(); },
  histclear(){ ask('Clear all finished games?','They are removed from this phone for good.','Clear all',()=>{ H=[]; saveH(); render(); }); },
  setf(d){ M().format=d.v; render(); },
  seto(d){ M().overs=+d.v; render(); },
  setm(d){ M().mode=d.v; render(); },
  addp(){ M().players.push({name:''}); render(); const el=document.getElementById('pn-'+(N()-1)); el&&el.focus(); },
  delp(d){ M().players.splice(+d.i,1); render(); },
  sample(){ const f = M().format; if(modes[f]){ modes[f].sample(M()); ui.err=''; render(); goTop(); toast(`This is a sample ${f==='tour'?'tournament':'game'}. Try anything.`); } else loadSample(f, M().mode); },
  start(){
    const m = M();
    const miss = m.players.findIndex(p=>!p.name.trim());
    if(miss>-1){ ui.err=`Add a name for player ${miss+1}, or remove that seat.`; render(); const el=document.getElementById('pn-'+miss); el&&el.focus(); return; }
    const nm = m.players.map(p=>p.name.trim().toLowerCase());
    if(new Set(nm).size!==nm.length){ ui.err='Two players have the same name. Add an initial to tell them apart.'; render(); return; }
    m.players.forEach(p=>p.name=p.name.trim()); ui.err='';
    m.date = today(); m.picks=[]; m.keep=[]; m.sales=[]; m.recycled={}; m.retired=[]; m.plays=[]; m.rt=[]; m.done=[]; m.ov=0; m.pitch=null; m.saved=false;
    if(modes[m.format]){ const e = modes[m.format].start(m); if(e){ ui.err=e; render(); return; } }
    else if(m.format==='snake'){ m.stage = m.mode==='cards' ? 'draft' : 'match'; }
    else { m.keep = m.players.map(()=> m.mode==='quick' ? {cnt:{bat:0,bowl:0,ar:0},done:false,optout:false} : {kept:[],done:false,optout:false}); ui.kp=0; m.stage='keep'; }
    ui.f='all'; ui.sel=null; ui.tab='cards'; ui.view='over'; LOG.start(m); render(); goTop(); wake(); warm();
  },
  /* draft */
  filt(d){ ui.f=d.v; render(); },
  tab(d){ ui.tab=d.v; render(); },
  dsel(d,el){ if(el.getAttribute('aria-disabled')){ toast(`${esc(pn(drafter(M().picks.length)))} already has enough ${low1(RNS[roleOf(d.id)])}.`); return; } ui.sel = ui.sel===d.id ? null : d.id; render(); },
  dpick(){ const m=M(), i=m.picks.length, p=drafter(i); if(!ui.sel||!canDraft(p,ui.sel)) return; m.picks.push({p,c:ui.sel}); const nk=C[ui.sel].nick; ui.sel=null;
    if(ui.f!=='all' && !CARDS.some(c=>c.role===ui.f && !taken().has(c.id) && m.picks.length<totalPicks() && canDraft(drafter(m.picks.length),c.id))) ui.f='all';
    render(); if(m.picks.length===totalPicks()) goTop(); toast(`${esc(pn(p))} drafted ${esc(nk)}`,'undopick'); },
  undopick(){ const m=M(); if(!m.picks.length) return; const x=m.picks.pop(); ui.sel=null;
    m.plays.forEach(ov=>ov&&ov[x.p]&&['bat','bwl'].forEach(sl=>{ if(ov[x.p][sl]===x.c) ov[x.p][sl]=null; })); render(); toast(`${esc(C[x.c].nick)} is back. ${esc(pn(x.p))} picks again.`); },
  tomatch(){ const m=M(); if(m.format==='tour'){ m.stage='table'; render(); goTop(); return; } m.stage='match'; if(!m.done.some(Boolean)) m.ov=0; ui.view='over'; render(); goTop(); },
  zoom(d){ ui.sheet={t:'zoom',id:d.id}; renderSheet(); },
  /* keep and discard */
  kpitch(d){ M().pitch=d.v; render(); },
  kp(d){ ui.kp=+d.v; render(); },
  kfilt(d){ ui.kf=d.v; render(); },
  ktog(d){ const m=M(), k=m.keep[ui.kp]; if(k.optout) return; const i=k.kept.indexOf(d.id);
    if(i>-1) k.kept.splice(i,1); else { const r=roleOf(d.id); if(keptCnt(ui.kp)[r]>=CAP[r]){ toast(`A squad has at most ${CAP[r]} ${low1(CAP[r]===1?RN[r]:RNS[r])}.`); return; } if(k.kept.length>=7) return; k.kept.push(d.id); }
    k.done=false; render(); },
  qk(d){ const k=M().keep[+d.p], r=d.r; const v=k.cnt[r]+(+d.d); if(v<0||v>CAP[r]) return; if(+d.d>0 && keptCount(+d.p)>=6 && !(perfectAfter(k,r))) { toast('Keep at most 6 cards.'); return; }
    k.cnt[r]=v; k.done = !keepValid(+d.p); render(); },
  optout(d){ const k=M().keep[+d.p]; if(!k.optout && !perfect(+d.p)) return; k.optout=!k.optout; k.done = !keepValid(+d.p); render(); },
  kdone(){ const m=M(), p=ui.kp; if(keepValid(p)) return; m.keep[p].done=true; const nx=m.players.findIndex((_,q)=>!m.keep[q].done); if(nx>-1) ui.kp=nx; ui.kf='all'; render();
    const c=document.querySelector('.selbar'); if(nx>-1){ const s=document.querySelectorAll('main .panel')[1]; s&&s.scrollIntoView({block:'start'}); window.scrollBy(0,-70); } else if(c) toast('Everyone is done. Start the auction below.'); },
  toauction(){ const m=M(); if((m.format!=='tour' && !m.pitch) || !m.players.every((_,p)=>m.keep[p].done)) return;
    m.stage='auction'; ui.blk=null; ui.qrole=null; ui.who=null; ui.price=OPEN; ui.f='all'; ui.tab='cards'; render(); goTop(); },
  tokeep(){ const m=M(); const go=()=>{ m.stage='keep'; render(); goTop(); }; if(m.sales.length) ask('Back to keep and discard?','Sold cards stay in the list. If a sale no longer fits after your change, undo it there.','Go back',go); else go(); },
  /* auction */
  blk(d){ ui.blk=d.id; ui.who=null; ui.price=OPEN; render(); goTop(); },
  unblk(){ ui.blk=null; ui.qrole=null; ui.who=null; render(); },
  qrole(d){ ui.qrole=d.v; ui.who=null; ui.price=OPEN; render(); },
  who(d){ ui.who=+d.p; render(); },
  pr(d){ ui.price=Math.max(0,(ui.price||0)+(+d.d)); render(); },
  prs(d){ ui.price = d.v==='all' ? (ui.who!=null?left(ui.who):OPEN) : +d.v; render(); },
  sell(){ const m=M(), role = m.mode==='quick'?ui.qrole:roleOf(ui.blk), sp=saleProblem(role); if(!sp.ok) return;
    m.sales.push({c:m.mode==='quick'?null:ui.blk, r:role, nm:m.mode==='quick'?ui.qname.trim():'', who:ui.who, price:ui.price, how:'bid'});
    const w=ui.who, pr=ui.price, nk = m.mode==='quick'?(ui.qname.trim()||RN[role]):C[ui.blk].nick;
    ui.blk=null; ui.qrole=null; ui.qname=''; ui.who=null; ui.price=OPEN; render(); goTop(); toast(`Sold! ${esc(nk)} to ${esc(pn(w))} for ${pr}`,'undosale'); },
  assign(d){ const m=M(), role = m.mode==='quick'?ui.qrole:roleOf(ui.blk), p=+d.p, v=+d.v; if(left(p)<v) return;
    m.sales.push({c:m.mode==='quick'?null:ui.blk, r:role, nm:m.mode==='quick'?ui.qname.trim():'', who:p, price:v, how:v===0?'free':'floor'});
    if(ui.blk) delete m.recycled[ui.blk];
    ui.blk=null; ui.qrole=null; ui.qname=''; ui.who=null; ui.price=OPEN; render(); goTop(); toast(`${esc(pn(p))} takes it ${v?'for '+v:'free'}`,'undosale'); },
  nobid(){ const m=M(); if(m.mode!=='quick' && ui.blk){ m.recycled[ui.blk]=(m.recycled[ui.blk]||0)+1; }
    ui.blk=null; ui.qrole=null; ui.who=null; render(); goTop(); toast('Put it at the bottom of the pool and turn over the next card.'); },
  retire(){ const m=M(); if(ui.blk){ m.retired.push(ui.blk); delete m.recycled[ui.blk]; } ui.blk=null; ui.qrole=null; render(); toast('Card set aside.'); },
  retireall(){ const m=M(); poolIds().filter(id=>!m.players.some((_,p)=>eligible(p,roleOf(id)))).forEach(id=>m.retired.push(id)); render(); },
  unretire(){ const m=M(); m.retired=[]; render(); },
  undosale(){ const m=M(); if(!m.sales.length) return; m.sales.pop(); document.getElementById('toast')?.remove(); render(); },
  unsell(d){ const m=M(), k=+d.n, s=m.sales[k]; ask('Undo this sale?',`${esc(s.c?C[s.c].nick:(s.nm||RN[s.r]))} goes back to the pool and ${esc(pn(s.who))} gets ${s.price} cash back.`,'Undo sale',()=>{
      // the card may already be played in the match; clear those plays
      if(s.c) M().plays.forEach(ov=>ov&&ov[s.who]&&['bat','bwl'].forEach(sl=>{ if(ov[s.who][sl]===s.c) ov[s.who][sl]=null; }));
      m.sales.splice(k,1); render(); }); },
  /* match */
  gov(d){ const m=M(); if(needFlip() && +d.o>=revealIdx()) return; m.ov=+d.o; ui.view='over'; render(); },
  view(d){ ui.view=d.v; render(); },
  pick(d){ if(needFlip()) return; ui.sheet={t:'pick',o:+d.o,p:+d.p,slot:d.s}; renderSheet(); },
  choose(d){ const m=M(), s=ui.sheet; m.plays[s.o][s.p][s.slot]=d.id;
    const nx = nextEmpty(s.o);
    if(nx && m.mode==='cards'){ const [p,sl]=nx.split('-'); ui.sheet={t:'pick',o:s.o,p:+p,slot:sl}; }
    else ui.sheet=null;
    render(); const sb=document.querySelector('.sheet .sb'); if(sb) sb.scrollTop=0; },
  clearslot(){ const s=ui.sheet; M().plays[s.o][s.p][s.slot]=null; render(); },
  reveal(){ const m=M(), o=m.ov; if(!filled(o)) return; m.done[o]=true; render();
    const sc=overScore(o); if(sc){ const t=topOf(sc); toast(`Best in over ${o+1}: ${esc(t.who)}, +${t.mx}`); } },
  skipblind(){ const m=M(); m.ov=Math.min(O()-1,m.ov+1); ensureOver(m.ov); render(); goTop(); },
  finish(){ if(!allDone()) return; M().stage='result'; render(); goTop(); },
  toover(){ M().stage='match'; ui.view='over'; render(); goTop(); },
  next(){ const m=M(), o=m.ov;
    if(o<O()-1){ m.ov=o+1; ensureOver(m.ov); render(); goTop(); return; }
    if(allDone()){ A.finish(); return; }
    for(let k=0;k<O();k++){ if(!m.done[k]||!overScore(k)){ m.ov=k; break; } } render(); goTop(); },
  flip(d){ const m=M(); m.pitch=d.v; ui.view='over';
    if(m.mode==='quick'){ const k=[...Array(revealIdx()).keys()].find(o=>!m.done[o]||!overScore(o)); if(k!=null){ m.ov=k; render(); goTop(); toast(`${PIT[d.v].full}! Now type the powerplay ratings.`); return; } }
    render(); goTop();
    const {t} = totals(); toast(`${PIT[d.v].full}! After the powerplay: ${esc(m.players.map((_,p)=>`${pn(p)} ${t[p].total}`).join(', '))}`); },
  backstage(){ const m=M();
    if(m.format==='snake'){ if(m.mode!=='cards') return; m.stage='draft'; }
    else m.stage='auction';
    render(); goTop(); },
  toscore(){ M().stage='match'; ui.view='grid'; render(); goTop(); },
  potm(d){ const m=M(); m.potmCard=d.id; render(); },
  again(){ const old=M(), m=newMatch(old.format); m.players=old.players.map(p=>({name:p.name})); m.overs=old.overs; m.mode=old.mode; m.title=old.title; if(old.start){ m.start=old.start; m.big=old.big; } S.m=m; render(); goTop(); },
  wa(){ window.open('https://wa.me/?text='+encodeURIComponent(shareText()),'_blank','noopener'); },
  shr(){ const t=shareText(); if(navigator.share){ navigator.share({title:'Cricket League Legends',text:t}).catch(()=>{}); } else A.cpy(); },
  cpy(){ const t=shareText(); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Copied. Paste it anywhere.')).catch(()=>{ const ta=document.createElement('textarea'); ta.value=t; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy'); toast('Copied.');}catch(e){} ta.remove(); }); }
};
function perfectAfter(k,r){ const c=Object.assign({},k.cnt); c[r]++; return c.bat===3&&c.bowl===3&&c.ar===1; }

/* ---------- events ---------- */
let pressT = null;
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if(!el || el.disabled) return;
  const a = el.dataset.a;
  if(a==='scrim' && e.target!==el) return;
  if(A[a]) A[a](el.dataset, el, e);
});
const holdable = e => e.target.closest('.cbtn[data-id],.opt[data-id]');
document.addEventListener('contextmenu', e => { const el=holdable(e); if(el){ e.preventDefault(); if(!ui.sheet || ui.sheet.t!=='pick'){ ui.sheet={t:'zoom',id:el.dataset.id}; renderSheet(); } } });
document.addEventListener('pointerdown', e => { const el=e.target.closest('.cbtn[data-id]'); if(!el) return; clearTimeout(pressT); pressT=setTimeout(()=>{ ui.sheet={t:'zoom',id:el.dataset.id}; renderSheet(); pressT='fired'; },550); });
['pointerup','pointercancel','pointerleave','scroll'].forEach(ev=>document.addEventListener(ev,()=>{ if(pressT!=='fired') clearTimeout(pressT); },{passive:true,capture:true}));
document.addEventListener('click', e => { if(pressT==='fired'){ pressT=null; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
document.addEventListener('keydown', e => { if(e.key==='Escape' && ui.sheet){ ui.sheet=null; renderSheet(); } });

document.addEventListener('input', e => {
  const t = e.target, k = t.dataset.in; if(!k) return;
  const m = S.m;
  if(k==='pname'){ m.players[+t.dataset.i].name = t.value; ui.err=''; save(); }
  else if(k==='title'){ m.title = t.value; save(); }
  else for(const x in modes) if(modes[x].input && modes[x].input[k]) modes[x].input[k](t);
  else if(k==='qname'){ ui.qname = t.value; }
  else if(k==='price'){ const c=t.value.replace(/\D/g,'').slice(0,3); if(c!==t.value) t.value=c; ui.price = c===''?null:parseInt(c,10); updateSaleBtn(); }
  else if(k==='rt'){
    const c=t.value.replace(/\D/g,'').slice(0,2); if(c!==t.value) t.value=c;
    const o=+t.dataset.o, p=+t.dataset.p, s=t.dataset.s;
    m.rt[o][p][s] = c===''?null:parseInt(c,10); save(); updateQuick(o);
    if(c.length===2){ const all=[...document.querySelectorAll('input.rin')]; const i=all.indexOf(t); if(all[i+1]) all[i+1].focus(); else t.blur(); }
  }
});
/* select the old number when a box is tapped, but only if the cursor is still there: otherwise two boxes can steal it from each other */
document.addEventListener('focusin', e => { const t = e.target; if(t.matches('input.rin,#price,#sdto')) setTimeout(()=>{ if(document.activeElement===t) t.select(); },0); });
document.addEventListener('keydown', e => { if(e.key==='Enter' && e.target.id==='price'){ e.preventDefault(); A.sell(); } });
function updateSaleBtn(){
  const btn = document.querySelector('[data-a="sell"]'); if(!btn) return;
  const sp = saleProblem(M().mode==='quick'?ui.qrole:roleOf(ui.blk));
  btn.textContent = sp.label; btn.disabled = !sp.ok; btn.parentNode.classList.toggle('off',!sp.ok);
}
function updateQuick(o){
  const m = M(), sc = overScore(o), f = filled(o), odd = v => isNum(v) && (v<82||v>97), bad = [];
  m.players.forEach((_,p)=>['bat','bwl'].forEach(s=>{
    const el = document.querySelector(`[data-qp="${s}-${p}"]`), part = slotScore(o,s);
    if(el) el.textContent = part ? '+'+part.pts[p] : '';
    const inp = document.querySelector(`input.rin[data-o="${o}"][data-p="${p}"][data-s="${s}"]`), v = m.rt[o][p][s];
    if(inp) inp.classList.toggle('warn', odd(v)); if(odd(v)) bad.push(`${pn(p)} (${v})`);
  }));
  m.players.forEach((_,p)=>{ const el=document.querySelector(`[data-qtot="${p}"]`); if(el) el.textContent = sc ? '+'+(sc.bat.pts[p]+sc.bwl.pts[p]) : ''; });
  const w = document.getElementById('qwarn'); if(w) w.textContent = bad.length?`Check ${names(bad)}. Printed ratings run from 82 to 97.`:'';
  const btn = document.querySelector('[data-a="reveal"]');
  if(btn && !m.done[o]){ btn.disabled = !f; btn.textContent = f ? (blind(o)&&!m.pitch?'Lock this over':'Reveal and score') : 'Fill in every rating'; }
  if(m.done[o]){ // a rating corrected after the reveal: refresh the totals without losing the cursor
    const st = document.getElementById('standbox'); if(st){ const tmp=document.createElement('div'); tmp.innerHTML = standings(!D()); st.replaceWith(tmp.firstElementChild); }
  }
}
function afterRender(){
  const m = S.m;
  if(m && S.view!=='home' && m.stage==='match' && m.mode==='quick' && !needFlip() && ui.view!=='grid'){
    updateQuick(m.ov);
    if(!m.done[m.ov] && matchMedia('(hover:hover)').matches){ const first=[...document.querySelectorAll('input.rin')].find(i=>!i.value); first&&first.focus({preventScroll:true}); }
  }
}

/* ---------- sample matches ---------- */
const avg = c => { const a=(c.bat||[]).concat(c.bowl||[]).flat(); return sum(a)/a.length; };
function loadSample(format, mode){
  const m = newMatch(format); m.mode = mode||'cards'; m.sample = true; m.title = 'Saturday night decider'; m.overs = 6;
  m.players = ['Chachu','Bunty','Neha','Sid'].map(n=>({name:n}));
  S.m = m; S.view='play';
  const byAvg = CARDS.slice().sort((a,b)=>avg(b)-avg(a));
  if(format==='snake'){
    if(m.mode==='cards'){
      for(let i=0;i<28;i++){ const p=drafter(i), tk=taken(); const c=byAvg.find(c=>!tk.has(c.id)&&canDraft(p,c.id)); m.picks.push({p,c:c.id}); }
      m.stage='match';
      for(let o=0;o<2;o++){ ensureOver(o); m.players.forEach((_,p)=>{ const sq=squad(p);
        const bat=sq.filter(id=>roleOf(id)==='bat').sort((a,b)=>usesOf(p,a)-usesOf(p,b))[o%3];
        const bw=sq.filter(id=>roleOf(id)==='bowl').sort((a,b)=>usesOf(p,a)-usesOf(p,b))[o%3];
        m.plays[o][p]={bat,bwl:bw}; }); m.done[o]=true; }
      m.ov=2; ensureOver(2);
    } else {
      m.stage='match'; const R=[[[91,88],[94,90],[89,95],[93,87]],[[87,93],[90,91],[95,88],[88,94]]];
      R.forEach((ov,o)=>{ ensureOver(o); ov.forEach((r,p)=>{ m.rt[o][p]={bat:r[0],bwl:r[1]}; }); m.done[o]=true; });
      m.pitch=null; m.ov=2; ensureOver(2);
    }
  } else {
    m.pitch='D';
    if(m.mode==='cards'){
      const kept=[['VK','SKY','RK','HS'],['MSD','JB','YC','SN','SR'],['ABD','DB','RA'],['CG','RP','LM','BK','VC','AR']];
      m.keep = kept.map(k=>({kept:k,done:true,optout:false}));
      m.sales=[{c:'HK',r:'bat',who:2,price:24,how:'bid'},{c:'AxP',r:'ar',who:0,price:12,how:'bid'},{c:'MSh',r:'bowl',who:1,price:6,how:'bid'}];
      m.recycled={'TB':1};
    } else {
      m.keep=[{cnt:{bat:2,bowl:2,ar:0},done:true,optout:false},{cnt:{bat:2,bowl:2,ar:1},done:true,optout:false},{cnt:{bat:1,bowl:2,ar:0},done:true,optout:false},{cnt:{bat:3,bowl:3,ar:1},done:true,optout:true}];
      m.sales=[{c:null,r:'bat',nm:'Klassie',who:2,price:24,how:'bid'},{c:null,r:'ar',nm:'Baapu',who:0,price:12,how:'bid'}];
    }
    m.stage='auction';
  }
  ui.f='all'; ui.tab='cards'; ui.view='over'; ui.blk=null; ui.qrole=null; ui.who=null; ui.price=OPEN; ui.err='';
  render(); goTop(); toast('This is a sample match. Try anything.');
}

/* ---------- keep the screen on during a match ---------- */
let wl = null;
function wake(){ try{ if(!wl && navigator.wakeLock) navigator.wakeLock.request('screen').then(l=>{ wl=l; l.addEventListener('release',()=>wl=null); }).catch(()=>{}); }catch(e){} }
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible' && S && S.m && S.view!=='home') wake(); });

/* ---------- the other two ways of playing ---------- */
/* run a function as if match x were the open one: used to add up the matches of a tournament */
function within(x,fn){ const k = S.m; S.m = x; try{ return fn(); } finally { S.m = k; } }
const T = {get S(){ return S; }, get H(){ return H; }, ui, A, C, CARDS, PIT, PH, RN, RNS, CAP, I, D, LOG, M, N, pn, esc, s1, names, low1, sum, today, seat, pchip, chips, tabbar, segb, cols, page, cimg, pimg, roleOf, squad, squadsPanel, homeList,
  newMatch, ensureOver, totals, allDone, overScore, matchCards, resultData, potmPanel, within, untoast, BASE, render, renderSheet, save, saveH, goTop, toast, ask, bits, warm};
for(const k in window.CLL.modes){ modes[k] = window.CLL.modes[k](T); Object.assign(A, modes[k].actions); }

/* ---------- start ---------- */
if(/[?&]view=rules\b/i.test(location.search) || /^#rules$/i.test(location.hash)) location.replace(BASE+'../rules/');   // links from the first version
loadH();
S = load() || {v:2, view:'home', m:null};
if(S.m && !fmtName(S.m.format)) S.m = null;
if(S.m && S.m.stage==='match'){ for(let o=0;o<S.m.overs;o++) ensureOver(o); }
wide.addEventListener ? wide.addEventListener('change', render) : wide.addListener(render);
render(); LOG.opened('score');
})();
