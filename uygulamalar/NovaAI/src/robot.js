'use strict';
// Robot süpürgeler: Tuya’nın resmî bulut servisi üzerinden kumanda, ev ağında arama.
const { createHash, createHmac, createDecipheriv } = require('crypto');
const dgram = require('dgram');
const S = (description, en) => ({ type: 'STRING', description, ...(en ? { enum: en } : {}) });
const ISLEM = ['baslat', 'durdur', 'sarja_don', 'bul', 'durum', 'guc'], GUC = ['sessiz', 'normal', 'guclu', 'en_guclu'];
const TANIMLAR = [{ name: 'robot_supurge', description: 'Evdeki robot süpürgeyi yönetir: temizliği başlatır, durdurur, şarja gönderir, ses çıkartıp yerini buldurur, durumunu ve şarjını söyler, emiş gücünü ayarlar. Tek bir odayı seçemez; oda istenirse bunu söyle.', parameters: { type: 'OBJECT', properties: { islem: S('İşlem', ISLEM), robot: S('Robotun adı; ikisi birden istenirse "hepsi"; söylenmediyse boş bırak'), guc: S('Yalnızca guc işlemi için', GUC) }, required: ['islem'] } }];

const BOLGE = { eu: 'https://openapi.tuyaeu.com', weu: 'https://openapi-weaz.tuyaeu.com', us: 'https://openapi.tuyaus.com' };
const DURUM = { standby: 'bekliyor', smart_clean: 'temizlik yapıyor', smart: 'temizlik yapıyor', cleaning: 'temizlik yapıyor', zone_clean: 'bölge temizliyor', select_room: 'oda temizliyor', part_clean: 'nokta temizliyor', wall_clean: 'kenarları temizliyor', mop_clean: 'paspas yapıyor', paused: 'duraklatıldı', pause: 'duraklatıldı', goto_charge: 'şarja dönüyor', charging: 'şarj oluyor', charge_done: 'şarjı dolu', chargecompleted: 'şarjı dolu', sleep: 'uykuda', dormant: 'uykuda', fault: 'arıza veriyor', goto_pos: 'hedefe gidiyor', pos_arrived: 'hedefe vardı', pos_unarrive: 'hedefe ulaşamadı', repositing: 'yerini buluyor', mapping: 'harita çıkarıyor', self_clean: 'kendini temizliyor', dust_collecting: 'toz boşaltıyor' };
const GUCKOD = { sessiz: ['gentle', 'quiet'], normal: ['normal', 'standard'], guclu: ['strong'], en_guclu: ['max', 'turbo', 'strong'] };
const sade = (s) => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function hataCevir(j) {
  const k = Number(j?.code), m = String(j?.msg || '');
  if (k === 1004 || k === 1005 || k === 2009 || /sign invalid|clientid/i.test(m)) return 'Access ID veya Access Secret yanlış. Tuya sitesindeki ikisini yeniden kopyalayın.';
  if ([28841002, 28841004, 28841105].includes(k) || /expired|not subscribed|no permissions?.*api/i.test(m)) return 'Tuya projesinde IoT Core hizmeti kapalı ya da süresi dolmuş. Tuya sitesinde projenizin Service API bölümünden açın veya uzatın.';
  if (k === 1106 || /permission deny/i.test(m)) return 'Tuya izin vermedi. Smart Life hesabınızın projeye bağlı ve veri merkezinin doğru olduğunu kontrol edin.';
  if (k === 2001 || /offline/i.test(m)) return 'Robot şu an internete bağlı değil. Açık ve Wi-Fi’ya bağlı olduğundan emin olun.';
  if (k === 2007 || /ip.*(cross|region)|data center/i.test(m)) return 'Veri merkezi yanlış seçilmiş. Robotlarım bölümünden diğer bölgeyi deneyin.';
  return 'Tuya hatası: ' + (m || k || 'bilinmiyor').toString().slice(0, 140);
}

