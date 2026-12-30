(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const menu = $('.menu');
  menu.onclick = () => menu.setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#nav.open')) { menu.click(); menu.focus(); } });

  // Videos load from YouTube only after a click
  $$('.yt').forEach(d => {
    const { id, list, title } = d.dataset, b = document.createElement('button');
    b.setAttribute('aria-label', 'Play ' + (title || 'video'));
    if (id) b.style.backgroundImage = `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)`;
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

  const dock = $('#dock');
  if (dock) {
    let queue = [], at = 0, player, ready;
    const show = () => {
      $$('.tracks [aria-current]').forEach(b => b.removeAttribute('aria-current'));
      queue[at].setAttribute('aria-current', 'true');
      $('#now').textContent = $('b', queue[at]).textContent;
      $('#prev').disabled = at === 0; $('#next').disabled = at === queue.length - 1;
    };
    const load = () => { show(); if (ready) player.loadVideoById(queue[at].dataset.id); };
    const step = d => { if (queue[at + d]) { at += d; load(); } };
    const start = (list, i) => {
      queue = list; at = i; dock.hidden = false; document.body.classList.add('docked'); load();
      if (player || window.onYouTubeIframeAPIReady) return;
      window.onYouTubeIframeAPIReady = () => {
        player = new YT.Player('player', { width: 320, height: 200, host: 'https://www.youtube-nocookie.com', playerVars: { autoplay: 1, playsinline: 1 }, events: {
          onReady: () => { ready = true; if (!dock.hidden) load(); },
          onStateChange: e => { if (e.data === 0) step(1); },
          onError: () => step(1) } });
      };
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api';
      s.onerror = () => { $('#now').textContent = 'YouTube did not load. Check your connection and reload the page.'; };
      document.head.append(s);
    };
    $$('.tracks').forEach(t => {
      const list = $$('li button', t);
      list.forEach((b, i) => b.onclick = () => start(list, i));
      $('.playall', t).onclick = () => start(list, 0);
    });
    $('#next').onclick = () => step(1); $('#prev').onclick = () => step(-1);
    $('#stop').onclick = () => { if (ready) player.stopVideo(); dock.hidden = true; document.body.classList.remove('docked'); };
  }
})();
