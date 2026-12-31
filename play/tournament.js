/* Tournament: 6 players, 2 groups of 3, 12 group matches, then the final.
   Full: keep, discard and auction as usual, then every match is scored card by card with the normal match screen.
   Quick: only the final score of each match is typed in.
   While a match is open, S.m is that match and S.t is the tournament. Closing it puts it back into its place in the tournament. */
window.CLL = window.CLL || {}; CLL.modes = CLL.modes || {};
CLL.modes.tour = function(T){
'use strict';
const {ui, C, CARDS, PIT, I, D, pn, esc, s1, names, low1, sum, seat, pchip, segb, tabbar, cols, page, cimg, pimg, within} = T;
const S = () => T.S, cup = () => T.S.t || T.S.m;          // the tournament, also while one of its matches is open
const HOMES = ['G','D','F','G','D','F'], GN = ['A','B'];
const nm = p => cup().players[p].name || 'Player '+(p+1);
const full = t => t.mode==='cards';

/* ============================== the sums ============================== */
/* seats of one group, in the order green, dusty, flat */
const groupOf = (t,g) => t.place.slice(g*3,g*3+3);
function settle(t){ t.home = []; t.place.forEach((p,i)=>t.home[p] = HOMES[i]); }
/* everyone hosts both rivals once. The two groups take turns, so nobody waits long */
function fixtures(t){
  const a = [];
  [[0,1],[2,0],[1,2],[0,2],[1,0],[2,1]].forEach(([h,w])=>[0,1].forEach(g=>{ const x = groupOf(t,g); a.push({g, h:x[h], a:x[w], s:null, m:null}); }));
  return a;
}
/* win 2, tie 1. Level on points: net score, then total score, then the score against each other, then the order at the start */
function ranking(t,g){
  const rows = groupOf(t,g).map(p=>({p, pl:0, w:0, t:0, l:0, sf:0, sa:0, pts:0, h:0})), of = p => rows.find(r=>r.p===p);
  const fx = t.fx.filter(f=>f.g===g && f.s);
  fx.forEach(f=>[[f.h,0],[f.a,1]].forEach(([p,k])=>{ const r = of(p), x = f.s[k], y = f.s[1-k]; r.pl++; r.sf+=x; r.sa+=y; if(x>y){ r.w++; r.pts+=2; } else if(x===y){ r.t++; r.pts++; } else r.l++; }));
  rows.forEach(r=>r.net = r.sf-r.sa);
  const level = (a,b) => a.pts===b.pts && a.net===b.net && a.sf===b.sf;
  rows.forEach(r=>{ const mates = rows.filter(x=>level(x,r)).map(x=>x.p); r.h = sum(fx.filter(f=>mates.includes(f.h)&&mates.includes(f.a)&&(f.h===r.p||f.a===r.p)).map(f=>f.s[f.h===r.p?0:1])); });
  return rows.sort((a,b)=>b.pts-a.pts || b.net-a.net || b.sf-a.sf || b.h-a.h || a.p-b.p);
}
const played = t => t.fx.filter(f=>f.s).length;
const groupsDone = t => played(t)===12;
const tops = t => [ranking(t,0)[0], ranking(t,1)[0]];
/* who is champion, if that is settled. r = why */
function final(t){
  const f = t.fin; if(!f || !f.kind) return null;
  const g = f.games.filter(x=>x.s), w = [0,0], agg = [0,0]; g.forEach(x=>{ agg[0]+=x.s[0]; agg[1]+=x.s[1]; if(x.s[0]!==x.s[1]) w[x.s[0]>x.s[1]?0:1]++; });
  const need = f.kind==='one'?1:3, rest = need-g.length, o = {w, agg, n:g.length, champ:null, r:''}, set = (k,r) => { o.champ = f.p[k]; o.other = f.p[1-k]; o.r = r; };
  if(Math.abs(w[0]-w[1])>rest) set(w[0]>w[1]?0:1,'');
  else if(!rest){
    if(f.kind==='three' && agg[0]!==agg[1]){ const k = agg[0]>agg[1]?0:1; set(k,`The higher score over all three matches decides: ${agg[k]} against ${agg[1-k]}.`); }
    else { const [a,b] = tops(t), k = (a.pts-b.pts || a.net-b.net || a.sf-b.sf || b.p-a.p)>0?0:1, x = k?b:a, y = k?a:b;
      set(k,`The better group finish decides: ${x.pts!==y.pts?`${x.pts} points against ${y.pts}`:x.net!==y.net?`net score ${plus(x.net)} against ${plus(y.net)}`:x.sf!==y.sf?`${x.sf} scored against ${y.sf}`:'the order at the start'}.`); }
  }
  return o;
}
/* after a change in a group: a final between the wrong players starts again */
function recheck(t){
  if(!t.fin) return false;
  if(groupsDone(t) && tops(t).every((r,k)=>r.p===t.fin.p[k])) return false;
  t.fin = null; return true;
}
/* points of every card for its owner, over all matches */
function cardSums(t,all){
  const by = {}, list = [];
  t.fx.concat(t.fin?t.fin.games:[]).forEach(f=>{ if(!f.m || !f.s) return;
    within(f.m,T.matchCards).forEach(c=>{ const p = f.m.seats[c.p], k = p+'|'+c.id; if(!by[k]) list.push(by[k] = {p, id:c.id, v:0, n:0, best:0}); const x = by[k]; x.v+=c.v; x.n++; x.best = Math.max(x.best,c.v); }); });
  const ch = (final(t)||{}).champ;
  return list.filter(x=>all||x.v>0).sort((a,b)=>b.v-a.v || (b.p===ch)-(a.p===ch) || b.best-a.best);
}
/* ============================== end of the sums ============================== */
const plus = v => v>0 ? '+'+v : v<0 ? '–'+(-v) : '0';

/* ---------- set-up and groups ---------- */
const setup = m => `<div><p class="lab">How do you want to run it?</p><div class="seg" role="group" aria-label="Scoring">${segb('setm','cards',full(m),'Full','Tap every card')}${segb('setm','quick',!full(m),'Quick','Type the scores')}</div>
  <p class="hint" style="margin-top:9px">${full(m)?'The tracker runs the auction, scores all the matches, keeps the tables and finds the player of the tournament.':'You run the auction and score on paper or in your head. The tracker keeps the tables and the final.'}</p></div>`;
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; }
function start(m){ m.overs = 3; m.place = shuffle([0,1,2,3,4,5]); settle(m); m.fx = []; m.fin = null; ui.swap = null; m.stage = 'groups'; }
function renderGroups(m){
  const g = k => `<section class="panel"><h2>Group ${GN[k]}</h2><div class="gslots">${groupOf(m,k).map((p,i)=>`<button class="gslot" data-a="tswap" data-v="${k*3+i}" aria-pressed="${ui.swap===k*3+i}">${pimg(HOMES[k*3+i])}<span>${seat(p,1)}<b>${esc(nm(p))}</b></span></button>`).join('')}</div></section>`;
  return page('groups', `<div class="stack narrow mid"><div class="ovhead"><h2>The groups</h2><p>Each player’s home pitch is shown. In a group, everyone meets both rivals twice: once at home, once away.</p></div><div class="duo">${g(0)}${g(1)}</div>
    <p class="on-scene hint">${ui.swap!=null?`Now tap the player who swaps places with ${esc(nm(m.place[ui.swap]))}.`:'Drew the groups yourselves? Tap two players to swap their places.'}</p>
    <button class="btn go big wide" data-a="tdeal">${full(m)?'Deal the cards':'Go to the matches'}</button><div><button class="btn sm line" data-a="tdraw">Draw again</button></div></div>`);
}

