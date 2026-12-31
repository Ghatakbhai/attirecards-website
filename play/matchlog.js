/* Match counter. It tells ATTIRE Cards how the game is played: which way of playing, how many overs, which cards, which scores.
   It never sends names, the match title, a phone number or an exact place.
   LOG_URL is the address of the match log on Cloudflare. While it is empty, nothing is sent and nothing about it is shown. */
window.CLL = window.CLL || {};
(function(){
  const LOG_URL = '';
  const K = {id:'cll-log-id', off:'cll-log-off', q:'cll-log-queue', open:'cll-log-open-'};
  const get = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
  const set = (k,v) => { try{ v==null ? localStorage.removeItem(k) : localStorage.setItem(k,v); }catch(e){} };
  const rnd = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map(x=>x.toString(16).padStart(2,'0')).join(''); };
  const ready = () => !!LOG_URL && get(K.off)!=='1';
  const phone = () => { let i = get(K.id); if(!i){ i = rnd(); set(K.id,i); } return i; };
  let busy = false;
  function queue(){ try{ return JSON.parse(get(K.q)||'[]'); }catch(e){ return []; } }
  function add(ev){ if(!ready()) return; const q = queue(); q.push(ev); set(K.q, JSON.stringify(q.slice(-20))); flush(); }
  function flush(){
    if(!ready() || busy || navigator.onLine===false) return;
    const q = queue(); if(!q.length) return;
    busy = true;
    fetch(LOG_URL, {method:'POST', headers:{'content-type':'text/plain'}, body:JSON.stringify({v:1, dev:phone(), ev:q}), keepalive:true, credentials:'omit'})
      .then(r => { const done = r.ok || r.status===400; if(done) set(K.q, JSON.stringify(queue().slice(q.length))); return done; })   // 400 = the log refused it: do not send it forever
      .catch(()=>false).then(done => { busy = false; if(done && queue().length) flush(); });
  }
  const overs = m => m.format==='showdown' ? 0 : m.overs;   // a showdown has hands, not overs
  const now = () => Math.floor(Date.now()/1000);
  const nick = id => CLL.CARDS.find(c=>c.id===id).nick;
  CLL.log = {
    exists: () => !!LOG_URL,
    isOff: () => get(K.off)==='1',
    toggle(){ if(get(K.off)==='1') set(K.off,null); else { set(K.off,'1'); set(K.q,null); set(K.id,null); } },
    opened(page){ if(!ready()) return; const d = new Date().toISOString().slice(0,10); if(get(K.open+page)===d) return; set(K.open+page,d); add({t:'open', page, at:now()}); },
    start(m){ if(m.sample || !ready()) return; m.uid = m.uid || rnd(); m.t0 = m.t0 || now();
      add({t:'start', uid:m.uid, at:m.t0, format:m.format, mode:m.mode, overs:overs(m), players:m.players.length}); },
    /* cards: [nickname, seat, times played, points, 1 if that seat won]. Seats are numbers, never names. */
    end(m, r){ if(m.sample || !m.uid || !ready()) return;
      add({t:'end', uid:m.uid, at:now(), start:m.t0, format:m.format, mode:m.mode, overs:overs(m), players:m.players.length, pitch:m.pitch,
        scores:r.t.map(x=>[x.total,x.bat,x.bwl]), won:r.winners, cards:r.cards.map(c=>[nick(c.id), c.p, c.n, c.v, r.winners.includes(c.p)?1:0]),
        potm:r.potm && r.potm.id ? nick(r.potm.id) : '', potmPts:r.potm ? r.potm.v : 0, sales:m.sales.filter(s=>s.c).map(s=>[nick(s.c), s.price])}); }
  };
  addEventListener('online', flush); setTimeout(flush, 2500);
})();
