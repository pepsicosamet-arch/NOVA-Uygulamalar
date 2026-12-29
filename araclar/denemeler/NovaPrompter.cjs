module.exports = async ({ s, dogru, bekle, resim, yeniden }) => {
  await s.fill('#metin', 'Merhaba, NOVA kanalına hoş geldin. Bugün sana yeni programı göstereceğim. '.repeat(12)); await bekle(200); await resim(1); dogru((await s.innerText('#sure')).includes('kelime'), await s.innerText('#sure'));
  await s.click('[data-i=basla]'); await bekle(3400); const a = await s.evaluate('y'); await bekle(1000); const b = await s.evaluate('y'), h = await s.evaluate('pxsn()'); await resim(2); dogru(b > a && Math.abs((b - a) / h - 1) < .35, `metin akıyor: ${Math.round(b - a)} px/sn, beklenen ${Math.round(h)}`);
  await s.keyboard.press(' '); const c = await s.evaluate('y'); await bekle(400); dogru(c === await s.evaluate('y'), 'Boşluk durdurdu'); await s.keyboard.press('Escape'); dogru(await s.isHidden('#oku'), 'Esc çıktı'); await bekle(500);
  dogru((await (await yeniden()).inputValue('#metin')).startsWith('Merhaba'), 'metin saklandı');
};
