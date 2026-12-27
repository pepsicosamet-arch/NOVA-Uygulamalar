'use strict';
// Telefondan komut: yalnızca kullanıcı açınca, aynı Wi-Fi içinde ve gizli kodla çalışır.
const http = require('http');
const os = require('os');
const { randomBytes, timingSafeEqual } = require('crypto');

function yerelAdres() {
  const l = [];
  for (const [ad, k] of Object.entries(os.networkInterfaces())) for (const i of k || []) {
    if (i.family !== 'IPv4' || i.internal || i.address.startsWith('169.254')) continue;
    l.push({ a: i.address, p: (/virtual|vethernet|vmware|vbox|wsl|docker|tailscale|vpn/i.test(ad) ? 0 : 5) + (i.address.startsWith('192.168.') ? 2 : i.address.startsWith('10.') ? 1 : 0) });
  }
  return l.sort((x, y) => y.p - x.p)[0]?.a || null;
}

const SAYFA = (ad, renk) => `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${ad}</title>
<style>*{box-sizing:border-box}body{margin:0;height:100dvh;display:flex;flex-direction:column;background:#0a1220;color:#eaf2fa;font:17px/1.5 system-ui}
header{padding:18px 20px;border-bottom:3px solid ${renk};font-weight:700;font-size:22px;letter-spacing:.06em}
main{flex:1;overflow:auto;padding:16px 20px;display:flex;flex-direction:column;gap:12px}p{margin:0;max-width:88%;overflow-wrap:anywhere;white-space:pre-wrap}
.b{align-self:flex-end;background:#1c2c44;padding:10px 14px;border-radius:16px 16px 4px 16px}.h{color:#ff9c8a}
nav{display:flex;gap:8px;overflow:auto;padding:8px 20px}nav button{flex:none;background:none;border:1px solid #34486a;color:#cfe0f2;border-radius:99px;padding:10px 14px;font:15px system-ui}
form{display:flex;gap:10px;padding:12px 20px 22px}input{flex:1;min-width:0;font:17px system-ui;padding:13px 16px;border-radius:14px;border:1px solid #34486a;background:#101b2e;color:#fff}
form button{background:${renk};color:#07101c;border:0;border-radius:14px;padding:0 20px;font:700 16px system-ui}</style></head><body>
<header>${ad}</header><main id="m"><p>Bilgisayarınıza bağlandınız. Yazın ya da klavyenizdeki mikrofona basıp söyleyin.</p></main>
<nav><button>Müziği duraklat</button><button>Sonraki şarkı</button><button>Sesi yüzde 30 yap</button><button>Ekranımda ne var?</button><button>Bugün neler var?</button></nav>
<form id="f"><input id="i" placeholder="Komutunuz" autocomplete="off" aria-label="Komut"><button>Gönder</button></form>
<script>const k=location.hash.slice(1),m=document.getElementById('m'),i=document.getElementById('i');
const ek=(t,c)=>{const p=document.createElement('p');p.textContent=t;if(c)p.className=c;m.append(p);p.scrollIntoView();return p};
async function g(t){ek(t,'b');const p=ek('Düşünüyor…');try{const r=await fetch('/komut',{method:'POST',headers:{'content-type':'application/json','x-kod':k},body:JSON.stringify({metin:t})});const j=await r.json();p.textContent=j.cevap||j.hata;if(j.hata)p.className='h'}catch{p.textContent='Bilgisayara ulaşılamadı. Aynı Wi-Fi’da mısınız?';p.className='h'}p.scrollIntoView()}
document.getElementById('f').onsubmit=e=>{e.preventDefault();const t=i.value.trim();if(t){i.value='';g(t)}};document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>g(b.textContent))</script></body></html>`;

class Telefon {
  constructor(komut, kimlik) { this.komut = komut; this.kimlik = kimlik; this.sunucu = null; }
  async ac() {
    if (this.sunucu) return this.adres;
    const ip = yerelAdres(); if (!ip) throw new Error('Wi-Fi veya ağ bağlantısı bulunamadı.');
    const kod = randomBytes(18).toString('base64url'), kb = Buffer.from(kod); let yanlis = 0, mesgul = 0;
    const s = http.createServer((q, r) => {
      const c = (d, o) => { r.writeHead(d, { 'content-type': 'application/json; charset=utf-8' }); r.end(JSON.stringify(o)); };
      if (q.method === 'GET' && q.url === '/') { const { ad, renk } = this.kimlik(); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY' }); return r.end(SAYFA(ad.replace(/[<>&"]/g, ''), /^#[0-9a-f]{6}$/i.test(renk) ? renk : '#4fc8ff')); }
      if (q.method !== 'POST' || q.url !== '/komut') return c(404, { hata: 'Yok' });
      const g = Buffer.from(String(q.headers['x-kod'] || ''));
      if (yanlis > 20 || g.length !== kb.length || !timingSafeEqual(g, kb)) { yanlis++; return c(403, { hata: 'Kod geçersiz. QR kodu yeniden okutun.' }); }
      if (mesgul >= 3) return c(429, { hata: 'Önceki komutlar bitsin.' });
      let v = ''; q.setEncoding('utf8');
      q.on('data', (d) => { v += d; if (v.length > 8000) q.destroy(); });
      q.on('end', async () => { mesgul++; try { const t = String(JSON.parse(v).metin || '').trim().slice(0, 2000); if (!t) throw new Error('Boş komut'); c(200, { cevap: await this.komut(t) }); } catch (e) { c(200, { hata: e.message }); } finally { mesgul--; } });
    });
    await new Promise((ok, no) => { s.once('error', no); s.listen(0, ip, ok); });
    this.sunucu = s; return this.adres = `http://${ip}:${s.address().port}/#${kod}`;
  }
  kapat() { this.sunucu?.close(); this.sunucu?.closeAllConnections?.(); this.sunucu = null; this.adres = null; }
}
module.exports = { Telefon };