/* ---------- tables and matches ---------- */
function tableOf(t,g){
  const r = ranking(t,g), done = t.fx.filter(f=>f.g===g&&f.s).length===6, tie = done && r[0].pts===r[1].pts;
  const why = tie ? (r[0].net!==r[1].net?`net score, ${plus(r[0].net)} against ${plus(r[1].net)}`:r[0].sf!==r[1].sf?`total score, ${r[0].sf} against ${r[1].sf}`:r[0].h!==r[1].h?`the matches against each other, ${r[0].h} to ${r[1].h}`:'the order at the start') : '';
  return `<section class="panel" data-k="grp${g}"><table class="grp"><thead><tr><th scope="col">Group ${GN[g]}</th>${[['Played','Pl'],['Won','W'],['Tied','T'],['Lost','L'],['Net score','Net'],['Points','Pts']].map(([l,x])=>`<th scope="col"><abbr title="${l}">${x}</abbr></th>`).join('')}</tr></thead>
    <tbody>${r.map((x,k)=>`<tr class="${done&&!k?'on':''}" data-k="p${x.p}"><th scope="row"><i class="pit ${t.home[x.p]}" title="${PIT[t.home[x.p]].name} home pitch"></i><b>${esc(nm(x.p))}</b></th><td>${x.pl}</td><td>${x.w}</td><td>${x.t}</td><td>${x.l}</td><td>${plus(x.net)}</td><td class="num">${x.pts}</td></tr>`).join('')}</tbody></table>
    ${done?`<p class="hint"><b>${esc(nm(r[0].p))}</b> goes to the final${tie?`, ahead on ${why}`:''}.</p>`:''}</section>`;
}
const state = f => f.s ? 'done' : f.m && f.m.done.some(Boolean) ? 'open' : '';
const score = f => f.s ? `${f.s[0]} – ${f.s[1]}` : state(f)==='open' ? `Over ${f.m.done.filter(Boolean).length+1}` : 'v';
function fixRow(f,i){
  const w = f.s ? Math.sign(f.s[0]-f.s[1]) : 0;
  return `<button class="mrow ${state(f)}" data-a="topen" data-i="${i}" aria-label="Match ${i+1}: ${esc(nm(f.h))} at home against ${esc(nm(f.a))}${f.s?`, ${f.s[0]} to ${f.s[1]}`:''}"><i class="pit ${cup().home[f.h]}"></i><small class="num">${i+1}</small><span class="${w>0?'w':''}">${esc(nm(f.h))}</span><b class="num">${score(f)}</b><span class="${w<0?'w':''}">${esc(nm(f.a))}</span></button>`;
}
function nextPanel(t){
  const i = t.fx.findIndex(f=>state(f)==='open')>-1 ? t.fx.findIndex(f=>state(f)==='open') : t.fx.findIndex(f=>!f.s), f = t.fx[i], h = t.home[f.h];
  return `<section class="panel next" data-k="next${i}"><div class="nx">${pimg(h)}<div><p class="hint">Match ${i+1} of 12, group ${GN[f.g]}</p><h2>${esc(nm(f.h))} v ${esc(nm(f.a))}</h2><p>On ${esc(nm(f.h))}’s ${low1(PIT[h].full)}, 3 overs.</p></div></div>
    <button class="btn go big wide" data-a="topen" data-i="${i}">${full(t)?(state(f)==='open'?'Carry on with this match':'Play this match'):'Type the score'}</button></section>`;
}
function finalPanel(t){
  const p = t.fin ? t.fin.p : tops(t).map(r=>r.p), who = `<div><p class="hint">The final</p><h2 class="big">${esc(nm(p[0]))} v ${esc(nm(p[1]))}</h2></div>`;
  if(!t.fin) return `<section class="panel next" data-k="fin0">${who}<p>The two finalists choose together.</p><div class="seg">${segb('tkind','one',false,'One match','On one random pitch')}${segb('tkind','three',false,'Three matches','One on each pitch')}</div></section>`;
  const f = final(t), one = t.fin.kind==='one', i = t.fin.games.findIndex(g=>!g.s), used = t.fin.games.map(g=>g.pitch), pitches = ['G','D','F'].filter(k=>!used.includes(k));
  const rows = t.fin.games.map((g,k)=>`<button class="mrow ${state(g)}" data-a="tfopen" data-i="${k}"><i class="pit ${g.pitch}"></i><small class="num">${k+1}</small><span class="${g.s&&g.s[0]>g.s[1]?'w':''}">${esc(nm(p[0]))}</span><b class="num">${score(g)}</b><span class="${g.s&&g.s[1]>g.s[0]?'w':''}">${esc(nm(p[1]))}</span></button>`).join('');
  const lead = !one && f.n && !f.champ && f.champ!==0 ? `<p>${f.w[0]===f.w[1]?`Level at ${f.w[0]}–${f.w[1]}`:`${esc(nm(p[f.w[0]>f.w[1]?0:1]))} leads ${Math.max(...f.w)}–${Math.min(...f.w)}`}.</p>` : '';
  let act; const undo = i>-1 && !t.fin.games[i].m ? `<button class="link" data-a="tfundo">Change the pitch</button>` : '';
  if(f.champ!=null) act = `<p>${f.r?`Level at ${line(t)}. ${f.r}`:`${esc(nm(f.champ))} wins ${line(t)}.`}</p><button class="btn go big wide" data-a="tcrown">Crown ${esc(nm(f.champ))}</button>`;
  else if(i>-1) act = `<button class="btn go big wide" data-a="tfopen" data-i="${i}">${full(t)?(state(t.fin.games[i])==='open'?'Carry on with this match':'Play this match'):'Type the score'}</button>${undo}`;
  else act = `<div><p class="lab">${pitches.length===3?'Shuffle the 3 pitch cards, draw one and tap it':pitches.length===2?'Draw one of the 2 pitch cards left and tap it':'The last pitch. Tap it to play'}</p><div class="pitches">${pitches.map(k=>`<button data-a="tfpitch" data-v="${k}" aria-label="${PIT[k].full}">${pimg(k)}</button>`).join('')}</div></div>`;
  return `<section class="panel next" data-k="fin${t.fin.games.length}">${who}${lead}${rows?`<div>${rows}</div>`:''}${act}${!t.fin.games.length?`<button class="link" data-a="tkind" data-v="">Choose the format again</button>`:''}</section>`;
}
function renderTable(t){
  const done = groupsDone(t), n = played(t), list = `<section class="panel" data-k="list"><div class="spread"><h2>Group matches</h2><span class="hint">${n} of 12 played</span></div><div>${t.fx.map(fixRow).join('')}</div><p class="hint">The home player is on the left, the colour is the pitch. Tap any match to open or correct it.</p></section>`;
  const top = done ? finalPanel(t) : nextPanel(t), tables = tableOf(t,0)+tableOf(t,1);
  const back = full(t) && !t.fx.some(f=>f.m) ? `<div><button class="btn sm line" data-a="tauction">Back to the auction</button></div>` : '';
  const head = `<div class="ovhead" data-k="h"><h2>${esc(t.title||'Tournament')}</h2></div>`;
  if(D()) return page('table', cols(head+top+list+back, tables+(full(t)?T.squadsPanel(-1):'')));
  const sq = full(t) && ui.tab==='squads';
  return page('table', `<div class="stack">${head}${full(t)?tabbar('tab',sq?'squads':'cards',[['cards','Matches'],['squads','Squads']]):''}${sq?T.squadsPanel(-1):top+tables+list+back}</div>`);
}

