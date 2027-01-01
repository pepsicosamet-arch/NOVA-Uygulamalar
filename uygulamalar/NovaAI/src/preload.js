'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const CAGRI = ['durum', 'ayarla', 'karakterSifirla', 'anahtar', 'yaz', 'canli', 'hava', 'sistem', 'hafizaSil', 'kayitSil', 'kayitEkle', 'sayacIptal', 'gecmisSil', 'telefon', 'ac', 'kur', 'haber', 'haberAc', 'defter', 'rutin', 'odakBitir', 'mini', 'pinKur', 'pinSina', 'uyku', 'gonderCevap', 'webAc', 'kisi', 'sina', 'yedekAl', 'yedekYukle', 'panoYaz', 'sarki', 'robot'];
const OLAY = ['durum', 'mesaj', 'altyazi', 'ses', 'sesBitti', 'sus', 'arac', 'hata', 'bilgi', 'veri', 'bildirim', 'kamera', 'kisayol', 'mini', 'uyku', 'web', 'radyo', 'sarki', 'acilis', 'gonder', 'gonderBitti', 'aracSonuc'];
contextBridge.exposeInMainWorld('sahin', {
  cagir: async (ad, ...a) => {
    if (!CAGRI.includes(ad)) throw new Error('Bilinmeyen çağrı');
    const r = await ipcRenderer.invoke(ad, ...a);
    if (r?.hata) throw new Error(r.hata);
    return r?.sonuc;
  },
  dinle: (ad, f) => { if (OLAY.includes(ad)) ipcRenderer.on(ad, (_e, v) => f(v)); },
  pcm: (b) => ipcRenderer.send('pcm', b),
  kameraSonuc: (r) => ipcRenderer.send('kamera-sonuc', r),
});
