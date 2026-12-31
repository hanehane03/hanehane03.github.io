'use strict';

// Original short foley, plus the public-domain sheep recording in media.js.
function makeAudio(records) {
  let ctx, bus, sheep, noise;
  function unlock() {
    if (!records.sound || !window.AudioContext) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        bus = ctx.createGain();
        bus.gain.value = .62;
        bus.connect(ctx.destination);
        const bytes = atob(bleat);
        sheep = ctx.createBuffer(1,bytes.length / 2,24000);
        const voice = sheep.getChannelData(0);
        for (let j = 0; j < voice.length; j++) {
          const value = bytes.charCodeAt(j*2) + 256 * bytes.charCodeAt(j*2+1);
          voice[j] = ((value << 16) >> 16) / 32768;
        }
        noise = ctx.createBuffer(1,Math.ceil(ctx.sampleRate * .16),ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for(let j=0;j<samples.length;j++) samples[j] = Math.random()*2-1;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(()=>{});
    } catch { bus = null; }
  }
  function strike(source, offset, length, gain, filter) {
    const start = ctx.currentTime + offset;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0,start);
    env.gain.linearRampToValueAtTime(gain,start+.003);
    env.gain.exponentialRampToValueAtTime(.00003,start+length);
    (filter ? source.connect(filter) : source).connect(env).connect(bus);
    source.start(start);
    source.stop(start+length);
  }
  function wood(base,offset=0) {
    for (const [ratio,q,level] of [[1,9,.76],[2.33,12,.42],[4.15,27,.23]]) {
      const src = ctx.createBufferSource(), filter=ctx.createBiquadFilter();
      src.buffer = noise;
      filter.type = 'bandpass';
      filter.Q.value = q;
      filter.frequency.value = ratio * base;
      strike(src,offset,.15,level,filter);
    }
  }
  function ring(strength) {
    // Inharmonic partials of a struck brass bell.
    const pitch = 984 + Math.random()*20;
    for (const [ratio,level,tail] of [[1,.21,.58],[1.54,.045,.35],[2.57,.055,.21],[4.22,.028,.13],[6.81,.009,.086]]) {
      const src = ctx.createOscillator();
      src.frequency.value = pitch * ratio;
      strike(src,.005,tail,level*strength);
    }
    wood(1305);
  }
  function play(cue) {
    if(!bus || !records.sound || ctx.state !== 'running') return;
    switch(cue) {
      case 'sheep': {
        const src=ctx.createBufferSource(), volume=ctx.createGain();
        src.buffer=sheep;
        volume.gain.value=.55;
        src.connect(volume).connect(bus);
        src.start();
        break;
      }
      case 'hit': ring(1); break;
      case 'miss': wood(271); wood(210,.07); break;
      case 'count': wood(800); break;
      case 'finish': ring(1.15); wood(655,.12); break;
      default: wood(554);
    }
  }
  function toggle() {
    records.sound = !records.sound;
    unlock();
    if (bus) bus.gain.setTargetAtTime(records.sound ? .62 : 0,ctx.currentTime,.008);
    play('tap');
  }
  return {unlock,play,toggle};
}