class Robotlar {
  constructor(depo) { this.depo = depo; this.sifirla(); }
  sifirla() { this.jeton = null; this.komutlar = {}; }
  get bagli() { return !!(this.depo.anahtar('tuyaId') && this.depo.anahtar('tuyaSir')); }
  async istek(yontem, yol, govde, kim) {
    const id = kim?.id || this.depo.anahtar('tuyaId'), sir = kim?.sir || this.depo.anahtar('tuyaSir'), kok = process.env.SAHIN_TEST_TUYA || BOLGE[kim?.bolge || this.depo.ayar.tuyaBolge] || BOLGE.eu;
    if (!id || !sir) throw new Error('Robot süpürge henüz bağlanmadı. Menü > Robotlarım bölümündeki adımları bir kez yapın.');
    const yolla = async (y, p, b, jeton) => {
      const t = String(Date.now()), g = b ? JSON.stringify(b) : '', ozet = [y, createHash('sha256').update(g).digest('hex'), '', p].join('\n');
      const r = await fetch(kok + p, { method: y, headers: { client_id: id, t, sign_method: 'HMAC-SHA256', sign: createHmac('sha256', sir).update(id + jeton + t + ozet).digest('hex').toUpperCase(), ...(jeton ? { access_token: jeton } : {}), ...(g ? { 'content-type': 'application/json' } : {}) }, ...(g ? { body: g } : {}), signal: AbortSignal.timeout(12000) });
      const j = await r.json().catch(() => null); if (!j) throw new Error('Tuya servisi cevap vermedi, biraz sonra yeniden deneyin.'); return j;
    };
    let kutu = kim || this;
    for (let i = 0; ; i++) {
      if (!kutu.jeton || kutu.jeton.son < Date.now()) {
        const j = await yolla('GET', '/v1.0/token?grant_type=1', null, ''); if (!j.success) throw new Error(hataCevir(j));
        kutu.jeton = { v: j.result.access_token, son: Date.now() + (j.result.expire_time - 60) * 1000 };
      }
      const j = await yolla(yontem, yol, govde, kutu.jeton.v); if (j.success) return j.result;
      kutu.jeton = null; if (i || ![1010, 1011, 1012].includes(Number(j.code))) throw new Error(hataCevir(j)); // jeton eskimişse bir kez yenile
    }
  }
  // Hesaba bağlı robot süpürgeler (Tuya’da süpürge türünün kodu "sd")
  async hesaptakiler(kim) {
    const l = []; let son = '';
    for (let i = 0; i < 10; i++) {
      const r = await this.istek('GET', `/v1.0/iot-01/associated-users/devices?${son ? `last_row_key=${encodeURIComponent(son)}&` : ''}size=50`, null, kim);
      l.push(...(r.devices || [])); son = r.last_row_key; if (!r.has_more || !son) break;
    }
    return { toplam: l.length, robotlar: l.filter((d) => d.category === 'sd').map((d) => ({ id: d.id, ad: d.name || 'Robot', acik: !!d.online })) };
  }
  async bagla({ id, sir, bolge }) {
    id = String(id || '').trim(); sir = String(sir || '').trim(); bolge = BOLGE[bolge] ? bolge : 'eu';
    if (!id || !sir) throw new Error('İki kutuyu da doldurun.');
    await this.hesaptakiler({ id, sir, bolge }); // kaydetmeden önce gerçekten çalıştığını sına
    this.depo.anahtarYaz('tuyaId', id); this.depo.anahtarYaz('tuyaSir', sir); this.depo.ayarla({ tuyaBolge: bolge }); this.sifirla(); return this.yenile();
  }
  async yenile() { // verilen adlar korunur
    const r = await this.hesaptakiler(), eski = this.depo.ayar.robotlar;
    this.depo.ayarla({ robotlar: r.robotlar.slice(0, 20).map((x) => ({ id: x.id, ad: eski.find((e) => e.id === x.id)?.ad || x.ad.slice(0, 40) })) }); return { toplam: r.toplam, robot: r.robotlar.length };
  }
  adla(id, ad) { ad = String(ad || '').trim().slice(0, 40); if (ad) this.depo.ayarla({ robotlar: this.depo.ayar.robotlar.map((r) => (r.id === id ? { ...r, ad } : r)) }); }
  ayir() { this.depo.anahtarYaz('tuyaId', ''); this.depo.anahtarYaz('tuyaSir', ''); this.depo.ayarla({ robotlar: [] }); this.sifirla(); }
  async yetenek(id) {
    return this.komutlar[id] ??= Object.fromEntries(((await this.istek('GET', `/v1.0/iot-03/devices/${encodeURIComponent(id)}/functions`)).functions || []).map((f) => { let v = {}; try { v = JSON.parse(f.values || '{}'); } catch { /* boş */ } return [f.code, v.range || []]; }));
  }
  async durum(id) {
    const d = Object.fromEntries((await this.istek('GET', `/v1.0/iot-03/devices/${encodeURIComponent(id)}/status`)).map((x) => [x.code, x.value])), ham = String(d.status ?? d.work_status ?? '');
    return { ham, durum: DURUM[ham] || ham || 'bilinmiyor', sarj: d.electricity_left ?? d.battery_percentage ?? d.residual_electricity ?? null };
  }
  async yap(r, islem, guc) {
    if (islem === 'durum') { const d = await this.durum(r.id); return `${r.ad} ${d.durum}${d.sarj == null ? '' : `, şarjı yüzde ${d.sarj}`}.`; }
    const y = await this.yetenek(r.id), var_ = (k) => Object.hasOwn(y, k), sec = (k, l) => l.find((x) => y[k]?.includes(x)), yok = () => { throw new Error(`${r.ad} bu komutu desteklemiyor.`); }; let k;
    if (islem === 'baslat') {
      const ac = ['switch_go', 'power_go'].find(var_), m = sec('mode', ['smart', 'auto', 'random']);
      if (var_('pause') && /^paused?$/.test((await this.durum(r.id)).ham)) k = [{ code: 'pause', value: false }]; // yarım kalan temizliği sürdür
      else k = [...(m ? [{ code: 'mode', value: m }] : []), ...(ac ? [{ code: ac, value: true }] : [])];
    } else if (islem === 'durdur') { const a = ['switch_go', 'power_go'].find(var_); k = var_('pause') ? [{ code: 'pause', value: true }] : a ? [{ code: a, value: false }] : []; }
    else if (islem === 'sarja_don') { const m = sec('mode', ['chargego', 'goto_charge', 'charge']); k = var_('switch_charge') ? [{ code: 'switch_charge', value: true }] : m ? [{ code: 'mode', value: m }] : []; }
    else if (islem === 'bul') k = var_('seek') ? [{ code: 'seek', value: true }] : [];
    else if (islem === 'guc') { const v = sec('suction', GUCKOD[guc] || []); k = v ? [{ code: 'suction', value: v }] : []; }
    if (!k?.length) yok();
    await this.istek('POST', `/v1.0/iot-03/devices/${encodeURIComponent(r.id)}/commands`, { commands: k });
    return { baslat: `${r.ad} temizlik komutunu aldı.`, durdur: `${r.ad} durdurma komutunu aldı.`, sarja_don: `${r.ad} şarja dönme komutunu aldı.`, bul: `${r.ad} ses çıkaracak.`, guc: `${r.ad} emiş gücü değişti.` }[islem];
  }
  hedef(ad) {
    const l = this.depo.ayar.robotlar, a = sade(ad); if (!l.length) throw new Error('Bağlı robot süpürge yok. Menü > Robotlarım bölümünden bağlayın.');
    if (/^(hepsi|ikisi|ikisi de|tumu|ikisini|butun robotlar)$/.test(a)) return l;
    const kel = a.split(' ').filter((x) => x && !/^(robot\w*|supurge\w*)$/.test(x)), b = kel.length ? l.filter((r) => { const n = sade(r.ad).split(' '); return kel.every((k) => n.some((x) => x.startsWith(k) || (x.length > 2 && k.startsWith(x)))); }) : l;
    if (b.length === 1) return b;
    throw new Error(`Hangi robot olduğu anlaşılamadı, hiçbirine komut gönderilmedi. Kullanıcıya sor: ${l.map((r) => r.ad).join(', ')}.`);
  }
  async komut({ islem, robot, guc }) {
    if (!ISLEM.includes(islem)) return { hata: 'Bilinmeyen işlem.' };
    if (!this.bagli) return { hata: 'Robot süpürge henüz bağlanmadı. Kullanıcıya Menü > Robotlarım bölümünü açmasını söyle.' };
    const l = this.hedef(robot), s = await Promise.allSettled(l.map((r) => this.yap(r, islem, guc)));
    if (s.every((x) => x.status === 'rejected')) return { hata: s.map((x) => x.reason.message).join(' ') };
    return s.map((x, i) => (x.status === 'fulfilled' ? x.value : `${l[i].ad}: ${x.reason.message}`)).join(' ');
  }
  async liste() {
    if (!this.bagli) return { bagli: false, robotlar: [] };
    return { bagli: true, robotlar: await Promise.all(this.depo.ayar.robotlar.map(async (r) => { try { return { ...r, ...(await this.durum(r.id)) }; } catch (e) { return { ...r, hata: require('./ek3').turkce(e) }; } })) };
  }
}

