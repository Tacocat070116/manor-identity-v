'use strict';
class ThornMusicBox {
  constructor() {
    this.cache = new Map();
    this.pending = new Map();
    this.track = null;
    this.voice = null;
    this.offset = 0;
    this.wanted = false;
    this.volume = .28;
  }
  static trackFor(floor,room) {
    if (!room.clear && ['mini','mid','boss'].includes(room.type)) return room.type+'-'+floor;
    return floor === 0 ? 'thornhouse-music-box' : 'floor-'+floor;
  }
  setVolume(percent) {
    if (!Number.isFinite(percent)) return;
    this.volume = Math.min(100,Math.max(0,percent)) / 100;
    if (!this.voice) return;
    const gain = this.voice.gain;
    const now = gain.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(this.volume,now,.02);
  }
  stop(context) {
    if (!this.voice) return;
    const {source,gain,started,buffer} = this.voice;
    const now = context.currentTime;
    this.offset = (this.offset + now - started) % buffer.duration;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0,now,.025);
    source.stop(now+.14);
    this.voice = null;
  }
  async load(context,key) {
    if (this.cache.has(key)) return this.cache.get(key);
    if (this.pending.has(key)) return this.pending.get(key);
    const request = fetch('audio/'+key+'.mp3').then(response => {
      if (!response.ok) throw Error('Music unavailable');
      return response.arrayBuffer();
    }).then(bytes => context.decodeAudioData(bytes));
    this.pending.set(key,request);
    try {
      const buffer = await request;
      this.cache.set(key,buffer);
      while (this.cache.size > 2) this.cache.delete(this.cache.keys().next().value);
      return buffer;
    } finally { this.pending.delete(key); }
  }
  async sync(context,wanted,key='thornhouse-music-box') {
    this.wanted = wanted;
    if (this.track !== key) {
      this.stop(context);
      this.offset = 0;
      this.track = key;
    }
    if (!wanted || context?.state !== 'running') {
      this.stop(context);
      return;
    }
    if (this.voice) return;
    let buffer;
    try { buffer = await this.load(context,key); }
    catch { return; }
    // Room changes, muting and pausing can all win a race with MP3 decoding.
    if (!this.wanted || this.track !== key || this.voice || context.state !== 'running') return;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    const now = context.currentTime;
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(this.volume,now+.16);
    source.connect(gain);
    gain.connect(context.destination);
    source.onended = () => {source.disconnect();gain.disconnect();};
    source.start(now,this.offset);
    this.voice = {source,gain,started:now,buffer};
  }
}
if(typeof module!=='undefined')module.exports=ThornMusicBox;
