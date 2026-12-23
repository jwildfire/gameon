// GameOn front page: draws one tile per game in games.json, and lets the arrow keys or a game
// controller move between them. No build, no dependencies.
(function () {
  var shelf = document.getElementById('shelf');
  var msg = document.getElementById('msg');
  var root = document.documentElement;
  var LOOK = 'gameon.arcade.look'; // the Light or Dark choice
  var LAST = 'gameon.arcade.last'; // the last game opened, for the controller's starting place

  function read(store, key) { try { return window[store].getItem(key); } catch (e) { return null; } }
  function write(store, key, value) { try { window[store].setItem(key, value); } catch (e) { /* private window */ } }

  // ---------- Light and dark ----------
  // weirdmode's switch sets data-theme on <html>. This keeps the choice, and the phone's top bar in step.
  function barColor() {
    document.querySelector('meta[name="theme-color"]').content = root.getAttribute('data-theme') === 'dark' ? '#16132b' : '#ffd23f';
  }
  document.addEventListener('weirdmode:scheme', function (e) {
    write('localStorage', LOOK, e.detail.scheme);
    setTimeout(barColor, 0);
  });
  barColor();

  // ---------- Tiles ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function icon(cls, path) {
    var s = el('span', cls);
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
    return s;
  }
  function tile(g, i) {
    var li = el('li');
    var a = el('a', 'tile');
    var cover = el('div', 'cover');
    var img = el('img');
    var words = el('div', 'words');
    a.href = g.url;
    a.setAttribute('data-slug', g.slug);
    a.style.setProperty('--tint', /^#[0-9a-f]{3,8}$/i.test(g.color || '') ? g.color : '#ff6b4a');
    img.alt = '';
    img.width = 800;
    img.height = 450;
    if (i > 7) img.loading = 'lazy';
    img.src = g.cover;
    cover.appendChild(img);
    if (g.star) {
      var pick = icon('pick', 'M12 2l3 6.6 7 .8-5.2 4.9 1.4 7.1L12 17.9 5.8 21.4l1.4-7.1L2 9.4l7-.8z');
      pick.removeAttribute('aria-hidden');
      pick.firstChild.setAttribute('aria-hidden', 'true');
      pick.appendChild(document.createTextNode('Our pick'));
      cover.appendChild(pick);
    }
    cover.appendChild(icon('play', 'M7 4l13 8-13 8z'));
    words.appendChild(el('h2', '', g.title));
    words.appendChild(el('p', 'blurb', g.blurb));
    if (g.family) words.appendChild(el('span', 'family', 'Family'));
    words.appendChild(el('p', 'credit', g.credit));
    a.appendChild(cover);
    a.appendChild(words);
    a.addEventListener('click', function () { write('sessionStorage', LAST, g.slug); });
    li.appendChild(a);
    return li;
  }

  // The first tile fills four places, so the last row can come up short. Mark the tiles that grow to
  // fill it, at three and at four across. style.css sizes them.
  function fillRows() {
    var li = shelf.children, n = li.length, last = li[n - 1];
    if (n < 10) return;
    if (n % 3) last.classList.add(n % 3 === 2 ? 'wide3' : 'row3');
    if (n % 4 === 0) last.classList.add('wide4');
    if (n % 4 === 3) { last.classList.add('wide4'); li[n - 2].classList.add('wide4'); }
    if (n % 4 === 2) li[7].classList.add('big4'); // a second big one, on the other side from the first
  }

  function load(file) {
    return fetch(file, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(file + ' ' + r.status);
      return r.json();
    });
  }
  // games.local.json holds games only this copy of the arcade shows. It never exists on GitHub
  // Pages, so it is not asked for there.
  function loadLocal() {
    if (/(^|\.)github\.io$/.test(location.hostname)) return Promise.resolve([]);
    return load('games.local.json').then(function (list) {
      list.forEach(function (g) { g.family = true; });
      return list;
    }).catch(function () { return []; });
  }

  // Old links: gameon/#<slug> or gameon/#<slug>@<version> opened that game here.
  function deepLink(games) {
    var hash = '';
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* not one of ours */ }
    if (hash === 'pet-wash-payback@kiki.v1') hash = 'pet-wash-payback-kiki';
    var slug = hash.split('@')[0];
    var game = games.filter(function (g) { return g.slug === slug; })[0];
    if (game) location.replace(game.url);
    return !!game;
  }

  Promise.all([load('games.json'), loadLocal()]).then(function (lists) {
    var games = lists[0].slice(0, 1).concat(lists[1], lists[0].slice(1));
    if (deepLink(games)) return;
    games.forEach(function (g, i) { shelf.appendChild(tile(g, i)); });
    fillRows();
    // Once the first screen is up, fetch the other covers too, so scrolling never shows a blank one.
    var rest = function () { shelf.querySelectorAll('img[loading]').forEach(function (img) { img.loading = 'eager'; }); };
    if (document.readyState === 'complete') setTimeout(rest, 300); else window.addEventListener('load', rest);
    window.addEventListener('hashchange', function () { deepLink(games); });
  }).catch(function () {
    msg.textContent = 'The games did not load. Check the internet, then refresh the page.';
    msg.hidden = false;
  });

  // ---------- Moving between tiles ----------
  var picked = null; // the tile wearing the ring

  function tiles() { return Array.prototype.slice.call(shelf.querySelectorAll('.tile')); }
  function current() {
    var f = document.activeElement;
    return f && f.classList && f.classList.contains('tile') ? f : null;
  }
  function unpick() {
    if (picked) picked.classList.remove('picked');
    picked = null;
  }
  function pick(t) {
    unpick();
    picked = t;
    t.classList.add('picked');
    t.focus({ preventScroll: true });
    t.scrollIntoView({ block: t.getBoundingClientRect().height > innerHeight * 0.8 ? 'start' : 'center' });
  }
  function start() {
    var all = tiles();
    var last = read('sessionStorage', LAST);
    var back = all.filter(function (t) { return t.getAttribute('data-slug') === last; })[0];
    if (all.length) pick(back || all[0]);
  }
  // The nearest tile that way: straight ahead beats close by but off to the side.
  function move(dx, dy) {
    var from = current();
    if (!from) { start(); return; }
    var a = from.getBoundingClientRect();
    var best = null, bestScore = Infinity;
    tiles().forEach(function (t) {
      if (t === from) return;
      var b = t.getBoundingClientRect();
      var ahead = dx > 0 ? b.left - a.right : dx < 0 ? a.left - b.right : dy > 0 ? b.top - a.bottom : a.top - b.bottom;
      if (ahead < -8) return;
      var side = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);
      var drift = dx ? Math.abs(b.top - a.top) : Math.abs((b.left + b.right - a.left - a.right) / 2);
      if (dx && side > 0) return; // left and right stay in the row
      var score = ahead * 3 + side * 4 + drift;
      if (score < bestScore) { best = t; bestScore = score; }
    });
    if (best) pick(best);
    else if (dy < 0) scrollTo(0, 0);
  }

  function settingsOpen() {
    var c = window.weirdmode && window.weirdmode.controls;
    return !!c && c.level !== 'switch';
  }
  document.addEventListener('keydown', function (e) {
    var way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!way || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (settingsOpen() && !current()) return; // weirdmode's settings panel has its own keys
    e.preventDefault();
    move(way[0], way[1]);
  });
  document.addEventListener('pointerdown', unpick);
  document.addEventListener('focusin', function (e) { if (e.target !== picked) unpick(); });

  // ---------- Game controller ----------
  var hints = document.getElementById('hints');
  var running = false;
  var held = {}; // what was down last time, per controller
  var REPEAT_FIRST = 380, REPEAT_NEXT = 150;

  function pads() {
    var list = navigator.getGamepads ? navigator.getGamepads() : [];
    return Array.prototype.filter.call(list || [], function (p) { return p && p.connected; });
  }
  function down(p, i) { return !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5)); }
  function way(p) {
    var x = p.axes[0] || 0, y = p.axes[1] || 0;
    if (down(p, 14)) return 'left';
    if (down(p, 15)) return 'right';
    if (down(p, 12)) return 'up';
    if (down(p, 13)) return 'down';
    if (Math.max(Math.abs(x), Math.abs(y)) < 0.55) return '';
    return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
  }
  var STEP = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

  function look(now) {
    var list = pads();
    hints.hidden = !list.length;
    document.querySelector('.foot').classList.toggle('padded', !!list.length);
    if (!list.length) { running = false; held = {}; return; }
    requestAnimationFrame(look);
    if (document.hidden || !document.hasFocus()) { held = {}; return; }
    list.forEach(function (p) {
      var was = held[p.index];
      var is = { a: down(p, 0), y: down(p, 3), way: way(p), next: 0 };
      held[p.index] = is;
      if (!was) { // first look at this controller: a button still down from the last page must not open a game
        is.next = now + REPEAT_FIRST;
        if ((is.a || is.way) && !current()) start();
        return;
      }
      if (is.way) {
        if (is.way !== was.way) { move.apply(null, STEP[is.way]); is.next = now + REPEAT_FIRST; }
        else if (now >= was.next) { move.apply(null, STEP[is.way]); is.next = now + REPEAT_NEXT; }
        else is.next = was.next;
      }
      if (is.a && !was.a) { if (current()) current().click(); else start(); }
      if (is.y && !was.y && window.weirdmode) window.weirdmode.toggle();
    });
  }
  function wake() {
    if (running || !pads().length) return;
    running = true;
    requestAnimationFrame(look);
  }
  window.addEventListener('gamepadconnected', wake);
  window.addEventListener('pageshow', function () { held = {}; wake(); });
  wake();
})();
