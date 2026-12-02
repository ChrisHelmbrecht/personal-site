(() => {
  const $ = id => document.getElementById(id);

  // Two languages. Every page exists in English and in German (bio.html and de/bio.html; blog/de/… and timeline/de/… for
  // those two), and js/lang.js, loaded in the head, has already sent a German browser to the German pages. Here the header
  // gets its switch: a link to the same page in the other language, which also remembers that choice (in this browser only).
  // A page that exists in one language only (the two games) has no switch; its menu speaks the visitor's language
  const root = document.documentElement, pageLang = root.lang === 'de' ? 'de' : 'en';
  const SL = window.siteLang || { here: pageLang, want: pageLang, leaving: false, twin: () => null, choose() {} };
  const both = root.hasAttribute('data-both');            // the page for a missing address holds both languages in one file
  const other = l => l === 'de' ? 'en' : 'de';
  const paired = both || !!SL.twin(other(pageLang));
  const LANG = both ? SL.here : paired ? pageLang : SL.want;
  const GERMAN = { 'index.html': 'de/index.html', 'bio.html': 'de/bio.html', 'dj.html': 'de/dj.html', 'writing.html': 'de/writing.html', 'press.html': 'de/press.html',
    'contact.html': 'de/contact.html', 'making-of.html': 'de/making-of.html', 'imprint.html': 'de/imprint.html', 'privacy.html': 'de/privacy.html', 'blog.html': 'blog/de/index.html', 'timeline.html': 'timeline/de/index.html' };
  const to = h => { if (LANG !== 'de') return h; const [page, mark] = h.split('#'); return (GERMAN[page] || page) + (mark ? '#' + mark : ''); };   // a page of the site, in the language being read
  // one name for a page whichever language it is read in: 'bio.html' for bio.html and de/bio.html alike
  const pageKey = p => { p = p.replace(/^[a-z]+:\/\/[^/]+/, '').split(/[?#]/)[0].replace(/^\//, '').replace(/(^|\/)de\//, '$1') || 'index.html'; return p === 'blog/index.html' ? 'blog.html' : p === 'timeline/index.html' ? 'timeline.html' : p; };
  const T = LANG === 'de'
    ? { skull: 'Der Schädel', nav: ['DJ', 'Bio', 'Autor', 'Timeline', 'Blog', 'Presse', 'Kontakt'], legal: ['Impressum', 'Datenschutz'], else: 'Anderswo', menu: 'Menü', sound: 'Ton', on: 'Ton an', off: 'Ton aus',
        isOff: 'Ton ist aus. Einschalten', isOn: 'Ton ist an. Ausschalten', mute: 'Ton ausschalten', unmute: 'Ton einschalten', tilt: 'Jetzt das Handy neigen', back: 'Zurück zum Schädel', gone: 'Nicht hier · Chris Helmbrecht' }
    : { skull: 'The Skull', nav: ['DJ', 'Bio', 'Writing', 'Timeline', 'Blog', 'Press', 'Contact'], legal: ['Legal notice', 'Privacy'], else: 'Elsewhere', menu: 'Menu', sound: 'Sound', on: 'Sound on', off: 'Sound off',
        isOff: 'Sound is off. Turn it on', isOn: 'Sound is on. Turn it off', mute: 'Mute sound', unmute: 'Play sound', tilt: 'Now tilt your phone', back: 'Back to the skull', gone: '' };

  // Header + hamburger menu, shared by every page
  const NAV = ['dj.html', 'bio.html', 'writing.html', 'timeline.html', 'blog.html', 'press.html', 'contact.html'].map((h, k) => [T.nav[k], to(h)]);
  const OUT = [
    ['Shop', 'https://sublime1.myspreadshop.de/'], ['Fucking Moskau', 'https://fuckingmoskau.de'], ['dieneue.social', 'https://dieneue.social'],
  ];
  // Legal notice and privacy: small, at the foot of the menu and at the foot of every page (on the start page in the lower corner)
  const LEGAL = `<a href="${to('imprint.html')}">${T.legal[0]}</a><a href="${to('privacy.html')}">${T.legal[1]}</a>`;
  const next = other(LANG), twin = both ? (next === 'de' ? 'de/index.html' : 'index.html') : SL.twin(next);
  document.body.insertAdjacentHTML('afterbegin', `
    <header class="bar">
      <a class="name" href="${to('index.html')}">Chris Helmbrecht</a>
      <div class="tools">
        ${twin ? `<a class="lang" id="lang" href="${twin}" lang="${next}" hreflang="${next}" aria-label="${next === 'de' ? 'Deutsch' : 'English'}">${next.toUpperCase()}</a>` : ''}
        ${document.getElementById('skull') || document.getElementById('log') ? `<button class="audio" id="audio" type="button" aria-label="${T.sound}" aria-pressed="false"><i></i><i></i><i></i><i></i></button>` : ''}
        <button class="burger" id="burger" aria-label="${T.menu}" aria-expanded="false" aria-controls="menu"><span></span><span></span></button>
      </div>
    </header>
    <nav class="menu" id="menu" aria-label="${T.menu}">
      <a href="${to('index.html')}">${T.skull}</a>
      ${NAV.map(([t, h]) => `<a href="${h}">${t}</a>`).join('')}
      <small>${T.else}</small>
      ${OUT.map(([t, h]) => `<a href="${h}" target="_blank" rel="noopener">${t}</a>`).join('')}
      <div class="fine"><a href="${to('making-of.html#credits')}">Credits &amp; Sound</a>${LEGAL}</div>
    </nav>`);
  { const page = document.querySelector('main.page'), start = document.getElementById('skull');
    if (page) page.insertAdjacentHTML('beforeend', `<footer class="legal">${LEGAL}</footer>`);
    else if (start) document.body.insertAdjacentHTML('beforeend', `<footer class="legal corner">${LEGAL}</footer>`); }

  // Music for the start page, on request: a small switch beside the legal links plays a Satie mix through Mixcloud's own player.
  // Nothing is fetched from Mixcloud before the press (privacy page: consent by pressing). The player is spoken to as on the DJ
  // page (js/dj.js, "Mixcloud's player"). It starts at 5:30. The frame stays out of sight; if the browser wants the press inside
  // the player itself, the player is shown as a small bar instead. The night sound is separate and may run underneath.
  { const corner = document.querySelector('.legal.corner');
    if (corner) {
      const ORIGIN = 'https://player-widget.mixcloud.com', KEY = '/kabazjaka/poudre-dor-fragments-erik-satie/', FROM = 330, VOL = .55;
      const M = LANG === 'de' ? { on: '♪ Musik', off: '❚❚ Musik aus', wait: '♪ lädt …', press: '▶ im Player starten', player: 'Mixcloud-Player' }
                              : { on: '♪ Music', off: '❚❚ Music off', wait: '♪ loading …', press: '▶ start in the player', player: 'Mixcloud player' };      // short: on a phone this stands on one line with the legal links
      corner.insertAdjacentHTML('afterend', `<div class="legal corner mixbar"><button type="button" class="mix" id="mix" aria-pressed="false">${M.on}</button><a class="mix-credit" id="mix-credit" href="https://www.mixcloud.com${KEY}" target="_blank" rel="noopener" hidden>Poudre d’or · Kabazjaka · Mixcloud ↗</a></div>`);
      const btn = $('mix'), credit = $('mix-credit');
      let frame = null, api = null, playing = false, want = false, jumped = false, count = 0, calls = {}, nudge;
      const post = m => { try { frame.contentWindow.postMessage(JSON.stringify(m), ORIGIN); } catch (e) {} };
      const can = n => !!api && api.methods.includes(n);
      const call = (n, ...args) => new Promise(done => {
        if (!can(n)) return done(undefined);
        const id = ++count; calls[id] = done; post({ type: 'method', data: { methodId: id, methodName: n, args } });
        setTimeout(() => { if (calls[id]) { delete calls[id]; done(undefined); } }, 4000);
      });
      const face = () => { btn.textContent = playing ? M.off : want ? M.wait : M.on; btn.setAttribute('aria-pressed', playing); credit.hidden = !frame; };
      const jump = async () => { if (jumped) return; const ok = await call('seek', FROM); if (ok !== false) jumped = true; };
      addEventListener('message', e => {
        if (!frame || e.origin !== ORIGIN || e.source !== frame.contentWindow) return;
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (!m || m.mixcloud !== 'playerWidget') return;
        if (m.type === 'ready') post({ type: 'getApi' });
        else if (m.type === 'api') {
          const fresh = !api; api = m.data || { methods: [] }; if (!Array.isArray(api.methods)) api.methods = [];
          if (fresh) { call('setVolume', VOL); call('play'); clearTimeout(nudge); nudge = setTimeout(() => { if (want && !playing) { frame.classList.add('show'); btn.textContent = M.press; } }, 4500); }
        }
        else if (m.type === 'event' && m.data) {
          const ev = m.data.eventName, a = m.data.args || [];
          if (ev === 'play') { playing = true; want = true; clearTimeout(nudge); jump(); face(); }
          else if (ev === 'pause' || ev === 'ended') { playing = false; want = false; face(); }
          else if (ev === 'progress' && !jumped && typeof a[0] === 'number' && a[0] < FROM - 5) jump();
        }
        else if (m.type === 'methodResponse' && m.data && calls[m.data.methodId]) { calls[m.data.methodId](m.data.value); delete calls[m.data.methodId]; }
      });
      btn.addEventListener('click', () => {
        if (!frame) {
          want = true;
          frame = document.createElement('iframe'); frame.className = 'mixframe'; frame.title = M.player; frame.allow = 'autoplay; encrypted-media';
          frame.addEventListener('load', () => post({ type: 'getApi' }));
          frame.src = `${ORIGIN}/widget/iframe/?hide_cover=1&mini=1&light=1&autoplay=1&feed=${encodeURIComponent(KEY)}`;
          document.body.appendChild(frame);
        } else if (playing) { want = false; call('pause'); }
        else { want = true; call('play'); }
        face();
      });
    } }
  // The switch remembers the choice, and goes to the same spot of the other page (a photograph open in the timeline, a jump mark)
  const langLink = $('lang');
  if (langLink) langLink.addEventListener('click', () => { SL.choose(next); if (!both) langLink.href = twin + location.search + location.hash; });
  if (both && LANG === 'de') { document.title = T.gone; const b = document.querySelector('.back'); if (b) { b.href = to('index.html'); b.setAttribute('aria-label', T.back); } }
  // Inner pages leave a note, so the start page knows where a returning visitor comes from
  if (!document.getElementById('skull')) { try { sessionStorage.setItem('from', pageKey(location.pathname)); } catch (e) {} }
  const burger = $('burger'), menu = $('menu');
  const setMenu = open => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });   // also when the link only jumps within the page
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  // Skull: a pool of colour follows the pointer and swells over each doorway
  const skull = $('skull');
  if (skull) {
    const spots = [...skull.querySelectorAll('.spot')];
    const doors = [...spots, ...skull.querySelectorAll('.egg')]; // the hidden game is a doorway too, just not part of the tour
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches; // touch devices get no pointer-following
    const pool = skull.querySelector('.trip'), tilt = skull.querySelector('.tilt'), owlBox = $('owl'), city = skull.querySelector('.city');
    // the pool is a disc 60% of the skull wide that is only ever scaled down: x/y in % of the skull, r in px
    const light = (x, y, r) => { pool.style.transform = `translate3d(${(x / .6).toFixed(2)}%, ${(y / .6).toFixed(2)}%, 0) scale(${Math.min(1, r / (skull.clientWidth * .3)).toFixed(3)})`; };
    const lightSpot = s => {
      const st = s.style, w = parseFloat(st.width), h = parseFloat(st.height);
      light(parseFloat(st.left) + w / 2, parseFloat(st.top) + h / 2, Math.max(w, h) / 100 * skull.clientWidth * .72);
    };
    // The tour: with nobody at the controls, one doorway after another blends in (colour and name), rests, and blends out again
    let idle = true, tour = 0, lit = null, resting = false;   // resting: nobody has touched anything for a while, see further down
    const STAY = 3800, FADE = 1600, REST = 900;
    const dim = () => { lit && lit.classList.remove('lit'); pool.classList.remove('show'); };
    const wander = () => {
      if (!idle || document.hidden || diving || resting) return void setTimeout(wander, 1500);
      lit = spots[tour++ % spots.length]; lightSpot(lit); lit.classList.add('lit'); pool.classList.add('show');
      setTimeout(() => { if (idle) dim(); setTimeout(wander, FADE + REST); }, STAY);
    };
    skull.classList.add('tour');
    if (!calm) setTimeout(wander, 1500); else { lit = spots[1]; lightSpot(lit); lit.classList.add('lit'); pool.classList.add('show'); }
    spots.forEach(s => s.addEventListener('focus', () => { idle = false; skull.classList.remove('tour'); lit && lit.classList.remove('lit'); lightSpot(s); pool.classList.add('show'); }));

    // Depth. With a mouse the skull leans towards the pointer; on touch it sways on its own (CSS only, nothing per frame)
    let diving = false;
    if (calm) { /* rests */ }
    else if (!mouse) skull.classList.add('sway');
    else {
      skull.addEventListener('pointermove', e => {
        idle = false; lit && lit.classList.remove('lit'); skull.classList.remove('tour'); pool.classList.add('show');
        const spot = e.target.closest('.spot');
        skull.classList.toggle('follow', !spot);
        if (spot) return lightSpot(spot);
        const b = skull.getBoundingClientRect();
        light((e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 100, b.width * .075);
      }, { passive: true });
      skull.addEventListener('pointerleave', () => { idle = true; skull.classList.remove('follow'); skull.classList.add('tour'); dim(); });
      let goal = [0, 0], now = [0, 0], lastMove = 0, leant = 0;
      addEventListener('pointermove', e => { goal = [(e.clientX / innerWidth - .5) * 2, (e.clientY / innerHeight - .5) * 2]; lastMove = performance.now(); }, { passive: true });
      const lean = t => {
        requestAnimationFrame(lean);
        if (diving || document.hidden || resting || t - leant < 30) return;   // 30 pictures a second are plenty for a slow lean, whatever the screen could do
        const ease = 1 - Math.pow(.94, Math.min(100, t - leant) / 33.3); leant = t;
        if (t - lastMove > 2500) goal = [Math.sin(t / 2900) * .55, Math.cos(t / 3700) * .4];
        now = now.map((v, k) => v + (goal[k] - v) * ease);
        const [x, y] = now;
        tilt.style.transform = `perspective(1100px) rotateX(${(-y * 3.2).toFixed(2)}deg) rotateY(${(x * 3.2).toFixed(2)}deg)`;
        owlBox.style.transform = `translate3d(${(x * 1.1).toFixed(2)}%, ${(y * .7).toFixed(2)}%, 0)`;
        city.style.transform = `translate3d(${(x * .42).toFixed(2)}%, ${(y * .2).toFixed(2)}%, 0)`;
      };
      requestAnimationFrame(lean);
    }

    // Phones: the skull leans with the hand that holds it, as if it were an object behind the glass.
    // The page simply listens. Android sends its readings freely, so there it works at once. An iPhone sends nothing until its
    // owner has agreed, and it only asks when a finger is on the screen: that question is tied to shaking the branch (see below)
    let tiltLive = false, askTilt = null;
    const Motion = window.DeviceOrientationEvent;
    if (!calm && !mouse && Motion) {
      let base = null, goal = [0, 0], now = [0, 0], shown = [9, 9], lastMove = 0;
      const cap = v => Math.max(-1, Math.min(1, v));
      const lean = t => {
        requestAnimationFrame(lean);
        if (diving || document.hidden || resting) return;
        const aim = t - lastMove > 2500 ? [Math.sin(t / 2900) * .5, Math.cos(t / 3700) * .35] : goal;   // lying still on a table it drifts gently by itself
        now = now.map((v, k) => v + (aim[k] - v) * .07);
        if (Math.abs(now[0] - shown[0]) + Math.abs(now[1] - shown[1]) < .004) return;                 // nothing to redraw
        shown = [...now]; const [x, y] = now;
        tilt.style.transform = `perspective(1100px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 3).toFixed(2)}deg)`;
        owlBox.style.transform = `translate3d(${(x * 1.1).toFixed(2)}%, ${(y * .7).toFixed(2)}%, 0)`;
        city.style.transform = `translate3d(${(x * .42).toFixed(2)}%, ${(y * .2).toFixed(2)}%, 0)`;
      };
      addEventListener('deviceorientation', e => {
        if (e.beta === null || e.gamma === null) return;                                           // a device without the sensor
        const turn = (screen.orientation && screen.orientation.angle) || 0;                        // held upright or sideways
        const side = turn === 90 ? e.beta : turn === 270 ? -e.beta : turn === 180 ? -e.gamma : e.gamma;
        const nod = turn === 90 ? -e.gamma : turn === 270 ? e.gamma : turn === 180 ? -e.beta : e.beta;
        if (!base) base = [side, nod];
        base[0] += (side - base[0]) * .004; base[1] += (nod - base[1]) * .004;                     // whatever pose the hand settles in slowly becomes the middle
        const to = [cap((side - base[0]) / 14), cap((nod - base[1]) / 14)];
        if (Math.abs(to[0] - goal[0]) + Math.abs(to[1] - goal[1]) > .03) lastMove = performance.now();
        goal = to;
        if (!tiltLive) { tiltLive = true; skull.classList.remove('sway'); requestAnimationFrame(lean); }   // real readings arrive: the CSS swaying hands over
      }, { passive: true });
      if (typeof Motion.requestPermission === 'function') {
        const ask = first => {
          const was = tiltLive;
          Promise.resolve().then(() => Motion.requestPermission()).then(answer => {
            if (answer !== 'granted') return;
            try { sessionStorage.setItem('tilt', '1'); } catch (err) {}
            if (first && !was) { const b = $('branch'); b.dataset.say = T.tilt; b.classList.add('say'); setTimeout(() => b.classList.remove('say'), 3200); }
          }).catch(() => {});
        };
        let allowed = false; try { allowed = sessionStorage.getItem('tilt') === '1'; } catch (err) {}
        if (allowed) addEventListener('touchend', () => { if (!tiltLive) ask(false); }, { once: true, passive: true });  // agreed earlier in this visit: it comes back with the first touch, without a question
        askTilt = () => { if (!tiltLive) ask(true); };
      }
    }

    // Film patches start once the page has loaded, never under reduced motion
    const loadFilm = (v, src, onPlaying) => { v.addEventListener('playing', onPlaying, { once: true }); v.src = src; v.play().catch(() => {}); };
    const owlFilm = $('owlfilm'), pathFilm = $('pathfilm');
    const net = navigator.connection, thrifty = !!net && (net.saveData || /(^|-)2g$/.test(net.effectiveType || '')); // data saver or a very slow line: the drawing stays still, 5 MB of film stay on the server
    if (!calm && !thrifty) addEventListener('load', () => {
      loadFilm(owlFilm, 'assets/video/owl.mp4', () => owlBox.classList.add('filmed'));
      ['city', 'water', 'moon', 'tree', 'crown'].forEach(n => { const v = $(n + 'film'); loadFilm(v, `assets/video/${n}.mp4`, () => v.classList.add('on')); });
      pathFilm.preload = 'auto'; pathFilm.src = 'assets/video/path.mp4'; pathFilm.load();
      pathFilm.addEventListener('canplaythrough', () => setTimeout(wanderOff, 4000), { once: true });
    });

    // The two wanderers on the path: walk off (10 s), path stays empty a moment, the drawing fades back, pause, and again
    let walking = false;
    const wanderOff = () => {
      if (calm || walking || pathFilm.readyState < 3) return;
      if (document.hidden || resting) return void setTimeout(wanderOff, 5000);
      walking = true; pathFilm.classList.remove('leaving'); pathFilm.currentTime = 0;
      pathFilm.play().then(() => pathFilm.classList.add('on')).catch(() => { walking = false; setTimeout(wanderOff, 5000); });
    };
    pathFilm.addEventListener('ended', () => setTimeout(() => {
      pathFilm.classList.add('leaving'); pathFilm.classList.remove('on');
      setTimeout(() => { walking = false; setTimeout(wanderOff, 12000); }, 2600);
    }, 4000));
    const path = $('path') || spots.find(s => pageKey(s.getAttribute('href')) === 'timeline.html');   // the path: a door to the timeline when that is in the navigation, otherwise just the path
    if (path) path.addEventListener('pointerenter', wanderOff);

    // The flock: swallows and the flying girl follow one closed flight path through the whole dome, always nose first.
    // Up from the right, over to the left, down, back behind the owl and past the moon, and round again.
    const ROUTE = [[63, 25], [59.5, 17.5], [52, 13.5], [44, 15], [38, 18.5], [35, 24], [37.5, 28.5], [43.5, 29.5], [50, 27], [56.5, 29.5], [62, 32], [65.5, 29.5]]; // % of the skull
    const LAP = 44000; // one round, in ms
    const track = (() => {            // closed Catmull-Rom curve, sampled at even distances
      const n = ROUTE.length, pts = [];
      for (let i = 0; i < n; i++) {
        const [p0, p1, p2, p3] = [-1, 0, 1, 2].map(k => ROUTE[(i + k + n) % n]);
        for (let u = 0; u < 1; u += 1 / 40) pts.push([0, 1].map(d => .5 * (2 * p1[d] + (p2[d] - p0[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u * u + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * u * u * u)));
      }
      const len = [0]; for (let i = 1; i <= pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i % pts.length][0] - pts[i - 1][0], pts[i % pts.length][1] - pts[i - 1][1]));
      const total = len[pts.length], even = [];
      for (let k = 0, i = 0; k < 600; k++) { const want = k / 600 * total; while (len[i + 1] < want) i++; const f = (want - len[i]) / (len[i + 1] - len[i]), a = pts[i], b = pts[(i + 1) % pts.length]; even.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
      return even;
    })();
    const at = s => { const f = ((s % 1) + 1) % 1 * 600, i = Math.floor(f), a = track[i % 600], b = track[(i + 1) % 600]; return [a[0] + (b[0] - a[0]) * (f - i), a[1] + (b[1] - a[1]) * (f - i)]; };
    const flock = $('flock');
    //            lag behind the leader, sideways offset (% of skull), size
    const FLYERS = [[0, 0, 1], [.014, 1.1, .85], [.021, -1, .9], [.034, .5, .78], [.043, -1.5, .82], [.055, 1.4, .72], [.1, -.4, 1]].map(([lag, side, size], k, all) => {
      const girl = k === all.length - 1, el = document.createElement('span');
      el.className = girl ? 'girl' : 'bird';
      el.innerHTML = `<img src="assets/${girl ? 'girl' : 'birds'}.png" alt=""${girl ? '' : ` style="animation-delay:${-k * .37}s;animation-duration:${1.3 + k % 3 * .25}s"`}>`;
      flock.appendChild(el); return { el, lag, side, size };
    });
    const fly = t => {
      const W = skull.clientWidth / 100, lap = t / LAP;
      for (const b of FLYERS) {
        const s = lap - b.lag, [x, y] = at(s), [x2, y2] = at(s + .004);
        const dx = x2 - x, dy = y2 - y, d = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx);
        const px = (x - dy / d * b.side) * W, py = (y + dx / d * b.side + Math.sin(t / 900 + b.lag * 90) * .25) * W;
        const roll = Math.max(-1, Math.min(1, dx / d * 3.5)); // banks through the turn instead of flying on its back
        b.el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${ang.toFixed(3)}rad) scale(${b.size}, ${(b.size * (Math.abs(roll) < .12 ? .12 * Math.sign(roll || 1) : roll)).toFixed(3)})`;
      }
    };
    fly(0);
    if (!calm) { let flew = 0; const soar = t => { requestAnimationFrame(soar); if (!document.hidden && !diving && !resting && t - flew >= 30) { flew = t; fly(t); } }; requestAnimationFrame(soar); }

    // Stars in the dome
    const stars = $('stars');
    [[37, 17], [40.5, 12.5], [43, 19.5], [44.5, 10.5], [41, 23], [60.5, 11], [62.5, 16], [64, 21.5], [59.5, 18.5], [66, 26], [35, 25], [61.5, 24]].forEach(([x, y], k) => {
      stars.insertAdjacentHTML('beforeend', `<i style="left:${x}%;top:${y}%;animation-delay:${-(k * .83 % 3.4).toFixed(2)}s;animation-duration:${2.6 + k % 4 * .7}s"></i>`);
    });

    // The Frauenkirche clocks show Munich time
    const clocks = skull.querySelectorAll('.clock');
    const tick = () => {
      const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':').map(Number);
      clocks.forEach(c => { c.querySelector('.h').style.setProperty('--a', (h % 12 + m / 60) * 30 + 'deg'); c.querySelector('.m').style.setProperty('--a', m * 6 + 'deg'); });
    };
    tick(); setInterval(tick, 20000);

    // The owl blinks, and now and then leans over for a look
    const owl = $('owl');
    const once = (cls, ms) => { owl.classList.add(cls); setTimeout(() => owl.classList.remove(cls), ms); };
    const blink = () => { if (!owl.classList.contains('away') && !filmed()) once('blink', 170); if (Math.random() < .25) setTimeout(() => once('blink', 150), 320); setTimeout(blink, 2600 + Math.random() * 4200); };
    const filmed = () => owl.classList.contains('filmed'); // once the owl film runs, it does the blinking and looking itself
    if (!calm) { setTimeout(blink, 1800); setInterval(() => { if (!filmed()) once('peek', 2400); }, 17000); }
    // The owl speaks: on a first visit (and again after a month) it says in a bubble that the skull is to be played with and that games
    // hide in it. Friends did not look for easter eggs on their own. Three short lines, one after another; a tap moves on or closes it
    const SAID = 'owl-said', MONTH = 30 * 864e5;
    let said = 0; try { said = +localStorage.getItem(SAID) || 0; } catch (err) {}
    if (Date.now() - said > MONTH) {
      const LINES = LANG === 'de'
        ? ['Psst. Hier oben.', 'Das ist keine normale Webseite. Fast alles am Schädel kann man anklicken.', 'Und irgendwo sind Spiele versteckt. Such sie.']
        : ['Psst. Up here.', 'This is no ordinary website. Almost everything on the skull can be clicked.', 'And there are games hidden somewhere. Go find them.'];
      const bubble = document.createElement('div');
      bubble.className = 'owlsay'; bubble.setAttribute('role', 'status'); bubble.setAttribute('aria-live', 'polite');
      bubble.innerHTML = '<p></p><button type="button" aria-label="' + (LANG === 'de' ? 'Schließen' : 'Close') + '">×</button>';
      const text = bubble.querySelector('p');
      let line = -1, next = null;
      const close = () => { clearTimeout(next); bubble.classList.remove('on'); setTimeout(() => bubble.remove(), 900); };   // (resize listener stays harmless on a removed node)
      const step = () => {
        if (++line >= LINES.length) return close();
        text.textContent = LINES[line]; bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
        if (!calm) once('hoot', 700);
        clearTimeout(next); next = setTimeout(step, line === LINES.length - 1 ? 7000 : 3600 + LINES[line].length * 25);
      };
      bubble.addEventListener('click', e => { e.stopPropagation(); if (e.target.closest('button')) close(); else step(); });
      setTimeout(() => {
        if (diving || document.hidden) return;                           // gone already, or not looking: it waits for the next visit
        try { localStorage.setItem(SAID, String(Date.now())); } catch (err) {}
        const hero = skull.parentNode;                                   // outside the skull: the skull's soft edge (a mask) would cut the bubble off
        const place = () => {
          const k = skull.getBoundingClientRect(), h = hero.getBoundingClientRect(), left = k.left - h.left + k.width * .595;
          bubble.style.left = left + 'px'; bubble.style.top = (k.top - h.top + k.width * .045) + 'px';
          bubble.style.maxWidth = Math.max(140, Math.min(300, h.width - left - 12)) + 'px';
        };
        place(); addEventListener('resize', place);
        hero.appendChild(bubble); requestAnimationFrame(() => { bubble.classList.add('on'); step(); });
      }, calm ? 1200 : 2600);
    }
    // A snowboarder drops in on the Teide when the pointer reaches the mountain (tap on touch)
    const rider = $('rider');
    const ride = () => { if (!calm && !rider.classList.contains('go')) { rider.classList.add('go'); setTimeout(() => rider.classList.remove('go'), 3500); } };
    $('teide').addEventListener('pointerenter', ride);
    $('teide').addEventListener('click', ride);

    // Mushrooms sprout wherever you click the skull itself
    const sprouts = $('sprouts');
    let grown = 0;
    tilt.addEventListener('click', e => {
      if (e.target.closest('.spot, .egg, .branch, .teide, .pathway')) return;
      const b = tilt.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 100, y = (e.clientY - b.top) / b.height * 100;
      if (Math.hypot(x - 50, (y - 50) * .82) > 37) return; // only on the skull, not the paper
      const m = document.createElement('span');
      m.style.cssText = `left:${x}%;top:${y}%`; m.innerHTML = '<img src="assets/mushrooms.webp" alt="">';
      if (Math.random() < .5) m.firstChild.style.transform = 'scaleX(-1)';
      sprouts.appendChild(m); setTimeout(() => m.remove(), 7000);
      // easter egg: ten mushrooms and the whole skull trips for a while
      if (++grown % 10 === 0) { skull.classList.add('full'); setTimeout(() => skull.classList.remove('full'), 9000); }
    });

    // Easter egg: shake the branch three times and the owl takes off (on an iPhone the branch also switches on the tilt)
    // It flies with beating wings: a strip of pictures (assets/owl-fly.webp) that is fetched with the first shake. If it has not arrived
    // by the third, the owl leaves the old way, as the standing drawing
    let shakes = 0, gone = false, wings = null;
    $('branch').addEventListener('click', () => {
      if (askTilt) askTilt();                                            // on an iPhone the first shake also offers the tilt
      if (gone) return;
      if (!wings && !calm) { wings = new Image(); wings.src = 'assets/owl-fly.webp'; }
      if (++shakes < 3) return once('hoot', 700);
      const fly = !!wings && wings.complete && wings.naturalWidth > 0, out = fly ? 2300 : 1500, home = fly ? 2400 : 1700;
      shakes = 0; gone = true; owl.classList.toggle('fly', fly); owl.classList.add('away', 'beat');
      setTimeout(() => owl.classList.remove('beat'), out + 100);          // out of sight: the wings rest
      setTimeout(() => { owl.classList.remove('away'); owl.classList.add('back', 'beat'); }, 14000);
      setTimeout(() => { owl.classList.remove('back', 'beat', 'fly'); gone = false; }, 14000 + home);
    });
    // Dive: fly into the clicked doorway, then open its page. The sharp 4K image loads in the background for the close-up
    const hires = $('hires'), veil = $('veil');
    const ZOOM = mouse ? 7 : 4.5, DIVE = mouse ? 1000 : 1500;            // phones fly in less deep and take longer, so the flight is seen
    skull.style.setProperty('--zoom', ZOOM); veil.style.setProperty('--dive', DIVE + 'ms');
    const films = on => skull.querySelectorAll('video').forEach(v => { if (!on) v.pause(); else if (v.currentSrc && (v.loop || (v.currentTime > 0 && !v.ended))) v.play().catch(() => {}); });
    if (!calm && mouse) addEventListener('load', () => { hires.onload = () => hires.classList.add('ready'); hires.src = 'assets/skull-4k.webp'; });
    doors.filter(s => !s.target).forEach(s => s.addEventListener('click', e => {
      if (calm || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const from = getComputedStyle(tilt).transform;                     // wherever the swaying or leaning has the skull right now
      diving = true; tilt.style.transition = ''; tilt.style.transform = '';
      tilt.style.transformOrigin = originOf(s);
      films(false);                                                      // the page is leaving: all the power goes into the flight
      document.documentElement.classList.add('diving'); skull.classList.add('dive'); veil.classList.add('on');
      // The flight is spelled out as an animation with a stated start. Left to a CSS transition, phones (which sway by a CSS
      // animation until this moment) showed the end of the zoom at once
      if (tilt.animate) tilt.animate([{ transform: from === 'none' ? 'scale(1)' : from }, { transform: `scale(${ZOOM})` }], { duration: DIVE, easing: mouse ? 'cubic-bezier(.7, 0, .85, .35)' : 'cubic-bezier(.5, 0, .8, .5)' });
      setTimeout(() => { location.href = s.href; }, DIVE);
    }));
    // Coming back from an inner page: start inside the doorway that was left and pull back out to the whole skull
    const originOf = s => { const st = s.style; return `${parseFloat(st.left) + parseFloat(st.width) / 2}% ${parseFloat(st.top) + parseFloat(st.height) / 2}%`; };
    const settle = () => {
      document.documentElement.classList.remove('diving'); skull.classList.remove('dive'); veil.classList.remove('on', 'hold', 'lift');
      tilt.style.transition = ''; tilt.style.transform = ''; diving = false;
      if (!document.hidden) films(true);
    };
    const readFrom = () => { try { const f = sessionStorage.getItem('from'); sessionStorage.removeItem('from'); return f; } catch (err) { return null; } };
    const zoomedIn = from => {                                           // set up before the first paint, so nothing flashes
      const door = from && doors.find(s => !s.target && pageKey(s.getAttribute('href')) === from);
      if (door) tilt.style.transformOrigin = originOf(door); else if (from !== null) tilt.style.transformOrigin = '50% 45%';
      diving = true; skull.classList.add('dive'); veil.classList.remove('on'); veil.classList.add('hold');
      if (tilt.getAnimations) tilt.getAnimations().forEach(a => a.cancel());
      tilt.style.transition = 'none'; tilt.style.transform = `scale(${ZOOM})`;
    };
    let pending = !calm && !SL.leaving && readFrom();   // on the way to the German page: that one reads the note
    if (pending !== null && pending !== false) zoomedIn(pending); else pending = null;
    addEventListener('pageshow', e => {
      if (e.persisted) {                                                 // restored by the back button, still zoomed in
        const from = readFrom();
        if (calm || !skull.classList.contains('dive')) return settle();
        zoomedIn(from);
      } else if (pending === null) return;
      pending = null;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        veil.classList.add('lift'); veil.classList.remove('hold');
        tilt.style.transition = 'transform 1.5s cubic-bezier(.16, .7, .22, 1)'; tilt.style.transform = 'scale(1)';
        setTimeout(settle, 1600);
      }));
    });
    document.addEventListener('visibilitychange', () => { if (!diving && !resting) films(!document.hidden); });   // nothing is decoded for a tab nobody looks at
    // Left alone for three minutes the skull goes still: films, flock, lean and twinkling all stop, and the next movement
    // of a pointer, finger or key wakes it at once. An open tab that nobody is looking at should cost next to nothing
    let nap;
    const stir = () => {
      if (resting) { resting = false; skull.classList.remove('rest'); if (!diving && !document.hidden) films(true); }
      clearTimeout(nap); nap = setTimeout(() => { if (diving) return; resting = true; skull.classList.add('rest'); films(false); }, 180000);
    };
    if (!calm) { ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(k => addEventListener(k, stir, { passive: true })); stir(); }
    window.owlHoot = () => { if (!calm && !owl.classList.contains('hoot')) once('hoot', 700); };
  }

  // Sound, for every script of the site. `off()`: the visitor has switched the site's sound off. `wake(ctx)`, called inside a tap
  // or a key press: lets the sound out (browsers hold it back until then; older iPhones also want one sample played at that
  // moment). `loud()`: for someone who has switched sound on by hand. An iPhone whose ringer is switched off keeps a page's
  // sounds silent, though not a film's; after this they are heard like a film. Nobody else is given that: a visitor who never
  // asked for sound keeps a silent phone silent, and their own music keeps playing
  // The choice itself is kept here, in memory, and only also written down: a browser that refuses to store anything (Brave with
  // all cookies blocked, some private windows) must still obey the switch. There the choice travels with the tab instead (window.name)
  const stored = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  let pref = stored('sound');
  if (pref !== 'on' && pref !== 'off') { const m = /(?:^|;)sound:(on|off)(?:;|$)/.exec(window.name || ''); pref = m ? m[1] : null; }
  window.siteSound = {
    off: () => pref === 'off',
    asked: () => pref === 'on',
    set(on) { pref = on ? 'on' : 'off'; try { localStorage.setItem('sound', pref); } catch (e) { try { window.name = (window.name || '').split(';').filter(x => x && x.indexOf('sound:')).concat('sound:' + pref).join(';'); } catch (x) {} } },
    loud() { try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {} },
    wake(ctx) { try { if (ctx.state !== 'running') ctx.resume(); const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); } catch (e) {} },
  };
  if (window.siteSound.asked()) window.siteSound.loud();

  // A tap on the sound button is taken from the lifted finger as well as from the click that follows it, and counted once
  // (`again` is told of the second one). The keyboard sends only the click
  const onPress = (btn, act, again) => {
    let last = 0, held = false;
    const press = () => { const now = Date.now(); if (now - last < 600) { if (again) again(); return; } last = now; act(); };
    btn.addEventListener('pointerdown', e => { held = e.isPrimary !== false; });
    btn.addEventListener('pointercancel', () => { held = false; });
    btn.addEventListener('pointerup', () => { if (held) { held = false; press(); } });
    btn.addEventListener('click', press);
  };

  // Night sound: a quiet loop through the Web Audio API. Browsers only let audio start on a real
  // gesture (click, tap or key; scrolling alone does not count), so it fades in on the first one.
  const audioBtn = $('audio');
  if (audioBtn && !$('skull')) {
    // A page with sounds of its own but without the night sound (the bio): here the button is the site's sound switch and nothing
    // more. The choice is the same one the start page keeps, so "off" silences every page; scripts hear of a change by an event
    let muted = window.siteSound.off(), hush, tone = null;
    const chirp = () => {                                  // switched on: a short soft note says that sound really comes out, here and now
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        tone = tone || new AC(); window.siteSound.wake(tone);
        const t = tone.currentTime + .03, o = tone.createOscillator(), g = tone.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(523, t); o.frequency.exponentialRampToValueAtTime(784, t + .18);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.08, t + .04); g.gain.exponentialRampToValueAtTime(.0001, t + .36);
        o.connect(g).connect(tone.destination); o.start(t); o.stop(t + .4);
      } catch (e) {}
    };
    const paint = () => { audioBtn.classList.toggle('muted', muted); audioBtn.classList.toggle('open', !muted); audioBtn.setAttribute('aria-pressed', !muted); audioBtn.setAttribute('aria-label', muted ? T.isOff : T.isOn); };
    onPress(audioBtn, () => {
      muted = !muted; window.siteSound.set(!muted);
      paint(); audioBtn.dataset.say = muted ? T.off : T.on; audioBtn.classList.add('say'); clearTimeout(hush); hush = setTimeout(() => audioBtn.classList.remove('say'), 2400);
      if (!muted) { window.siteSound.loud(); chirp(); }
      document.dispatchEvent(new Event('sound:change'));
    });
    paint();
  } else if (audioBtn) {
    const SRC = 'assets/audio/night-owl.mp3', VOL = .15, FADE = 3;
    const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
    let ctx, gain, el, started = false, loading = false, muted = window.siteSound.off(), rest, oops = '';
    // one step failing must never take the next ones with it: the button always answers, the sound always stops
    const safe = (f, what) => { try { return f(); } catch (e) { oops = what + ': ' + (e && e.message || e); } };
    let hush; const say = text => { audioBtn.dataset.say = text; audioBtn.classList.add('say'); clearTimeout(hush); hush = setTimeout(() => audioBtn.classList.remove('say'), 2400); };
    const paint = () => {
      const playing = (started || loading) && !muted;                     // on its way counts: the button answers before the first note
      audioBtn.classList.toggle('playing', playing); audioBtn.classList.toggle('muted', muted);
      audioBtn.setAttribute('aria-pressed', playing); audioBtn.setAttribute('aria-label', playing ? T.mute : T.unmute);
    };
    // Loud or silent, as `muted` says. The ear gets a fade. Behind the fade, switching off also cuts the sound at its source
    // (unplugged, the clock stopped), so that it is silent even in a browser that does not follow the fade
    const apply = secs => {
      clearTimeout(rest);
      if (ctx && gain) {
        if (!muted) { safe(() => gain.connect(ctx.destination), 'plug'); safe(() => { if (ctx.state !== 'running') ctx.resume(); }, 'resume'); }
        safe(() => { const t = ctx.currentTime, g = gain.gain; g.cancelScheduledValues(t); g.setValueAtTime(Math.min(g.value, VOL) || 0, t); g.linearRampToValueAtTime(muted ? 0 : VOL, t + secs); }, 'fade');
        if (muted) rest = setTimeout(() => {
          if (!muted) return;
          safe(() => { gain.gain.cancelScheduledValues(0); gain.gain.value = 0; }, 'zero'); safe(() => gain.disconnect(), 'unplug'); safe(() => ctx.suspend(), 'suspend');
        }, secs * 1000 + 80);
      }
      if (el) safe(() => { el.muted = muted; el.volume = muted ? 0 : VOL; if (muted) el.pause(); else { const p = el.play(); if (p && p.catch) p.catch(() => {}); } }, 'element');
    };
    const start = async () => {
      if (started || loading || muted) return;
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        window.siteSound.wake(ctx);
        if (ctx.state !== 'running') { ctx.onstatechange = () => { if (ctx.state === 'running') start(); }; return; } // waits for a gesture the browser accepts
        loading = true; paint();
        const buf = await ctx.decodeAudioData(await (await fetch(SRC)).arrayBuffer());
        const node = ctx.createBufferSource(); node.buffer = buf; node.loop = true;
        const g = ctx.createGain(); g.gain.value = 0; node.connect(g).connect(ctx.destination); node.start(); gain = g;
        // the owl in the picture moves when the owl in the recording calls
        safe(() => {
          const ear = ctx.createAnalyser(); ear.fftSize = 1024; node.connect(ear);
          const samples = new Float32Array(ear.fftSize);
          let heard = 0;
          const listen = t => {
            requestAnimationFrame(listen);
            if (muted || t - heard < 60) return; heard = t;      // fifteen looks a second are enough to catch a hoot
            ear.getFloatTimeDomainData(samples);
            const rms = Math.sqrt(samples.reduce((a, v) => a + v * v, 0) / samples.length);
            if (rms > .09 && window.owlHoot) window.owlHoot();
          };
          requestAnimationFrame(listen);
        }, 'ear');
      } catch (err) { // opened straight from disk: plain audio element instead
        oops = 'start: ' + (err && err.message || err);
        if (!gain) el = el || Object.assign(new Audio(SRC), { loop: true, volume: 0 });
      }
      started = true; loading = false;
      GESTURES.forEach(g => removeEventListener(g, onGesture));
      apply(FADE); paint(); if (!muted) say(T.on);                        // switched off while it was loading: it stays silent
      // a phone puts the sound to sleep when the page is left for another app or the screen is locked. Back here, the next touch wakes it
      ['pointerup', 'touchend', 'click', 'keydown'].forEach(g => addEventListener(g, () => { if (ctx && !muted && ctx.state !== 'running') safe(() => ctx.resume(), 'resume'); }, { passive: true }));
      document.addEventListener('visibilitychange', () => { if (ctx && !muted && !document.hidden && ctx.state !== 'running') safe(() => ctx.resume().catch(() => {}), 'resume'); });
    };
    const onGesture = e => { if (!(e.target instanceof Element && e.target.closest('#audio'))) start(); }; // the button decides for itself
    GESTURES.forEach(g => addEventListener(g, onGesture, { passive: true }));
    // The button. Before anything plays, a tap on it starts the sound. From the moment the sound is on its way, a tap switches:
    // also while the recording is still loading, so that nobody has to wait for a sound in order to refuse it
    onPress(audioBtn, () => {
      if (!started && !loading) { muted = false; window.siteSound.loud(); start(); paint(); }
      else { muted = !muted; if (!muted) window.siteSound.loud(); apply(muted ? .4 : 1.2); paint(); say(muted ? T.off : T.on); }
      window.siteSound.set(!muted);
    }, () => { if (!muted) { if (ctx) window.siteSound.wake(ctx); if (el && started) safe(() => el.play().catch(() => {}), 'element'); } });   // the click may be the gesture a phone accepts
    // Sound check, for a phone that cannot be looked into from outside: the start page opened with #soundcheck shows what the
    // button receives and what the sound is doing. Nothing of it runs without that mark
    if (/soundcheck/.test(location.hash)) {
      const seen = { down: 0, touch: 0, up: 0, click: 0, page: 0 };
      const box = document.createElement('pre');
      box.style.cssText = 'position:fixed;z-index:60;left:8px;right:8px;bottom:calc(34px + env(safe-area-inset-bottom,0px));margin:0;padding:8px 10px;font:11px/1.45 ui-monospace,Menlo,monospace;color:#000;background:#fff;border:1px solid #000;white-space:pre-wrap;pointer-events:none';
      document.body.appendChild(box);
      [['pointerdown', 'down'], ['touchstart', 'touch'], ['pointerup', 'up'], ['click', 'click']].forEach(([k, n]) => audioBtn.addEventListener(k, () => seen[n]++, { passive: true }));
      addEventListener('pointerdown', () => seen.page++, { capture: true, passive: true });
      const yn = v => v ? 'yes' : 'no';
      let keeps = 'yes'; try { localStorage.setItem('check', '1'); localStorage.removeItem('check'); } catch (e) { keeps = 'no'; }
      setInterval(() => {
        const r = audioBtn.getBoundingClientRect(), vv = window.visualViewport;
        box.textContent = [
          'SOUND CHECK',
          `button  down ${seen.down} · touch ${seen.touch} · up ${seen.up} · click ${seen.click}`,
          `page    taps ${seen.page}`,
          `sound   started ${yn(started)} · loading ${yn(loading)} · muted ${yn(muted)}`,
          `source  ${ctx ? ctx.state : 'none'} · level ${gain ? gain.gain.value.toFixed(3) : '–'} · element ${yn(el)}`,
          `place   button ${Math.round(r.left)}/${Math.round(r.top)} · window ${innerWidth}×${innerHeight}${vv ? ` · view ${Math.round(vv.offsetTop)}/${Math.round(vv.height)}` : ''}`,
          `browser brave ${yn(navigator.brave)} · storage ${keeps} · session ${navigator.audioSession ? navigator.audioSession.type : '–'}`,
          `error   ${oops || '–'}`,
        ].join('\n');
      }, 250);
    }
    paint();
  }
})();
