function noiseBuffer(ctx, sec, pink) {
  const n = Math.floor(ctx.sampleRate * sec);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (!pink) {
        d[i] = w;
        continue;
      }
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
  }
  return b;
}

export function stream(button) {
  let ctx,
    gain,
    enabled = false;
  function drop() {
    if (!enabled) return;
    const osc = ctx.createOscillator(),
      amp = ctx.createGain(),
      t = ctx.currentTime;
    osc.frequency.value = 370 + Math.random() * 410;
    osc.frequency.exponentialRampToValueAtTime(
      osc.frequency.value * 1.72,
      t + 0.11,
    );
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(0.06, t + 0.009);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(amp).connect(gain);
    osc.start();
    osc.stop(t + 0.25);
  }
  function toggle() {
    if (!ctx) {
      ctx = new AudioContext();
      gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);
      const src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      src.buffer = noiseBuffer(ctx, 5, true);
      src.loop = true;
      filter.type = 'bandpass';
      filter.frequency.value = 1300;
      filter.Q.value = 0.55;
      src.connect(filter).connect(gain);
      src.start();
      setInterval(() => {
        if (Math.random() < 0.25) drop();
      }, 690);
    }
    ctx.resume();
    enabled = !enabled;
    gain.gain.setTargetAtTime(
      enabled ? 0.24 : 0,
      ctx.currentTime,
      enabled ? 0.38 : 0.04,
    );
    button.setAttribute('aria-pressed', enabled);
    button.querySelector('span').textContent = enabled
      ? 'Sound on'
      : 'Sound off';
  }
  document.addEventListener('click', (e) => {
    if (!ctx || button.contains(e.target)) toggle();
  });
  return drop;
}
