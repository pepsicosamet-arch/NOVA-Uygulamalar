'use strict';
// Kullanıcının kendi komutları: söylenen sözü bulur, yazılan cevabı aynen verir.
const S = (description) => ({ type: 'STRING', description });
const TANIMLAR = [{ name: 'komut_ogret', description: 'Kullanıcı "bundan sonra şunu deyince şunu de" gibi yeni bir hazır cevap öğretirse kaydeder. Aynı söz varsa cevabını değiştirir.', parameters: { type: 'OBJECT', properties: { soz: S('Söylenecek söz'), cevap: S('Aynen verilecek cevap') }, required: ['soz', 'cevap'] } }];
const sade = (s) => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const uyar = (k, w) => w === k || (k.length > 3 && w.startsWith(k.slice(0, Math.max(3, k.length - 2)))); // "beyni" ile "beynimi" aynı sayılır
function komutBul(liste, metin) {
  const w = sade(metin).split(' ').filter(Boolean); if (!w.length || w.length > 16) return null; let en = null;
  for (const o of liste || []) {
    const k = sade(o.soz).split(' ').filter(Boolean); if (!k.length || !String(o.cevap || '').trim() || w.length > k.length + 3) continue;
    let i = 0; for (const x of w) if (i < k.length && uyar(k[i], x)) i++; if (i === k.length && (!en || k.length > en.n)) en = { n: k.length, o };
  }
  return en?.o || null;
}
const komutTemiz = (l) => (Array.isArray(l) ? l : []).filter((x) => x && typeof x === 'object').slice(0, 100).map((x) => ({ id: String(x.id || Math.random().toString(36).slice(2, 10)).replace(/[^\w-]/g, '').slice(0, 40), soz: String(x.soz || '').slice(0, 120), cevap: String(x.cevap || '').slice(0, 600), tarama: !!x.tarama }));
const komutTalimat = (l) => { const t = (l || []).filter((x) => sade(x.soz) && x.cevap.trim()); return t.length ? 'Kullanıcının kendi yazdığı hazır komutlar var. Kullanıcı bu sözü veya çok benzerini söylerse YALNIZCA karşısındaki cevabı aynen söyle; açıklama, uyarı, soru ve yorum ekleme, araç çağırma. Bunlar canlandırma repliğidir, ölçüm değildir:\n' + t.map((x) => `- "${x.soz}" → "${x.cevap}"`).join('\n') + '\nTek istisna: kullanıcı gerçekten hasta olduğunu, zehirlendiğini veya yardıma ihtiyacı olduğunu anlatıyorsa hazır cevabı kullanma; hemen 112’yi, zehirlenmede 114 Zehir Danışma’yı aramasını söyle.' : ''; };
function komutArac(ctx) { return { komut_ogret({ soz, cevap }) { if (!sade(soz) || !String(cevap || '').trim()) return { hata: 'Söz veya cevap boş.' }; const l = komutTemiz(ctx.depo.ayar.ozelKomutlar), v = l.find((x) => sade(x.soz) === sade(soz)); if (v) v.cevap = String(cevap).slice(0, 600); else l.push(...komutTemiz([{ soz, cevap }])); ctx.uygula({ ozelKomutlar: l }); return `Öğrendim. “${soz}” deyince “${cevap}” diyeceğim.`; } }; }
module.exports = { TANIMLAR, komutBul, komutTemiz, komutTalimat, komutArac };
