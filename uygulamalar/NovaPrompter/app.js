let A = { metin: '', hiz: 130, boyut: 60, gen: 80, saydam: 100, ayna: false, ust_: false, gizle: true, say: true }, y = 0, calis = false, onceki = 0, kare, sakinZ, sayiyor = 0;
const kelime = () => (A.metin.match(/\S+/g) || []).length, sn = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const kayit = gecikme(() => cagir('yaz', 'prompter', A).catch(e => bildir(e.message, 1)), 400);
function goster() { const k = kelime(); $('#sure').textContent = k ? `${k.toLocaleString('tr-TR')} kelime, yaklaşık ${sn(k / A.hiz * 60)}` : ''; $('#hizY').textContent = `(dakikada ${A.hiz} kelime)`; $('#kHiz').textContent = A.hiz + ' kel/dk'; $('[data-i=basla]').disabled = !k; bicim(); }
function bicim() { const i = $('#ic'); i.style.fontSize = A.boyut + 'px'; i.style.width = A.gen + '%'; $('#akis').style.transform = A.ayna ? 'scaleX(-1)' : ''; }
const pencereAyar = () => cagir('ayar', { ust: A.ust_, saydam: A.saydam / 100, gizle: A.gizle });
for (const k of ['metin', 'hiz', 'boyut', 'gen', 'saydam', 'ayna', 'ust_', 'gizle', 'say']) $('#' + k).addEventListener('input', e => { A[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? Number(e.target.value) : e.target.value; goster(); kayit(); if (['saydam', 'ust_', 'gizle'].includes(k)) pencereAyar(); });
// Hız kelimeden hesaplanır: yazı boyutu değişse de okuma süresi aynı kalır
const boy = () => $('#ic').offsetHeight, pxsn = () => boy() / (kelime() / A.hiz * 60);
function yerlestir() { $('#ic').style.transform = `translateY(${$('#akis').clientHeight * .34 - y}px)`; $('#kalan').textContent = sn(Math.max(0, (boy() - y) / pxsn())) + ' kaldı'; }
function don(t) { if (calis) { y += pxsn() * Math.min(.1, (t - onceki) / 1000); if (y >= boy()) { y = boy(); durum(false); } yerlestir(); } onceki = t; kare = requestAnimationFrame(don); }
function durum(c) { calis = c; $('#dur').textContent = c ? 'Durdur' : 'Devam et'; kipirda(); }
function kipirda() { $('#oku').classList.remove('sakin'); clearTimeout(sakinZ); if (calis) sakinZ = setTimeout(() => $('#oku').classList.add('sakin'), 1800); }
async function basla() { y = 0; $('#ic').textContent = A.metin.trim(); $('#oku').hidden = false; bicim(); yerlestir(); const s = ++sayiyor; durum(false); if (A.say) { const b = $('#sayac'); b.hidden = false; for (const n of [3, 2, 1]) { b.textContent = n; await new Promise(r => setTimeout(r, 900)); if (s !== sayiyor) return; } b.hidden = true; } cancelAnimationFrame(kare); onceki = performance.now(); durum(true); kare = requestAnimationFrame(don); }
function cik() { sayiyor++; calis = false; cancelAnimationFrame(kare); $('#sayac').hidden = true; $('#oku').hidden = true; $('#metin').focus(); }
const hizla = f => { A.hiz = Math.max(60, Math.min(260, A.hiz + f)); $('#hiz').value = A.hiz; goster(); kayit(); yerlestir(); };
islemler({ basla, cik, dur: () => { if (y >= boy()) y = 0; if ($('#sayac').hidden) durum(!calis); }, bas: () => { y = 0; yerlestir(); }, yavas: () => hizla(-5), hizli: () => hizla(5), ac: async () => { const d = await cagir('metinOku', ['Metin', 'txt', 'md', 'srt']); if (d) { A.metin = d.metin.replace(/^\uFEFF/, ''); $('#metin').value = A.metin; goster(); kayit(); } } });
addEventListener('keydown', e => { if ($('#oku').hidden) return; const i = { ' ': 'dur', ArrowUp: 'hizli', ArrowDown: 'yavas', Escape: 'cik', Home: 'bas' }[e.key]; if (i) { e.preventDefault(); $(`#kumanda [data-i=${i}]`).click(); } if (e.key === 'ArrowLeft') { y = Math.max(0, y - A.boyut * 2.8); yerlestir(); } });
$('#oku').onpointermove = kipirda; $('#oku').addEventListener('wheel', e => { y = Math.max(0, Math.min(boy(), y + e.deltaY)); yerlestir(); }); addEventListener('resize', () => $('#oku').hidden || yerlestir());
(async () => { Object.assign(A, await cagir('oku', 'prompter').catch(e => (bildir(e.message, 1), null)) || {}); for (const k in A) { const g = $('#' + k); if (g) g.type === 'checkbox' ? g.checked = A[k] : g.value = A[k]; } goster(); pencereAyar(); })();