/* ---------- one match ---------- */
function open(t,f,pitch,label){
  const x = f.m || {id:Date.now(), format:'auction', mode:'cards', overs:3, title:'', seats:[f.h,f.a], stage:'match', pitch, picks:[], keep:[f.h,f.a].map(p=>({kept:T.squad(p), done:true, optout:false})), sales:[], recycled:{}, retired:[], plays:[], rt:[], done:[], ov:0};
  x.players = [f.h,f.a].map(p=>({name:nm(p)})); x.where = label; x.date = t.date;
  for(let o=0;o<3;o++) within(x,()=>T.ensureOver(o));
  ui.view = 'over'; ui.sheet = null; S().t = t; S().m = x;
}
const place = () => { const o = S().open; return o.k==='f' ? S().t.fin.games[o.i] : S().t.fx[o.i]; };
function shut(){
  const f = place(), t = S().t, x = S().m;
  f.s = within(x,()=>T.allDone() ? T.totals().t.map(v=>v.total) : null); f.m = x.done.some(Boolean) || x.plays.some(o=>o.some(y=>y.bat||y.bwl)) ? x : null;
  S().m = t; S().t = null; S().open = null; ui.tab = 'cards'; const again = recheck(t);
  T.render(); T.goTop(); if(again) T.toast('The finalists changed, so the final starts again.');
}
function matchResult(m,R){
  const a = R.t[0].total, b = R.t[1].total, tie = a===b, w = a>b?0:1, g = S().open.k==='g';
  const win = `<div class="win"><p class="k">${tie?'It’s a tie':`${esc(pn(w))} wins`}</p><h1 class="num" style="--fs:27vw">${tie?`${a} – ${b}`:`${Math.max(a,b)} – ${Math.min(a,b)}`}</h1><p>${esc(pn(0))} against ${esc(pn(1))}, ${low1(PIT[m.pitch].full)}.</p>${g?`<p>${tie?'1 table point each.':`2 table points for <b>${esc(pn(w))}</b>.`}</p>`:''}</div>`;
  const btns = `<div class="stack tight"><button class="btn go big wide" data-a="tleave">Back to the tournament</button><div><button class="btn sm line" data-a="toscore">Check the scorecard</button></div></div>`;
  return page('tresult', `<div class="stack narrow">${win}${T.potmPanel(R)}${btns}</div>`);
}
/* quick: two numbers */
function scoreSheet(s){
  const t = cup(), f = s.k==='f' ? t.fin.games[s.i] : t.fx[s.i], pitch = s.k==='f' ? f.pitch : t.home[f.h], v = s.v, ok = v.every(x=>x!=='');
  return {title:`${nm(f.h)} v ${nm(f.a)}`, sub:`${s.k==='f'?'The final':`Match ${s.i+1}`}, ${low1(PIT[pitch].full)}`,
    body:`<p>Type both totals after 3 overs.</p><div class="slots">${[f.h,f.a].map((p,k)=>`<label class="qslot"><small>${esc(nm(p))}</small><input class="rin num" data-in="tsc" data-k="t${k}" data-n="${k}" inputmode="numeric" maxlength="2" autocomplete="off" value="${v[k]}" aria-label="Score of ${esc(nm(p))}"></label>`).join('')}</div>`,
    footer:`${f.s?`<button class="btn sm" data-a="tclear">Clear the score</button>`:`<button class="btn sm" data-a="close">Cancel</button>`}<button class="btn sm go" id="tsave" data-a="tsave" ${ok?'':'disabled'}>Save</button>`};
}
const askScore = (k,i) => { const t = cup(), f = k==='f'?t.fin.games[i]:t.fx[i]; ui.sheet = {t:'tscore', k, i, v:f.s?f.s.map(String):['','']}; T.renderSheet(); const el = document.querySelector('.sheet input.rin'); el && el.focus(); };

