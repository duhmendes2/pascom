// painel-app.js — words fill the Cristo Ressuscitado pixel map
// Hybrid: varying opacity + colors trace the halo and body of the figure
(function(){
  const stage   = document.getElementById('stage');
  const canvas  = document.getElementById('canvas');
  const ctx     = canvas.getContext('2d');
  const halo    = document.getElementById('halo');
  const numEl   = document.getElementById('num');
  const counterEl  = document.getElementById('counter');
  const statusPill = document.getElementById('statusPill');
  const panel   = document.getElementById('tweaksPanel');

  const W = 1920, H = 1080;

  // --- Fit stage to viewport (letterbox) ---
  function fitStage(){
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = `scale(${s})`;
  }
  window.addEventListener('resize', fitStage);
  fitStage();

  // --- Canvas: twinkling starfield ---
  const stars = Array.from({ length: 220 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 0.3 + Math.random() * 1.4,
    a: Math.random() * 0.6,
    da: (Math.random() * 0.003 + 0.001) * (Math.random() < 0.5 ? 1 : -1)
  }));

  (function drawStars(){
    ctx.clearRect(0, 0, W, H);
    stars.forEach(s => {
      s.a += s.da;
      if (s.a > 0.7 || s.a < 0.04) s.da *= -1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 248, 220, ${s.a})`;
      ctx.fill();
    });
    requestAnimationFrame(drawStars);
  })();

  // --- Tweaks ---
  const defaultTweaks = {
    transition: 'fly', shape: 'ressuscitado',
    speed: 1, size: 1, density: 1, refresh: 3,
    bg: 'noite', counter: true, sound: true
  };
  let tweaks = Object.assign({}, defaultTweaks, PascomStore.tweaks());
  function saveTweaks(){ PascomStore.saveTweaks(tweaks); }

  const bgThemes = {
    noite:      'radial-gradient(ellipse at 50% 40%, #0f1638 0%, #080c20 55%, #05070f 100%)',
    alvorada:   'radial-gradient(ellipse at 50% 90%, #4a2a55 0%, #1a1a3d 45%, #080c20 100%)',
    crepusculo: 'radial-gradient(ellipse at 50% 80%, #5c2a2a 0%, #1f1535 50%, #070815 100%)'
  };
  const stageWrap = stage.parentElement;
  function applyBg(){
    const bg = bgThemes[tweaks.bg] || bgThemes.noite;
    stageWrap.style.background = bg;
    stage.style.background = 'transparent';
  }
  function applyCounter(){ counterEl.style.display = tweaks.counter ? 'block' : 'none'; }
  applyBg(); applyCounter();

  // --- Tweaks UI wiring ---
  document.getElementById('btnTweaks').onclick = () => panel.classList.toggle('show');
  document.getElementById('btnClose').onclick  = () => panel.classList.remove('show');
  document.getElementById('btnFull').onclick   = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  };

  // --- QR Modal ---
  const qrModal = document.getElementById('qrModal');
  const qrBox = document.getElementById('qrBox');
  if (qrBox && qrModal) {
    qrBox.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      qrModal.classList.add('open');
      console.log('[QR] modal opened');
    });
    qrModal.addEventListener('click', () => {
      qrModal.classList.remove('open');
    });
  } else {
    console.warn('[QR] qrBox ou qrModal não encontrados', {qrBox, qrModal});
  }

  function setOptGroup(group, val){
    panel.querySelectorAll(`[data-group="${group}"] button`).forEach(b =>
      b.classList.toggle('on', b.dataset.val === val));
  }
  ['transition', 'shape', 'bg'].forEach(group => {
    setOptGroup(group, tweaks[group]);
    panel.querySelectorAll(`[data-group="${group}"] button`).forEach(b => {
      b.onclick = () => {
        tweaks[group] = b.dataset.val;
        setOptGroup(group, b.dataset.val);
        saveTweaks();
        if (group === 'bg') applyBg();
      };
    });
  });

  function bindSlider(id, key, fmt){
    const inp = document.getElementById(id);
    const vEl = document.getElementById('v' + key[0].toUpperCase() + key.slice(1));
    inp.value = tweaks[key];
    const upd = () => { if (vEl) vEl.textContent = fmt(tweaks[key]); };
    upd();
    inp.oninput = () => { tweaks[key] = parseFloat(inp.value); upd(); saveTweaks(); };
  }
  bindSlider('iSpeed',   'speed',   v => v.toFixed(1) + '×');
  bindSlider('iSize',    'size',    v => v.toFixed(1) + '×');
  bindSlider('iDensity', 'density', v => v.toFixed(1) + '×');
  bindSlider('iRefresh', 'refresh', v => v + 's');

  const iCounter = document.getElementById('iCounter');
  iCounter.checked = tweaks.counter;
  iCounter.onchange = () => { tweaks.counter = iCounter.checked; applyCounter(); saveTweaks(); };
  const iSound = document.getElementById('iSound');
  iSound.checked = tweaks.sound;
  iSound.onchange = () => { tweaks.sound = iSound.checked; saveTweaks(); };

  // --- Imagem do Cristo (dimensões de exibição na stage) ---
  const CRISTO_TARGET_H = H * 0.82;            // altura exibida
  const CRISTO_TARGET_W = CRISTO_TARGET_H;     // imagem é quadrada (2500x2500)
  const CRISTO_OFF_X = (W - CRISTO_TARGET_W) / 2;
  const CRISTO_OFF_Y = (H - CRISTO_TARGET_H) / 2;

  // --- Parse Cristo pixel map ---
  function parsePixels(){
    const meta = window.CRISTO_PIXELS;
    if (!meta) return [];
    const scale = CRISTO_TARGET_H / meta.h;

    return meta.data.split(';').map(str => {
      const [x, y, hex] = str.split(',');
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      return {
        x: CRISTO_OFF_X + parseInt(x) * scale,
        y: CRISTO_OFF_Y + parseInt(y) * scale,
        r, g, b, lum
      };
    });
  }

  const allPixels = parsePixels();

  // Fallback targets when no pixel data is available
  function randomTarget(){
    const cx = W / 2, cy = H / 2 - 20;
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.random() * Math.min(W, H) * 0.38;
    return { x: cx + Math.cos(ang) * dist, y: cy + Math.sin(ang) * dist, r: 200, g: 170, b: 50, lum: 0.65 };
  }

  let shuffled = [];
  let shuffleIdx = 0;

  function nextTarget(){
    if (allPixels.length === 0) return randomTarget();
    if (shuffleIdx >= shuffled.length){
      shuffled = allPixels.slice();
      for (let i = shuffled.length - 1; i > 0; i--){
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      shuffleIdx = 0;
    }
    return shuffled[shuffleIdx++];
  }

  // --- Color from pixel luminance zone ---
  function mixColor(r, g, b, lum, rnd){
    let boost;
    if (lum > 0.72) {
      // halo: warm golden — let it glow
      boost = 0.88 + rnd * 0.45;
    } else if (lum > 0.38) {
      // mid tones: face, robe
      boost = 0.72 + rnd * 0.40;
    } else {
      // dark contour: slightly desaturate so it reads against the dark bg
      const avg = (r + g + b) / 3;
      r = r * 0.55 + avg * 0.45;
      g = g * 0.55 + avg * 0.45;
      b = b * 0.55 + avg * 0.45;
      boost = 0.80 + rnd * 0.35;
    }
    return `rgb(${Math.min(255, r * boost) | 0},${Math.min(255, g * boost) | 0},${Math.min(255, b * boost) | 0})`;
  }

  // --- DOM word creation ---
  // Palavras não recebem cor — usam background-clip:text para revelar a imagem do Cristo
  function createWordEl(text, fontSize, opacity){
    const el = document.createElement('div');
    el.className = 'word';
    el.style.cssText =
      `font-size:${fontSize}px;` +
      `font-weight:${Math.random() < 0.5 ? 600 : 800};` +
      `opacity:0;` +
      `letter-spacing:-0.02em;` +
      `background-size:${CRISTO_TARGET_W}px ${CRISTO_TARGET_H}px;`;
    el.textContent = text;
    stage.appendChild(el);
    return el;
  }

  function placeWord(w, animated, targetOpacity){
    const { el, target } = w;
    // Measure at origin to get natural width/height, then centre on target
    el.style.left = '0px';
    el.style.top  = '0px';
    void el.offsetWidth; // force layout
    const left = target.x - el.offsetWidth  / 2;
    const top  = target.y - el.offsetHeight / 2;
    el.style.left = left + 'px';
    el.style.top  = top  + 'px';

    // Alinha o background-image da palavra com a imagem global do Cristo
    // para que cada palavra mostre o pedaço correspondente à sua posição.
    const bgX = -(left - CRISTO_OFF_X);
    const bgY = -(top  - CRISTO_OFF_Y);
    el.style.backgroundPosition = `${bgX}px ${bgY}px`;

    if (!animated){
      el.style.opacity = targetOpacity;
      return;
    }
    animateIn(el, left, top, targetOpacity);
  }

  function animateIn(el, left, top, finalOpacity){
    const dur = 2800 / tweaks.speed;
    const driftX = (Math.random() - 0.5) * 32;  // ±16px
    const driftY = (Math.random() - 0.5) * 24;  // ±12px

    // Brief arrival glow
    el.classList.add('arrival');
    setTimeout(() => el.classList.remove('arrival'), Math.min(dur * 0.8, 2200));

    if (tweaks.transition === 'fade'){
      el.animate([
        { opacity: 0, transform: `translate(${driftX}px, ${driftY}px) scale(0.82)`, filter: 'blur(5px)' },
        { opacity: finalOpacity, transform: `translate(${driftX * 0.3}px, ${driftY * 0.3}px) scale(1)`, filter: 'blur(0)' }
      ], { duration: dur * 0.55, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' });
      return;
    }

    if (tweaks.transition === 'particles'){
      spawnParticles(left + el.offsetWidth / 2, top + el.offsetHeight / 2, 13);
      setTimeout(() => {
        el.animate([
          { opacity: 0, transform: `scale(0.35) translate(${driftX}px, ${driftY}px)`, filter: 'blur(7px)' },
          { opacity: finalOpacity, transform: `scale(1.18) translate(${driftX * 0.4}px, ${driftY * 0.4}px)`, filter: 'blur(0)', offset: 0.68 },
          { opacity: finalOpacity, transform: `scale(1) translate(${driftX * 0.15}px, ${driftY * 0.15}px)`, filter: 'blur(0)' }
        ], { duration: dur * 0.65, easing: 'cubic-bezier(0.34, 1.6, 0.64, 1)', fill: 'forwards' });
      }, dur * 0.22);
      return;
    }

    // fly (default): word enters from a random screen edge
    const edge = Math.floor(Math.random() * 4);
    let sx, sy;
    if      (edge === 0) { sx = -240; sy = Math.random() * H; }
    else if (edge === 1) { sx = W + 240; sy = Math.random() * H; }
    else if (edge === 2) { sx = Math.random() * W; sy = -130; }
    else                 { sx = Math.random() * W; sy = H + 130; }
    const dx = sx - left, dy = sy - top;
    const rot = (Math.random() - 0.5) * 28;
    el.animate([
      { transform: `translate(${dx}px,${dy}px) scale(0.45) rotate(${rot}deg)`, opacity: 0,            filter: 'blur(9px)' },
      { transform: `translate(${dx*0.28}px,${dy*0.28}px) scale(0.97)`,         opacity: finalOpacity, filter: 'blur(1px)', offset: 0.54 },
      { transform: `translate(${driftX * 0.2}px,${driftY * 0.2}px) scale(1)`,   opacity: finalOpacity, filter: 'blur(0)' }
    ], { duration: dur, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
  }

  function spawnParticles(cx, cy, n){
    const palette = ['#fcdd09', '#00a651', '#0072bc', '#e63946', '#f2c94c', '#fffaee'];
    for (let i = 0; i < n; i++){
      const p = document.createElement('div');
      const sz = 3 + Math.random() * 5;
      p.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:${sz}px;height:${sz}px;border-radius:50%;background:${palette[i % palette.length]};filter:blur(1px);pointer-events:none;z-index:5;transform:translate(-50%,-50%)`;
      stage.appendChild(p);
      const ang = Math.random() * Math.PI * 2, dist = 55 + Math.random() * 110;
      p.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(ang)*dist}px),calc(-50% + ${Math.sin(ang)*dist}px)) scale(0.4)`, opacity: 0 }
      ], { duration: 850 + Math.random() * 450, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'forwards' }).onfinish = () => p.remove();
    }
  }

  // --- Word tracking ---
  const existingWords = []; // { rootId, el, target }
  const seenIds = new Set(); // root response IDs that have words created

  // --- Main sync: called whenever storage changes ---
  let firstSync = true;

  function sync(){
    const approved = PascomStore.approved().slice().reverse(); // oldest first
    const liveIds  = new Set(approved.map(r => r.id));

    // Remove words for responses that are no longer approved
    for (let i = existingWords.length - 1; i >= 0; i--){
      const w = existingWords[i];
      if (!liveIds.has(w.rootId)){
        const op = parseFloat(w.el.style.opacity) || 0;
        w.el.animate([{ opacity: op }, { opacity: 0 }],
          { duration: 600, fill: 'forwards' }).onfinish = () => { try { w.el.remove(); } catch(e){} };
        existingWords.splice(i, 1);
        seenIds.delete(w.rootId);
      }
    }

    // Add words for newly approved responses
    const newOnes = approved.filter(r => !seenIds.has(r.id));

    // Mark all new IDs synchronously to prevent double-creation on rapid syncs
    newOnes.forEach(r => seenIds.add(r.id));

    // Copies per response scales with density tweak (3–6 base × density)
    const baseCopies = Math.round((3 + Math.floor(Math.random() * 4)) * tweaks.density);
    const copies = Math.max(1, baseCopies);

    newOnes.forEach((r, idx) => {
      for (let k = 0; k < copies; k++){
        const target     = nextTarget();
        const fontSize   = ((10 + Math.random() * 10) * tweaks.size).toFixed(1);
        const opacity    = (0.45 + Math.random() * 0.55).toFixed(2);
        const el         = createWordEl(r.text, fontSize, opacity);
        const w          = { rootId: r.id, el, target };
        existingWords.push(w);

        // Stagger: gradual aparição das palavras
        const delay = firstSync ? 0 : (idx * 250 + k * 120);
        setTimeout(() => placeWord(w, !firstSync, opacity), delay);
      }

      // Sound: one chime per response, capped at 6 simultaneous
      if (!firstSync && tweaks.sound && idx < 6){
        setTimeout(() => { try { PascomSound.arrive(); } catch(e){} }, 120 + idx * 250);
      }
    });

    // Counter + halo
    const count = approved.length;
    if (numEl) numEl.textContent = count;
    if (halo){
      if (count > 0)  halo.classList.add('on');
      if (count >= 8) halo.classList.add('full');
    }
    if (statusPill){
      statusPill.textContent = count === 0 ? 'AGUARDANDO RESPOSTAS' : 'CRISTO SE REVELA';
    }

    firstSync = false;
  }

  // Wait for PascomStore to finish its async init
  (function waitReady(){
    if (PascomStore.ready) sync();
    else setTimeout(waitReady, 100);
  })();

  PascomStore.subscribe(sync);

  // Safety polling (interval reset whenever tweaks.refresh changes via slider)
  let pollTimer = setInterval(sync, Math.max(1000, tweaks.refresh * 1000));
  document.getElementById('iRefresh').addEventListener('input', () => {
    clearInterval(pollTimer);
    pollTimer = setInterval(sync, Math.max(1000, tweaks.refresh * 1000));
  });

  // Unlock AudioContext on first interaction
  document.addEventListener('click', () => { try { PascomSound.unlock(); } catch(e){} }, { once: true });

  // Keyboard shortcuts
  window.addEventListener('keydown', e => {
    if (e.key === 't' || e.key === 'T') panel.classList.toggle('show');
    if (e.key === 'f' || e.key === 'F'){
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    }
    if (e.key === 'Escape') panel.classList.remove('show');
  });
})();
