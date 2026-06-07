/* BZNK 財務健檢 — interactions */
(function(){
  'use strict';

  /* ---- sticky header ---- */
  var header = document.querySelector('.header');
  function onScroll(){
    if(window.scrollY > 30){ header.classList.add('solid'); }
    else{ header.classList.remove('solid'); }
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  /* ---- mobile nav menu ---- */
  var toggle = document.querySelector('.nav-toggle');
  if(toggle){
    toggle.addEventListener('click', function(){
      var open = header.classList.toggle('menu-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.classList.toggle('nav-locked', open);
    });
    // close when a nav link is tapped
    document.querySelectorAll('.nav a, .nav-cta a').forEach(function(a){
      a.addEventListener('click', function(){
        header.classList.remove('menu-open');
        toggle.setAttribute('aria-expanded','false');
        document.body.classList.remove('nav-locked');
      });
    });
  }

  /* ---- reveal on scroll ---- */
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
    });
  },{threshold:.12, rootMargin:'0px 0px -8% 0px'});
  document.querySelectorAll('.reveal').forEach(function(el){
    var sibs = Array.prototype.filter.call(el.parentNode.children, function(c){ return c.classList && c.classList.contains('reveal'); });
    var idx = sibs.indexOf(el);
    el.style.transitionDelay = (Math.min(idx,6)*90)+'ms';
    io.observe(el);
  });
  // safety: reveal anything still hidden after 4s (e.g. JS/observer hiccup)
  setTimeout(function(){
    document.querySelectorAll('.reveal:not(.in)').forEach(function(el){ el.classList.add('in'); });
  },4000);

  /* ---- stat count-up ---- */
  function animateNum(el){
    var target = parseFloat(el.dataset.to);
    var dur = 1400, t0 = null;
    function tick(ts){
      if(!t0) t0 = ts;
      var p = Math.min((ts-t0)/dur,1);
      var eased = 1-Math.pow(1-p,3);
      var v = target*eased;
      el.textContent = (target % 1 === 0) ? Math.round(v).toLocaleString('en-US') : v.toFixed(1);
      if(p<1) requestAnimationFrame(tick);
      else el.textContent = (target % 1 === 0) ? target.toLocaleString('en-US') : target.toFixed(1);
    }
    requestAnimationFrame(tick);
  }
  function inView(el){
    var r = el.getBoundingClientRect();
    return r.top < (window.innerHeight || 999) && r.bottom > 0;
  }

  /* play a single stat (guarded so it only runs once) */
  function playStat(el){
    if(el.dataset.played) return; el.dataset.played = '1';
    animateNum(el);
  }
  var stats = document.querySelectorAll('[data-to]');
  var statIO = new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if(e.isIntersecting){ playStat(e.target); statIO.unobserve(e.target); } });
  },{threshold:.4});
  stats.forEach(function(el){
    if(inView(el)) playStat(el);          // above-the-fold: run immediately
    else statIO.observe(el);              // below: run on scroll-in
  });

  /* ---- hero gauge + bars ---- */
  function playReport(card){
    if(card.dataset.played) return; card.dataset.played = '1';
    var circle = card.querySelector('.gauge-fg');
    if(circle){
      var len = circle.getTotalLength();
      circle.style.strokeDasharray = len;
      circle.style.strokeDashoffset = len;
      requestAnimationFrame(function(){
        circle.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(.22,.61,.36,1)';
        circle.style.strokeDashoffset = len*(1-0.62);
      });
      var v = card.querySelector('.gauge-val');
      if(v) playStat(v);
    }
    card.querySelectorAll('.bar i').forEach(function(b,i){
      setTimeout(function(){ b.style.transform = 'scaleX('+b.dataset.fill+')'; }, 250+i*180);
    });
  }
  var gaugeIO = new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if(e.isIntersecting){ playReport(e.target); gaugeIO.unobserve(e.target); } });
  },{threshold:.3});
  document.querySelectorAll('.report-card').forEach(function(card){
    if(inView(card)) playReport(card);
    else gaugeIO.observe(card);
  });

  /* safety net: if any observer never delivered, snap to final values */
  setTimeout(function(){
    stats.forEach(function(el){ if(!el.dataset.played){ el.dataset.played='1';
      var t=parseFloat(el.dataset.to); el.textContent=(t%1===0)?t.toLocaleString('en-US'):t.toFixed(1); } });
    document.querySelectorAll('.report-card').forEach(function(card){ if(!card.dataset.played){ card.dataset.played='1';
      var c=card.querySelector('.gauge-fg'); if(c){ var l=c.getTotalLength(); c.style.strokeDasharray=l; c.style.strokeDashoffset=l*(1-0.62);
        var v=card.querySelector('.gauge-val'); if(v){v.dataset.played='1';v.textContent='62';} }
      card.querySelectorAll('.bar i').forEach(function(b){ b.style.transform='scaleX('+b.dataset.fill+')'; }); } });
  },2500);

  /* ---- scroll progress bar ---- */
  var prog = document.createElement('div');
  prog.className = 'scroll-prog';
  document.body.appendChild(prog);
  function updProg(){
    var h = document.documentElement.scrollHeight - window.innerHeight;
    prog.style.width = (h > 0 ? Math.min(window.scrollY / h * 100, 100) : 0) + '%';
  }
  window.addEventListener('scroll', updProg, {passive:true});
  window.addEventListener('resize', updProg, {passive:true});
  updProg();

  /* ---- year ---- */
  var yr = document.getElementById('year');
  if(yr) yr.textContent = new Date().getFullYear();

  /* ---- cursor dot (teal follower) ---- */
  var fine = window.matchMedia('(pointer:fine)').matches;
  var reduce = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(fine && !reduce){
    var dot = document.createElement('div');
    dot.className = 'cursor-dot';
    document.body.appendChild(dot);
    var mx = window.innerWidth/2, my = window.innerHeight/2, dx = mx, dy = my, shown = false;
    window.addEventListener('mousemove', function(e){
      mx = e.clientX; my = e.clientY;
      if(!shown){ shown = true; dot.classList.add('on'); dx = mx; dy = my; }
    }, {passive:true});
    document.addEventListener('mouseleave', function(){ dot.classList.remove('on'); shown = false; });
    // grow over interactive elements
    document.addEventListener('mouseover', function(e){
      if(e.target.closest('a,button,.btn,input,textarea,select,summary,.faq-q')) dot.classList.add('lg');
      else dot.classList.remove('lg');
    });
    (function loop(){
      dx += (mx - dx) * 0.18;
      dy += (my - dy) * 0.18;
      dot.style.transform = 'translate(' + dx + 'px,' + dy + 'px) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    })();
  }
})();
