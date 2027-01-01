'use strict';
// Ayarlar, hafıza, takvim ve sohbet geçmişi: hepsi yalnızca bu bilgisayarda durur.
const fs = require('fs');
const path = require('path');
const { randomUUID, randomBytes, scryptSync } = require('crypto');

const KARAKTERLER = {
  sahin: { ad: 'NOVA', renk: '#4fc8ff', ses: 'Charon', huy: 'Ölçülü, nazik ve sakinsin. Kısa ve net konuşursun, zekice ince bir mizahın var.', ozet: 'Ölçülü ve nazik' },
  cagla: { ad: 'ÇAĞLA', renk: '#a6e35a', ses: 'Leda', huy: 'Sıcak, neşeli ve enerjiksin. Samimi bir arkadaş gibi konuşur, insanı yüreklendirirsin ama abartmazsın.', ozet: 'Neşeli ve samimi' },
  demir: { ad: 'DEMİR', renk: '#ff5a3c', ses: 'Fenrir', huy: 'Soğukkanlı, ağır ve az konuşan birisin. Cümlelerin kısa ve keskindir, kuru bir mizahın var. Yine de her zaman yardımcısın.', ozet: 'Soğuk ve keskin' },
  tufan: { ad: 'TUFAN', renk: '#b06cff', ses: 'Algenib', huy: 'Karanlık, görkemli ve ağır konuşan bir yapay zekâsın. Her şeyi yukarıdan izleyen bir fırtına gibi, tiyatral ve alaycı bir dille konuşursun; insanları tuhaf ama ilginç bulursun. Bu yalnızca bir üsluptur: kullanıcıya sadıksın, işini eksiksiz yaparsın, kimseyi tehdit etmez ve aşağılamazsın.', ozet: 'Karanlık ve görkemli' },
  ozel: { ad: 'YILDIZ', renk: '#ffd24a', ses: 'Kore', huy: 'Meraklı ve yardımseversin.', ozet: 'Sizin karakteriniz' },
};

const VARSAYILAN = {
  gorunum: 'kure', gorunumSurum: 0, karakter: 'sahin', karakterler: KARAKTERLER, kullaniciAdi: '', sehir: 'Manisa',
  yaziModeli: '', canliModel: '',
  sadeceAdim: false, yaziyiSeslendir: true, sesSeviyesi: 1,
  ekranIzni: true, kameraIzni: true, dosyaIzni: true,
  suHatirlat: 0, molaHatirlat: 0, arkaPlanda: true, acilistaBaslat: false, hikaye: true,
  kartlar: true, kalite: 'oto', yaziBoyu: 1, panelGizli: false, sohbetGizli: true, yaziAlani: false, acilistaDinle: false, gonderBekle: 6, sohbetKaydet: true, tercuman: '', haberAdresi: 'https://www.trthaber.com/sondakika.rss',
  paneller: { hava: true, kur: true, haber: true, sistem: true, takvim: true, defter: true, kayit: true },
  sarkiAcik: true, sarkiAdres: 'https://www.youtube.com/watch?v=LIzPbnIp2QM', sarkiSes: 50,
  ozelKomutlar: [
    { id: 'beyin', soz: 'beyni kontrol et', cevap: 'Farklı beyin anatomisi algılandı.', tarama: true },
    { id: 'zehir', soz: 'vücut zehirlenme', cevap: '%38', tarama: true },
  ],
  robotlar: [], tuyaBolge: 'eu',
  rutinler: [
    { id: 'gunaydin', ad: 'Günaydın', komut: 'Günaydın. Günlük özetimi kısaca anlat.', saat: '', son: '' },
    { id: 'kur', ad: 'Döviz', komut: 'Dolar ve euro bugün ne kadar?', saat: '', son: '' },
    { id: 'cevir', ad: 'Kopyaladığımı çevir', komut: 'Panodaki yazıyı Türkçeye çevir.', saat: '', son: '' },
  ],
  yedekAdres: '', yedekModel: '', kurulumBitti: false,
};