// Tuya cihazları ev ağına birkaç saniyede bir kendini duyurur. Yalnızca dinler, cihaza bir şey göndermez.
const ANAHTAR = createHash('md5').update('yGAdlopoPVldABfn').digest();
function cozumle(b, kapi) {
  try {
    if (b.length < 29 || b.readUInt32BE(0) !== 0x55aa) return null; let g = b.subarray(20, b.length - 8);
    if (kapi !== 6666) { const d = createDecipheriv('aes-128-ecb', ANAHTAR, null); g = Buffer.concat([d.update(g), d.final()]); }
    const j = JSON.parse(g.toString('utf8')); return { id: String(j.gwId || ''), surum: String(j.version || '') };
  } catch { return null; }
}
function agdaAra(sure = 9000, kapilar = [6666, 6667]) {
  return new Promise((ok, no) => {
    const b = new Map(), s = []; let bozuk = 0;
    for (const k of kapilar) {
      const u = dgram.createSocket({ type: 'udp4', reuseAddr: true }); s.push(u);
      u.on('message', (m, r) => { const c = cozumle(m, k); if (c?.id) b.set(c.id, { ip: r.address, ...c }); }); u.on('error', () => { bozuk++; try { u.close(); } catch { /* kapalı */ } }); u.bind(k);
    }
    setTimeout(() => { s.forEach((u) => { try { u.close(); } catch { /* kapalı */ } }); bozuk === kapilar.length ? no(new Error('Ağ dinlenemedi. Başka bir program aynı kapıyı kullanıyor olabilir.')) : ok([...b.values()]); }, sure);
  });
}
module.exports = { TANIMLAR, Robotlar, agdaAra, cozumle };
