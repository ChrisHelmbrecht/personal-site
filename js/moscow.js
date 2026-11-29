/* "After hours": the Moscow photo wall (moscow.html). The page is plain HTML from scripts/build-timeline.py
   --collection moscow and works without this script: the line of years links to the albums, and the albums hold
   every photograph. With it, a wall is laid over the page:
   One wall, one movement, one way around. The wall is a fixed arrangement worked out when the site is built
   (a photograph always hangs in the same place) and cut into blocks; only the blocks around what is in sight
   are in the document, and only their pictures are fetched, in the small size. Mouse or finger moves it.
   The flash is the room's ink laid over the wall with a soft hole where the pointer is; a finger lights a
   spot by tapping, and a photograph in the light opens by a second tap. "Lights on" takes the dark away for
   anyone who would rather not aim. The line below has one station per year: a station brings the wall to
   that year, the station one is at opens its album.
   Nothing runs by itself: no loop, no slideshow, no sound. With reduced motion the wall stays away unless it
   is asked for; on a slow or metered line it comes with the lights on and the smallest pictures only.
   The script stands in the page's head: whether the wall is wanted is known before anything is drawn, so the
   dark room is there from the first moment and the quiet list underneath never fetches its pictures for nothing. */
(() => {
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const keep = { get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private window: no memory, nothing breaks */ } } };
  const chosen = keep.get('mw-mode');
  const want = chosen ? chosen === 'wall' : !calm.matches;
  if (want) root.classList.add('mw-on');
  const init = () => {
  const main = document.getElementById('mw'), store = document.getElementById('mw-data');
  if (!main || !store) return root.classList.remove('mw-on');
  const $ = id => document.getElementById('mw-' + id);
  const L = JSON.parse(main.dataset.labels), D = JSON.parse(store.textContent);
  const wall = $('wall'), view = $('view'), plane = $('plane'), dark = $('dark'), foot = $('foot'), bLight = $('light'), bMode = $('mode'), now = $('now'), hint = $('touch'), car = $('car'), carNo = $('car-no');
  const metro = document.getElementById('metro'), line = metro.querySelector('ol'), stations = [...metro.querySelectorAll('a[data-year]')];
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const conn = navigator.connection || {}, thrifty = !!conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
  const plain = e => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);
  const count = n => n === 1 ? L.n1 : L.nn.replace('{n}', n);
  const arrived = (performance.getEntriesByType('navigation')[0] || {}).type;
  if (!D.tiles.length || !('scrollTo' in Element.prototype)) return root.classList.remove('mw-on');

  // ---- the wall's measures. Its own units come from the build; here they become pixels for this window
  const zones = D.years;                                  // [year, from, to] in the wall's units, in the order of the years
  const blocks = new Map();                               // block number -> its photographs
  D.tiles.forEach(t => { const k = Math.floor(t[0] / D.block); if (!blocks.has(k)) blocks.set(k, []); blocks.get(k).push(t); });
  const live = new Map();                                 // the blocks that are in the document now
  let on = false, u = 1, padX = 0, padTop = 0, tick = 0;
  const measure = () => {
    u = innerWidth < 700 || innerHeight < 560 ? .62 : 1;      // a phone sees more of the wall with smaller pictures
    padX = Math.round(innerWidth * .1);
    padTop = (innerHeight < 560 ? 64 : 150) + 8;
    plane.style.width = Math.round(D.w * u + padX * 2) + 'px';
    plane.style.height = Math.round(D.hh * u + padTop + foot.offsetHeight + 12) + 'px';
    dark.style.setProperty('--R', Math.round(Math.max(150, Math.min(300, Math.min(view.clientWidth, view.clientHeight) * .34))) + 'px');
  };
  const mid = () => { const top = padTop - 8, end = foot.getBoundingClientRect().top - view.getBoundingClientRect().top + 30; return (top + Math.max(top + 90, end)) / 2; };      // the middle of the wall that nothing lies over
  const tile = t => {
    const [x, y, w, id, year, alt, focus] = t, a = document.createElement('a'), img = new Image(), base = `${D.pics}/${year}/${id}`;
    a.className = 'mw-tile'; a.href = D.album.replace('{y}', year) + '?photo=' + id; a.dataset.id = id; a.dataset.year = year; a.draggable = false;
    a.style.cssText = `left:${Math.round(padX + x * u)}px;top:${Math.round(padTop + y * u)}px;width:${Math.round(w * u)}px;height:${Math.round(D.h * u)}px`;
    img.alt = alt || L.tile.replace('{y}', year); img.decoding = 'async'; img.draggable = false;
    if (focus) img.style.objectPosition = focus;
    img.onload = () => a.classList.add('in'); img.onerror = () => a.classList.add('off');
    if (!thrifty) img.srcset = `${base}-s.webp 1.5x, ${base}-m.webp 3x`;      // the small size carries an ordinary screen; a sharp one takes the middle size
    img.src = `${base}-s.webp`;
    a.append(img); return a;
  };
  const render = () => {                                  // the blocks around what is in sight, and no others
    const x0 = (view.scrollLeft - padX) / u, vw = view.clientWidth / u, m = Math.max(vw * .5, 400);
    const a = Math.max(0, Math.floor((x0 - m) / D.block)), b = Math.floor((x0 + vw + m) / D.block);
    live.forEach((el, k) => { if ((k < a || k > b) && !el.contains(document.activeElement)) { el.remove(); live.delete(k); } });
    for (let k = a; k <= b; k++) {
      if (live.has(k) || !blocks.has(k)) continue;
      const el = document.createElement('div'); el.className = 'mw-block'; el.dataset.block = k;
      blocks.get(k).forEach(t => el.append(tile(t)));
      const after = [...live.keys()].filter(j => j > k).sort((p, q) => p - q)[0];      // in the wall's order, so the Tab key walks along it
      plane.insertBefore(el, after === undefined ? null : live.get(after)); live.set(k, el);
    }
  };

  // ---- where one is: the year under a mark that wanders from the left edge to the right one as the wall runs out
  const reach = () => Math.max(0, view.scrollWidth - view.clientWidth);
  const eye = s => s + view.clientWidth * (.12 + .76 * (reach() ? s / reach() : 0));
  let cur = null;
  const mark = () => {
    const c = (eye(view.scrollLeft) - padX) / u;
    let z = zones[0]; for (const q of zones) { if (q[1] <= c) z = q; else break; }
    if (!z || z[0] === cur) return;
    cur = z[0];
    stations.forEach(a => { if (+a.dataset.year === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    const a = stations.find(s => +s.dataset.year === cur);
    if (!a) return;
    const n = +a.querySelector('span').textContent, open = document.createElement('a'), year = document.createElement('strong');
    year.textContent = cur; open.href = a.href; open.textContent = L.open_year.replace('{y}', cur);
    now.replaceChildren(year, ' · ' + count(n) + ' · ', open);
    carNo.textContent = cur;                              // the car's number is the year, as real cars carry theirs on the side
  };
  // the car on the line rides with the wall: at a year's station when the wall is where that year begins, on its way to the next
  // one as the wall moves through the year. On a line longer than the window the line moves under the car, so it stays in sight
  let stops = null;
  const ride = follow => {
    if (!stops) stops = new Map(stations.map(a => [+a.dataset.year, a.parentNode.offsetLeft + a.parentNode.offsetWidth / 2]));
    const c = (eye(view.scrollLeft) - padX) / u;
    let i = 0; while (i + 1 < zones.length && zones[i + 1][1] <= c) i++;
    const a = stops.get(zones[i][0]), z = zones[i + 1], b = z ? stops.get(z[0]) : a, t = z ? Math.min(1, Math.max(0, (c - zones[i][1]) / Math.max(1, z[1] - zones[i][1]))) : 0;
    const x = a + (b - a) * t, over = line.scrollWidth - line.clientWidth;
    if (follow && over > 0) line.scrollLeft = Math.max(0, Math.min(over, x - line.clientWidth / 2));
    car.style.transform = `translate3d(${Math.round((x - line.scrollLeft + line.offsetLeft - car.offsetWidth / 2) * 10) / 10}px,0,0)`;
  };
  const park = () => {                                    // the car's wheels on the line, whatever size the window gives it
    const li = line.querySelector('li'), track = li.offsetTop + line.offsetTop + (parseFloat(getComputedStyle(li, '::before').top) || 15) + .75;
    stops = null; car.style.top = Math.round((track - car.offsetHeight * .952) * 10) / 10 + 'px';
  };
  const go = (z, instant) => {                            // bring a year to the mark, and leave a light where it begins
    const s = Math.max(0, Math.min(reach(), (padX + z[1] * u + 2 - view.clientWidth * .12) / (1 + .76 * view.clientWidth / (reach() || 1))));
    anchor = [padX + z[1] * u + Math.min(200, (z[2] - z[1]) * u / 2), mid() + view.scrollTop]; lit(true); clearTimeout(fade);
    view.scrollTo({ left: s, behavior: instant || calm.matches ? 'instant' : 'smooth' });
    place();
  };

  // ---- the flash
  let lx = 0, ly = 0, anchor = null, all = false, fade = 0, raf = 0, last = 0, slow = [];
  const lit = v => dark.classList.toggle('lit', v);
  const paint = () => {
    raf = 0; dark.style.setProperty('--lx', Math.round(lx) + 'px'); dark.style.setProperty('--ly', Math.round(ly) + 'px');
    if (wall.classList.contains('soft')) {                // the soft focus is kept only while the machine keeps up with it
      const t = performance.now(); if (last && t - last < 120) slow.push(t - last); last = t;
      if (slow.length >= 40) { slow.sort((p, q) => p - q); if (slow[20] > 30) { wall.classList.remove('soft'); keep.set('mw-soft', false); } slow = []; }
    }
  };
  const place = () => { if (anchor) { lx = anchor[0] - view.scrollLeft; ly = anchor[1] - view.scrollTop; } if (!raf) raf = requestAnimationFrame(paint); };
  const aim = (x, y, pin) => { lx = x; ly = y; anchor = pin ? [x + view.scrollLeft, y + view.scrollTop] : null; lit(true); if (!raf) raf = requestAnimationFrame(paint); };
  const linger = () => { clearTimeout(fade); if (!calm.matches) fade = setTimeout(() => lit(false), 6000); };       // a finger's light goes out again by itself
  const lights = v => { all = v; wall.classList.toggle('all', all); bLight.setAttribute('aria-pressed', all); hint.hidden = all || fine.matches; };

  // ---- moving about. The view scrolls the browser's own way (finger, trackpad, arrow keys); the mouse may also drag it
  let ptype = 'mouse', drag = null, dragged = false;
  const within = e => { const b = view.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  view.addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; if (!on) return; render(); mark(); ride(true); place(); }); }, { passive: true });
  line.addEventListener('scroll', () => { if (on) ride(false); }, { passive: true });      // the line moved by hand: the car stays at its place on it
  view.addEventListener('pointerdown', e => { ptype = e.pointerType || 'mouse'; if (ptype === 'mouse' && e.button === 0) drag = { x: e.clientX, y: e.clientY, sl: view.scrollLeft, st: view.scrollTop, moved: false }; });
  view.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch') { clearTimeout(fade); aim(...within(e)); }
    if (!drag || e.pointerType !== 'mouse') return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 5) { drag.moved = true; view.classList.add('dragging'); try { view.setPointerCapture(e.pointerId); } catch (err) { /* the pointer is gone */ } }
    if (drag.moved) { view.scrollLeft = drag.sl - dx; view.scrollTop = drag.st - dy; }
  });
  const drop = () => { if (drag && drag.moved) { dragged = true; setTimeout(() => { dragged = false; }, 0); view.classList.remove('dragging'); } drag = null; };
  view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);
  view.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') anchor = [lx + view.scrollLeft, ly + view.scrollTop]; });      // the light stays on the wall where the pointer left it
  view.addEventListener('dragstart', e => e.preventDefault());
  view.addEventListener('wheel', e => {                   // a plain wheel knows up and down only: once the wall has no more of that, it runs along
    if (e.ctrlKey || e.deltaX || !e.deltaY) return;
    const st = view.scrollTop, max = view.scrollHeight - view.clientHeight;
    if ((e.deltaY > 0 && st < max - 1) || (e.deltaY < 0 && st > 1)) return;
    e.preventDefault(); view.scrollLeft += e.deltaY * (e.deltaMode ? 32 : 1);
  }, { passive: false });
  view.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); } }, true);      // letting go after a drag is not a click
  view.addEventListener('click', e => {
    const a = e.target.closest('.mw-tile'), [x, y] = within(e), type = e.pointerType || ptype;
    if (type === 'touch' && !all && e.detail) {           // a finger: first the light, then the photograph
      const here = dark.classList.contains('lit') && Math.hypot(x - lx, y - ly) < parseFloat(dark.style.getPropertyValue('--R')) * .8;
      if (!a || !here) { e.preventDefault(); aim(x, y, true); linger(); hint.hidden = true; return; }      // and once someone has tapped, the line that says how has done its work
    }
    if (a && plain(e)) keep.set('mw', { x: view.scrollLeft, y: view.scrollTop, id: a.dataset.id, year: +a.dataset.year, back: false });      // so the way back ends here
  });
  view.addEventListener('focusin', e => {                 // the Tab key carries the light with it
    const a = e.target.closest('.mw-tile'); if (!a || !a.matches(':focus-visible')) return;
    const r = a.getBoundingClientRect(), b = view.getBoundingClientRect();
    clearTimeout(fade); aim(r.left + r.width / 2 - b.left, r.top + r.height / 2 - b.top, true);
  });
  metro.addEventListener('click', e => {
    const a = e.target.closest('a[data-year]'); if (!a || !on || !plain(e)) return;
    const z = zones.find(q => q[0] === +a.dataset.year);
    if (!z || a.hasAttribute('aria-current') || !reach()) return;      // the station one is at, or a year with nothing on the wall: the link opens its album
    e.preventDefault(); go(z);
  });
  bLight.addEventListener('click', () => lights(!all));
  addEventListener('pagehide', () => { if (on) keep.set('mw', { ...(keep.get('mw') || {}), x: view.scrollLeft, y: view.scrollTop }); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(fade); });
  let rz = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => {       // another window: the same wall in its measures, at the same spot
    if (!on) return;
    const at = (view.scrollLeft - padX) / u, top = (view.scrollTop - padTop) / u;
    measure(); live.forEach(el => el.remove()); live.clear();
    view.scrollTo({ left: at * u + padX, top: top * u + padTop, behavior: 'instant' }); render(); cur = null; mark(); park(); ride(true);
  }, 150); });

  // ---- the wall on, the wall off
  const start = () => {
    on = true; root.classList.add('mw-on'); wall.hidden = false; scrollTo(0, 0);
    bMode.textContent = L.calm; bMode.setAttribute('aria-label', L.calm_hint); bLight.hidden = false; car.hidden = false;
    measure();
    wall.classList.toggle('soft', fine.matches && !thrifty && keep.get('mw-soft') !== false && typeof CSS !== 'undefined' && (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')));
    lights(thrifty || !!(keep.get('mw-all')));
    const was = keep.get('mw'), z = zones.find(q => '#' + q[0] === location.hash);
    if (was && was.x !== undefined && (was.back || arrived === 'back_forward')) {      // back from an album: the same spot, and the photograph that was opened
      view.scrollTo({ left: was.x, top: was.y, behavior: 'instant' }); render();
      const a = was.id && plane.querySelector(`.mw-tile[data-id="${was.id}"]`);
      if (a) {
        const hold = () => { if (document.activeElement === document.body && a.isConnected) a.focus({ preventScroll: true }); };
        a.focus({ preventScroll: true }); const r = a.getBoundingClientRect(), b = view.getBoundingClientRect(); aim(r.left + r.width / 2 - b.left, r.top + r.height / 2 - b.top, true);
        addEventListener('load', () => setTimeout(hold, 60), { once: true }); setTimeout(hold, 400);      // an address ending in #2012 makes the browser drop the focus once the page has arrived: it is put back
      }
      keep.set('mw', { ...was, back: false });
    } else if (z) go(z, true);
    render(); cur = null; mark(); park(); ride(true);
    if (!dark.classList.contains('lit')) aim(view.clientWidth * .5, mid(), true);      // a first light, so the dark says what it is
  };
  const stop = () => {
    on = false; root.classList.remove('mw-on'); wall.hidden = true; clearTimeout(fade);
    live.forEach(el => el.remove()); live.clear(); now.replaceChildren(); hint.hidden = true;
    stations.forEach(a => a.removeAttribute('aria-current')); cur = null;
    bMode.textContent = L.to_wall; bMode.removeAttribute('aria-label'); bLight.hidden = true; car.hidden = true;
  };
  bMode.hidden = false;
  bMode.addEventListener('click', () => { if (on) stop(); else start(); keep.set('mw-mode', on ? 'wall' : 'calm'); bMode.focus(); });
  bLight.addEventListener('click', () => keep.set('mw-all', all));
  if (want) start(); else stop();
  window.mwWall = { state: () => ({ on, live: [...live.keys()], tiles: plane.querySelectorAll('.mw-tile').length, year: cur, all, lit: dark.classList.contains('lit'), u }) };
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
