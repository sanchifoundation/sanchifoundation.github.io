(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const menu = $('.menu');
  menu.onclick = () => menu.setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#nav.open')) { menu.click(); menu.focus(); } });

  // Phones and tablets open their own share sheet; computers get the menu in the header
  const share = $('#share'), copy = $('#copy');
  if (navigator.share && matchMedia('(pointer:coarse)').matches) $('.share').onclick = e => {
    e.preventDefault();
    navigator.share({ title: share.dataset.title, url: share.dataset.url }).catch(() => {});
  };
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(share.dataset.url); copy.textContent = 'Link copied'; }
    catch { prompt('Copy this link', share.dataset.url); }
    setTimeout(() => { copy.textContent = 'Copy link'; }, 3000);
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
      cap.textContent = p.dataset.cap; cap.href = p.dataset.href;
      load(n + 1);
    };
    const run = on => {
      clearInterval(timer); timer = on && setInterval(step, 7000);
      hold.classList.toggle('on', on); hold.setAttribute('aria-label', on ? 'Pause pictures' : 'Play pictures');
      if (on) load(n + 1);
    };
    hold.onclick = () => { const on = !timer; run(on); if (on) step(); };
    hold.hidden = false;
    addEventListener('load', () => run(!matchMedia('(prefers-reduced-motion:reduce)').matches));
  }

  // Videos load from YouTube only after a click
  $$('.yt').forEach(d => {
    const { id, list, title, img } = d.dataset, b = document.createElement('button');
    b.setAttribute('aria-label', 'Play ' + (title || 'video'));
    if (id) b.style.backgroundImage = `url(${img || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`})`;
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l14 8-14 8z"/></svg>';
    b.onclick = () => {
      const f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + (id ? id + '?autoplay=1' : 'videoseries?list=' + list);
      f.title = title || 'Video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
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
      $('#count').textContent = n === 1 ? '1 recording' : n + ' recordings';
      $('#none').hidden = n > 0;
      const p = new URLSearchParams(names.filter(k => v[k]).map(k => [k, v[k]])).toString();
      history.replaceState(null, '', p ? '?' + p : location.pathname);
      if (words.length && !loading) loading = fetch(lib.dataset.index).then(r => r.json()).then(j => { notes = j; run(); }).catch(() => { loading = null; });
    };
    form.oninput = run;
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
    const say = text => { $('#now .on').textContent = text; };
    const setPlaying = on => { playing = on; box.classList.toggle('playing', on); play.setAttribute('aria-label', on ? 'Pause' : 'Play'); };
    const show = () => {
      const t = queue[at], line = el('p', '', { className: 'now' });
      line.append(el('a', t.t, { href: t.u }));
      if (t.k) line.append(' ', el('span', t.k, { lang: 'kn' }));
      $('#now .now').replaceWith(line);
      say(box.getAttribute('aria-label') + (kind ? ', ' + kind : ''));
      $('#upnext').textContent = queue[at + 1] ? 'Next: ' + queue[at + 1].t : '';
      $('#prev').disabled = at === 0;
      dial.forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind));
      $$('.tracks button').forEach(b => b.dataset.id === t.id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    };
    const load = () => {
      show(); clearTimeout(waiting);
      if (!ready) return connect();
      player.loadVideoById(queue[at].id);
      // Phones may refuse to start sound until the video itself is tapped
      waiting = setTimeout(() => { if (!playing) say('Tap the picture to start'); }, 5000);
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
          onError: () => { if (++fails < 5) step(1); else { setPlaying(false); clearTimeout(waiting); say('YouTube is not playing right now. Please try again later.'); } } } });
      };
      say('Connecting');
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { delete window.onYouTubeIframeAPIReady; s.remove(); say('YouTube did not load. Check your connection and press play again.'); };
      document.head.append(s);
    };
    play.onclick = () => {
      if (!queue.length) return tune(dial[0].dataset.kind);
      if (!ready) return connect();
      playing ? player.pauseVideo() : fails >= 5 ? (fails = 0, step(1)) : player.playVideo();
    };
    $('#next').onclick = () => queue.length ? step(1) : tune(dial[0].dataset.kind);
    $('#prev').onclick = () => step(-1);
    dial.forEach(b => b.onclick = () => tune(b.dataset.kind));
    $$('.tracks button').forEach(b => b.onclick = () => {
      const t = tracks.find(t => t.id === b.dataset.id);
      tune(t.f, t); box.scrollIntoView({ block: 'center' });
    });
  }
})();
