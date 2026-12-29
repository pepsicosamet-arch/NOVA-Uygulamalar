module.exports = async ({ s, dogru, kaydetYolu, bekle, resim, yeniden, fs, os, path }) => {
  await resim(1); await s.click('[data-i="sablon/2"]'); await s.click('[data-i=yazi]'); await s.fill('#sag textarea', 'ĞÜŞİÖÇ deneme'); await bekle(500);
  const k = await s.locator('#tuval').boundingBox(); await s.mouse.move(k.x + k.width / 2, k.y + k.height / 2); await s.mouse.down(); await s.mouse.move(k.x + k.width * .7, k.y + k.height * .85, { steps: 5 }); await s.mouse.up();
  dogru(await s.evaluate('P.k.at(-1).x>.65&&P.k.at(-1).y>.8'), 'yazı sürüklenerek taşındı'); await resim(2);
  const c = path.join(os.tmpdir(), 'kapak.jpg'); await kaydetYolu(c); await s.click('[data-i=kaydet]'); await bekle(1000); const b = fs.readFileSync(c); dogru(b[0] === 255 && b.length > 2e4 && b.length < 2e6, 'JPG kaydedildi: ' + b.length);
  await s.click('[data-i="boy/hikaye"]'); await bekle(300); await resim(3); await s.click('#geri'); dogru(await s.evaluate("P.boy==='youtube'"), 'geri al'); await bekle(800);
  const y = await yeniden(); dogru(await y.evaluate("P.k.some(k=>k.m==='ĞÜŞİÖÇ deneme')"), 'kapatıp açınca kaldığı yerde');
};