/* ---------- the champion ---------- */
function order(t){ const f = final(t), rest = [ranking(t,0),ranking(t,1)].flat().filter(r=>r.p!==f.champ&&r.p!==f.other).sort((a,b)=>b.pts-a.pts||b.net-a.net||b.sf-a.sf||a.p-b.p);
  const all = [ranking(t,0),ranking(t,1)].flat(); return [all.find(r=>r.p===f.champ), all.find(r=>r.p===f.other), ...rest]; }
const line = t => { const f = final(t), k = t.fin.p.indexOf(f.champ), one = t.fin.kind==='one'; return one ? `${t.fin.games[0].s[k]} – ${t.fin.games[0].s[1-k]}` : `${f.w[k]}–${f.w[1-k]}`; };
const beat = t => { const f = final(t), o = nm(f.other), one = t.fin.kind==='one', s = t.fin.games[0].s; return (one ? s[0]===s[1] : f.w[0]===f.w[1]) ? `Level ${line(t)} with ${o} in the final.` : `Beat ${o} ${line(t)} in the final.`; };
function keep(t,star){
  const f = final(t), e = {id:t.id, date:t.date, title:t.title, format:'tour', winner:nm(f.champ), top:null, note:beat(t)+(f.r?' '+f.r:''),
    players:order(t).map(r=>({n:nm(r.p), t:r.pts, s:`Group ${GN[t.place.indexOf(r.p)<3?0:1]}, net ${plus(r.net)}`})), star:star?{id:star.id,p:nm(star.p),v:star.v}:null};
  const at = T.H.findIndex(x=>x.id===t.id), first = !t.saved; if(at<0){ if(first) T.H.unshift(e); } else T.H[at] = e;
  T.saveH(); t.saved = true; const sig = JSON.stringify(e); if(t.sig!==sig){ t.sig = sig; T.LOG.end(t,{t:t.players.map((_,p)=>{ const r = order(t).find(x=>x.p===p); return {total:r.sf,bat:0,bwl:0}; }), winners:[f.champ], cards:cardSums(t,true), potm:star||null}); }
  if(first) setTimeout(T.bits,120);
}
function result(t){
  const f = final(t); if(!f || f.champ==null){ t.stage = 'table'; return renderTable(t); }
  const l = cardSums(t), star = l[0]; keep(t,star);
  const who = nm(f.champ), lw = Math.max(...who.split(/\s+/).map(x=>x.length));
  const win = `<div class="win"><p class="k">The champion is</p><h1 style="--fs:${Math.min(25,Math.round(168/lw))}vw">${esc(who)}</h1><p>${esc(beat(t))}</p>${f.r?`<p>${f.r}</p>`:''}${t.title?`<p>${esc(t.title)}</p>`:''}</div>`;
  const pot = star ? `<section class="potm" data-k="potm"><h2>Player of the tournament</h2><div class="who"><button class="cardbox" data-k="${star.id}" data-a="zoom" data-id="${star.id}" aria-label="See ${esc(C[star.id].nick)} bigger">${cimg(star.id)}</button><div><h3>${esc(C[star.id].nick)}</h3><p class="by">Played by <b>${esc(nm(star.p))}</b></p><p class="pts num">+${star.v}<small>points</small></p><p class="by">in ${s1(star.n,'match').replace('matchs','matches')}</p></div></div>
    ${l.length>1?`<div class="next3"><p><b>Also in the running</b></p>${l.slice(1,4).map(c=>`<span>${esc(C[c.id].nick)}, ${esc(nm(c.p))}<b>+${c.v}</b></span>`).join('')}</div>`:''}</section>` : '';
  const sh = `<section class="panel"><h2>Tell the group</h2><button class="btn go big wide" data-a="wa">${I.wa}Send on WhatsApp</button><div class="seg"><button data-a="shr">Share</button><button data-a="cpy">Copy text</button></div></section>`;
  const btns = `<div class="stack tight"><button class="btn big wide" data-a="again">Play again, same players</button><div class="row"><button class="btn sm line" data-a="tback">Back to the matches</button><button class="btn sm line" data-a="home">Home</button></div></div>`;
  const tables = tableOf(t,0)+tableOf(t,1);
  if(D()) return page('champ', cols(win+pot+btns, tables+sh));
  return page('champ', `<div class="stack">${win}${pot}${tables}${sh}${btns}</div>`);
}
function share(t){
  const f = final(t), star = cardSums(t)[0];
  return `🏏 *Cricket League Legends*\nTournament, 6 players${t.title?'\n'+t.title:''}\n\n🏆 ${nm(f.champ)} is the champion. ${beat(t)}\n${star?`⭐ Player of the tournament: ${C[star.id].nick} (${nm(star.p)}) +${star.v}\n`:''}\n${[0,1].map(g=>`Group ${GN[g]}\n${ranking(t,g).map((r,k)=>`${k+1}. ${nm(r.p)}  ${r.pts} pts, net ${plus(r.net)}`).join('\n')}`).join('\n\n')}\n\nattirecards.com`;
}

