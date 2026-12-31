/* Showdown: the points tracker. Two cards each, four rounds, check, call, raise or fold.
   The phone keeps everyone's points, says whose turn it is and works out who won. No counters are needed on the table.
   Words: "points", "total" and "raise", as on attirecards.com.
   The engine part only changes the game object it is given, so it can be tested on its own. */
window.CLL = window.CLL || {}; CLL.modes = CLL.modes || {};
CLL.modes.showdown = function(T){
'use strict';
const {ui, C, CARDS, PIT, PH, RN, RNS, I, D, M, N, pn, esc, s1, names, low1, sum, seat, chips, cols, page, cimg, pimg} = T;
const LEVEL = {casual:[500,10], standard:[1000,20], fast:[1000,50]};

/* ============================== engine ============================== */
const each = m => m.players.map((_,i)=>i);
const next = (m,from,ok) => { const n = m.players.length; for(let k=1;k<=n;k++){ const j = (from+k)%n; if(ok(j)) return j; } return null; };
const live = (m,j) => m.hand.in[j] && !m.hand.folded[j];
const able = (m,j) => live(m,j) && !m.hand.allin[j];                    // can still check, call or raise
const lives = m => each(m).filter(j=>live(m,j));
const total = m => sum(m.hand.put);
const alone = (m,j) => able(m,j) && !each(m).some(k=>k!==j && able(m,k));   // everyone else is all in or out
/* what the round has reached, seen by player j. Alone, nobody can answer a raise, so matching the others is enough */
const level = (m,j) => alone(m,j) ? Math.max(0,...lives(m).filter(k=>k!==j).map(k=>m.hand.bet[k])) : m.hand.level;
const toCall = (m,j) => Math.max(0, Math.min(level(m,j)-m.hand.bet[j], m.pts[j]));
const mustAct = (m,j) => able(m,j) && (alone(m,j) ? level(m,j)>m.hand.bet[j] : !m.hand.acted[j] || m.hand.bet[j]<m.hand.level);
const nextUp = (m,from) => next(m,from,j=>mustAct(m,j));
/* a raise goes from the smallest allowed to what the richest other player can still answer */
function raiseRange(m,j){
  const h = m.hand; if(alone(m,j)) return null;
  const own = h.bet[j]+m.pts[j], most = Math.max(...lives(m).filter(k=>k!==j).map(k=>h.bet[k]+m.pts[k])), max = Math.min(own,most);
  return max>h.level ? {min:Math.min(h.level+h.step,max), max, own} : null;
}
const say = (m,j,t,v) => m.hand.log.push([j,t,v==null?'':v]);
function pay(m,j,v){ const h = m.hand; m.pts[j]-=v; h.bet[j]+=v; h.put[j]+=v; if(m.pts[j]===0) h.allin[j] = true; }
function deal(m){
  const n = m.players.length, fill = v => Array(n).fill(v);
  if(!(m.pts[m.dealer]>0)) m.dealer = next(m,m.dealer,j=>m.pts[j]>0);
  const h = m.hand = {in:m.pts.map(v=>v>0), folded:fill(false), allin:fill(false), bet:fill(0), put:fill(0), acted:fill(false), round:1, step:m.big, level:0, stage:'play', turn:null, log:[], pitch:null, phase:null, cards:Array.from({length:n},()=>[]), won:null};
  const inn = j => h.in[j], small = h.in.filter(Boolean).length===2 ? m.dealer : next(m,m.dealer,inn), big = next(m,small,inn);
  pay(m,small,Math.min(m.big/2,m.pts[small])); say(m,small,'opens with',h.bet[small]);
  pay(m,big,Math.min(m.big,m.pts[big])); say(m,big,'opens with',h.bet[big]);
  h.level = m.big; h.turn = nextUp(m,big);
  if(h.turn==null) closeRound(m);
}
function act(m,type,to){
  const h = m.hand, j = h.turn;
  if(type==='fold'){ h.folded[j] = true; say(m,j,'folds'); }
  else if(type==='raise'){
    const r = raiseRange(m,j); if(!r) return false; to = Math.max(r.min,Math.min(r.max,to));
    pay(m,j,to-h.bet[j]); h.step = Math.max(h.step,to-h.level); h.level = to; each(m).forEach(k=>{ if(k!==j) h.acted[k] = false; });
    say(m,j,h.allin[j]?'goes all in with':'raises to',to); }
  else { const v = toCall(m,j); if(v){ pay(m,j,v); say(m,j,h.allin[j]?'calls, all in, with':'calls',v); } else say(m,j,'checks'); }
  h.acted[j] = true;
  const l = lives(m);
  if(l.length===1){ giveBack(m); award(m,l,'fold'); return true; }
  h.turn = nextUp(m,j);
  if(h.turn==null) closeRound(m);
  return true;
}
/* points that nobody matched go back to the player who put them in */
function giveBack(m){
  const h = m.hand, top = Math.max(...h.bet), who = each(m).filter(j=>h.bet[j]===top); if(who.length>1 || !top) return;
  const j = who[0], second = Math.max(...each(m).filter(k=>k!==j).map(k=>h.bet[k])), v = top-second; if(v<=0) return;
  m.pts[j]+=v; h.bet[j]-=v; h.put[j]-=v; h.allin[j] = false; say(m,j,'gets back, nobody matched it',v);
}
function closeRound(m){
  const h = m.hand; giveBack(m);
  h.bet = h.bet.map(()=>0); h.acted = h.acted.map(()=>false); h.level = 0; h.step = m.big; h.turn = null;
  h.stage = ['pitch','phase','draw','cards'][h.round-1];
}
function openRound(m){
  const h = m.hand; h.round++; h.stage = 'play'; h.quiet = false;
  if(each(m).filter(j=>able(m,j)).length<2){ closeRound(m); h.quiet = true; return; }   // nobody left to raise against
  h.turn = nextUp(m,m.dealer);
}
function award(m,winners,how){
  const h = m.hand, n = m.players.length, order = winners.slice().sort((a,b)=>((a-m.dealer-1+n)%n)-((b-m.dealer-1+n)%n));
  const t = total(m), base = Math.floor(t/order.length), won = Array(n).fill(0);
  order.forEach((j,k)=>{ won[j] = base+(k===0?t-base*order.length:0); m.pts[j]+=won[j]; });
  h.stage = 'done'; h.turn = null; h.won = {who:order, pts:won, total:t, how};
}
const standing = m => each(m).filter(j=>m.pts[j]>0);
function handScore(ids,pitch,phase){
  const [a,b] = ids.map(id=>C[id]), p = PIT[pitch].i; let best = null;
  [[a,b],[b,a]].forEach(([x,y])=>{ if(x.bat && y.bowl){ const v = x.bat[p][phase]+y.bowl[p][phase]; if(!best || v>best.v) best = {v, bat:x.id, bowl:y.id, r:[x.bat[p][phase],y.bowl[p][phase]]}; } });
  if(best) return best;
  const one = Math.max(...[a,b].flatMap(c=>[c.bat,c.bowl].filter(Boolean).map(g=>g[p][phase])));
  return {v:one/2, dead:true, one};
}
/* ============================== end of engine ============================== */

/* ---------- undo: a copy of the game before every step ---------- */
const COPY = ['pts','dealer','handNo','hand','stage'];
function snap(){ const m = M(), o = {}; COPY.forEach(k=>o[k] = m[k]); m.back.push(JSON.stringify(o)); if(m.back.length>60) m.back.shift(); }
function fresh(){ ui.raise = null; ui.tap = null; ui.sheet = null; }

/* ---------- set-up ---------- */
const levelOf = m => Object.keys(LEVEL).find(k=>LEVEL[k][0]===m.start && LEVEL[k][1]===m.big) || 'standard';
function setup(m){
  if(!m.start){ m.start = 1000; m.big = 20; }
  const cur = levelOf(m), b = (k,t) => `<button data-a="sdlevel" data-v="${k}" aria-pressed="${cur===k}">${t}<small>${LEVEL[k][0]} points</small></button>`;
  return `<div><p class="lab">How long?</p><div class="seg" role="group" aria-label="Length">${b('casual','Casual')}${b('standard','Standard')}${b('fast','Fast')}</div>
    <p class="hint" style="margin-top:9px">Everyone starts with ${m.start} points. Two players open every hand with ${m.big/2} and ${m.big}. The phone keeps count, so you only need the cards.</p></div>`;
}
function start(m){ m.pts = m.players.map(()=>m.start); m.dealer = 0; m.handNo = 1; m.back = []; m.hand = null; m.stage = 'play'; fresh(); deal(m); }

/* ---------- drawing ---------- */
const crowd = n => n===3||n>4 ? 'three' : '';
function tile(j){
  const m = M(), h = m.hand, out = !h.in[j], turn = h.turn===j, done = h.stage==='done';
  const st = out ? 'Out' : done && h.won.pts[j] ? `Won ${h.won.pts[j]}` : h.folded[j] ? 'Folded' : h.allin[j] ? `All in, ${h.put[j]}` : h.bet[j] ? `${h.bet[j]} this round` : h.put[j] ? `Put in ${h.put[j]}` : 'Nothing yet';
  return `<div class="purse ${out||h.folded[j]?'gone':''} ${turn||(done&&h.won.pts[j])?'turn':''}" ${turn?'aria-current="true"':''}><span class="nm">${seat(j,2)}<b>${esc(pn(j))}</b></span><span class="tt num">${m.pts[j]}${j===m.dealer?'<i class="dl">D<span>ealer</span></i>':''}</span><span class="nd">${st}</span></div>`;
}
const table = () => `<div class="purses n${N()} ${crowd(N())}" data-k="seats">${each(M()).map(tile).join('')}</div>`;
const phimg = k => `<img class="pimg" src="${T.BASE}cards/phase-${k+1}.webp" width="240" height="339" alt="${PH[k]} card" decoding="async">`;
const mini = (x,alt) => x || `<img class="pimg" src="${T.BASE}img/back.webp" width="300" height="424" alt="${alt} card, face down">`;
function middle(){
  const m = M(), h = m.hand;
  return `<div class="sdmid" data-k="mid"><p><span>Total</span><b class="num">${h.stage==='done'?h.won.total:total(m)}</b></p><div>${mini(h.pitch&&pimg(h.pitch),'Pitch')}${mini(h.phase!=null&&phimg(h.phase),'Phase')}</div></div>`;
}
const ROUND = ['','Nobody knows the pitch yet.','The pitch is known.','Pitch and phase are known. No new cards this time.','Last round. After this, the cards go up.'];
function turnPanel(){
  const m = M(), h = m.hand, j = h.turn, call = toCall(m,j), r = raiseRange(m,j), first = h.round===1 && h.log.length===2;
  const more = ui.raise!=null && r;
  if(more) ui.raise = Math.max(0,ui.raise);
  const t = total(m), half = m.big/2, snapTo = v => Math.max(r.min,Math.min(r.max,Math.round(v/half)*half));
  const opts = more ? [[r.min,'Smallest'],[snapTo(h.level+(t+call)/2),'Half the total'],[snapTo(h.level+t+call),'The total'],[r.max,r.max===r.own?'All in':'The most']] : [];
  const seen = new Set(), quick = opts.reverse().filter(([v])=>!seen.has(v)&&seen.add(v)).reverse();
  return `<section class="panel" data-k="turn${j}-${h.round}">${first?`<p class="note">Deal 7 cards each. Everyone secretly keeps 2 and puts 5 back. Shuffle all the other cards into one pool.</p>`:''}
    <div><h2 class="big">${esc(pn(j))}, your turn</h2><p class="hint" style="margin-top:7px">Round ${h.round} of 4. ${ROUND[h.round]}</p></div>
    <div class="acts"><button data-a="sdact" data-v="fold">Fold<small>Give up</small></button><button class="k" data-a="sdact" data-v="call">${call?`Call ${call}`:'Check'}<small>${call?(call===m.pts[j]?'All your points':'Stay in'):'Stay in for free'}</small></button><button class="r" data-a="sdraise" aria-expanded="${!!more}" ${r?'':'disabled'}>Raise<small>${r?'Go higher':'Nobody can answer'}</small></button></div>
    ${more?`<div class="stack tight" data-k="more"><p class="lab" style="margin:0">Raise to</p><div class="price"><button data-a="sdstep" data-d="-1" aria-label="${m.big} less">${I.minus}</button><input id="sdto" class="num" data-in="sdto" inputmode="numeric" maxlength="5" value="${ui.raise||''}" aria-label="Raise to"><button data-a="sdstep" data-d="1" aria-label="${m.big} more">${I.plus}</button></div>
      <div class="quick two">${quick.map(([v,l])=>`<button class="chip" data-a="sdset" data-v="${v}" aria-pressed="${ui.raise===v}">${l} <small>${v}</small></button>`).join('')}</div>
      <button class="btn go big wide" id="sdgo" data-a="sdgo" ${goText().ok?'':'disabled'}>${goText().t}</button></div>`:''}</section>`;
}
function goText(){
  const m = M(), r = raiseRange(m,m.hand.turn), v = ui.raise;
  if(!r) return {ok:false,t:'Raise'};
  if(!v) return {ok:false,t:'Enter the points'};
  if(v<r.min) return {ok:false,t:`The smallest raise is to ${r.min}`};
  if(v>r.max) return {ok:false,t:r.max===r.own?`${esc(pn(m.hand.turn))} has only ${r.max}`:`Nobody can answer more than ${r.max}`};
  return {ok:true,t:v===r.own?`All in with ${v}`:`Raise to ${v}`};
}
const DRAW = 'Starting left of the dealer, everyone still in draws 2 cards, looks at all 4 and keeps the best 2. Shuffle the rest back into the pool.';
const quietNote = () => M().hand.quiet ? `<p class="note">Nobody could raise in round ${M().hand.round}, so it was skipped.</p>` : '';
function stepPanel(){
  const m = M(), h = m.hand, st = h.stage;
  if(st==='pitch') return `<section class="panel" data-k="pitch">${quietNote()}<h2 class="big">Flip the pitch card</h2><p>Turn it over for everyone and tap it here.</p>
    <div class="pitches">${['G','D','F'].map(k=>`<button data-a="sdpitch" data-v="${k}" aria-pressed="${h.pitch===k}" aria-label="${PIT[k].full}">${pimg(k)}</button>`).join('')}</div>
    ${h.pitch?`<p data-k="d">${DRAW}</p>`:''}<button class="btn go big wide" data-a="sdround" ${h.pitch?'':'disabled'}>${h.pitch?'Everyone has 2 cards':'Tap the pitch card'}</button></section>`;
  if(st==='phase') return `<section class="panel" data-k="phase">${quietNote()}<h2 class="big">Flip the phase card</h2><p>Turn it over for everyone and tap it here. Nobody draws new cards this time.</p>
    <div class="pitches">${[0,1,2].map(k=>`<button data-a="sdphase" data-v="${k}" aria-pressed="${h.phase===k}" aria-label="${PH[k]}">${phimg(k)}</button>`).join('')}</div>
    <button class="btn go big wide" data-a="sdround" ${h.phase!=null?'':'disabled'}>${h.phase!=null?'Go to round 3':'Tap the phase card'}</button></section>`;
  if(st==='draw') return `<section class="panel" data-k="draw">${quietNote()}<h2 class="big">The last draw</h2><p>${DRAW}</p><button class="btn go big wide" data-a="sdround">Everyone has 2 cards</button></section>`;
  return cardsPanel();
}
const where = h => `${low1(PIT[h.pitch].full)}, ${low1(PH[h.phase])}`;
function cardsPanel(){
  const m = M(), h = m.hand, l = lives(m);
  if(ui.tap){ const w = ui.tap.filter(j=>live(m,j));
    return `<section class="panel" data-k="tap">${quietNote()}<h2 class="big">Who won?</h2><p>Add each player’s batting and bowling rating: ${where(h)}. The highest wins. Tap two players if they are level.</p>
      <div class="purses n${l.length}">${l.map(j=>`<button class="purse" data-a="sdwho" data-v="${j}" aria-pressed="${w.includes(j)}"><span class="nm">${seat(j,2)}<b>${esc(pn(j))}</b></span><span class="nd">Put in ${h.put[j]}</span></button>`).join('')}</div>
      <button class="btn go big wide" data-a="sdaward" ${w.length?'':'disabled'}>${!w.length?'Tap the winner':w.length===1?`${esc(pn(w[0]))} wins ${total(m)}`:`Split ${total(m)}`}</button><button class="link" data-a="sdtap">Tap the cards instead</button></section>`; }
  const miss = l.filter(j=>h.cards[j].length<2).length;
  return `<section class="panel" data-k="cards">${quietNote()}<div><h2 class="big">Cards up</h2><p class="hint" style="margin-top:7px">Tap the 2 cards everyone shows. ${PIT[h.pitch].full}, ${low1(PH[h.phase])}.</p></div>
    <div>${l.map(j=>showRow(j)).join('')}</div>
    <div class="cta ${miss?'off':''}"><button class="btn go big wide" data-a="sdaward" ${miss?'disabled':''}>${miss?`${s1(miss,'player')} to go`:'See who won'}</button></div>
    <button class="link" data-a="sdtap">Skip the cards, just tap who won</button></section>`;
}
function showRow(j,won){
  const h = M().hand, ids = h.cards[j], sc = ids.length===2 ? handScore(ids,h.pitch,h.phase) : null;
  const slot = k => ids[k] ? cimg(ids[k]) : `<span class="phd">${I.plus}</span>`;
  const line = !sc ? 'Tap to choose the cards' : sc.dead ? `Two ${low1(RNS[C[ids[0]].role])}: half of ${sc.one}` : `${esc(C[sc.bat].nick)} ${sc.r[0]} + ${esc(C[sc.bowl].nick)} ${sc.r[1]}`;
  const inner = `<span class="pair">${slot(0)}${slot(1)}</span><span><b>${esc(pn(j))}</b><small>${line}</small></span><span class="rt num">${sc?sc.v:''}</span>`;
  return won!=null ? `<div class="hand ${won?'best':''}">${inner}</div>` : `<button class="hand ${!sc?'next':''}" data-a="sdhand" data-v="${j}" aria-label="${esc(pn(j))}: ${sc?line:'tap to choose the 2 cards'}">${inner}</button>`;
}
function donePanel(){
  const m = M(), h = m.hand, w = h.won, l = standing(m), who = names(w.who.map(j=>esc(pn(j))));
  const nd = l.length>1 ? next(m,m.dealer,j=>m.pts[j]>0) : null;
  const how = w.how==='fold' ? 'Everyone else folded. The cards stay secret.' : w.who.length>1 ? `Level. ${names(w.who.map(j=>`${esc(pn(j))} gets ${w.pts[j]}`))}.` : `Highest batting plus bowling: ${where(h)}.`;
  const out = each(m).filter(j=>h.in[j] && !m.pts[j]);
  return `<section class="panel" data-k="done"><div><h2 class="big">${w.who.length>1?`${who} share ${w.total}`:`${who} wins ${w.total}`}</h2><p style="margin-top:7px">${how}</p></div>
    ${w.how==='cards'?`<div>${lives(m).sort((a,b)=>handScore(h.cards[b],h.pitch,h.phase).v-handScore(h.cards[a],h.pitch,h.phase).v).map(j=>showRow(j,w.who.includes(j))).join('')}</div>`:''}
    ${out.length?`<p class="note">${names(out.map(j=>esc(pn(j))))} ${out.length>1?'are':'is'} out of points.</p>`:''}
    <button class="btn go big wide" data-a="sdnext">${nd==null?'See the champion':`Deal hand ${m.handNo+1}`}</button>
    ${nd!=null?`<p class="hint">${esc(pn(nd))} deals next. Collect and shuffle all 42 cards.</p>`:''}</section>`;
}
function logPanel(){
  const m = M(), l = m.hand.log.slice().reverse(), show = ui.alllog ? l : l.slice(0,5);
  return `<section class="panel" data-k="log"><div class="spread"><h2>This hand</h2><button class="btn sm" data-a="sdundo" ${m.back.length?'':'disabled'}>${I.undo}Undo</button></div>
    <ul class="sdlog">${show.map(([j,t,v],k)=>`<li data-k="${l.length-k}">${seat(j,1)}<span>${esc(pn(j))} ${t}</span><b class="num">${v}</b></li>`).join('')}</ul>${l.length>5?`<button class="link" data-a="sdlog">${ui.alllog?'Show less':'Show the whole hand'}</button>`:''}</section>`;
}
function render(m){
  if(m.stage==='result') return result(m);
  const h = m.hand, main = h.stage==='play' ? turnPanel() : h.stage==='done' ? donePanel() : stepPanel();
  const end = `<div class="row"><button class="btn sm line" data-a="sdend">End the game</button></div>`;
  if(D()) return page('sd', cols(middle()+main, table()+logPanel()+end));
  return page('sd', `<div class="stack sd">${table()}${middle()}${main}${logPanel()}${end}</div>`);
}

/* ---------- the end ---------- */
const ranking = m => each(m).sort((a,b)=>m.pts[b]-m.pts[a]||a-b);
const diff = (m,j) => { const d = m.pts[j]-m.start; return d>0 ? `${d} up` : d<0 ? `${-d} down` : 'level with the start'; };
function keep(m,order,top){
  const e = {id:m.id, date:m.date, title:m.title, format:'showdown', hands:m.hands, winner:order.filter(j=>m.pts[j]===top).map(pn).join(' & '), top, players:order.map(j=>({n:pn(j), t:m.pts[j], s:diff(m,j)}))};
  const at = T.H.findIndex(x=>x.id===m.id), first = !m.saved; if(at<0){ if(first) T.H.unshift(e); } else T.H[at] = e;
  T.saveH(); m.saved = true; const sig = JSON.stringify(e); if(m.sig!==sig){ m.sig = sig; T.LOG.end(m,{t:m.pts.map(v=>({total:v,bat:0,bwl:0})), winners:order.filter(j=>m.pts[j]===top), cards:[], potm:null}); }
  if(first) setTimeout(T.bits,120);
}
function result(m){
  const order = ranking(m), top = m.pts[order[0]], w = order.filter(j=>m.pts[j]===top); keep(m,order,top);
  const who = names(w.map(pn)), lw = Math.max(...who.split(/\s+/).map(x=>x.length)), last = standing(m).length===1;
  const win = `<div class="win"><p class="k">${w.length>1?'It’s a tie':last?'Last one standing':'The winner is'}</p><h1 style="--fs:${Math.min(25,Math.round(168/lw))}vw">${esc(who)}</h1><p><b>${top} points</b>${w.length>1?' each':''} after ${s1(m.hands,'hand')}.</p>${m.title?`<p>${esc(m.title)}</p>`:''}</div>`;
  let rank = 0, prev = null;
  const tbl = `<section class="panel"><h2>Final table</h2><div>${order.map((j,k)=>{ if(m.pts[j]!==prev){ rank = k+1; prev = m.pts[j]; } return `<div class="lrow"><span class="rk">${rank}</span>${seat(j,1)}<b>${esc(pn(j))}<small>${m.pts[j]?diff(m,j):'Out of points'}</small></b><span class="tt num">${m.pts[j]}</span></div>`; }).join('')}</div></section>`;
  const share = `<section class="panel"><h2>Tell the group</h2><button class="btn go big wide" data-a="wa">${I.wa}Send on WhatsApp</button><div class="seg"><button data-a="shr">Share</button><button data-a="cpy">Copy text</button></div></section>`;
  const btns = `<div class="stack tight"><button class="btn big wide" data-a="again">Play again, same players</button><div class="row"><button class="btn sm line" data-a="sdundo">Back to the table</button><button class="btn sm line" data-a="home">Home</button></div></div>`;
  if(D()) return page('sdend', cols(win+btns, tbl+share));
  return page('sdend', `<div class="stack">${win}${tbl}${share}${btns}</div>`);
}
function share(m){
  const o = ranking(m), top = m.pts[o[0]], w = o.filter(j=>m.pts[j]===top);
  return `🏏 *Cricket League Legends*\nShowdown, ${s1(m.hands,'hand')}${m.title?'\n'+m.title:''}\n\n🏆 ${names(w.map(pn))} ${w.length>1?'tied on':'won with'} ${top} points\n\n${o.map((j,k)=>`${k+1}. ${pn(j)}  ${m.pts[j]}`).join('\n')}\n\nattirecards.com`;
}

/* ---------- choosing the two cards a player shows ---------- */
function handSheet(s){
  const m = M(), h = m.hand, j = s.p, mine = h.cards[j], used = new Set(each(m).filter(k=>k!==j).flatMap(k=>h.cards[k])), p = PIT[h.pitch].i, f = s.f||'all';
  const list = CARDS.filter(c=>f==='all'||c.role===f), r = g => g[p][h.phase];
  return {title:`${pn(j)}’s 2 cards`, sub:`${PIT[h.pitch].full}, ${low1(PH[h.phase])}`, bar:chips('sdf',f,[['all','All'],['bat','Batters'],['bowl','Bowlers'],['ar','Allrounders']]),
    body:`<div class="cgrid four">${list.map(c=>`<button class="cbtn ${used.has(c.id)?'off':''}" data-k="${c.id}" data-a="sdcard" data-id="${c.id}" aria-pressed="${mine.includes(c.id)}" ${used.has(c.id)?'disabled':''} aria-label="${esc(c.nick)}, ${low1(RN[c.role])}">${cimg(c.id)}<span class="rate num">${[c.bat,c.bowl].filter(Boolean).map(r).join(' / ')}</span></button>`).join('')}</div>`,
    footer:`<span class="hint" style="flex:1;align-self:center">${mine.length} of 2 tapped</span><button class="btn sm ${mine.length===2?'go':''}" data-a="close">${mine.length===2?'Done':'Close'}</button>`};
}

/* ---------- actions ---------- */
const go = fn => { snap(); fn(M()); fresh(); T.render(); T.goTop(); };
const actions = {
  sdlevel(d){ const m = M(); [m.start,m.big] = LEVEL[d.v]; T.render(); },
  sdact(d){ if(M().hand.stage!=='play') return; const m = M(), j = m.hand.turn, call = toCall(m,j); go(x=>act(x,d.v)); T.toast(d.v==='fold'?`${esc(pn(j))} folds`:call?`${esc(pn(j))} calls ${call}`:`${esc(pn(j))} checks`,'sdundo'); },
  sdraise(){ const m = M(), r = raiseRange(m,m.hand.turn); if(!r) return; ui.raise = ui.raise==null ? r.min : null; T.render(); const el = document.getElementById('sdgo'); el && el.scrollIntoView({block:'nearest'}); },
  sdstep(d){ const m = M(), r = raiseRange(m,m.hand.turn); ui.raise = Math.max(r.min,Math.min(r.max,(ui.raise||r.min)+(+d.d)*m.big)); T.render(); },
  sdset(d){ ui.raise = +d.v; T.render(); },
  sdgo(){ if(!goText().ok) return; const m = M(), j = m.hand.turn, v = ui.raise; go(x=>act(x,'raise',v)); T.toast(`${esc(pn(j))} raises to ${v}`,'sdundo'); },
  sdpitch(d){ M().hand.pitch = d.v; T.render(); },
  sdphase(d){ M().hand.phase = +d.v; T.render(); },
  sdround(){ const h = M().hand; if((h.stage==='pitch'&&!h.pitch)||(h.stage==='phase'&&h.phase==null)||!['pitch','phase','draw'].includes(h.stage)) return; go(openRound); },
  sdhand(d){ ui.sheet = {t:'sdhand', p:+d.v, f:'all'}; T.renderSheet(); },
  sdf(d){ ui.sheet.f = d.v; T.renderSheet(); const sb = document.querySelector('.sheet .sb'); if(sb) sb.scrollTop = 0; },
  sdcard(d){ const m = M(), h = m.hand, j = ui.sheet.p, c = h.cards[j], i = c.indexOf(d.id);
    if(i>-1) c.splice(i,1); else { if(c.length>1) c.shift(); c.push(d.id); }
    if(i<0 && c.length===2){ const nx = lives(m).find(k=>h.cards[k].length<2); ui.sheet = nx==null ? null : {t:'sdhand', p:nx, f:'all'}; const sb = document.querySelector('.sheet .sb'); if(sb) sb.scrollTop = 0; }
    T.render(); },
  sdtap(){ ui.tap = ui.tap ? null : []; T.render(); },
  sdwho(d){ const j = +d.v; ui.tap = ui.tap.includes(j) ? ui.tap.filter(x=>x!==j) : ui.tap.concat(j); T.render(); },
  sdaward(){ const m = M(), h = m.hand, l = lives(m); if(h.stage!=='cards') return;
    if(ui.tap){ const w = ui.tap.filter(j=>live(m,j)); if(w.length) go(x=>award(x,w,'tap')); return; }
    if(l.some(j=>h.cards[j].length<2)) return;
    const v = l.map(j=>handScore(h.cards[j],h.pitch,h.phase).v), top = Math.max(...v); go(x=>award(x,l.filter((_,k)=>v[k]===top),'cards')); },
  sdnext(){ if(M().hand.stage!=='done') return; go(m=>{ if(standing(m).length<2){ m.hands = m.handNo; m.stage = 'result'; return; } m.dealer = next(m,m.dealer,j=>m.pts[j]>0); m.handNo++; deal(m); }); },
  sdend(){ const h = M().hand, open = h.stage!=='done';
    if(open && M().handNo===1){ T.ask('Leave this game?','No hand is finished yet, so there is no winner. The game is not saved.','Leave',()=>{ T.S.m = null; T.S.view = 'home'; fresh(); T.render(); T.goTop(); }); return; }
    T.ask('End the game?',open?'This hand does not count. Everyone gets back what they put in, and the player with the most points wins.':'The player with the most points wins.','End the game',()=>go(m=>{ if(m.hand.stage!=='done') each(m).forEach(j=>m.pts[j]+=m.hand.put[j]); m.hands = m.handNo-(open?1:0); m.stage = 'result'; T.untoast(); })); },
  sdundo(){ const m = M(), o = m && m.back && m.back.pop(); if(!o) return; Object.assign(m,JSON.parse(o)); fresh(); T.untoast(); T.render(); T.goTop(); },
  sdlog(){ ui.alllog = !ui.alllog; T.render(); }
};
const input = {sdto(t){ const c = t.value.replace(/\D/g,'').slice(0,5); if(c!==t.value) t.value = c; ui.raise = c===''?0:parseInt(c,10); const g = goText(), b = document.getElementById('sdgo'); b.innerHTML = g.t; b.disabled = !g.ok; }};
document.addEventListener('keydown', e => { if(e.key==='Enter' && e.target.id==='sdto'){ e.preventDefault(); actions.sdgo(); } });

/* round 2 of the first hand, after a raise */
function sample(m){
  m.players = ['Chachu','Bunty','Neha','Sid'].map(n=>({name:n})); m.title = 'Saturday night showdown'; m.sample = true; if(!m.start){ m.start = 1000; m.big = 20; }
  start(m); act(m,'call'); act(m,'fold'); act(m,'call'); act(m,'call'); m.hand.pitch = 'D'; openRound(m); act(m,'raise',m.big*3); m.back = [];
}
return {scene:()=>'felt', setup, start, render, share, sample, actions, input, rules:()=>'showdown', sheet:{sdhand:handSheet},
  engine:{deal,act,openRound,award,toCall,raiseRange,handScore,lives,total,next,live,able}};
};
