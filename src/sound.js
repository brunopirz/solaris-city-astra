// Original score and effects synthesized with Web Audio. No samples or remote
// streams. Each bar contains 16 subdivisions, pitches are MIDI note numbers.
const tracks = [
  { name: 'Rádio desligada' },
  {
    name: 'Brisa 92.3', bpm: 99, swing: .09, wave: 'mallet',
    chords: [[41,57,60,64,67],[40,55,59,62,67],[38,53,57,60,64],[43,55,59,62,65]],
    melody: [2,3,1,0,1,3,2,1,2,3,2,0], notes: [2,5,8,11,14],
    kick: [0,6,10], snare: [4,12], bass: [0,3,8,11,14]
  },
  {
    name: 'Túnel 104.7', bpm: 122, swing: 0, wave: 'neon',
    chords: [[33,57,60,64,71],[41,57,60,64,69],[36,55,60,64,67],[43,55,59,62,69]],
    melody: [0,2,3,1,0,3,1,2,0,1,3,2], notes: [0,2,4,6,8,10,12,14],
    kick: [0,4,8,12], snare: [4,12], bass: [2,6,10,14]
  },
  {
    name: 'Fita 88.1', bpm: 82, swing: .22, wave: 'keys',
    chords: [[39,55,58,62,65],[38,53,57,60,65],[43,55,58,62,69],[36,51,55,58,62]],
    melody: [3,2,1,2,3,1,0,1,2,1,0,2], notes: [0,3,7,10,15],
    kick: [0,7,10], snare: [4,12], bass: [0,6,9,14]
  }
]
const note = n => 440 * 2 ** ((n - 69) / 12)
const clip = n => Math.min(1, Math.max(0, n))
const random = (low, high) => low + Math.random() * (high - low)
const targets = new WeakMap()
const smooth = (parameter, value, time, lag = .07) => {
  if (targets.get(parameter) === value) return
  targets.set(parameter, value)
  parameter.setTargetAtTime(value, time, lag)
}
const motor = {
  bike: [72, 176], sport: [48, 148], police: [52, 143], suv: [37, 106],
  sedan: [45, 118], pickup: [35, 100], truck: [31, 83]
}

