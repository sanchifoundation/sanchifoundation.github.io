(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // Language: the page holds Kannada and English together and CSS shows one (.kn or .en). Attributes, options
  // and messages are written "ಕನ್ನಡ · English" and t() picks a half. Kannada unless the visitor chose English.
  const root = document.documentElement, onLang = [];
  const t = s => { const p = s.split(' · '); return p.length === 2 ? p[+(root.lang === 'en')] : s; };
  const pairs = ['placeholder', 'aria-label', 'alt'].flatMap(a => $$(`[${a}*=" · "]`).map(e => [e, a, e.getAttribute(a)]));
  const options = $$('option').map(o => [o, o.textContent]);
  onLang.push(() => { pairs.forEach(([e, a, s]) => e.setAttribute(a, t(s))); options.forEach(([o, s]) => { o.textContent = t(s); }); });
  onLang[0]();
  $('.lang').onclick = () => {
    root.lang = root.lang === 'en' ? 'kn' : 'en';
    try { localStorage.setItem('sanchi-lang', root.lang); } catch { /* private mode */ }
    onLang.forEach(f => f());
  };

  const menu = $('.menu');
  menu.onclick = () => menu.setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#nav.open')) { menu.click(); menu.focus(); } });

  // Phones and tablets open their own share sheet; computers get the menu in the header
  const share = $('#share'), copy = $('#copy');
  if (navigator.share && matchMedia('(pointer:coarse)').matches) $('.share').onclick = e => {
    e.preventDefault();
    navigator.share({ title: t(share.dataset.title), url: share.dataset.url }).catch(() => {});
  };
  const COPY = 'ಕೊಂಡಿ ನಕಲಿಸಿ · Copy link', COPIED = 'ಕೊಂಡಿ ನಕಲಾಗಿದೆ · Link copied', label = s => { copy.textContent = t(s); };
  onLang.push(() => label(COPY));
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(share.dataset.url); label(COPIED); }
    catch { prompt(t('ಈ ಕೊಂಡಿಯನ್ನು ನಕಲಿಸಿ · Copy this link'), share.dataset.url); }
    setTimeout(() => { label(COPY); }, 3000);
  };

  // Cover pictures take turns until paused; with Reduce Motion they wait for a press
  const cover = $('#cover');
  if (cover) {
    const pics = $$('img', cover), hold = $('#hold'), cap = $('.cap a');
    let n = 0, timer;
    const load = i => { const p = pics[i % pics.length]; if (!p.src) p.src = p.dataset.src; return p; };
    const step = () => {
      const p = load(n + 1);
      if (!p.complete || !p.naturalWidth || cap.matches(':hover,:focus')) return;
      pics[n].classList.remove('on'); p.classList.add('on');
      n = (n + 1) % pics.length;
      cap.textContent = t(p.dataset.cap); cap.href = p.dataset.href;
      load(n + 1);
    };
    const name = () => hold.setAttribute('aria-label', t(timer ? 'ಚಿತ್ರಗಳನ್ನು ನಿಲ್ಲಿಸಿ · Pause pictures' : 'ಚಿತ್ರಗಳನ್ನು ಚಲಾಯಿಸಿ · Play pictures'));
    onLang.push(() => { name(); cap.textContent = t(pics[n].dataset.cap); });
    const run = on => {
      clearInterval(timer); timer = on && setInterval(step, 7000);
      hold.classList.toggle('on', on); name();
      if (on) load(n + 1);
    };
    hold.onclick = () => { const on = !timer; run(on); if (on) step(); };
    hold.hidden = false;
    addEventListener('load', () => run(!matchMedia('(prefers-reduced-motion:reduce)').matches));
  }

  // Videos load from YouTube only after a click
  $$('.yt').forEach(d => {
    const { id, list, title, img } = d.dataset, b = document.createElement('button');
    const name = () => b.setAttribute('aria-label', t('ವೀಡಿಯೊ ನೋಡಿ: · Play') + ' ' + t(title || 'ಸಂಚಿ ಫೌಂಡೇಶನ್ · video'));
    name(); onLang.push(name);
    if (id) b.style.backgroundImage = `url(${img || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`})`;
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l14 8-14 8z"/></svg>';
    b.onclick = () => {
      const f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + (id ? id + '?autoplay=1' : 'videoseries?list=' + list);
      f.title = t(title || 'ವೀಡಿಯೊ · Video'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      d.replaceChildren(f); f.focus();
    };
    d.append(b);
  });

  const lib = $('#lib');
  if (lib) {
    const form = $('#filters'), cards = $$('.card', lib), names = ['q', 'form', 'series', 'year'];
    const base = cards.map(c => c.textContent.toLowerCase());
    let notes = {}, loading;
    const params = new URLSearchParams(location.search);
    names.forEach(n => { if (params.get(n)) form.elements[n].value = params.get(n); });
    const run = () => {
      const v = Object.fromEntries(names.map(n => [n, form.elements[n].value.trim()]));
      const words = v.q.toLowerCase().split(/\s+/).filter(Boolean);
      let n = 0;
      cards.forEach((c, i) => {
        const text = base[i] + ' ' + (notes[c.dataset.u] || '');
        const ok = (!v.form || c.dataset.f === v.form) && (!v.series || c.dataset.s === v.series) && (!v.year || c.dataset.y === v.year) && words.every(w => text.includes(w));
        c.hidden = !ok; n += ok;
      });
      $('#count').textContent = t(n === 1 ? '1 ದಾಖಲೆ · 1 recording' : `${n} ದಾಖಲೆಗಳು · ${n} recordings`);
      $('#none').hidden = n > 0;
      const p = new URLSearchParams(names.filter(k => v[k]).map(k => [k, v[k]])).toString();
      history.replaceState(null, '', p ? '?' + p : location.pathname);
      if (words.length && !loading) loading = fetch(lib.dataset.index).then(r => r.json()).then(j => { notes = j; run(); }).catch(() => { loading = null; });
    };
    form.oninput = run; onLang.push(run);
    form.onsubmit = e => { e.preventDefault(); run(); };
    form.onreset = () => setTimeout(run);
    run();
  }

  // Sanchi Radio and Sanchi TV: play one recording after another. YouTube's terms need its player to stay visible.
  const box = $('#player');
  if (box) {
    const tracks = JSON.parse($('#tracks').textContent), dial = $$('.dial button', box), play = $('#play');
    let kind = null, queue = [], at = 0, player, ready, playing, fails = 0, waiting;
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const fill = k => shuffle(tracks.filter(t => !k || t.f === k));
    const el = (tag, text, o) => Object.assign(document.createElement(tag), { textContent: text }, o);
    const say = text => { $('#now .on').textContent = t(text); };
    const setPlaying = on => { playing = on; box.classList.toggle('playing', on); play.setAttribute('aria-label', t(on ? 'ನಿಲ್ಲಿಸಿ · Pause' : 'ಪ್ಲೇ ಮಾಡಿ · Play')); };
    const names = r => root.lang === 'en' ? [r.t, r.k] : r.k ? [r.k, r.t] : [r.t];
    const show = () => {
      const r = queue[at], line = el('p', '', { className: 'now' }), [a, b] = names(r);
      line.append(el('a', a, { href: r.u }));
      if (b) line.append(' ', el('span', b));
      $('#now .now').replaceWith(line);
      say(box.getAttribute('aria-label') + (kind ? ', ' + (root.lang === 'en' ? kind : dial.find(b => b.dataset.kind === kind).innerText.trim()) : ''));
      $('#upnext').textContent = queue[at + 1] ? t('ಮುಂದಿನದು: · Next:') + ' ' + names(queue[at + 1])[0] : '';
      $('#prev').disabled = at === 0;
      dial.forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind));
      $$('.tracks button').forEach(b => b.dataset.id === r.id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    };
    const load = () => {
      show(); clearTimeout(waiting);
      if (!ready) return connect();
      player.loadVideoById(queue[at].id);
      // Phones may refuse to start sound until the video itself is tapped
      waiting = setTimeout(() => { if (!playing) say('ಶುರುಮಾಡಲು ಚಿತ್ರವನ್ನು ಒತ್ತಿ · Tap the picture to start'); }, 5000);
    };
    const step = d => {
      at += d;
      if (at >= queue.length - 1) queue.push(...fill(kind));
      load();
    };
    const tune = (k, first) => {
      kind = k; queue = fill(k); at = 0; fails = 0;
      if (first) queue = [first, ...queue.filter(t => t !== first)];
      load();
    };
    const connect = () => {
      if (window.onYouTubeIframeAPIReady) return;
      window.onYouTubeIframeAPIReady = () => {
        player = new YT.Player('yt', { width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', playerVars: { playsinline: 1, rel: 0 }, events: {
          onReady: () => { ready = true; load(); },
          onStateChange: e => {
            if (e.data === 1) { fails = 0; clearTimeout(waiting); show(); }
            if (e.data === 1 || e.data === 2) setPlaying(e.data === 1);
            if (e.data === 0) step(1);
          },
          // Skip a recording that will not play, but stop if several in a row fail
          onError: () => { if (++fails < 5) step(1); else { setPlaying(false); clearTimeout(waiting); say('ಯೂಟ್ಯೂಬ್ ಈಗ ಪ್ಲೇ ಆಗುತ್ತಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ. · YouTube is not playing right now. Please try again later.'); } } } });
      };
      say('ಸಂಪರ್ಕಿಸುತ್ತಿದೆ · Connecting');
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { delete window.onYouTubeIframeAPIReady; s.remove(); say('ಯೂಟ್ಯೂಬ್ ತೆರೆಯಲಿಲ್ಲ. ಅಂತರಜಾಲ ಸಂಪರ್ಕವನ್ನು ನೋಡಿಕೊಂಡು ಮತ್ತೆ ಪ್ಲೇ ಒತ್ತಿ. · YouTube did not load. Check your connection and press play again.'); };
      document.head.append(s);
    };
    onLang.push(() => { setPlaying(!!playing); if (queue.length) show(); });
    play.onclick = () => {
      if (!queue.length) return tune(dial[0].dataset.kind);
      if (!ready) return connect();
      playing ? player.pauseVideo() : fails >= 5 ? (fails = 0, step(1)) : player.playVideo();
    };
    $('#next').onclick = () => queue.length ? step(1) : tune(dial[0].dataset.kind);
    $('#prev').onclick = () => step(-1);
    dial.forEach(b => b.onclick = () => tune(b.dataset.kind));
    $$('.tracks button').forEach(b => b.onclick = () => {
      const r = tracks.find(r => r.id === b.dataset.id);
      tune(r.f, r); box.scrollIntoView({ block: 'center' });
    });
  }
})();
