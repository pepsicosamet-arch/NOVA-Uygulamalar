// 16 kHz tek kanal PCM'i 64 ms'lik parçalar halinde yollar.
class Mik extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Int16Array(1024); this.i = 0; }
  process(g) {
    const k = g[0][0]; if (!k) return true;
    for (let j = 0; j < k.length; j++) {
      const s = Math.max(-1, Math.min(1, k[j])); this.b[this.i++] = s < 0 ? s * 32768 : s * 32767;
      if (this.i === 1024) { this.port.postMessage(this.b.buffer, [this.b.buffer]); this.b = new Int16Array(1024); this.i = 0; }
    }
    return true;
  }
}
registerProcessor('mik', Mik);
