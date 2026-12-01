// Pulau Tasya — every sound is synthesized with the Web Audio API, no files.
// One tiny synth: an oscillator or a burst of filtered noise, shaped by an
// envelope. Nothing loads over the network; mute is a single gain node.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let nightDrone = null;
  let stepFoot = 0; // kaki kiri/kanan bergantian buat SFX langkah

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone({ type = 'sine', from = 440, to = null, seconds = 0.15, volume = 0.25, delay = 0 }) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function noise({ seconds = 0.12, volume = 0.3, frequency = 1200, delay = 0 }) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  function startNightDrone() {
    if (!ensure() || muted || nightDrone) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 55;
    gain.gain.value = 0.05;
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    nightDrone = { osc, gain };
  }

  function stopNightDrone() {
    if (!nightDrone) return;
    try {
      nightDrone.gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      nightDrone.osc.stop(ctx.currentTime + 0.5);
    } catch {
      // already stopped
    }
    nightDrone = null;
  }

  // -- Ambience loop: api, hujan, angin (semua prosedural, tanpa file). --
  // Satu buffer noise dipakai ulang (loop), gain dikendalikan level 0..1.
  // Crackle api = letupan osc acak yang dijadwalkan ulang tiap 90-260 ms.
  let fireLoop = null;
  let fireLevel = 0;
  let crackleTimer = null;
  let rainLoop = null;
  let rainLevel = 0;
  let windLoop = null;
  let windLevel = 0;

  function loopBuffer(seconds, brown) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      if (brown) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      } else {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return buffer;
  }

  function startLoop(kind) {
    if (!ensure()) return null;
    const src = ctx.createBufferSource();
    src.buffer = loopBuffer(2, kind === 'fire');
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    if (kind === 'fire') {
      filter.type = 'lowpass';
      filter.frequency.value = 420;
    } else if (kind === 'rain') {
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 240;
    }
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    return { src, gain };
  }

  function scheduleCrackle() {
    clearTimeout(crackleTimer);
    crackleTimer = null;
    if (!ctx || muted || fireLevel <= 0.05) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = 900 + Math.random() * 1800;
    const g = ctx.createGain();
    const vol = (0.04 + Math.random() * 0.06) * Math.min(1, fireLevel);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05 + Math.random() * 0.06);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.15);
    crackleTimer = setTimeout(scheduleCrackle, 90 + Math.random() * 170);
  }

  function setFireLevel(v) {
    fireLevel = Math.min(1, Math.max(0, v));
    if (fireLevel > 0.02) {
      if (!fireLoop) fireLoop = startLoop('fire');
      if (fireLoop) {
        fireLoop.gain.gain.setTargetAtTime(0.16 * fireLevel, ctx.currentTime, 0.3);
        if (!crackleTimer) scheduleCrackle();
      }
    } else if (fireLoop) {
      fireLoop.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      clearTimeout(crackleTimer);
      crackleTimer = null;
    }
  }

  function setRainLevel(v) {
    rainLevel = Math.min(1, Math.max(0, v));
    if (rainLevel > 0.02) {
      if (!rainLoop) rainLoop = startLoop('rain');
      if (rainLoop) rainLoop.gain.gain.setTargetAtTime(0.12 * rainLevel, ctx.currentTime, 0.4);
    } else if (rainLoop) {
      rainLoop.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    }
  }

  function setWindLevel(v) {
    windLevel = Math.min(1, Math.max(0, v));
    if (windLevel > 0.02) {
      if (!windLoop) windLoop = startLoop('wind');
      if (windLoop) windLoop.gain.gain.setTargetAtTime(0.09 * windLevel, ctx.currentTime, 0.5);
    } else if (windLoop) {
      windLoop.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      if (muted) stopNightDrone();
      return muted;
    },
    get muted() {
      return muted;
    },
    click() {
      tone({ type: 'sine', from: 660, to: 880, seconds: 0.07, volume: 0.18 });
    },
    chop() {
      noise({ seconds: 0.09, volume: 0.4, frequency: 900 });
      tone({ type: 'triangle', from: 140, to: 70, seconds: 0.1, volume: 0.3 });
    },
    mine() {
      tone({ type: 'square', from: 1900, to: 900, seconds: 0.06, volume: 0.12 });
      noise({ seconds: 0.07, volume: 0.25, frequency: 2400 });
    },
    pickup() {
      tone({ type: 'sine', from: 520, to: 780, seconds: 0.1, volume: 0.2 });
      tone({ type: 'sine', from: 780, to: 1040, seconds: 0.1, volume: 0.16, delay: 0.07 });
    },
    build() {
      tone({ type: 'triangle', from: 220, to: 110, seconds: 0.12, volume: 0.3 });
      noise({ seconds: 0.08, volume: 0.2, frequency: 700, delay: 0.05 });
    },
    eat() {
      noise({ seconds: 0.08, volume: 0.3, frequency: 600 });
      noise({ seconds: 0.08, volume: 0.25, frequency: 500, delay: 0.12 });
    },
    hurt() {
      tone({ type: 'sawtooth', from: 220, to: 90, seconds: 0.25, volume: 0.3 });
      noise({ seconds: 0.15, volume: 0.2, frequency: 500 });
    },
    // -- Suara langkah kaki (prosedural, tanpa file; user 2026-12-01 07:40 WIB).
    // Dipanggil main.js tiap jarak tempuh STEP_DIST saat player jalan.
    // Pasir: desis lembut lowpass rendah + durasi agak panjang.
    // Rumput: ketukan lebih renyah, lowpass lebih tinggi, durasi pendek.
    // Volume PELAN (0.09-0.11 sebelum master 0.5) — di bawah api/angin/SFX.
    // Kaki kiri/kanan bergantian + jitter kecil biar tidak robotik.
    // Mute (M) ikut master, sama seperti SFX lain.
    step(surface = 'grass') {
      stepFoot = 1 - stepFoot;
      const jitter = 0.92 + Math.random() * 0.16;
      const sand = surface === 'sand';
      noise({
        seconds: sand ? 0.11 : 0.07,
        volume: (sand ? 0.11 : 0.09) * (stepFoot ? 1 : 0.9),
        frequency: (sand ? 480 : 980) * jitter,
      });
      tone({
        type: 'sine', from: (sand ? 82 : 105) * jitter, to: 48,
        seconds: 0.07, volume: 0.05,
      });
    },
    growl() {
      tone({ type: 'sawtooth', from: 90, to: 60, seconds: 0.5, volume: 0.16 });
      tone({ type: 'sawtooth', from: 135, to: 95, seconds: 0.4, volume: 0.1, delay: 0.05 });
    },
    howl() {
      tone({ type: 'sine', from: 420, to: 640, seconds: 0.7, volume: 0.12 });
      tone({ type: 'sine', from: 640, to: 380, seconds: 0.8, volume: 0.1, delay: 0.7 });
    },
    // -- Suara setan (prosedural, tanpa file; v = proximity 0..1) --
    // Pocong: "dup" berat tiap mendarat — sine 95->42 Hz + noise lowpass.
    pocongThump(v = 1) {
      const vol = 0.45 * Math.min(1, Math.max(0, v));
      tone({ type: 'sine', from: 95, to: 42, seconds: 0.16, volume: vol });
      noise({ seconds: 0.06, volume: vol * 0.5, frequency: 220 });
    },
    // Kuntilanak: ratapan melengking PELAN — naik-turun + cekikik di puncak.
    // Volume max 0.12 (sengaja kecil, jangan menutupi SFX api/serigala).
    // PENTING (aturan mitos, user 2026-12-01): v yang dikirim ghosts.js
    // SUDAH DIBALIK — v besar = Kuntilanak JAUH, v kecil = dia DEKAT.
    kuntiWail(v = 1) {
      const vol = 0.12 * Math.min(1, Math.max(0, v));
      tone({ type: 'sine', from: 780, to: 1180, seconds: 0.55, volume: vol });
      tone({ type: 'sine', from: 1180, to: 520, seconds: 0.8, volume: vol * 0.9, delay: 0.55 });
      tone({ type: 'sine', from: 1318, to: 880, seconds: 0.35, volume: vol * 0.4, delay: 0.1 });
      [0.62, 0.75, 0.88].forEach((d, i) => tone({
        type: 'sine', from: 1250 - i * 90, to: 980 - i * 60,
        seconds: 0.08, volume: vol * 0.55, delay: d,
      }));
    },
    // Tuyul: cekikikan nakal — 5 blip triangle tinggi naik-turun cepat.
    tuyulGiggle(v = 1) {
      const vol = 0.2 * Math.min(1, Math.max(0, v));
      const seq = [1500, 1780, 1420, 1900, 1600];
      seq.forEach((f, i) => tone({
        type: 'triangle', from: f, to: f * 0.82,
        seconds: 0.07, volume: vol * (1 - i * 0.1), delay: i * 0.09,
      }));
    },
    dayChime() {
      [523, 659, 784, 1046].forEach((f, i) => tone({ type: 'sine', from: f, seconds: 0.35, volume: 0.16, delay: i * 0.09 }));
    },
    nightFall() {
      tone({ type: 'sine', from: 392, to: 196, seconds: 0.6, volume: 0.14 });
      tone({ type: 'sine', from: 294, to: 147, seconds: 0.7, volume: 0.1, delay: 0.15 });
    },
    win() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ type: 'triangle', from: f, seconds: 0.3, volume: 0.2, delay: i * 0.1 }));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tone({ type: 'triangle', from: f, seconds: 0.4, volume: 0.18, delay: i * 0.16 }));
    },
    startNightDrone,
    stopNightDrone,
    // Ambience api/hujan/angin (loop prosedural; level 0..1).
    // Dipakai render.js tiap frame dari campfire.getIntensity() + cuaca.
    setFireLevel,
    setRainLevel,
    setWindLevel,
    get fireLevel() {
      return fireLevel;
    },
  };
}
