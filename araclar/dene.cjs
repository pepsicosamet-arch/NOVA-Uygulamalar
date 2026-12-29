// Programı gerçekten açıp dener. Kullanım: node dene.cjs <program-exe veya electron> <klasör veya -> <deneme.cjs> [ekran klasörü]
const { _electron } = require('playwright-core'), fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const [exe0, kls, betik, ekran = '.'] = process.argv.slice(2), exe = path.resolve(exe0), veri = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-dene-')), hata = [];
  const ac = () => _electron.launch({ executablePath: exe, args: [...(process.platform === 'linux' ? ['--no-sandbox'] : []), '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--user-data-dir=' + veri, ...(kls === '-' ? [] : [kls])], timeout: 60000 });
  let a = await ac(), s = await a.firstWindow(); const bagla = p => { p.on('pageerror', e => hata.push(String(e))); p.on('console', m => m.type() === 'error' && hata.push(m.text())); }; bagla(s);
  await s.waitForTimeout(1200); let kod = 0; const ad = path.basename(betik, '.cjs');
  const dogru = (k, m) => { console.log((k ? '  tamam  ' : '  HATA   ') + m); if (!k) kod = 1; };
  const kaydetYolu = y => a.evaluate(({ dialog, shell }, y) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: y }); shell.showItemInFolder = () => {}; }, y);
  const secYolu = (...y) => a.evaluate(({ dialog }, y) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: y }); }, y);
  const yeniden = async () => { await a.close(); a = await ac(); s = await a.firstWindow(); bagla(s); await s.waitForTimeout(1200); return s; };
  try { await require(path.resolve(betik))({ s, sayfa: () => s, a: () => a, veri, dogru, kaydetYolu, secYolu, yeniden, bekle: ms => s.waitForTimeout(ms), resim: async n => s.screenshot({ path: path.join(ekran, `${ad}-${n}.png`) }), fs, path, os }); }
  catch (e) { console.log('  HATA   ' + e.stack); kod = 1; await s.screenshot({ path: path.join(ekran, ad + '-hata.png') }).catch(() => {}); }
  const yok = require(path.resolve(betik)).yoksay; if (yok) hata.splice(0, hata.length, ...hata.filter(h => !yok.test(h)));
  if (hata.length) { console.log('  HATA   konsol: ' + hata.join('\n')); kod = 1; }
  await Promise.race([a.close(), new Promise(r => setTimeout(r, 8000))]).catch(() => {}); console.log(ad, kod ? 'BAŞARISIZ' : 'GEÇTİ'); process.exit(kod);
})();