export class Sound {
  constructor() {
    this.stations = tracks.map(t => t.name)
    this.volume = .55
    this.music = .55
    this.cooldown = {}
    this.nextStreetSound = 4
  }
  start() {
    if (!globalThis.AudioContext || globalThis.document?.hidden) return
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: 'interactive' })
      this.connect()
      globalThis.document?.addEventListener('visibilitychange', () => {
        if (document.hidden) this.ctx.suspend().catch(() => {})
        else this.start()
      })
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
  }
  gain(value, destination) {
    const g = this.ctx.createGain()
    g.gain.value = value
    g.connect(destination)
    return g
  }
  filter(type, hz, q, destination) {
    const f = this.ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = hz
    f.Q.value = q
    f.connect(destination)
    return f
  }
  source(type, hz) {
    if (type === 'noise') {
      const src = this.ctx.createBufferSource()
      src.buffer = this.noise
      src.loop = true
      return src
    }
    const osc = this.ctx.createOscillator()
    if (this.waves[type]) osc.setPeriodicWave(this.waves[type])
    else osc.type = type
    osc.frequency.value = hz
    return osc
  }
  layer(type, hz, cutoff, filter, pan = 0) {
    const p = this.ctx.createStereoPanner()
    p.pan.value = pan
    p.connect(this.street)
    const volume = this.gain(0, p)
    const tone = this.filter(filter, cutoff, .65, volume)
    const src = this.source(type, hz)
    src.connect(tone)
    if (src.loop) src.start(0, Math.random() * 2)
    else src.start()
    return { gain: volume.gain, pan: p.pan, hz: src.frequency, cutoff: tone.frequency }
  }
  connect() {
    const c = this.ctx
    this.master = this.gain(this.volume, c.destination)
    const limiter = c.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.ratio.value = 5
    limiter.knee.value = 8
    limiter.connect(this.master)
    this.street = this.gain(0, limiter)
    this.effects = this.gain(1, limiter)
    this.score = this.gain(0, limiter)

    const wave = values => c.createPeriodicWave(new Float32Array(values.length), Float32Array.from(values))
    this.waves = {
      mallet: wave([0,1,.04,.02,.26,.03,.1,.01,.08]),
      keys: wave([0,1,.14,.25,.05,.02,.01,.02]),
      neon: wave([0,1,.36,.31,.19,.09,.11,.04,.07,.04]),
      motor: wave([0,.54,.93,.44,.28,.35,.07,.21,.19,.17,.1,.13,.08]),
      hum: wave([0,1,.16,.11,.06,.09,.01,.04])
    }
    this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = random(-1, 1)

    // Short low-passed tape echo for the melody only.
    this.lead = this.gain(1, this.score)
    const delay = c.createDelay()
    delay.delayTime.value = .295
    const returnPath = this.filter('lowpass', 2100, .7, this.score)
    this.lead.connect(this.gain(.24, delay))
    delay.connect(returnPath)
    returnPath.connect(this.gain(.21, delay))

    this.wind = this.layer('noise', 0, 400, 'lowpass', -.14)
    this.surf = this.layer('noise', 0, 900, 'bandpass', .32)
    this.rain = this.layer('noise', 0, 4700, 'bandpass', -.16)
    this.engine = this.layer('motor', 36, 570, 'lowpass')
    this.exhaust = this.layer('motor', 18, 250, 'lowpass')
    this.tyres = this.layer('noise', 0, 680, 'bandpass')
    this.traffic = this.layer('motor', 72, 350, 'lowpass')
    this.siren = this.layer('hum', 740, 1690, 'lowpass')
  }
  // A finite voice with an exponential release. A fresh source per note lets
  // Web Audio schedule the attacks accurately even when a frame is late.
  voice(out, type, time, hz, duration, volume, endHz = hz, attack = .005, pan = 0) {
    const src = this.source(type, hz)
    let dest = out
    if (pan) {
      const p = this.ctx.createStereoPanner()
      p.pan.value = pan
      p.connect(out)
      dest = p
    }
    const env = this.gain(0, dest)
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(volume, time + attack)
    env.gain.exponentialRampToValueAtTime(.0001, time + duration)
    if (type === 'noise') {
      src.connect(this.filter('bandpass', hz, 1.35, env))
      src.start(time, Math.random() * 2)
    } else {
      if (endHz !== hz) {
        src.frequency.setValueAtTime(hz, time)
        src.frequency.exponentialRampToValueAtTime(endHz, time + duration * .63)
      }
      src.connect(env)
      src.start(time)
    }
    src.stop(time + duration + .012)
  }
  fx(name) {
    if (!this.ctx || !this.volume) return
    const t = this.ctx.currentTime + .003
    if (t < (this.cooldown[name] || 0)) return
    this.cooldown[name] = t + (name === 'talk' ? .5 : name === 'foot' ? .12 : .034)
    const v = (type, delay, hz, length, level, end, attack = .003) =>
      this.voice(this.effects, type, t + delay, hz, length, level, end, attack)
    const noise = (delay, hz, length, level) => v('noise', delay, hz, length, level)
    switch (name) {
      case 'door':
        noise(0, 2300, .065, .28)
        v('triangle', .044, 145, .19, .36, 55)
        noise(.043, 390, .21, .44)
        break
      case 'shot':
      case 'far': {
        const k = name === 'far' ? .34 : 1
        noise(0, 3800 * k, .13, .85 * k)
        v('triangle', 0, 185, .235, .53 * k, 47)
        noise(.02, 680, .42, .58 * k)
        noise(.09, 1150, .39, .19 * k)
        break
      }
      case 'hit':
        v('hum', 0, 136, .22, .38, 46)
        noise(.006, 980, .12, .39)
        break
      case 'talk': {
        const f = random(115, 205)
        for (let i = 0; i < 3; i++) {
          const pitch = f * [1,.91,1.08][i]
          v('neon', i * .116, pitch, .186, .052, pitch * (i === 1 ? 1.23 : .85), .045)
          noise(i * .116, 1200, .06, .041)
        }
        break
      }
      case 'load':
        for (const at of [0,.17,.48,.56]) {
          noise(at, 2700, .068, .28)
          v('triangle', at, 650, .06, .086, 235)
        }
        break
      case 'crash':
        v('motor', 0, 118, .58, .5, 28)
        noise(0, 650, .65, .83)
        for (let i = 0; i < 7; i++) noise(i * .04, random(2100,6800), .14, .19)
        break
      case 'win':
      case 'step':
        ;(name === 'win' ? [60,64,67,71,74,79] : [69,76]).forEach((n,i) =>
          v('mallet', i * .085, note(n), .66, .108))
        break
      case 'foot':
        noise(0, random(440,900), .13, .166)
        v('sine', .007, random(85,123), .114, .09, 55)
        break
      case 'jump':
        noise(0, 720, .23, .27)
        v('triangle', 0, 110, .2, .085, 225)
        break
      case 'click':
        v('keys', 0, 720, .063, .07, 530)
        break
    }
  }
  playNote(i, t, interval, station, ambient, level) {
    const track = tracks[station]
    const bar = Math.floor(i / 16)
    const beat = i % 16
    const chord = track.chords[bar % 4]
    const phrase = Math.floor(bar / 4) % 4
    const strong = !ambient || level > 0
    const v = (type, hz, length, level, end, attack, pan) =>
      this.voice(this.score, type, t, hz, length, level, end, attack, pan)
    const index = track.notes.indexOf(beat)
    if (index >= 0 && (!ambient || (bar % 4 === 3 && index % 2 === 0))) {
      const degree = track.melody[(index + bar * 3 + phrase) % track.melody.length]
      const hz = note(chord[degree + 1] + (station === 2 && phrase === 1 ? 0 : 12))
      if (phrase !== 3 || index % 2 === 0) {
        this.voice(this.lead, track.wave, t, hz, station === 2 ? .34 : .84,
          station === 2 ? .056 : .085, hz, .012, index % 2 ? -.17 : .17)
      }
    }
    if (beat === 0 || (!ambient && station === 1 && beat === 7)) {
      const duration = (ambient ? 32 : station === 1 ? 9 : 21) * interval
      for (let j = 1; j <= 4; j++) {
        const hz = note(chord[j])
        v('keys', hz, duration, ambient ? .045 : .038, hz, ambient ? .55 : .04, j % 2 ? -.4 : .4)
      }
    }
    if (strong ? track.bass.includes(beat) : beat === 0) {
      const hz = note(chord[0] + (beat === 14 ? 12 : beat === 6 ? 7 : 0))
      v('hum', hz, interval * (strong ? 5 : 18), strong ? .175 : .10, hz, strong ? .009 : .22)
    }
    if (!strong) return
    if (track.kick.includes(beat) || (level && beat % 4 === 0)) v('sine', 152, .32, .31, 40)
    if (track.snare.includes(beat)) {
      v('noise', 2400, .23, .18)
      v('triangle', 182, .14, .09, 125)
    }
    if (beat % 4 === 2 || phrase === 2 && beat % 2 === 0 || level > 2) {
      v('noise', 6950, beat === 14 ? .14 : .056, beat % 2 ? .038 : .084)
    }
    if (station === 1 && [3,9,15].includes(beat)) v('sine', 371, .135, .061, 295)
    if (level > 0 && beat % 2 === 1) {
      const hz = note(chord[0] + (beat % 4 === 1 ? 24 : 19))
      v('neon', hz, interval * 1.65, .04 + level * .006, hz, .006)
    }
  }
  schedule(g, t, active) {
    // Off disables the car radio. On foot the score follows the sun.
    const ambient = !g.car
    const station = ambient ? (g.night > .5 ? 3 : 1) : g.data.radio
    const enabled = active && station && this.music > 0 && this.volume > 0
    smooth(this.score.gain, enabled ? this.music * (ambient && !g.level ? .62 : 1) : 0, t, .09)
    if (!enabled) {
      this.next = t + .035
      return
    }
    const track = tracks[station]
    const key = station + (ambient ? 'a' : 'r')
    if (key !== this.track) {
      this.track = key
      this.beat = 0
      this.next = t + .015
    }
    const interval = 15 / (ambient ? (g.level ? 116 : 78) : track.bpm)
    if (this.next < t) this.next = t + .012
    while (this.next < t + .22) {
      const t0 = this.next + (this.beat % 2 ? interval * track.swing : 0)
      this.playNote(this.beat++, t0, interval, station, ambient, g.level)
      this.next += interval
    }
  }
  update(g, dt) {
    this.volume = clip(g.settings.volume / 100)
    this.music = clip(g.settings.music / 100)
    if (!this.ctx) return
    const t = this.ctx.currentTime
    // Avoid feeding redundant automation points at very high refresh rates.
    if (this.last != null && t - this.last < .016) return
    this.last = t
    const active = g.ui.mode === 'play'
    smooth(this.master.gain, this.volume, t, this.volume ? .052 : .014)
    smooth(this.street.gain, active && this.volume ? 1 : 0, t)
    this.schedule(g, t, active || g.ui.mode === 'intro')
    if (!active || this.volume === 0) return
    const p = g.pos
    const car = g.car
    const speed = car ? Math.abs(car.speed) : 0
    const [idle, band] = motor[car?.type] || motor.sedan
    // The revs dip briefly at the next gear threshold.
    const gear = Math.min(4, Math.floor(speed / 9))
    const rev = Math.min(1, .16 * gear + (speed - gear * 9) / 14)
    const hz = idle + band * rev + Math.sin(t * 11) * .7
    const level = car?.hp > 0 ? .085 + rev * .11 : 0
    smooth(this.engine.hz, hz, t)
    smooth(this.engine.cutoff, 380 + rev * 1050, t)
    smooth(this.engine.gain, level, t)
    smooth(this.exhaust.hz, hz * .503, t)
    smooth(this.exhaust.gain, level * .66, t)
    smooth(this.tyres.gain, clip(speed / 40) * (g.data.rain ? .31 : .16), t)
    const sea = clip((p.x - 270) / 145)
    const wave = .55 + .45 * Math.sin(t * 1.26)
    smooth(this.surf.cutoff, 680 + wave * 850, t, .3)
    smooth(this.surf.gain, sea * (.055 + .125 * wave), t, .3)
    smooth(this.wind.gain, .12 + speed * .003, t)
    smooth(this.rain.gain, g.data.rain ? (car ? .057 : .106) : 0, t, .38)

    let nearest, distance = 58, police = 90
    for (const other of g.fleet.list) {
      if (other === car) continue
      const d = Math.hypot(p.x - other.x, p.z - other.z)
      if (other.speed > 1 && d < distance) {
        nearest = other
        distance = d
      }
      if (other.mode === 'cop' || other.mode === 'block') police = Math.min(police, d)
    }
    smooth(this.traffic.gain, .117 * (1 - distance / 58) ** 2, t, .17)
    if (nearest) {
      const yaw = g.yaw || 0
      const side = (nearest.x - p.x) * Math.cos(yaw) + (nearest.z - p.z) * Math.sin(yaw)
      smooth(this.traffic.hz, 48 + nearest.speed * 4.5, t)
      smooth(this.traffic.pan, .86 * side / Math.max(4, distance), t)
    }
    smooth(this.siren.hz, 795 + 240 * Math.sin(t * (g.level > 3 ? 10 : 3)), t, .04)
    smooth(this.siren.gain, g.level > 0 ? .058 * (1 - police / 90) : 0, t)

    if (t >= this.nextStreetSound) {
      this.nextStreetSound = t + random(5, 13)
      if (nearest && distance < 24 && Math.random() < .53) {
        for (const f of [289,365]) this.voice(this.street, 'neon', t + .01, f, .42, .031, f, .08)
      } else if (!g.data.rain && !car) {
        const night = g.night > .4
        for (let i = 0; i < (night ? 4 : 2); i++) {
          this.voice(this.street, 'sine', t + .01 + i * .124,
            night ? 3600 : 1900 + i * 300, .14, .009, night ? 3710 : 2980, .02, -.53)
        }
      }
    }
  }
}
