/* 出展社：data/exhibitors.json から、ロゴ帯・トップの紹介・出展社ページを描く */
(function(){
  'use strict';
  var root = document.querySelector('[data-ex-base]');
  if(!root) return;
  var BASE = root.getAttribute('data-ex-base') || '';
  var PAGE = BASE + 'exhibitors/';
  var CATS = ['ホイール','サスペンション','エアロ','タイヤ・整備','パーツ','コーティング','ラッピング'];
  var REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function telHref(t){ return 'tel:' + String(t).replace(/[^0-9+]/g,''); }
  function mapHref(q){ return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q); }
  function catHref(c){ return PAGE + '?cat=' + encodeURIComponent(c); }
  function shuffle(a){ a = a.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function usedCats(list){ return CATS.filter(function(c){ return list.some(function(x){ return x.category === c; }); }); }
  function sz(x, page){ var v = (page && x.scale_page) || x.scale; return v ? ' style="width:' + v + '%;height:' + v + '%"' : ''; }  /* ロゴごとの大きさ（%）。見た目の面積をそろえる */
  var EXT = ' target="_blank" rel="noopener"';

  fetch(BASE + 'data/exhibitors.json', {cache:'no-cache'})
    .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(d){ render((d && d.exhibitors) || []); })
    .catch(function(){ document.querySelectorAll('[data-ex-empty]').forEach(function(el){ el.hidden = false; }); });

  function render(list){
    if(!list.length){ document.querySelectorAll('[data-ex-empty]').forEach(function(el){ el.hidden = false; }); return; }
    /* ロゴ帯・出展社紹介・出展社ページとも、読み込みごとにランダムな順番 */
    strip(shuffle(list)); cards(shuffle(list)); detail(shuffle(list));
  }

  /* ---------- ロゴ帯：右から左へ流れ続ける（同じ並びを2回つなげて動かす） ---------- */
  function strip(list){
    var el = document.querySelector('[data-ex-strip]');
    if(!el) return;
    var n = document.querySelector('[data-ex-count]');
    if(n) n.textContent = list.length;
    function item(x, clone){
      return '<li' + (clone ? ' aria-hidden="true"' : '') + '><a class="ex-logo" href="' + PAGE + '#' + esc(x.id) + '"' + (clone ? ' tabindex="-1"' : '') + '>' +
        '<img src="' + BASE + esc(x.logo) + '" alt="' + esc(x.name) + '"' + sz(x) + ' width="320" height="120" decoding="async"></a></li>';
    }
    var box = document.querySelector('[data-ex-marquee]');
    if(REDUCE || !box){ el.innerHTML = list.map(function(x){ return item(x, false); }).join(''); return; }
    function build(){
      var probe = el.firstElementChild;
      var w = probe ? probe.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || 0) : 0;
      if(!w){ el.innerHTML = item(list[0], false); return build(); }
      var reps = Math.max(1, Math.ceil(box.clientWidth / (w * list.length)));  /* 1周分が画面幅より長くなるまでくり返す */
      var group = [];
      for(var r = 0; r < reps; r++) group = group.concat(list);
      el.innerHTML = group.map(function(x, i){ return item(x, i >= list.length); }).join('') +
                     group.map(function(x){ return item(x, true); }).join('');
      var dist = w * group.length;
      el.style.setProperty('--ex-dist', dist + 'px');
      el.style.setProperty('--ex-dur', Math.max(12, dist / 45) + 's');
      box.classList.add('is-run');
    }
    build();
    var rw = 0, lastW = innerWidth;
    addEventListener('resize', function(){
      if(innerWidth === lastW) return; lastW = innerWidth;
      clearTimeout(rw); rw = setTimeout(function(){ box.classList.remove('is-run'); el.innerHTML = item(list[0], false); build(); }, 250);
    });
  }

  /* ---------- トップの出展社紹介（ロゴだけ＋カテゴリー） ---------- */
  function cards(list){
    var el = document.querySelector('[data-ex-cards]');
    if(!el) return;
    var cats = document.querySelector('[data-ex-cats]');
    if(cats){
      cats.innerHTML = usedCats(list).map(function(c){
        var n = list.filter(function(x){ return x.category === c; }).length;
        return '<a class="ex-chip" href="' + catHref(c) + '">' + esc(c) + '<small>' + n + '社</small></a>';
      }).join('');
    }
    el.innerHTML = list.map(function(x){
      return '<li class="ex-card">' +
        '<a class="ex-card-logo" href="' + PAGE + '#' + esc(x.id) + '"><img src="' + BASE + esc(x.logo) + '" alt="' + esc(x.name) + '"' + sz(x) + ' width="320" height="120" loading="lazy"></a>' +
        '<div class="ex-card-body">' +
          '<a class="ex-cat" href="' + catHref(x.category) + '">' + esc(x.category) + '</a>' +
          '<a class="ex-card-name" href="' + PAGE + '#' + esc(x.id) + '">' + esc(x.name) + '</a>' +
          '<p class="ex-card-catch">' + esc(x.catch) + '</p>' +
        '</div></li>';
    }).join('') +
      /* 次の出展社の発表待ち（2次公開まで） */
      '<li class="ex-card ex-card-soon">' +
        '<div class="ex-soon-box"><span class="ex-soon-next">NEXT</span><span class="ex-soon-ttl">COMING SOON</span></div>' +
        '<div class="ex-card-body"><p class="ex-card-name">2次公開まで少々お待ちください</p></div>' +
      '</li>';
  }

  /* ---------- 出展社ページ（exhibitors/） ---------- */
  function slider(x){
    var slides = [{logo:true}].concat(x.photos || []);
    var total = slides.length;
    var html = slides.map(function(s, i){
      var lbl = (i + 1) + ' / ' + total;
      if(s.logo) return '<li class="ex-slide ex-slide-logo" role="group" aria-roledescription="スライド" aria-label="' + lbl + '"><img src="' + BASE + esc(x.logo) + '" alt="' + esc(x.name) + ' ロゴ"' + sz(x, 1) + ' width="320" height="120"></li>';
      return '<li class="ex-slide" role="group" aria-roledescription="スライド" aria-label="' + lbl + '"><img src="' + BASE + esc(s.src) + '" alt="' + esc(s.alt) + '"' + (s.pos ? ' style="object-position:' + esc(s.pos) + '"' : '') + ' width="1080" height="720" loading="lazy" decoding="async"></li>';
    }).join('');
    var dots = slides.map(function(s, i){
      return '<button type="button" class="ex-dot" data-go="' + i + '" aria-label="' + (i ? '写真' + i : 'ロゴ') + 'を表示"' + (i ? '' : ' aria-current="true"') + '></button>';
    }).join('');
    return '<div class="ex-slider" aria-roledescription="カルーセル" aria-label="' + esc(x.name) + ' のロゴと写真">' +
      '<ul class="ex-track" tabindex="0">' + html + '</ul>' +
      (total > 1 ?
        '<button type="button" class="ex-nav prev" data-step="-1" aria-label="前へ" disabled></button>' +
        '<button type="button" class="ex-nav next" data-step="1" aria-label="写真を見る"></button>' +
        '<div class="ex-dots">' + dots + '</div>' : '') +
    '</div>';
  }

  function detail(list){
    var el = document.querySelector('[data-ex-detail]');
    if(!el) return;
    el.innerHTML = list.map(function(x){
      var rows = [];
      if(x.address) rows.push('<div><dt>所在地</dt><dd>' + esc(x.address) + ((x.map_url || x.map_query) ? '<br><a href="' + esc(x.map_url || mapHref(x.map_query)) + '"' + EXT + '>Googleマップで見る</a>' : '') + '</dd></div>');
      if(x.tel) rows.push('<div><dt>電話番号</dt><dd><a href="' + telHref(x.tel) + '">' + esc(x.tel) + '</a></dd></div>');
      if(x.hours) rows.push('<div><dt>営業時間</dt><dd>' + esc(x.hours) + '</dd></div>');
      if(x.holiday) rows.push('<div><dt>定休日</dt><dd>' + esc(x.holiday) + '</dd></div>');
      var links = [];
      if(x.url) links.push('<a class="btn btn-red" href="' + esc(x.url) + '"' + EXT + '>公式サイト</a>');
      if(x.instagram) links.push('<a class="btn btn-line" href="' + esc(x.instagram) + '"' + EXT + '>Instagram</a>');
      if(x.x) links.push('<a class="btn btn-line" href="' + esc(x.x) + '"' + EXT + '>X</a>');
      return '<article class="ex-item" id="' + esc(x.id) + '" data-cat="' + esc(x.category) + '" aria-labelledby="ex-' + esc(x.id) + '">' +
        slider(x) +
        '<div class="ex-item-body">' +
          '<span class="ex-cat">' + esc(x.category) + '</span>' +
          '<h2 class="ex-item-name" id="ex-' + esc(x.id) + '">' + esc(x.name) + '</h2>' +
          (x.name_en ? '<p class="ex-item-en" lang="en">' + esc(x.name_en) + '</p>' : '') +
          '<p class="ex-item-catch">' + esc(x.catch) + '</p>' +
          '<p class="ex-item-intro">' + esc(x.intro) + '</p>' +
          (x.booth ? '<div class="ex-booth"><p class="ex-booth-k">当日のブース</p><p>' + esc(x.booth) + '</p></div>' : '') +
          (rows.length ? '<dl class="ex-info">' + rows.join('') + '</dl>' : '') +
          (links.length ? '<div class="ex-links">' + links.join('') + '</div>' : '') +
        '</div>' +
      '</article>';
    }).join('');
    el.querySelectorAll('.ex-slider').forEach(initSlider);

    /* カテゴリーの絞り込み（?cat=ホイール で来たら最初から絞る） */
    var bar = document.querySelector('[data-ex-filter]');
    var st = document.querySelector('[data-ex-status]');
    function apply(c){
      if(bar) bar.querySelectorAll('.ex-chip').forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-cat') === c)); });
      el.querySelectorAll('.ex-item').forEach(function(a){ a.hidden = !!c && a.getAttribute('data-cat') !== c; });
      if(st){ var shown = el.querySelectorAll('.ex-item:not([hidden])').length; st.textContent = (c || 'すべて') + '：' + shown + '社を表示中'; }
      var u = new URL(location.href);
      if(c) u.searchParams.set('cat', c); else u.searchParams.delete('cat');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    }
    if(bar){
      bar.innerHTML = ['すべて'].concat(usedCats(list)).map(function(c, i){
        var n = i ? list.filter(function(x){ return x.category === c; }).length : list.length;
        return '<button type="button" class="ex-chip" aria-pressed="false" data-cat="' + esc(i ? c : '') + '">' + esc(c) + '<small>' + n + '</small></button>';
      }).join('');
      bar.addEventListener('click', function(e){ var b = e.target.closest('.ex-chip'); if(b) apply(b.getAttribute('data-cat')); });
    }
    var want = new URLSearchParams(location.search).get('cat') || '';
    if(CATS.indexOf(want) < 0) want = '';
    apply(want);

    /* #id で来たら、その会社までスクロール（絞り込みで隠れていたら全件に戻す） */
    if(location.hash){
      var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if(t){ if(t.hidden) apply(''); requestAnimationFrame(function(){ t.scrollIntoView(); }); }
    }
  }

  /* スライダー：横スクロール（スワイプ可）＋前へ・次へ・丸ボタン */
  function initSlider(box){
    var track = box.querySelector('.ex-track');
    var n = track.children.length;
    var prev = box.querySelector('.prev'), next = box.querySelector('.next'), dots = box.querySelectorAll('.ex-dot');
    if(n < 2) return;
    function cur(){ return Math.round(track.scrollLeft / track.clientWidth); }
    function go(i){ i = Math.max(0, Math.min(n - 1, i)); track.scrollTo({left: i * track.clientWidth, behavior: REDUCE ? 'auto' : 'smooth'}); }
    function sync(){
      var i = cur();
      prev.disabled = i <= 0; next.disabled = i >= n - 1;
      next.setAttribute('aria-label', i === 0 ? '写真を見る' : '次へ');
      dots.forEach(function(d, k){ if(k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    }
    prev.addEventListener('click', function(){ go(cur() - 1); });
    next.addEventListener('click', function(){ go(cur() + 1); });
    dots.forEach(function(d){ d.addEventListener('click', function(){ go(+d.getAttribute('data-go')); }); });
    var t = 0; track.addEventListener('scroll', function(){ clearTimeout(t); t = setTimeout(sync, 60); }, {passive:true});
    track.addEventListener('keydown', function(e){
      if(e.key === 'ArrowRight'){ e.preventDefault(); go(cur() + 1); }
      if(e.key === 'ArrowLeft'){ e.preventDefault(); go(cur() - 1); }
    });
    sync();
  }

  /* ---------- 「出展社様はこちら」：トップの出展社紹介へ ---------- */
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href="#exhibitors"]');
    if(!a) return;
    var t = document.getElementById('exhibitors');
    if(!t) return;
    e.preventDefault();
    t.scrollIntoView({behavior: REDUCE ? 'auto' : 'smooth'});
    history.replaceState(null, '', '#exhibitors');
  });

  /* ---------- ファーストビューの演出が終わったら、少し待ってロゴ帯全体が見える所まで送る ---------- */
  var touched = false;
  ['wheel','touchstart','keydown','mousedown'].forEach(function(ev){ addEventListener(ev, function(){ touched = true; }, {passive:true}); });
  addEventListener('gr:introdone', function(){
    touched = false;
    setTimeout(function(){
      var sec = document.querySelector('.ex-strip');
      if(!sec || touched) return;
      var r = sec.getBoundingClientRect();
      var hd = document.querySelector('.hdr');
      var hh = hd ? hd.getBoundingClientRect().height : 0;
      var to = scrollY + r.bottom - innerHeight + 16;
      to = Math.min(to, scrollY + r.top - hh);  /* 帯の上がヘッダーに隠れない範囲 */
      if(to <= scrollY + 2) return;
      if(REDUCE){ scrollTo(0, to); return; }
      var from = scrollY, t0 = performance.now(), D = 650;
      var back = function(t){ var c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
      (function step(now){
        if(touched) return;
        var t = Math.min(1, (now - t0) / D);
        scrollTo(0, from + (to - from) * back(t));
        if(t < 1) requestAnimationFrame(step);
      })(t0);
    }, 1200);
  });
})();
