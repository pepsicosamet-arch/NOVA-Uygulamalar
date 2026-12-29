module.exports = async ({ s, dogru, secYolu, bekle, resim, fs, os, path }) => {
  await s.waitForSelector('[data-i=olc]:not([disabled])', { timeout: 120000 }); await resim(1); dogru((await s.locator('.yer').count()) === 3, 'çöp alanları listelendi');
  const k = fs.mkdtempSync(path.join(os.homedir(), 'nova-dene-')); fs.mkdirSync(k + '/alt'); const v = Buffer.alloc(200000, 7); fs.writeFileSync(k + '/a.bin', v); fs.writeFileSync(k + '/alt/ağış kopya.bin', v); const w = Buffer.from(v); w[150000] = 1; fs.writeFileSync(k + '/farkli.bin', w);
  await s.click('[data-i="sayfa/ayni"]'); await secYolu(k); await s.click('[data-i="ayni/sec"]'); await s.waitForSelector('.grup'); await resim(2);
  dogru((await s.locator('.grup').count()) === 1 && (await s.locator('.dosya').count()) === 2, 'yalnızca gerçek kopyalar bulundu'); dogru((await s.locator('.dosya input:checked').count()) === 1, 'bir kopya korunuyor');
  await s.click('[data-i=kutuya]'); await s.click('dialog .ana'); await bekle(2500); const n = [fs.existsSync(k + '/a.bin'), fs.existsSync(k + '/alt/ağış kopya.bin')].filter(Boolean).length; dogru(n === 1 && fs.existsSync(k + '/farkli.bin'), `kopya kutuya gitti, kalan ${n}`);
};
