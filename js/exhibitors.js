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

  function render(list){
    if(!list.length){ document.querySelectorAll('[data-ex-empty]').forEach(function(el){ el.hidden = false; }); return; }
    strip(list); cards(list); detail(list);
  }

  /* ファーストビュー下のロゴ帯 */
  function strip(list){
    var el = document.querySelector('[data-ex-strip]');
    if(!el) return;
    el.innerHTML = list.map(function(x){
      return '<li><a class="ex-logo" href="' + PAGE + '#' + esc(x.id) + '">' +
        '<img src="' + BASE + esc(x.logo) + '" alt="' + esc(x.name) + '" width="320" height="120" loading="lazy" decoding="async"></a></li>';
    }).join('');
    var n = document.querySelector('[data-ex-count]');
    if(n) n.textContent = list.length;
  }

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