/* ---------- actions ---------- */
const actions = {
  tdraw(){ const m = T.M(); m.place = shuffle(m.place); settle(m); ui.swap = null; T.render(); },
  tswap(d){ const m = T.M(), i = +d.v; if(ui.swap==null) ui.swap = i; else { const j = ui.swap; [m.place[i],m.place[j]] = [m.place[j],m.place[i]]; settle(m); ui.swap = null; } T.render(); },
  tdeal(){ const m = T.M(); m.fx = fixtures(m); m.fin = null; ui.swap = null;
    if(full(m)){ m.keep = m.players.map(()=>({kept:[],done:false,optout:false})); m.sales = []; m.recycled = {}; m.retired = []; ui.kp = 0; m.stage = 'keep'; } else m.stage = 'table'; T.render(); T.goTop(); },
  tauction(){ T.M().stage = 'auction'; T.render(); T.goTop(); },
  topen(d){ const t = T.M(), i = +d.i, f = t.fx[i]; if(!full(t)){ askScore('g',i); return; } S().open = {k:'g',i}; open(t,f,t.home[f.h],`Match ${i+1} of 12`); T.render(); T.goTop(); },
  tfopen(d){ const t = T.M(), i = +d.i, f = t.fin.games[i]; if(!full(t)){ askScore('f',i); return; } S().open = {k:'f',i}; open(t,f,f.pitch,t.fin.kind==='one'?'The final':`Final, match ${i+1} of 3`); T.render(); T.goTop(); },
  tleave(){ shut(); },
  tkind(d){ const t = T.M(); t.fin = d.v ? {kind:d.v, p:tops(t).map(r=>r.p), games:[]} : null; T.render(); },
  tfpitch(d){ const t = T.M(); t.fin.games.push({h:t.fin.p[0], a:t.fin.p[1], pitch:d.v, s:null, m:null}); actions.tfopen({i:t.fin.games.length-1}); if(!full(t)) T.render(); },
  tfundo(){ T.M().fin.games.pop(); T.render(); },
  tsave(){ const s = ui.sheet, t = cup(); if(!s.v.every(x=>x!=='')) return; const f = s.k==='f'?t.fin.games[s.i]:t.fx[s.i]; f.s = s.v.map(Number); ui.sheet = null; const again = recheck(t); T.render(); if(again) T.toast('The finalists changed, so the final starts again.'); else if(s.k==='g') T.toast(`Saved: ${esc(nm(f.h))} ${f.s[0]}, ${esc(nm(f.a))} ${f.s[1]}`); },
  tclear(){ const s = ui.sheet, t = cup(), f = s.k==='f'?t.fin.games[s.i]:t.fx[s.i]; f.s = null; ui.sheet = null; recheck(t); T.render(); },
  tcrown(){ const t = T.M(), f = final(t); if(!f || f.champ==null) return; t.stage = 'result'; T.render(); T.goTop(); },
  tback(){ T.M().stage = 'table'; ui.tab = 'cards'; T.render(); T.goTop(); }
};
const input = {tsc(t){ const c = t.value.replace(/\D/g,'').slice(0,2); if(c!==t.value) t.value = c; ui.sheet.v[+t.dataset.n] = c; document.getElementById('tsave').disabled = !ui.sheet.v.every(x=>x!=='');
  if(c.length===2 && t.dataset.n==='0'){ const o = document.querySelectorAll('.sheet input.rin')[1]; if(!o.value) o.focus(); } }};
