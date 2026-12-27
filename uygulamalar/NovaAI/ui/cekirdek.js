'use strict';
// Hologram çekirdek: dönen halkalar, gerçek ses tayfı, parçacık küresi. TUFAN'da kara girdap.
const Cekirdek = (() => {
  const PI2 = Math.PI * 2, N = 820, G = 1100;
  const kure = Array.from({ length: N }, (_, i) => { const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * r, y, Math.sin(a) * r, Math.random() * 6]; });
  const girdap = Array.from({ length: G }, () => [Math.random(), Math.random() * PI2, .5 + Math.random(), Math.random()]);
  function kur(cv) {
    const x = cv.getContext('2d'), o = { seviye: 0, acik: 0, dusun: 0, renk: '#4fc8ff', girdap: false, sade: false, kim: '', sayac: null, tayf: null, dalga: null };
    const s = { L: 0, A: .3, D: 0, c: [79, 200, 255], t: 0, h: 0, son: 0, ac: 0, b: new Float32Array(64) }, az = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const kare = (z) => {
      requestAnimationFrame(kare);
      if (document.hidden || !cv.clientWidth || (o.acik < .5 && !o.dusun && s.ac >= 1 && z - s.son < 32)) return;
      const dt = Math.min(.05, (z - s.son) / 1000 || .016); s.son = z;
      const y = (a, b, v) => a + (b - a) * Math.min(1, dt * v);
      s.L = y(s.L, o.seviye, o.seviye > s.L ? 22 : 7); s.A = y(s.A, .4 + .6 * o.acik, 4); s.D = y(s.D, o.dusun, 4); s.ac = az ? 1 : Math.min(1, s.ac + dt / 1.9);
      if (!az) { s.t += dt; s.h += dt * (1 + s.D * 4 + s.L * 1.5); }
      const rr = [1, 3, 5].map((i) => parseInt(o.renk.slice(i, i + 2), 16)); s.c = s.c.map((v, i) => y(v, rr[i], 5));
      const k = Math.min(devicePixelRatio, 1.5), w = cv.clientWidth, h = cv.clientHeight, W = Math.round(w * k), H = Math.round(h * k);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); x.translate(w / 2, h / 2); x.globalCompositeOperation = 'lighter';
      const R = Math.min(w, h) * .485, C = s.c.map(Math.round).join(','), P = s.c.map((v) => Math.round(v + (255 - v) * .65)).join(','), t = s.t, hz = s.h, A = s.A, L = s.L;
      const giris = (i) => { const q = Math.max(0, Math.min(1, s.ac * 2.4 - i * .22)); return 1 - (1 - q) ** 3; };
      const yay = (r, a, b, kal, al, renk = C) => { x.strokeStyle = `rgba(${renk},${al * A})`; x.lineWidth = kal; x.beginPath(); x.arc(0, 0, R * r, a, b); x.stroke(); };
      const isik = (r, al, renk = C) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, R * r); g.addColorStop(0, `rgba(${renk},${al})`); g.addColorStop(.35, `rgba(${renk},${al * .35})`); g.addColorStop(1, `rgba(${renk},0)`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R * r, 0, PI2); x.fill(); };
      const cizgiler = (n, f) => { x.beginPath(); for (let i = 0; i < n; i++) { const [a, r1, r2] = f(i); x.moveTo(Math.cos(a) * R * r1, Math.sin(a) * R * r1); x.lineTo(Math.cos(a) * R * r2, Math.sin(a) * R * r2); } x.stroke(); };
      isik(1, .10 * A + .16 * L);

      for (let i = 0; i < 64; i++) { const v = o.tayf ? o.tayf[2 + i] / 255 : 0, u = .05 + .035 * Math.sin(t * 1.8 + i * .55) * Math.sin(t * .7 + i * .21); s.b[i] = y(s.b[i], Math.max(u, v ** 1.4 * Math.min(1, .3 + L * 2)), v > s.b[i] ? 26 : 9); }
      if (o.sade) { // Sade küre: dış yay saniyeyi, turuncu yay geri sayımı gösterir
        const g0 = giris(0), sn = (Date.now() / 1000 % 60) / 60, ust = -Math.PI / 2;
        x.strokeStyle = `rgba(${C},${.4 * A * g0})`; x.lineWidth = 1.3; cizgiler(120, (i) => [i / 120 * PI2 + hz * .02, i % 10 ? .905 : .885, .92]);
        x.shadowColor = `rgb(${C})`; x.shadowBlur = 14; yay(.985, ust, ust + PI2 * Math.max(.004, sn) * g0, 2.6, 1); x.shadowBlur = 0;
        if (o.sayac != null) { x.shadowColor = '#ff9446'; x.shadowBlur = 12; yay(.95, ust, ust + PI2 * o.sayac, 2.2, 1, '255,148,70'); x.shadowBlur = 0; }
        const pz = document.body.classList.contains('plazma'); if (!pz) isik(.62, .5 * A * g0 + .3 * L);
        for (let i = 0; i < 3; i++) {
          const q = giris(1 + i), tb = .56 + i * .115, gen = .02 + .012 * i + .10 * L, yn = i % 2 ? -1 : 1, kose = o.kim === 'demir' ? 5 + i * 2 : 0, n = kose || (o.kim === 'tufan' ? 110 : 200);
          x.strokeStyle = `rgba(${i ? C : P},${(.95 - i * .22) * A * q})`; x.lineWidth = 1.9 - i * .3; x.shadowColor = `rgb(${C})`; x.shadowBlur = 9; x.beginPath();
          for (let j = 0; j < n; j++) {
            const a = j / n * PI2 + (kose ? hz * .12 * yn : 0), mk = Math.abs(((j / n * 2 + .5) % 2) - 1) * 40, m0 = Math.floor(mk), mf = (1 - Math.cos((mk - m0) * Math.PI)) / 2, tb0 = s.b[m0] * (1 - mf) + s.b[m0 + 1] * mf, lob = o.kim === 'cagla' ? 6 : 3;
            let r = 1 + gen * (Math.sin(a * lob + hz * .55 * yn + i) + .7 * Math.sin(a * (lob + 2) - hz * .4 + i * 2) + .4 * Math.sin(a * 2 + hz * .8)) + tb0 * .16 * L;
            if (kose) r = 1 + .02 * Math.sin(t * 2 + i) + tb0 * .3 * L + .05 * L; else if (o.kim === 'tufan' && !az) { const e = Math.sin(j * 91.7 + Math.floor(t * 14) * 7.3 + i) * 43758.5; r += (e - Math.floor(e) - .5) * (.03 + .22 * L); }
            x.lineTo(Math.cos(a) * R * tb * r * q, Math.sin(a) * R * tb * r * q);
          }
          x.closePath(); x.stroke();
        }
        x.shadowBlur = 0; const cek = (.075 + .035 * L + .006 * Math.sin(t * 1.7)) * R * g0;
        if (pz) return; if (o.kim === 'tufan') { x.globalCompositeOperation = 'source-over'; x.fillStyle = '#030108'; x.beginPath(); x.arc(0, 0, cek * 2.1, 0, PI2); x.fill(); x.globalCompositeOperation = 'lighter'; x.shadowColor = `rgb(${C})`; x.shadowBlur = 22; yay(cek * 2.1 / R, 0, PI2, 3, 1.2, P); x.shadowBlur = 0; }
        else { x.fillStyle = '#fff'; x.shadowColor = `rgb(${C})`; x.shadowBlur = 34; x.globalAlpha = .55 + .45 * A; x.beginPath(); x.arc(0, 0, cek, 0, PI2); x.fill(); x.globalAlpha = 1; x.shadowBlur = 0; }
        return;
      }

      // Dış pusula
      let g = giris(0); yay(.985, -Math.PI / 2, -Math.PI / 2 + PI2 * g, 1, .4);
      x.strokeStyle = `rgba(${C},${.55 * A * g})`; x.lineWidth = 1.2; cizgiler(180, (i) => [i / 180 * PI2 + hz * .03, i % 15 ? i % 5 ? .962 : .95 : .93, .978]);
      // Kalın parçalı halka
      g = giris(1); for (const [a, b] of [[0, 1.25], [1.42, 1.75], [2.1, 3.7], [4.05, 4.3], [4.45, 5.9]]) { yay(.895, a + hz * .16, a + (b - a) * g + hz * .16, R * .022, .32); yay(.878, a + hz * .16, a + (b - a) * g + hz * .16, 1.4, .95, P); }
      // Ters dönen ince halkalar
      g = giris(2); yay(.835, 0, PI2 * g, 1, .3); yay(.835, -hz * .33, -hz * .33 + .9 * g, 3, 1); yay(.835, -hz * .33 + Math.PI, -hz * .33 + Math.PI + .5 * g, 3, .8);
      for (let i = 0; i < 3; i++) { const a = -hz * .33 + 1.2 + i * 2.1; x.fillStyle = `rgba(${P},${A * g})`; x.beginPath(); x.arc(Math.cos(a) * R * .835, Math.sin(a) * R * .835, 3.2, 0, PI2); x.fill(); }

      // Gerçek ses tayfı
      g = giris(3); x.lineWidth = Math.max(1.6, R * .0105); x.lineCap = 'round'; x.strokeStyle = `rgba(${C},${.85 * A * g})`;
      cizgiler(128, (i) => { const b = s.b[i < 64 ? i : 127 - i]; return [Math.PI / 2 + (i + .5) / 128 * PI2, .665, .67 + b * .15 * g]; }); x.lineCap = 'butt';
      yay(.645, 0, PI2 * g, 1.2, .55);

      // Çekirdek yuvası
      g = giris(4); for (let i = 0; i < 6; i++) { const a = hz * -.1 + i * PI2 / 6; yay(.6, a + .07, a + .07 + (PI2 / 6 - .14) * g, R * .035, .16); yay(.578, a + .07, a + .07 + (PI2 / 6 - .14) * g, 1.2, .7); }
      const cr = .43 * (1 + .09 * L) * g;
      if (!o.girdap) {
        isik(.55, .42 * A * g + .35 * L); const ca = Math.cos(hz * .28), sa = Math.sin(hz * .28), ce = Math.cos(.38), se = Math.sin(.38);
        for (let i = 0; i < 7; i++) { const e = Math.abs(Math.cos(hz * .28 + i * Math.PI / 7)); x.strokeStyle = `rgba(${C},${.17 * A * g})`; x.lineWidth = 1; x.beginPath(); x.ellipse(0, 0, Math.max(.5, R * cr * e), R * cr, .3, 0, PI2); x.stroke(); }
        for (const [px, py, pz, f] of kure) {
          const q = 1 + .05 * Math.sin(t * 1.6 + f) + L * .28 * Math.sin(px * 7 + t * 9) * Math.sin(py * 8 - t * 6), X = px * ca + pz * sa, Z = pz * ca - px * sa, Y = py * ce - Z * se, D = (Z * ce + py * se + 1) / 2, b = .7 + D * 1.9;
          x.fillStyle = `rgba(${D > .62 ? P : C},${(.14 + .86 * D * D) * A * g})`; x.fillRect(X * q * cr * R - b / 2, Y * q * cr * R - b / 2, b, b);
        }
        isik(.2 + .12 * L, .75 * A * g, P);
      } else { // TUFAN: ışığı yutan girdap
        x.save(); x.rotate(-.35); x.scale(1, .56); isik(.75, .5 * A * g + .3 * L);
        for (const p of girdap) {
          if (!az) { p[0] -= dt * (.05 + .16 * s.D + .12 * L) * p[2]; p[1] += dt * (.35 + .5 * L + s.D) / (.12 + p[0] * .8); } if (p[0] <= 0) { p[0] = 1; p[1] = Math.random() * PI2; }
          const r = (.17 + p[0] ** 1.3 * .42) * R * g, a = p[1], u = .05 + .16 * (1 - p[0]); x.strokeStyle = `rgba(${p[0] < .3 ? P : C},${(1 - p[0] * .8) * .75 * A})`; x.lineWidth = .8 + p[3] * 1.8; x.beginPath(); x.arc(0, 0, r, a - u, a); x.stroke();
        }
        x.restore(); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#030108'; x.beginPath(); x.arc(0, 0, R * (.175 + .02 * L) * g, 0, PI2); x.fill(); x.globalCompositeOperation = 'lighter';
        yay((.18 + .02 * L) * g, 0, PI2, 2.6, 1, P); yay((.195 + .025 * L) * g, 0, PI2, 6, .4);
        if (!az && (L > .16 || s.D > .5 || Math.random() < .03)) for (let i = 0; i < 2 + L * 5; i++) { // şimşek
          let a = Math.random() * PI2, r = .2; x.strokeStyle = `rgba(${P},${.35 + .6 * Math.random()})`; x.lineWidth = 1 + Math.random() * 1.5; x.beginPath(); x.moveTo(Math.cos(a) * r * R, Math.sin(a) * r * R);
          while (r < .57) { r += .05; a += (Math.random() - .5) * .3; x.lineTo(Math.cos(a) * r * R, Math.sin(a) * r * R); } x.stroke();
        }
      }
      // Yan kanatlar: canlı ses dalgası
      const ic = R * 1.05, dis = w / 2 - 6;
      if (dis - ic > 40) for (const yn of [-1, 1]) {
        const u = (dis - ic) * giris(3); x.strokeStyle = `rgba(${C},${.35 * A})`; x.lineWidth = 1; x.beginPath(); x.moveTo(yn * ic, 0); x.lineTo(yn * (ic + 12), 0);
        for (const q of [-1, 1]) { x.moveTo(yn * (ic + 12), 0); x.lineTo(yn * (ic + 26), q * 34); x.lineTo(yn * (ic + u), q * 34); } for (let i = 0; i < u / 9 - 4; i++) { x.moveTo(yn * (ic + 34 + i * 9), 34); x.lineTo(yn * (ic + 34 + i * 9), i % 5 ? 38 : 43); } x.stroke();
        x.strokeStyle = `rgba(${P},${.9 * A})`; x.lineWidth = 1.5; x.beginPath(); for (let i = 0; i <= u - 20; i += 2) { const v = o.dalga && L > .02 ? (o.dalga[Math.floor(i * 1.5) % 512] - 128) / 128 * 90 : Math.sin(i * .07 - t * 3 * yn) * 2.5; x.lineTo(yn * (ic + 16 + i), Math.max(-28, Math.min(28, v)) * Math.min(1, i / 24)); } x.stroke();
      }
    };
    requestAnimationFrame(kare); return o;
  }
  return { kur };
})();
