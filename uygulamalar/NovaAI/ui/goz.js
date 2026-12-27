'use strict';
// Canlı göz: karakterin rengini alan, dinlerken büyüyen, konuşurken sesle titreşen iris.
const Goz = (() => {
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;uniform vec2 R,G;uniform float T,L,A,D;uniform vec3 C;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float an(float a,float k,float r,float s){ // dikişsiz açısal gürültü
 float x=(a/6.2831853+.5)*k,f=fract(x),i=floor(x);f=f*f*(3.-2.*f);float y=r;
 return mix(n(vec2(mod(i,k)*7.3+s,y)),n(vec2(mod(i+1.,k)*7.3+s,y)),f);}
void main(){
 vec2 q=(gl_FragCoord.xy-.5*R)/min(R.x,R.y)*2.;float d0=length(q);vec3 c=vec3(0);float al=0.;
 float S=.70;vec2 u=q/S;float d=length(u);
 // dış halkalar
 float a0=atan(q.y,q.x),px=2.6/min(R.x,R.y);
 float t1=step(.62,fract(a0*36./6.2831853*2.+T*.05))*smoothstep(px,0.,abs(d0-.815)-.012);
 float ark=smoothstep(.1,.0,abs(fract(a0/6.2831853+T*.035*(1.+D*3.))-.5)-.16)*smoothstep(px,0.,abs(d0-.875)-.004);
 float ark2=smoothstep(.02,.0,abs(fract(a0/6.2831853-T*.05)-.5)-.07)*smoothstep(px,0.,abs(d0-.92)-.003);
 float dal=smoothstep(px*1.4,0.,abs(d0-.76-.035*L*(an(a0,28.,T*3.,2.)-.3))-.0025);
 float o=(t1*.35+ark*.9+ark2*.8+dal)*(.35+.65*A);c+=C*o;al+=o;
 float hl=exp(-max(d0-S,0.)*7.)*step(S,d0)*smoothstep(1.,.86,max(abs(q.x),abs(q.y)))*(.10+.22*A+.4*L);c+=C*hl;al+=hl;
 if(d<1.){
  float z=sqrt(1.-d*d);vec2 v=u-G*(.35+.65*z);float r=length(v)/.93,a=atan(v.y,v.x);
  float pu=mix(.24,.35,A)+.10*L+.008*sin(T*1.3);
  float w=an(a,18.,r*3.,1.)*.5;
  float f1=an(a+w*.06,150.,r*3.2,3.),f2=an(a-w*.05,64.,r*5.+T*.08,9.),f3=an(a,260.,r*8.,5.);
  float lif=.18+.95*pow(f1*.6+f2*.55,1.8)+.35*pow(f3,3.);
  float yk=1.-smoothstep(.0,.055,abs(r-pu-.12-.03*an(a,34.,2.,4.)));
  vec3 koyu=C*C*.42,acik=mix(C,vec3(1),.42);
  vec3 ir=mix(koyu,C,smoothstep(.0,.8,lif))*lif*1.25;
  ir+=acik*yk*.42*(.4+f1);ir+=acik*pow(f2,5.)*.9*smoothstep(1.,.5,r);
  ir+=acik*L*.9*exp(-abs(r-pu-.05-fract(T*.9)*.6)*16.)*f1;
  ir*=smoothstep(1.02,.80,r)*.96+.04;ir*=smoothstep(pu-.012,pu+.05,r);
  ir*=.55+.6*A;
  ir*=.62+.5*clamp(dot(vec3(u,z),normalize(vec3(-.35,.65,.75))),0.,1.);
  float gh=n(u*3.+vec2(T*.1,0.));ir+=C*.05*gh*smoothstep(pu,.0,r);
  // kornea yansımaları
  vec2 e=u-vec2(-.30,.36);float pen=smoothstep(.17,.13,length(e*vec2(1.,1.35)));pen*=.75+.25*step(.012,abs(e.x+.01));
  ir=mix(ir,vec3(.93,.97,1.),pen*.72);
  ir+=vec3(.8,.9,1.)*.22*smoothstep(.10,.0,length(u-vec2(.34,-.38)));
  ir+=vec3(.7,.85,1.)*.13*smoothstep(.25,1.,u.y)*smoothstep(1.,.75,d);
  ir+=C*pow(1.-z,3.)*.55;
  float m=smoothstep(1.,1.-px*2.,d);c=mix(c,ir,m);al=mix(al,1.,m);
 }
 gl_FragColor=vec4(c,clamp(al,0.,1.));}`;
  function kur(tuval) {
    const g = tuval.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }), o = { seviye: 0, acik: 0, dusun: 0, renk: '#4fc8ff' };
    if (!g) return o;
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(x)); return x; };
    const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p); g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(p, 'p'), 2, g.FLOAT, false, 0, 0);
    const u = Object.fromEntries('RGTLADC'.split('').map((k) => [k, g.getUniformLocation(p, k)]));
    const s = { L: 0, A: .3, D: 0, gx: 0, gy: 0, hx: 0, hy: 0, c: [.3, .78, 1], son: 0, t: 0, sak: 0 }, az = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let fx = 0, fy = 0, fz = 0;
    addEventListener('pointermove', (e) => { const r = tuval.getBoundingClientRect(); fx = (e.clientX - r.x - r.width / 2) / innerWidth; fy = -(e.clientY - r.y - r.height / 2) / innerHeight; fz = performance.now(); });
    const kare = (z) => {
      requestAnimationFrame(kare);
      if (!tuval.isConnected || document.hidden || !tuval.clientWidth) return;
      if (o.acik < .5 && !o.dusun && z - s.son < 32) return; // boştayken 30 kare yeter
      const dt = Math.min(.05, (z - s.son) / 1000 || .016); s.son = z; s.t += az ? 0 : dt;
      const k = Math.min(devicePixelRatio, 1.5), w = Math.round(tuval.clientWidth * k), h = Math.round(tuval.clientHeight * k);
      if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h; g.viewport(0, 0, w, h); }
      const y = (a, b, v) => a + (b - a) * Math.min(1, dt * v);
      s.L = y(s.L, o.seviye, o.seviye > s.L ? 22 : 8); s.A = y(s.A, .3 + .7 * o.acik, 4); s.D = y(s.D, o.dusun, 4);
      if (z > s.sak) { s.hx = (Math.random() - .5) * .16; s.hy = (Math.random() - .5) * .10; s.sak = z + 900 + Math.random() * 2600; }
      const f = z - fz < 2500; let hx = f ? fx * .42 : s.hx, hy = f ? fy * .34 : s.hy; if (o.dusun) { hx = .16; hy = .17; }
      s.gx = y(s.gx, hx, 11); s.gy = y(s.gy, hy, 11);
      const r = [1, 3, 5].map((i) => parseInt(o.renk.slice(i, i + 2), 16) / 255); s.c = s.c.map((v, i) => y(v, r[i], 5));
      g.uniform2f(u.R, w, h); g.uniform2f(u.G, s.gx, s.gy); g.uniform1f(u.T, s.t); g.uniform1f(u.L, s.L); g.uniform1f(u.A, s.A); g.uniform1f(u.D, s.D); g.uniform3fv(u.C, s.c);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
    requestAnimationFrame(kare); return o;
  }
  return { kur };
})();
