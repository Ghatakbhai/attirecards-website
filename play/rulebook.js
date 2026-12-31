/* the /rules page: marks the chapter you are in, colours the bar to match, and draws the snake once when it comes into view */
(function(){
  const S = [...document.querySelectorAll('section[data-scene]')], links = [...document.querySelectorAll('.chapnav a')], nav = document.querySelector('.chapnav .tagrow'), meta = document.querySelector('meta[name=theme-color]');
  const TINT = {night:'#14224a',G:'#9bcb52',win:'#ffc527',draft:'#3b1a78',auction:'#1a130f',felt:'#8c1708',D:'#d9a453'};
  let cur;
  function mark(k){
    if(k===cur) return; cur = k;
    const sec = S.find(s=>s.id===k), scene = sec ? sec.dataset.scene : 'night';
    document.body.dataset.scene = scene; meta.content = document.documentElement.style.background = TINT[scene];
    links.forEach(a => { const on = a.hash==='#'+k; on ? a.setAttribute('aria-current','true') : a.removeAttribute('aria-current');
      if(on) nav.scrollTo({left:a.offsetLeft-nav.clientWidth/2+a.clientWidth/2, behavior:'smooth'}); });
  }
  const io = new IntersectionObserver(() => { const y = 150; let k = ''; for(const s of S){ if(s.getBoundingClientRect().top<=y) k = s.id; } mark(k); }, {rootMargin:'-130px 0px -70% 0px', threshold:[0,1]});
  S.forEach(s=>io.observe(s));
  const sn = document.querySelector('.snakeway');
  if(sn && !matchMedia('(prefers-reduced-motion:reduce)').matches){ sn.classList.add('wait'); const o = new IntersectionObserver(e=>{ if(e[0].isIntersecting){ sn.classList.remove('wait'); o.disconnect(); } },{threshold:.6}); o.observe(sn); }
  window.CLL.log.opened('rules');
})();
