/* 出展者：data/exhibitors.json から、ロゴ帯・トップの紹介・出展者ページを描く */
(function(){
  'use strict';
  var root = document.querySelector('[data-ex-base]');
  if(!root) return;
  var BASE = root.getAttribute('data-ex-base') || '';
  var PAGE = BASE + 'exhibitors/';
  var CATS = ['ホイール','パーツ','コーティング','ラッピング'];

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function telHref(t){ return 'tel:' + String(t).replace(/[^0-9+]/g,''); }
  function mapHref(q){ return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q); }
  var EXT = ' target="_blank" rel="noopener"';

  fetch(BASE + 'data/exhibitors.json', {cache:'no-cache'})
    .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(d){ render((d && d.exhibitors) || []); })
    .catch(function(){ document.querySelectorAll('[data-ex-empty]').forEach(function(el){ el.hidden = false; }); });

  var REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function shuffle(a){ a = a.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function render(list){
    if(!list.length){ document.querySelectorAll('[data-ex-empty]').forEach(function(el){ el.hidden = false; }); return; }
    /* ロゴ帯・出展者紹介・出展者ページとも、読み込みごとにランダムな順番 */
    strip(shuffle(list)); cards(shuffle(list)); detail(shuffle(list));
  }

  /* ファーストビュー下のロゴ帯 */
  /* 右から左へ流れ続けるロゴ（無限ループ）。同じ並びを2回つなげて -50% 動かす */
  function strip(list){
    var el = document.querySelector('[data-ex-strip]');
    if(!el) return;
    var n = document.querySelector('[data-ex-count]');
    if(n) n.textContent = list.length;
    function item(x, clone){
      return '<li' + (clone ? ' aria-hidden="true"' : '') + '><a class="ex-logo" href="' + PAGE + '#' + esc(x.id) + '"' + (clone ? ' tabindex="-1"' : '') + '>' +
        '<img src="' + BASE + esc(x.logo) + '" alt="' + (clone ? '' : esc(x.name)) + '" width="320" height="120" decoding="async"></a></li>';
    }
    var box = document.querySelector('[data-ex-marquee]');
    var btn = document.querySelector('[data-ex-pause]');
    if(REDUCE || !box){
      el.innerHTML = list.map(function(x){ return item(x, false); }).join('');
      if(btn) btn.hidden = true;
      return;
    }
    function build(){
      var probe = el.firstElementChild;
      var w = probe ? probe.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap || 0) : 0;
      if(!w){ el.innerHTML = item(list[0], false); return build(); }
      /* 1周分が画面幅より長くなるまで並びをくり返す */
      var reps = Math.max(1, Math.ceil(box.clientWidth / (w * list.length)));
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
    var rw = 0;
    addEventListener('resize', function(){ clearTimeout(rw); rw = setTimeout(function(){ box.classList.remove('is-run'); el.innerHTML = item(list[0], false); build(); }, 250); });
    if(btn){
      btn.addEventListener('click', function(){
        var on = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', String(on));
        box.classList.toggle('is-paused', on);
        btn.textContent = on ? 'ロゴの動きを再開する' : 'ロゴの動きを止める';
      });
    }
  }

  /* 「出展者様はこちら」：トップの出展者紹介へ */
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href="#exhibitors"]');
    if(!a) return;
    var t = document.getElementById('exhibitors');
    if(!t) return;
    e.preventDefault();
    t.scrollIntoView({behavior: REDUCE ? 'auto' : 'smooth'});
    history.replaceState(null, '', '#exhibitors');
  });

  /* ファーストビューの演出が終わったら、少し待ってロゴ帯全体が見える所まで送る */
  var touched = false;
  ['wheel','touchstart','keydown','mousedown'].forEach(function(ev){ addEventListener(ev, function(){ touched = true; }, {passive:true}); });
  addEventListener('gr:introdone', function(){
    touched = false;
    setTimeout(function(){
      var sec = document.querySelector('.ex-strip');
      if(!sec || touched) return;
      var r = sec.getBoundingClientRect();
      var hh = document.querySelector('.hdr') ? document.querySelector('.hdr').getBoundingClientRect().height : 0;
      var to = scrollY + r.bottom - innerHeight + 16;
      to = Math.min(to, scrollY + r.top - hh);  /* 帯の上が見出しの下に隠れない範囲 */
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

  /* トップの出展者紹介 */
  function cards(list){
    var el = document.querySelector('[data-ex-cards]');
    if(!el) return;
    el.innerHTML = list.map(function(x){
      return '<li class="ex-row">' +
        '<a class="ex-row-link" href="' + PAGE + '#' + esc(x.id) + '">' +
          '<span class="ex-row-ph"><img src="' + BASE + esc(x.photo) + '" alt="" width="640" height="427" loading="lazy" decoding="async"></span>' +
          '<span class="ex-row-body">' +
            '<span class="ex-row-logo"><img src="' + BASE + esc(x.logo) + '" alt="" width="320" height="120" loading="lazy"></span>' +
            '<span class="ex-cat">' + esc(x.category) + '</span>' +
            '<b class="ex-row-name">' + esc(x.name) + '</b>' +
            '<span class="ex-row-catch">' + esc(x.catch) + '</span>' +
            '<span class="ex-more">詳しく見る</span>' +
          '</span>' +
        '</a></li>';
    }).join('');
  }

  /* 出展者ページ（exhibitors/） */
  function detail(list){
    var el = document.querySelector('[data-ex-detail]');
    if(!el) return;
    el.innerHTML = list.map(function(x){
      var rows = [];
      if(x.address) rows.push('<div><dt>所在地</dt><dd>' + esc(x.address) + (x.map_query ? '<br><a href="' + mapHref(x.map_query) + '"' + EXT + '>Googleマップで見る</a>' : '') + '</dd></div>');
      if(x.tel) rows.push('<div><dt>電話番号</dt><dd><a href="' + telHref(x.tel) + '">' + esc(x.tel) + '</a></dd></div>');
      if(x.hours) rows.push('<div><dt>営業時間</dt><dd>' + esc(x.hours) + '</dd></div>');
      if(x.holiday) rows.push('<div><dt>定休日</dt><dd>' + esc(x.holiday) + '</dd></div>');
      var links = [];
      if(x.url) links.push('<a class="btn btn-red" href="' + esc(x.url) + '"' + EXT + '>公式サイト</a>');
      if(x.instagram) links.push('<a class="btn btn-line" href="' + esc(x.instagram) + '"' + EXT + '>Instagram</a>');
      if(x.x) links.push('<a class="btn btn-line" href="' + esc(x.x) + '"' + EXT + '>X</a>');
      return '<article class="ex-item" id="' + esc(x.id) + '" data-cat="' + esc(x.category) + '" aria-labelledby="ex-' + esc(x.id) + '">' +
        '<div class="ex-item-ph"><img src="' + BASE + esc(x.photo) + '" alt="' + esc(x.photo_alt) + '" width="1080" height="720" loading="lazy" decoding="async"></div>' +
        '<div class="ex-item-body">' +
          '<div class="ex-item-head">' +
            '<span class="ex-item-logo"><img src="' + BASE + esc(x.logo) + '" alt="' + esc(x.name) + ' ロゴ" width="320" height="120" loading="lazy"></span>' +
            '<div><span class="ex-cat">' + esc(x.category) + '</span>' +
            '<h2 class="ex-item-name" id="ex-' + esc(x.id) + '">' + esc(x.name) + '</h2>' +
            (x.name_en ? '<p class="ex-item-en" lang="en">' + esc(x.name_en) + '</p>' : '') + '</div>' +
          '</div>' +
          '<p class="ex-item-catch">' + esc(x.catch) + '</p>' +
          '<p class="ex-item-intro">' + esc(x.intro) + '</p>' +
          (x.booth ? '<div class="ex-booth"><p class="ex-booth-k">当日のブース</p><p>' + esc(x.booth) + '</p></div>' : '') +
          (rows.length ? '<dl class="ex-info">' + rows.join('') + '</dl>' : '') +
          (links.length ? '<div class="ex-links">' + links.join('') + '</div>' : '') +
        '</div>' +
      '</article>';
    }).join('');

    /* カテゴリーの絞り込み */
    var bar = document.querySelector('[data-ex-filter]');
    if(bar){
      var used = CATS.filter(function(c){ return list.some(function(x){ return x.category === c; }); });
      bar.innerHTML = ['すべて'].concat(used).map(function(c, i){
        var n = i ? list.filter(function(x){ return x.category === c; }).length : list.length;
        return '<button type="button" class="ex-chip" aria-pressed="' + (i ? 'false' : 'true') + '" data-cat="' + esc(i ? c : '') + '">' + esc(c) + '<small>' + n + '</small></button>';
      }).join('');
      bar.addEventListener('click', function(e){
        var b = e.target.closest('.ex-chip'); if(!b) return;
        var c = b.getAttribute('data-cat');
        bar.querySelectorAll('.ex-chip').forEach(function(x){ x.setAttribute('aria-pressed', String(x === b)); });
        el.querySelectorAll('.ex-item').forEach(function(a){ a.hidden = !!c && a.getAttribute('data-cat') !== c; });
        var st = document.querySelector('[data-ex-status]');
        if(st){ var shown = el.querySelectorAll('.ex-item:not([hidden])').length; st.textContent = (c || 'すべて') + '：' + shown + '社を表示中'; }
      });
    }

    /* #id で来たら、その会社までスクロール */
    if(location.hash){
      var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if(t) requestAnimationFrame(function(){ t.scrollIntoView(); });
    }
  }
})();
