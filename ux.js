/* NEXUS · 2026 refit: command palette, quick nav, PWA */
(function () {
  'use strict';
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- palette ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'ux-palette';
  wrap.innerHTML = '<div class="ux-pal-box" role="dialog" aria-modal="true" aria-label="명령 팔레트">' +
    '<div class="ux-pal-input"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7c8aa6" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
    '<input id="uxPalInput" type="search" placeholder="프로젝트 · 업무 · 직원 검색" autocomplete="off"><kbd>ESC</kbd></div>' +
    '<div class="ux-pal-list" id="uxPalList"></div>' +
    '<div class="ux-pal-foot"><span>↑↓ 이동</span><span>↵ 열기</span><span>⌘K 닫기</span></div></div>';
  document.body.appendChild(wrap);
  var input = wrap.querySelector('#uxPalInput'), list = wrap.querySelector('#uxPalList');
  var items = [], sel = 0;

  function navItems() {
    return [
      { ic: '⌂', label: '오늘의 업무', meta: '이동', run: function () { navigate('home'); } },
      { ic: '▦', label: '프로젝트 관리', meta: '이동', run: function () { navigate('projects'); } },
      { ic: '☷', label: '프로젝트 업무', meta: '이동', run: function () { navigate('work'); } },
      { ic: '▤', label: '전체 진행 분석', meta: '이동', run: function () { navigate('report'); } },
      { ic: '♧', label: '직원 관리', meta: '이동', run: function () { navigate('people'); } },
      { ic: '＋', label: '새 프로젝트 시작', meta: '만들기', run: function () { editProject(); } },
      { ic: '✎', label: '새 업무 만들기', meta: '만들기', run: function () { editTask(''); } },
      { ic: '👤', label: '보조 직원 추가', meta: '만들기', run: function () { editMember(''); } },
      { ic: '◐', label: '테마 전환', meta: '설정', run: function () { toggleTheme(); } },
      { ic: '⚙', label: '설정 · 백업', meta: '이동', run: function () { navigate('more'); } }
    ];
  }

  function build(q) {
    var ql = (q || '').trim().toLowerCase();
    var groups = [];
    var navs = navItems().filter(function (n) { return !ql || n.label.toLowerCase().indexOf(ql) >= 0; });
    if (navs.length) groups.push({ title: '명령', rows: navs });

    if (typeof data !== 'undefined' && data) {
      var ps = (data.projects || []).filter(function (p) { return !ql || (p.name || '').toLowerCase().indexOf(ql) >= 0; }).slice(0, 6);
      if (ps.length) groups.push({
        title: '프로젝트', rows: ps.map(function (p) {
          return { ic: '▦', label: p.name, meta: p.status === 'completed' ? '완료' : '진행', run: function () { homeSelectProject(p.id, 'work'); } };
        })
      });
      var ts = (data.tasks || []).filter(function (t) { return !ql || (t.title || '').toLowerCase().indexOf(ql) >= 0; })
        .sort(function (a, b) { return String(a.due || '9999').localeCompare(String(b.due || '9999')); }).slice(0, 7);
      if (ts.length) groups.push({
        title: '업무', rows: ts.map(function (t) {
          var p = (data.projects || []).filter(function (x) { return x.id === t.projectId; })[0];
          return { ic: '☷', label: t.title, meta: (p ? p.name + ' · ' : '') + (t.due || '기한 없음'), run: function () { pref.activeId = t.projectId; persist(); editTask(t.id); } };
        })
      });
      var ms = (data.members || []).filter(function (m) { return !ql || (m.name || '').toLowerCase().indexOf(ql) >= 0; }).slice(0, 5);
      if (ms.length) groups.push({
        title: '직원', rows: ms.map(function (m) {
          return { ic: '♧', label: m.name, meta: m.role || '직원', run: function () { editMember(m.id); } };
        })
      });
    }
    items = [];
    groups.forEach(function (g) { g.rows.forEach(function (r) { items.push(r); }); });
    if (sel >= items.length) sel = 0;
    if (!items.length) { list.innerHTML = '<div class="ux-pal-empty">일치하는 항목이 없어요.<br><span style="font-size:11.5px">프로젝트 이름, 업무 제목, 직원 이름으로 찾을 수 있어요.</span></div>'; return; }
    var html = '', n = 0;
    groups.forEach(function (g) {
      html += '<div class="ux-pal-sec">' + g.title + '</div>';
      g.rows.forEach(function (r) {
        html += '<button class="ux-pal-item' + (n === sel ? ' sel' : '') + '" data-i="' + n + '"><span class="ic">' + r.ic + '</span>' +
          '<span class="tx">' + E(r.label) + '</span><span class="meta">' + E(r.meta) + '</span></button>';
        n++;
      });
    });
    list.innerHTML = html;
  }
  function open() { wrap.classList.add('on'); input.value = ''; sel = 0; build(''); setTimeout(function () { input.focus(); }, 30); }
  function close() { wrap.classList.remove('on'); }
  function run(i) {
    var it = items[i];
    if (!it) return;
    close();
    setTimeout(function () { try { it.run(); } catch (e) { console.warn(e); } }, 10);
  }
  function paintSel() {
    Array.prototype.forEach.call(list.querySelectorAll('.ux-pal-item'), function (b, i) { b.classList.toggle('sel', i === sel); });
  }
  input.addEventListener('input', function () { sel = 0; build(input.value); });
  list.addEventListener('click', function (e) {
    var b = e.target.closest('.ux-pal-item');
    if (b) run(Number(b.dataset.i));
  });
  list.addEventListener('mousemove', function (e) {
    var b = e.target.closest('.ux-pal-item');
    if (b && Number(b.dataset.i) !== sel) { sel = Number(b.dataset.i); paintSel(); }
  });
  wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
  document.addEventListener('keydown', function (e) {
    var openNow = wrap.classList.contains('on');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openNow ? close() : open(); return; }
    if (!openNow) return;
    if (e.key === 'Escape') { close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); paintSel(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); paintSel(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  });

  /* ---------- top bar trigger ---------- */
  function addTrigger() {
    var top = document.querySelector('.topright');
    if (!top || top.querySelector('.ux-cmd-btn')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ux-cmd-btn';
    b.setAttribute('aria-label', '명령 팔레트 열기');
    b.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>검색</span><kbd>⌘K</kbd>';
    b.addEventListener('click', open);
    top.insertBefore(b, top.firstChild);
  }

  /* ---------- PWA ---------- */
  function pwa() {
    var chip = document.createElement('div');
    chip.className = 'ux-chip';
    chip.innerHTML = '<span>오프라인 · 저장된 프로젝트는 그대로 보여요</span>';
    document.body.appendChild(chip);
    function net() { chip.classList.toggle('offline', !navigator.onLine); chip.classList.toggle('on', !navigator.onLine); }
    window.addEventListener('online', net); window.addEventListener('offline', net); net();

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').then(function (reg) {
          function watch(w) {
            w.addEventListener('statechange', function () {
              if (w.state === 'installed' && navigator.serviceWorker.controller && typeof toast === 'function') toast('새 버전이 준비됐어요. 새로고침하면 적용됩니다.');
            });
          }
          if (reg.installing) watch(reg.installing);
          reg.addEventListener('updatefound', function () { if (reg.installing) watch(reg.installing); });
        }).catch(function (e) { console.warn('SW', e); });
      });
    }

    var deferred = null, btn = null;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); deferred = e;
      if (btn) return;
      btn = document.createElement('button');
      btn.className = 'ux-install';
      btn.innerHTML = '⬇ 앱으로 설치';
      btn.addEventListener('click', function () {
        if (!deferred) return;
        deferred.prompt();
        deferred.userChoice.finally(function () { deferred = null; if (btn) { btn.remove(); btn = null; } });
      });
      document.body.appendChild(btn);
    });
    window.addEventListener('appinstalled', function () { if (btn) { btn.remove(); btn = null; } });
  }

  var origRender = window.render;
  window.render = function () {
    var r = origRender.apply(this, arguments);
    try { addTrigger(); } catch (e) {}
    return r;
  };
  function boot() {
    try { addTrigger(); } catch (e) {}
    pwa();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
