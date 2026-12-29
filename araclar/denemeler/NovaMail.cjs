// Sunucu gerektirmeyen kısım: anlatımlar, hata mesajları ve Windows'un şifre koruması
module.exports = async ({ s, a, dogru, resim }) => {
  await s.fill('#hE', 'ali@gmail.com'); dogru((await s.innerText('#hYol')).includes('uygulama şifresi'), 'Gmail anlatımı'); await resim(1); await s.fill('#hE', 'biri@hotmail.com'); dogru((await s.innerText('#hYol')).includes('eklenemiyor'), 'Hotmail uyarısı');
  await s.fill('#hE', 'ali@ornek.test'); await s.fill('#hS', 'deneme'); await s.click('#kur summary'); await s.fill('#hI', '127.0.0.1'); await s.fill('#hIP', '1'); await s.fill('#hM', '127.0.0.1'); await s.click('#kur .ana'); await s.waitForFunction(() => document.querySelector('#hH')?.textContent, null, { timeout: 40000 }); dogru((await s.innerText('#hH')).includes('ulaşılamıyor'), await s.innerText('#hH'));
  if (process.platform === 'win32') dogru(await a().evaluate(({ safeStorage }) => { const b = safeStorage.encryptString('gizli-ş'); return !b.toString('latin1').includes('gizli') && safeStorage.decryptString(b) === 'gizli-ş'; }), 'Windows şifre koruması çalışıyor');
};
