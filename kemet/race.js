/* السباق: بايكات بتعدّي من اليمين للشمال، ودخانها بيكتب الكلمة. عنصر واحد بيفضل شغال مهما الشاشة اترسمت. */
const makeRace = text => {
  const H = 430, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.className = 'race'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', text);
  const pics = ['r1', 'r2', 'r3'].map(n => { const i = new Image(); i.src = `img/${n}.webp`; return i; });
  /* الموجة: صورة، بداية، مدة، عرض البايك من عرض الشاشة، خط العجل، سمك الدخان */
  const RUN = [[1, 0, 2.3, .56, 346, .7], [0, .45, 2.0, .74, 404, 1.25], [2, 1.35, 2.0, .5, 340, .6], [1, 5.0, 2.1, .52, 344, .35], [0, 5.5, 1.9, .7, 402, .5]], LOOP = 9.5;
  let W = 390, D = 1, born = 0, last = 0, on = false, puffs = [], dots = [], word = null, back = null, cycle = -1, sound = null;
  const puff = (() => { const s = document.createElement('canvas'); s.width = s.height = 96; const g = s.getContext('2d'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 6 + (i % 7) * 3.4, x = 48 + Math.cos(a) * r, y = 48 + Math.sin(a) * r, q = g.createRadialGradient(x, y, 0, x, y, 22); q.addColorStop(0, 'rgba(236,230,218,.13)'); q.addColorStop(1, 'rgba(236,230,218,0)'); g.fillStyle = q; g.fillRect(0, 0, 96, 96); } return s; })();
  const mk = (w, h) => { const s = document.createElement('canvas'); s.width = w * D; s.height = h * D; const g = s.getContext('2d'); g.scale(D, D); return [s, g]; };
  const TOP = 92, TH = 130;
  const layout = () => {
    const w = Math.round(cv.parentNode?.clientWidth || 390); if (w === W && word) return; W = w; D = Math.min(2, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D;
    let g; [back, g] = mk(W, H);
    let q = g.createLinearGradient(0, 0, 0, 330); q.addColorStop(0, '#090d16'); q.addColorStop(.62, '#1a1c26'); q.addColorStop(1, '#4a3518'); g.fillStyle = q; g.fillRect(0, 0, W, 330);
    const sx = W * .5, sy = 268; q = g.createRadialGradient(sx, sy, 10, sx, sy, 190); q.addColorStop(0, 'rgba(255,196,92,.62)'); q.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = q; g.fillRect(0, 0, W, 330);
    q = g.createLinearGradient(0, sy - 52, 0, sy + 40); q.addColorStop(0, '#ffe2a0'); q.addColorStop(1, '#e08a26'); g.fillStyle = q; g.beginPath(); g.arc(sx, sy, 50, 0, 7); g.fill();
    for (const [x, b, h] of [[.2, 150, 92], [.52, 104, 62], [.84, 176, 108]]) { const X = W * x, y = 306; g.fillStyle = '#15120f'; g.beginPath(); g.moveTo(X, y - h); g.lineTo(X + b / 2, y); g.lineTo(X - b / 2, y); g.fill(); g.fillStyle = 'rgba(227,176,75,.2)'; g.beginPath(); g.moveTo(X, y - h); g.lineTo(X + (x < .5 ? b / 2 : -b / 2), y); g.lineTo(X + (x < .5 ? b * .12 : -b * .12), y); g.fill(); }
    g.fillStyle = '#100e0d'; g.fillRect(0, 303, W, 12); q = g.createLinearGradient(0, 312, 0, H); q.addColorStop(0, '#1d1d22'); q.addColorStop(.75, '#121319'); q.addColorStop(1, '#090d16'); g.fillStyle = q; g.fillRect(0, 312, W, H - 312); g.fillStyle = 'rgba(227,176,75,.55)'; g.fillRect(0, 313, W, 1.5);
    /* الكلمة: صورة ناعمة، ومنها نقط الدخان */
    let t; [word, t] = mk(W, TH); let f = 74; t.textAlign = 'center'; t.textBaseline = 'middle'; const font = () => { t.font = `900 ${f}px Alexandria, Tahoma, sans-serif`; }; font(); while (t.measureText(text).width > W * .9 && f > 20) { f -= 2; font(); }
    t.shadowColor = 'rgba(255,200,110,.55)'; t.shadowBlur = 16; q = t.createLinearGradient(0, TH / 2 - f / 2, 0, TH / 2 + f / 2); q.addColorStop(0, '#fffaf0'); q.addColorStop(1, '#f0cf8a'); t.fillStyle = q; t.fillText(text, W / 2, TH / 2);
    const px = word.getContext('2d').getImageData(0, 0, word.width, word.height).data, st = Math.max(3, Math.round(Math.sqrt(W * f / 900))); dots = [];
    for (let y = 0; y < TH; y += st) for (let x = 0; x < W; x += st) if (px[(Math.round(y * D) * word.width + Math.round(x * D)) * 4 + 3] > 190) dots.push({ x: x + Math.random() * 2 - 1, y: y + TOP + Math.random() * 2 - 1, r: Math.random(), s: st });
  };
  const bikeX = (r, t) => { const p = (t - r[1]) / r[2]; return p < 0 || p > 1 ? null : W * 1.08 - p * W * (1.16 + r[3]); };
  const frame = (t, dt, n) => {
    c.setTransform(D, 0, 0, D, 0, 0); c.drawImage(back, 0, 0, W, H);
    /* خطوط الطريق بتجري عكس البايكات */
    c.fillStyle = 'rgba(245,235,210,.34)'; const sh = (n * 620) % 90; for (let x = -90 + sh; x < W; x += 90) c.fillRect(x, 366, 46, 3); c.fillStyle = 'rgba(245,235,210,.07)'; for (let i = 0; i < 7; i++) { const x = ((n * (700 + i * 90) + i * 137) % (W + 160)) - 160; c.fillRect(x, 322 + i * 15, 120, 1.5); }
    const front = RUN[1], fx = W * 1.08 - (t - front[1]) / front[2] * W * (1.16 + front[3]) + W * front[3] * .8;
    /* الكلمة بتتكتب ورا البايك من اليمين للشمال */
    const fade = t > LOOP - 1.1 ? Math.max(0, (LOOP - t) / 1.1) : 1;
    if (t > front[1]) {
      c.globalCompositeOperation = 'source-over';
      for (const d of dots) { const age = t - (front[1] + (W * 1.08 + W * front[3] * .8 - d.x) / (W * (1.16 + front[3])) * front[2]) - d.r * .35; if (age < 0) continue; const k = Math.min(1, age / 1.15), e = 1 - (1 - k) ** 3, out = 1 - fade, x = d.x + (1 - e) * (30 + d.r * 40) + out * (d.r - .5) * 90 + Math.sin(n * 1.6 + d.r * 20) * 1.1, y = 392 + (d.y - 392) * e - out * 50 * d.r + Math.cos(n * 1.3 + d.r * 30) * 1.1, z = (d.s * 2.1 + 12) * (1 + (1 - e) * 2.2 + out * 2.4); c.globalAlpha = (.25 + .6 * e) * fade * (1 - .45 * Math.min(1, Math.max(0, age - 1.2))); c.drawImage(puff, x - z / 2, y - z / 2, z, z); }
      const w = Math.min(1.25, Math.max(0, (t - front[1] - 1.15) / 1.5)); if (w > 0) { const [m, g] = frame.m && frame.m[0].width === word.width ? frame.m : (frame.m = mk(W, TH)); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, TH); g.drawImage(word, 0, 0, W, TH); g.globalCompositeOperation = 'destination-in'; const x = W * (1 - w), q = g.createLinearGradient(x - W * .22, 0, x + W * .04, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, W, TH); c.globalAlpha = .93 * fade; c.drawImage(m, 0, TOP, W, TH); }
      c.globalAlpha = 1;
    }
    const drawPuffs = low => { for (const p of puffs) if (p.low === low) { const k = p.a / p.l; c.globalAlpha = p.o * (1 - k) * Math.min(1, k * 8); const z = p.z * (1 + k * 2.6); c.drawImage(puff, p.x - z / 2, p.y - z / 2, z, z); } c.globalAlpha = 1; };
    for (const p of puffs) { p.a += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 1.1 * dt; } puffs = puffs.filter(p => p.a < p.l);
    for (const r of [...RUN].sort((a, b) => a[4] - b[4])) {
      const x = bikeX(r, t), i = pics[r[0]], low = r[4] > 380; if (low) drawPuffs(false); if (x == null || !i.naturalWidth) continue;
      const w = W * r[3], h = w * i.naturalHeight / i.naturalWidth, y = r[4] - h + Math.sin(n * 41 + r[0]) * .9;
      for (let k = 0; k < (low ? 3 : 2); k++) if (Math.random() < dt * 60 * r[5]) puffs.push({ x: x + w * (.86 + Math.random() * .1), y: r[4] - 6 - Math.random() * 10, vx: 60 + Math.random() * 110, vy: -18 - Math.random() * 46, z: (24 + Math.random() * 34) * (low ? 1.2 : .8), a: 0, l: 1.3 + Math.random() * 1.5, o: .85, low });
      c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(x + w * .5, r[4] - 2, w * .5, 6, 0, 0, 7); c.fill();
      const q = c.createLinearGradient(x + w * .7, 0, x + w * 1.7, 0); q.addColorStop(0, 'rgba(255,90,40,.5)'); q.addColorStop(1, 'rgba(255,90,40,0)'); c.fillStyle = q; c.fillRect(x + w * .8, r[4] - h * .62, w * .9, 2.5);
      c.drawImage(i, x, y, w, h);
    }
    drawPuffs(true);
    let q = c.createLinearGradient(0, H - 40, 0, H); q.addColorStop(0, 'rgba(9,13,22,0)'); q.addColorStop(1, '#090d16'); c.fillStyle = q; c.fillRect(0, H - 40, W, 40);
  };
  const tick = now => {
    if (!cv.isConnected) { on = false; return; } requestAnimationFrame(tick);
    if (document.hidden || cv.getBoundingClientRect().bottom < 0) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; born += dt; const n = Math.floor(born / LOOP); if (n !== cycle) { cycle = n; if (sound) { const f = sound; sound = null; f(); } } frame(born % LOOP, dt, born);
  };
  /* صوت المواتير: متولّد جوه الموبايل، وبيعدّي من السماعة اليمين للشمال */
  addEventListener('resize', () => { if (cv.isConnected) { word = null; layout(); } });
  let ac = null, master = null;
  const unlock = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} return ac; };
  const engine = (A, dest, at, dur, base, vol) => {
    const T = A.currentTime + at, g = A.createGain(), pan = A.createStereoPanner ? A.createStereoPanner() : null, lp = A.createBiquadFilter(), ws = A.createWaveShaper(), cu = new Float32Array(257); for (let i = 0; i < 257; i++) cu[i] = Math.tanh((i / 128 - 1) * 2.6); ws.curve = cu;
    lp.type = 'lowpass'; lp.Q.value = 1.2; const N = 48, f = new Float32Array(N), v = new Float32Array(N), l = new Float32Array(N), s = new Float32Array(N);
    for (let i = 0; i < N; i++) { const p = i / (N - 1), gear = p < .34 ? p / .34 : p < .7 ? (p - .34) / .36 : (p - .7) / .3, near = Math.exp(-(((p - .5) / .2) ** 2)), dop = 1 + .13 * Math.tanh((.5 - p) * 9); f[i] = base * (.8 + .5 * gear) * dop; v[i] = vol * (.07 + .93 * near) * Math.min(1, p * 9, (1 - p) * 7); l[i] = 700 + 4200 * near; s[i] = .95 - 1.9 * p; }
    for (const [ty, m, a] of [['sawtooth', 1, .5], ['sawtooth', 1.007, .4], ['square', .5, .35], ['sawtooth', 2.01, .16]]) { const o = A.createOscillator(), k = A.createGain(); o.type = ty; k.gain.value = a; o.frequency.setValueCurveAtTime(f.map(x => x * m), T, dur); o.connect(k).connect(ws); o.start(T); o.stop(T + dur + .05); }
    lp.frequency.setValueCurveAtTime(l, T, dur); g.gain.setValueAtTime(0, T); g.gain.setValueCurveAtTime(v, T + .001, dur); ws.connect(lp).connect(g); if (pan) { pan.pan.setValueCurveAtTime(s, T, dur); g.connect(pan).connect(dest); } else g.connect(dest);
  };
  const wind = (A, dest, at, dur, freq, vol) => { const T = A.currentTime + at, b = A.createBuffer(1, A.sampleRate * dur, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(vol, T + dur * .4); g.gain.linearRampToValueAtTime(0, T + dur); s.connect(f).connect(g).connect(dest); s.start(T); };
  const score = (A, dest) => { engine(A, dest, 0, 2.5, 185, .2); engine(A, dest, .4, 2.2, 150, .34); engine(A, dest, 1.3, 2.2, 205, .19); wind(A, dest, .5, 2, 700, .13); wind(A, dest, 1.2, 2.6, 2600, .05); };
  const play = () => { if (!ac || ac.state !== 'running') return false; const m = master = ac.createGain(), k = ac.createDynamicsCompressor(); m.gain.value = .8; m.connect(k).connect(ac.destination); score(ac, m); return true; };
  return {
    show: el => { if (cv.parentNode !== el) el.prepend(cv); layout(); document.fonts?.load('900 60px Alexandria', text).then(() => { word = null; layout(); if (still) frame(4.2, 0, 4.2); }, () => {}); if (still) { frame(4.2, 0, 4.2); return; } if (!on) { on = true; last = performance.now(); requestAnimationFrame(tick); } },
    /* نبدأ السباق من الأول ومعاه الصوت */
    go: () => { born = 0; cycle = 0; puffs = []; const w = () => play(); if (!ac) return; ac.state === 'running' ? w() : ac.resume().then(() => { born = 0; puffs = []; w(); }, () => {}); },
    hush: () => { if (master) { try { master.gain.setTargetAtTime(0, ac.currentTime, .05); } catch (e) {} master = null; } }, seen: () => cv.isConnected && cv.getBoundingClientRect().bottom > 160,
    unlock, score, frame: t => { layout(); for (let x = Math.max(0, t - 2.5); x < t; x += 1 / 30) frame(x, 1 / 30, x); },
  };
};