document.addEventListener('keydown', e => { if(e.key==='Enter' && e.target.dataset && e.target.dataset.in==='tsc'){ e.preventDefault(); const b = document.getElementById('tsave'); if(!b.disabled) actions.tsave(); } });

/* a tournament after 5 matches */
function sample(m){
  m.players = ['Chachu','Bunty','Neha','Sid','Priya','Kabir'].map(n=>({name:n})); m.title = 'Diwali cup'; m.sample = true; start(m); m.place = [2,0,3,4,1,5]; settle(m); m.fx = fixtures(m); m.stage = 'table'; ui.tab = 'cards';
  if(!full(m)){ [[14,9],[7,12],[11,11],[16,8],[5,13]].forEach((s,i)=>m.fx[i].s = s); return; }
  const avg = c => { const a = (c.bat||[]).concat(c.bowl||[]).flat(); return sum(a)/a.length; }, pool = CARDS.slice().sort((a,b)=>avg(b)-avg(a)), sq = m.players.map(()=>[]);
  for(let i=0;i<42;i++){ const r = Math.floor(i/6), p = r%2?5-i%6:i%6, k = pool.findIndex(c=>sq[p].filter(id=>C[id].role===c.role).length<T.CAP[c.role]); sq[p].push(pool.splice(k,1)[0].id); }
  m.keep = sq.map(k=>({kept:k, done:true, optout:true})); m.sales = []; m.recycled = {}; m.retired = [];
  for(let i=0;i<5;i++){ const f = m.fx[i]; S().open = {k:'g',i}; open(m,f,m.home[f.h],`Match ${i+1} of 12`); const x = S().m;
    for(let o=0;o<3;o++){ x.seats.forEach((p,k)=>{ const of = r => sq[p].filter(id=>C[id].role===r); x.plays[o][k] = {bat:of('bat')[(o+i)%3], bwl:of('bowl')[(o+i*2)%3]}; }); x.done[o] = true; }
    x.stage = 'result'; x.ov = 2; f.s = within(x,()=>T.totals().t.map(v=>v.total)); f.m = x; S().m = m; S().t = null; S().open = null; }
}
const render = m => m.stage==='groups' ? renderGroups(m) : m.stage==='result' ? result(m) : renderTable(m);
return {scene:()=>'night', setup, start, render, share, sample, matchResult, actions, input, rules:()=>'tournament', sheet:{tscore:scoreSheet}, sums:{ranking, fixtures, final, cardSums, settle}};
};
