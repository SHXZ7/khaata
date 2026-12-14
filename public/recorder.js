// Capture at the device rate. Average samples into 16 kHz mono PCM for Gemini.
class Recorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Int16Array(800);
    this.i = this.phase = this.sum = this.count = 0;
  }
  process(inputs) {
    for (const s of inputs[0][0] || []) {
      this.sum += s;
      this.count++;
      this.phase += 16000;
      if (this.phase < sampleRate) continue;
      this.phase -= sampleRate;
      this.buffer[this.i++] =
        Math.max(-1, Math.min(1, this.sum / this.count)) * 32767;
      this.sum = this.count = 0;
      if (this.i === this.buffer.length) {
        this.port.postMessage(this.buffer);
        this.i = 0;
      }
    }
    return true;
  }
}
registerProcessor("recorder", Recorder);