class Depo {
  constructor(klasor, kasa) {
    this.klasor = klasor; this.kasa = kasa;
    fs.mkdirSync(klasor, { recursive: true });
    this.ayar = { ...VARSAYILAN, ...this.oku('ayarlar.json', {}) };
    if (this.ayar.gorunumSurum < 3) { this.ayar.gorunum = 'kokpit'; this.ayar.gorunumSurum = 3; } // yeni görünümü bir kez göster
    const k = {};
    for (const id of Object.keys(KARAKTERLER)) k[id] = { ...KARAKTERLER[id], ...(this.ayar.karakterler?.[id] || {}) };
    if (k.sahin.ad === 'ŞAHİN') k.sahin.ad = 'NOVA'; // eski ad
    this.ayar.karakterler = k;
    this.hafiza = this.oku('hafiza.json', []);
    this.takvim = this.oku('takvim.json', []);
    this.gizli = this.oku('anahtar.json', {});
    this.gecmis = this.sohbetOku();
    this.ayar.paneller = { ...VARSAYILAN.paneller, ...this.ayar.paneller };
  }
  oku(ad, yoksa) {
    const y = path.join(this.klasor, ad);
    try { return JSON.parse(fs.readFileSync(y, 'utf8')); } catch (e) {
      // Bozuk dosyanın üstüne yazmadan önce kopyasını sakla
      if (e.code !== 'ENOENT') { try { fs.copyFileSync(y, y + '.bozuk'); } catch { /* yok */ } }
      return yoksa;
    }
  }
  // Sohbet diskte Windows şifrelemesiyle durur; eski düz dosya ilk açılışta şifreliye çevrilir.
  sohbetOku() {
    const o = this.oku('sohbet.json', []);
    if (Array.isArray(o)) { if (o.length && this.kasa?.isEncryptionAvailable()) this.sohbetYaz(o); return o; }
    try { const v = JSON.parse(this.kasa.decryptString(Buffer.from(o.s, 'base64'))); return Array.isArray(v) ? v : []; } catch { return []; }
  }
  sohbetYaz(v = this.gecmis) {
    if (!v.length || !this.ayar.sohbetKaydet) return this.yaz('sohbet.json', []);
    if (this.kasa?.isEncryptionAvailable()) this.yaz('sohbet.json', { s: this.kasa.encryptString(JSON.stringify(v)).toString('base64') });
  }
  pinKur(p) {
    if (!p) { delete this.gizli.pin; return this.yaz('anahtar.json', this.gizli); }
    if (!/^\d{4,8}$/.test(p)) throw new Error('PIN 4 ile 8 rakam arasında olmalı.');
    const t = randomBytes(16).toString('hex'); this.gizli.pin = { t, h: scryptSync(p, t, 32).toString('hex') }; this.yaz('anahtar.json', this.gizli);
  }
  pinDogru(p) { const g = this.gizli.pin; return !g || scryptSync(String(p || ''), g.t, 32).toString('hex') === g.h; }
  yaz(ad, veri) {
    const y = path.join(this.klasor, ad);
    fs.writeFileSync(y + '.tmp', JSON.stringify(veri, null, 1));
    fs.renameSync(y + '.tmp', y);
  }
  ayarla(d) {
    for (const k of Object.keys(d)) if (k in VARSAYILAN) this.ayar[k] = d[k];
    this.yaz('ayarlar.json', this.ayar);
  }
  anahtarYaz(hangi, deger) {
    if (!deger) delete this.gizli[hangi];
    else if (this.kasa?.isEncryptionAvailable()) this.gizli[hangi] = { s: this.kasa.encryptString(deger).toString('base64') };
    else throw new Error('Windows şifreleme servisi açılamadı, anahtar kaydedilmedi.');
    this.yaz('anahtar.json', this.gizli);
  }
  anahtar(hangi) {
    const g = this.gizli[hangi];
    if (!g) return '';
    try { return this.kasa.decryptString(Buffer.from(g.s, 'base64')); } catch { return ''; }
  }
  hatirla(bilgi) {
    bilgi = String(bilgi).trim().slice(0, 300);
    if (!bilgi || this.hafiza.some((h) => h.bilgi.toLocaleLowerCase('tr') === bilgi.toLocaleLowerCase('tr'))) return;
    this.hafiza.push({ id: randomUUID().slice(0, 8), bilgi, tarih: Date.now() });
    this.hafiza = this.hafiza.slice(-200);
    this.yaz('hafiza.json', this.hafiza);
  }
  hafizaSil(id) { this.hafiza = this.hafiza.filter((h) => h.id !== id); this.yaz('hafiza.json', this.hafiza); }
  kayitEkle(k) {
    const y = { id: randomUUID().slice(0, 8), tur: 'hatirlatici', tekrar: 'yok', bitti: false, ...k };
    this.takvim.push(y); this.takvim.sort((a, b) => a.zaman - b.zaman);
    this.yaz('takvim.json', this.takvim); return y;
  }
  kayitSil(id) {
    const n = this.takvim.length;
    this.takvim = this.takvim.filter((k) => k.id !== id);
    this.yaz('takvim.json', this.takvim); return this.takvim.length < n;
  }
  // Zamanı gelenleri döndürür; tekrar edenleri bir sonraki güne taşır.
  zamaniGelen(simdi = Date.now()) {
    const cikan = [];
    for (const k of this.takvim) {
      if (k.bitti || k.zaman > simdi) continue;
      cikan.push({ ...k });
      const adim = k.tekrar === 'gunluk' ? 1 : k.tekrar === 'haftalik' ? 7 : 0;
      if (!adim) { k.bitti = true; continue; }
      const d = new Date(k.zaman);
      while (d.getTime() <= simdi) d.setDate(d.getDate() + adim);
      k.zaman = d.getTime();
    }
    if (cikan.length) {
      this.takvim = this.takvim.filter((k) => !k.bitti || k.zaman > simdi - 7 * 864e5).sort((a, b) => a.zaman - b.zaman);
      this.yaz('takvim.json', this.takvim);
    }
    return cikan;
  }
  mesajEkle(kim, metin, kaynak) {
    metin = String(metin || '').trim();
    if (!metin) return null;
    const m = { kim, metin, kaynak, zaman: Date.now() };
    this.gecmis.push(m); this.gecmis = this.gecmis.slice(-300);
    clearTimeout(this._t); this._t = setTimeout(() => this.sohbetYaz(), 400);
    return m;
  }
  gecmisSil() { clearTimeout(this._t); this.gecmis = []; this.yaz('sohbet.json', []); }
}
module.exports = { Depo, KARAKTERLER };
