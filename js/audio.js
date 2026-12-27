// 沖縄バス鉄 - Web Audio API 琉球音階BGM＆効果音エンジン
window.OkinawaBusTetsu = window.OkinawaBusTetsu || {};

(function (ns) {
  function SoundEngine() {
    this.ctx = null;
    this.enabled = true;
    this.bgmEnabled = true;
    this.bgmMode = 'normal';
    this.loading = {};
    this.offsets = {};
    this.music = null;
    this.pending = null;
  }

  SoundEngine.prototype.init = function () {
    // iPhone・iPad：消音モードでも、音楽アプリと同じように鳴らす（対応している版の iOS だけ）
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    if (!this.ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.effects = this.ctx.createGain();
        this.effects.connect(this.ctx.destination);
      }
    }
    if (this.ctx && !document.hidden && /suspended|interrupted/.test(this.ctx.state)) {
      this.ctx.resume();
    }
  };

  SoundEngine.prototype.playTone = function (freq, duration, type, volume, delay, slideTo) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    var now = this.ctx.currentTime + (delay || 0);
    var osc = this.ctx.createOscillator();
    var gain = this.ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    var vol = volume || 0.14;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.effects);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  };

  SoundEngine.prototype.playNoise = function (duration, volume, delay) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    var now = this.ctx.currentTime + (delay || 0);
    var bufferSize = Math.floor(this.ctx.sampleRate * duration);
    var buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    var noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    var filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1200;

    var gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.effects);
    noise.start(now);
  };

  // file:// でも鳴らせるよう、必要になった曲だけスクリプトとして読み込む。
  SoundEngine.prototype.decodeTrack = function (mode, data) {
    var bytes = Uint8Array.from(atob(data), function (c) { return c.charCodeAt(0); });
    var job = this.loading[mode];
    this.ctx.decodeAudioData(bytes.buffer, job.resolve, job.reject);
  };

  SoundEngine.prototype.track = function (mode) {
    if (!this.loading[mode]) {
      var job = this.loading[mode] = {};
      job.ready = new Promise(function (resolve, reject) {
        job.resolve = resolve;
        job.reject = reject;
        var script = document.createElement('script');
        script.src = 'assets/music/' + mode + '.js';
        script.onerror = reject;
        script.onload = function () { script.remove(); };
        document.head.appendChild(script);
      });
    }
    return this.loading[mode].ready;
  };

  SoundEngine.prototype.fadeOut = function (seconds) {
    var old = this.music;
    if (!old) return;
    var now = this.ctx.currentTime, level = old.volume.gain;
    level.cancelScheduledValues(now);
    level.setValueAtTime(level.value, now);
    level.linearRampToValueAtTime(0, now + seconds);
    this.offsets[old.mode] = (now - old.start) % old.source.buffer.duration;
    old.source.stop(now + seconds);
    this.music = null;
  };

  SoundEngine.prototype.startBgm = async function (mode) {
    this.bgmMode = mode;
    if (!this.bgmEnabled || this.pending === mode) return;
    this.init();
    if (!this.ctx) return;
    this.pending = null;
    if (this.music && this.music.mode === mode) return;
    this.pending = mode;
    try {
      var buffer = await this.track(mode);
      if (this.pending !== mode) return;
      var ctx = this.ctx, now = ctx.currentTime;
      var source = ctx.createBufferSource(), volume = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.connect(volume);
      volume.connect(ctx.destination);
      var offset = this.offsets[mode] || 0;
      this.fadeOut(.45);
      volume.gain.setValueAtTime(0, now);
      volume.gain.linearRampToValueAtTime(.36, now + .5);
      source.start(now, offset);
      this.music = {source:source, volume:volume, mode:mode, start:now-offset};
    } catch (e) {
      delete this.loading[mode];
      if (this.pending === mode && ns.game) ns.game.showToast('曲を読み込めませんでした。BGMを入れ直してください');
    } finally {
      if (this.pending === mode) this.pending = null;
    }
  };

  SoundEngine.prototype.stopBgm = function () {
    this.pending = null;
    this.fadeOut(.09);
  };

  SoundEngine.prototype.toggleBgm = function () {
    this.bgmEnabled = !this.bgmEnabled;
    if (this.bgmEnabled) this.startBgm(this.bgmMode);
    else this.stopBgm();
    return this.bgmEnabled;
  };

  SoundEngine.prototype.toggleEffects = function () {
    this.enabled = !this.enabled;
    if (this.effects) this.effects.gain.value = this.enabled ? 1 : 0;
    if (this.enabled) this.click();
    return this.enabled;
  };

  // 乗車ベル、ドアの空気音、発車時の低いうなり
  SoundEngine.prototype.bus = function () {
    this.playTone(880, .16, 'sine', .105);
    this.playTone(660, .24, 'sine', .09, .1);
    this.playNoise(.32, .09, .18);
    this.playTone(82, .52, 'triangle', .12, .28, 169);
  };
  SoundEngine.prototype.taxi = function () {
    [0, .17].forEach(function (t) {
      this.playTone(415, .14, 'square', .04, t);
      this.playTone(523, .14, 'triangle', .09, t);
    }, this);
  };
  SoundEngine.prototype.applause = function () {
    for (var i = 0; i < 58; i++) this.playNoise(.09, .04 + Math.random() * .06, Math.random() * 1.65);
    this.playTone(1050, .45, 'sine', .065, .2, 1750);
    this.playTone(1750, .32, 'sine', .04, .64, 1150);
  };

  // === 効果音 ===
  SoundEngine.prototype.horn = function () {
    this.playTone(155, 0.7, 'sawtooth', 0.07, 0);
    this.playTone(196, 0.7, 'sawtooth', 0.05, 0);
  };
  SoundEngine.prototype.plane = function () {
    this.playNoise(1.3, 0.12, 0);
    this.playTone(180, 1.1, 'sawtooth', 0.05, 0, 720);
  };
  SoundEngine.prototype.stamp = function () {
    this.playTone(240, 0.07, 'square', 0.1, 0, 120);
    this.playTone(1046.5, 0.12, 'triangle', 0.1, 0.08);
  };
  SoundEngine.prototype.drum = function () {
    this.playTone(170, 0.2, 'sine', 0.3, 0, 60);
    this.playNoise(0.07, 0.12, 0);
  };
  SoundEngine.prototype.paddle = function () {
    this.playNoise(0.07, 0.1, 0);
    this.playTone(300 + Math.random() * 60, 0.05, 'triangle', 0.08);
  };
  SoundEngine.prototype.click = function () {
    this.playTone(660, 0.06, 'sine', 0.1);
  };

  SoundEngine.prototype.diceTick = function () {
    this.playTone(420 + Math.random() * 280, 0.05, 'square', 0.06);
  };

  SoundEngine.prototype.diceDone = function () {
    this.playTone(523.25, 0.1, 'triangle', 0.14, 0);
    this.playTone(783.99, 0.18, 'triangle', 0.14, 0.07);
  };

  SoundEngine.prototype.step = function (stepIndex) {
    var base = 440 + ((stepIndex || 0) % 5) * 45;
    this.playTone(base, 0.08, 'triangle', 0.12, 0, base * 1.15);
  };

  SoundEngine.prototype.plus = function () {
    var notes = [523.25, 659.25, 783.99, 1046.50];
    for (var i = 0; i < notes.length; i++) {
      this.playTone(notes[i], 0.16, 'triangle', 0.13, i * 0.07);
    }
  };

  SoundEngine.prototype.minus = function () {
    this.playTone(330, 0.2, 'sawtooth', 0.09, 0, 220);
    this.playTone(220, 0.35, 'sawtooth', 0.09, 0.18, 130);
  };

  SoundEngine.prototype.card = function () {
    this.playTone(587.33, 0.1, 'sine', 0.13, 0);
    this.playTone(783.99, 0.1, 'sine', 0.13, 0.08);
    this.playTone(1174.66, 0.25, 'triangle', 0.14, 0.16);
  };

  SoundEngine.prototype.buy = function () {
    this.playTone(523.25, 0.09, 'triangle', 0.13, 0);
    this.playTone(659.25, 0.09, 'triangle', 0.13, 0.07);
    this.playTone(783.99, 0.12, 'triangle', 0.14, 0.14);
    this.playTone(1046.50, 0.28, 'sine', 0.15, 0.22);
  };

  SoundEngine.prototype.monopoly = function () {
    var fanfare = [523.25, 659.25, 698.46, 783.99, 987.77, 1046.50];
    for (var i = 0; i < fanfare.length; i++) {
      this.playTone(fanfare[i], 0.22, 'triangle', 0.15, i * 0.08);
    }
    this.playTone(1318.51, 0.5, 'sine', 0.14, 0.5);
  };

  SoundEngine.prototype.goal = function () {
    // 琉球カチャーシー風祝賀ファンファーレ
    var seq = [
      [523.25, 0], [659.25, 0.09], [783.99, 0.18], [1046.50, 0.27],
      [987.77, 0.42], [1046.50, 0.52], [1318.51, 0.65]
    ];
    for (var i = 0; i < seq.length; i++) {
      this.playTone(seq[i][0], 0.26, 'triangle', 0.16, seq[i][1]);
    }
    this.playNoise(0.15, 0.06, 0.27);
    this.playNoise(0.2, 0.07, 0.65);
  };

  SoundEngine.prototype.binbou = function () {
    this.playTone(392, 0.18, 'sawtooth', 0.08, 0, 293.66);
    this.playTone(293.66, 0.18, 'sawtooth', 0.08, 0.18, 220);
    this.playTone(196, 0.35, 'triangle', 0.12, 0.36, 146.83);
  };

  SoundEngine.prototype.typhoon = function () {
    this.playNoise(0.7, 0.15, 0);
    this.playTone(150, 0.5, 'sawtooth', 0.13, 0.05, 70);
    this.playTone(110, 0.4, 'square', 0.1, 0.35, 55);
  };

  SoundEngine.prototype.settlement = function () {
    var notes = [392.00, 493.88, 587.33, 783.99, 987.77, 1046.50];
    for (var i = 0; i < notes.length; i++) {
      this.playTone(notes[i], 0.24, 'triangle', 0.14, i * 0.09);
    }
  };

  // ---------- 演出用の音 ----------
  SoundEngine.prototype.blip = function (n) { this.playTone(520 + (n || 0) % 5 * 60, 0.05, 'triangle', 0.09); this.playTone(640 + (n || 0) % 5 * 60, 0.06, 'triangle', 0.08, 0.07); };
  SoundEngine.prototype.coin = function () { this.playTone(1180 + Math.random() * 120, 0.05, 'square', 0.045); };
  SoundEngine.prototype.dieLand = function () { this.playNoise(0.05, 0.12); this.playTone(180, 0.07, 'square', 0.08, 0, 110); };
  SoundEngine.prototype.don = function () { this.playTone(120, 0.32, 'sine', 0.3, 0, 48); this.playNoise(0.08, 0.12); };
  SoundEngine.prototype.drumroll = function (sec) { for (var t = 0; t < sec; t += 0.055) this.playNoise(0.04, 0.025 + 0.07 * t / sec, t); };
  SoundEngine.prototype.thunder = function () { this.playNoise(0.12, 0.28); this.playNoise(0.9, 0.16, 0.1); this.playTone(80, 0.8, 'sawtooth', 0.12, 0.05, 36); };
  SoundEngine.prototype.chime = function () { [784, 659, 523, 784].forEach(function (f, i) { this.playTone(f, 0.28, 'sine', 0.12, i * 0.16); }, this); };
  SoundEngine.prototype.whistle = function () { this.playTone(740, 0.5, 'square', 0.05); this.playTone(932, 0.5, 'square', 0.05); this.playTone(740, 0.7, 'square', 0.05, 0.62); this.playTone(932, 0.7, 'square', 0.05, 0.62); };
  SoundEngine.prototype.moo = function () { this.playTone(150, 0.75, 'sawtooth', 0.09, 0, 105); };
  // 到着のファンファーレ（琉球音階：ド・ミ・ファ・ソ・シ）
  SoundEngine.prototype.fanfare = function () {
    var s = [[523, 0, .14], [523, .15, .14], [523, .3, .14], [698, .45, .3], [784, .78, .14], [698, .93, .14], [784, 1.08, .14], [988, 1.23, .3], [1047, 1.6, .7], [784, 2.35, .14], [988, 2.5, .14], [1047, 2.65, .14], [1319, 2.8, .7]];
    s.forEach(function (n) { this.playTone(n[0], n[2] + 0.08, 'triangle', 0.17, n[1]); this.playTone(n[0] / 2, n[2] + 0.08, 'square', 0.045, n[1]); }, this);
    for (var i = 0; i < 14; i++) { this.playNoise(0.05, i % 2 ? 0.05 : 0.1, i * 0.25); if (i % 4 === 0) this.playTone(110, 0.16, 'sine', 0.22, i * 0.25, 60); }
    for (var k = 0; k < 6; k++) this.playNoise(0.35, 0.05, 0.4 + k * 0.5);
  };

  ns.sound = new SoundEngine();
  function resumeAudio() {
    if (ns.sound.ctx && !document.hidden && ns.sound.ctx.state !== 'running') ns.sound.init();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && ns.sound.ctx) ns.sound.ctx.suspend();
    else resumeAudio();
  });
  ['pointerdown', 'touchend', 'keydown'].forEach(function (name) {
    document.addEventListener(name, resumeAudio, true);
  });
})(window.OkinawaBusTetsu);
