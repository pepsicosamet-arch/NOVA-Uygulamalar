'use strict';
// Canlı küre: camın içinde sesle dalgalanan enerji. Yavaş ekran kartında kendini kapatır, çizgiler kalır.
const Plazma = (() => {
  const FS = `precision highp float;uniform vec2 R;uniform float T,L,A,D,K;uniform vec3 C;
float h(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f4(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
void main(){
 vec2 q=(gl_FragCoord.xy-.5*R)/min(R.x,R.y)*2.;float S=.455+.035*L+.004*sin(T*1.4),d=length(q)/S,px=3./min(R.x,R.y)/S;vec3 c=vec3(0);float al=0.;
 float hl=exp(-max(d-1.,0.)*3.4)*(.16+.26*A+.5*L)*smoothstep(2.1,1.3,d);c=C*hl;al=hl*.8;
 if(d<1.){
  vec2 u=q/S;float z=sqrt(1.-d*d),a=T*.16;vec3 p=vec3(u.x*cos(a)+z*sin(a),u.y,z*cos(a)-u.x*sin(a));
  if(K>1.5)p=mix(p,floor(p*4.5+.5)/4.5,.85);
  float t=T*(.12+.35*D+.2*L),w=f4(p*1.5+vec3(0,t,0)),v=f4(p*2.1+w*2.4+vec3(t*.7,0,-t));
  float dm=pow(1.-abs(2.*v-1.),7.),fr=pow(1.-z,2.4),ic=exp(-d*d*(5.-1.5*L));
  vec3 ak=mix(C,vec3(1),.62);
  c=C*C*.10+C*smoothstep(.32,.78,v)*.42*(.45+.55*A);
  c+=mix(C,ak,.5)*dm*(.45+.55*A+1.7*L);
  c+=ak*ic*(.10+.28*A+.6*L)*(K>.5&&K<1.5?0.:1.);
  if(K>.5&&K<1.5)c*=smoothstep(.12,.72,d)*1.35;
  c+=C*fr*(.75+.7*L)+ak*pow(1.-z,7.)*.5;
  vec2 e=u-vec2(-.34,.46);c+=vec3(.85,.94,1.)*.30*smoothstep(.36,.0,length(e*vec2(1.,1.9)));
  c+=C*.10*smoothstep(-.2,-1.,u.y);
  float m=smoothstep(1.,1.-px,d);al=mix(al,.80+.2*fr,m);c=mix(C*hl,c,m);
 }
 gl_FragColor=vec4(min(c,vec3(1)),clamp(al,0.,1.));}`;
  function kur(cv, dustu) {
    const g = cv.getContext('webgl', { alpha: true, antialias: false }), o = { seviye: 0, acik: 0, dusun: 0, renk: '#4fc8ff', kim: '', ac: true, kalite: 'oto' }; if (!g) { o.yok = true; return o; }
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) { console.error(g.getShaderInfoLog(x)); o.yok = true; } return x; }, p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); if (o.yok) return o; g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const y0 = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(y0); g.vertexAttribPointer(y0, 2, g.FLOAT, false, 0, 0);
    const u = Object.fromEntries([...'RTLADKC'].map((k) => [k, g.getUniformLocation(p, k)])), az = matchMedia('(prefers-reduced-motion:reduce)').matches, s = { L: 0, A: .4, D: 0, c: [.3, .78, 1], son: 0, t: 0, yavas: 0, say: 0 };
    const kare = (z) => {
      requestAnimationFrame(kare); if (!o.ac || o.kapali || document.hidden || !cv.clientWidth) { s.son = z; return; }
      if (o.acik < .5 && !o.dusun && z - s.son < 32) return;
      const ham = z - s.son, dt = Math.min(.05, ham / 1000 || .016); s.son = z; if (!az) s.t += dt;
      if (o.kalite === 'oto' && o.acik && ham < 400) { s.say++; if (ham > 45) s.yavas++; if (s.say >= 120) { if (s.yavas > 70) { o.kapali = true; dustu?.(); return; } s.say = s.yavas = 0; } }
      const k = Math.min(devicePixelRatio, window.Kopru ? 1.25 : 1.5) * .8, w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; g.viewport(0, 0, w, h); }
      const y = (a, b, v) => a + (b - a) * Math.min(1, dt * v), r = [1, 3, 5].map((i) => parseInt(o.renk.slice(i, i + 2), 16) / 255); s.L = y(s.L, o.seviye, o.seviye > s.L ? 20 : 6); s.A = y(s.A, .4 + .6 * o.acik, 4); s.D = y(s.D, o.dusun, 4); s.c = s.c.map((v, i) => y(v, r[i], 5));
      g.uniform2f(u.R, w, h); g.uniform1f(u.T, s.t); g.uniform1f(u.L, s.L); g.uniform1f(u.A, s.A); g.uniform1f(u.D, s.D); g.uniform1f(u.K, o.kim === 'tufan' ? 1 : o.kim === 'demir' ? 2 : 0); g.uniform3fv(u.C, s.c); g.drawArrays(g.TRIANGLES, 0, 3);
    };
    requestAnimationFrame(kare); return o;
  }
  // Pencerenin arkasında yavaşça süzülen ışık tozları
  function alan(cv) {
    const x = cv.getContext('2d'), o = { seviye: 0, acik: 0, renk: '#4fc8ff', ac: true }, az = matchMedia('(prefers-reduced-motion:reduce)').matches, l = Array.from({ length: window.Kopru ? 34 : 80 }, () => [Math.random(), Math.random(), .3 + Math.random() * .7, Math.random() * 6.28]); let son = 0, L = 0;
    const kare = (z) => {
      requestAnimationFrame(kare); if (!o.ac || document.hidden || z - son < 40 || (az && son)) return; const dt = Math.min(.1, (z - son) / 1000); son = z; L += (o.seviye - L) * .12;
      const w = cv.width = innerWidth, h = cv.height = innerHeight; x.fillStyle = o.renk;
      for (const p of l) { p[1] -= dt * .008 * p[2] * (1 + L * 9); p[0] += dt * .004 * Math.sin(p[3] + z / 4000); if (p[1] < -.02) { p[1] = 1.02; p[0] = Math.random(); } x.globalAlpha = (.12 + .3 * Math.abs(Math.sin(z / 1900 + p[3]))) * p[2] * (.6 + .4 * o.acik + L); x.beginPath(); x.arc(p[0] * w, p[1] * h, p[2] * 1.7 * (1 + L), 0, 6.3); x.fill(); }
    };
    requestAnimationFrame(kare); return o;
  }
  return { kur, alan };
})();
