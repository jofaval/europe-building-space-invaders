const hz = note => 440 * 2 ** ((note - 69) / 12);
const BEAT = 60 / 112;
const ROOTS = [50, 50, 46, 46, 53, 53, 48, 48];
const LEAD = [
  12,null,null,7,10,null,7,null, 3,null,5,null,7,null,null,null,
  10,null,12,null,15,null,null,12, 7,null,null,null,5,null,3,null,
];

export class Sound {
  constructor(settings, report) {
    this.settings = settings;
    this.report = report;
    this.ctx = null;
    this.timer = null;
    this.step = 0;
  }

  async unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) {
      this.report('Este navegador no admite audio sintetizado.');
      return false;
    }
    try {
      if (!this.ctx) {
        this.ctx = new Context();
        const c = this.ctx;
        this.master = c.createGain();
        const limiter = c.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.ratio.value = 6;
        this.master.connect(limiter).connect(c.destination);
        this.music = c.createGain();
        this.fx = c.createGain();
        this.music.gain.value = 0;
        this.fx.connect(this.master);
        this.music.connect(this.master);
        this.echo = c.createDelay(.6);
        this.echo.delayTime.value = BEAT * .75;
        const feedback = c.createGain(); feedback.gain.value = .19;
        this.echo.connect(feedback).connect(this.echo);
        const wet = c.createGain(); wet.gain.value = .20;
        this.echo.connect(wet).connect(this.music);
        this.buffer = c.createBuffer(1, Math.ceil(c.sampleRate * .5), c.sampleRate);
        const data = this.buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        this.levels();
      }
      if (this.ctx.state !== 'running') await this.ctx.resume();
      return this.ctx.state === 'running';
    } catch (error) {
      console.warn('No se pudo iniciar Web Audio:', error);
      this.report('Audio no disponible. Puedes seguir jugando sin sonido.');
      return false;
    }
  }

  levels() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.settings.muted ? 0 : .76, t, .018);
    this.fx.gain.setTargetAtTime(this.settings.effects, t, .02);
    this.music.gain.setTargetAtTime(this.timer !== null ? this.settings.music * .68 : 0, t, .025);
  }

  tone(type, from, to, start, duration, level, bus, pan = 0, echo = false, attack = .006) {
    const c = this.ctx;
    const osc = c.createOscillator(), envelope = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(18, to), start + duration);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(level, start + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
    osc.connect(envelope);
    let tail = envelope;
    if (pan && c.createStereoPanner) {
      tail = c.createStereoPanner(); tail.pan.value = pan;
      envelope.connect(tail);
    }
    tail.connect(bus);
    if (echo) tail.connect(this.echo);
    osc.onended = () => { osc.disconnect(); envelope.disconnect(); if (tail !== envelope) tail.disconnect(); };
    osc.start(start); osc.stop(start + duration + .01);
  }

  noise(start, duration, level, bus, cut = 2400, high = false) {
    const c = this.ctx, src = c.createBufferSource(), gain = c.createGain(), filter = c.createBiquadFilter();
    src.buffer = this.buffer;
    filter.type = high ? 'highpass' : 'lowpass';
    filter.frequency.setValueAtTime(cut, start);
    if (!high) filter.frequency.exponentialRampToValueAtTime(170, start + duration);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(level,start+.003);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    src.connect(filter).connect(gain).connect(bus);
    src.onended = () => { src.disconnect(); filter.disconnect(); gain.disconnect(); };
    src.start(start);src.stop(start+duration);
  }

  effect(kind, x = 320) {
    if (!this.ctx || this.ctx.state !== 'running' || this.settings.muted || !this.settings.effects) return;
    const t=this.ctx.currentTime, pan=(x/320-1)*.52;
    if (kind==='shot') {
      this.tone('triangle',1090,208,t,.112,.235,this.fx,pan);
      this.tone('square',540,128,t+.004,.07,.042,this.fx,pan);
    } else if (kind==='kill' || kind==='hit') {
      const big=kind==='hit';
      this.noise(t,big?.41:.21,big?.55:.35,this.fx,big?3200:2200);
      this.tone('triangle',big?153:216,38,t,big?.48:.23,.38,this.fx,pan);
      this.tone('sawtooth',big?280:420,62,t,.12,.08,this.fx,pan);
    } else {
      const notes=kind==='over'?[62,57,53,50]:kind==='clear'?[62,65,69,74]:[62,69,74];
      notes.forEach((n,i)=>this.tone('triangle',hz(n),hz(n),t+i*.085,.15,.22,this.fx));
    }
  }

  noteStep(n, t) {
    const beat = n % 16, bar = Math.floor(n / 16) % 8, root = ROOTS[bar];
    const third = bar < 2 ? 3 : 4;
    if (!(beat % 4)) this.tone('sine',118,37,t,.21,.56,this.music);
    if (beat===4 || beat===12) this.noise(t,.125,.23,this.music,2600);
    if (beat%2===0) this.noise(t+.007,beat%4===2?.071:.038,.07,this.music,6800,true);
    if ([0,3,6,8,11,14].includes(beat)) {
      const f=hz(root-12+(beat===14?7:0));
      this.tone('triangle',f,f,t,BEAT*.65,.44,this.music);
    }
    if(beat===0){
      for(const interval of [0,third,7]){
        const f=hz(root+interval);
        this.tone('triangle',f,f*1.001,t,BEAT*3.7,.105,this.music,interval===0?-.3:.3,false,.10);
      }
    }
    if (!(n%2)) {
      const arp=[0,7,12,third+12,7,third,12,7][(n/2)%8];
      const f=hz(root+12+arp);
      this.tone('sine',f,f,t,BEAT*.45,.09,this.music,n%4?-.36:.36,true);
    }
    const lead=LEAD[n%32];
    if(lead!=null){
      const f=hz(root+12+lead);
      this.tone('triangle',f,f,t,BEAT*.72,.165,this.music,-.12,true,.015);
    }
  }

  setMusic(on) {
    if (!this.ctx) return;
    if (!on) {
      if (this.timer !== null) clearInterval(this.timer);
      this.timer = null; this.levels(); return;
    }
    if (this.timer !== null || this.ctx.state !== 'running') return;
    this.next = this.ctx.currentTime + .025;
    const schedule = () => {
      if (this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      // Skip a suspended tab's backlog instead of scheduling a burst of notes.
      if (this.next < now - .15) this.next = now + .01;
      while (this.next < now + .13) {
        this.noteStep(this.step++, this.next);
        this.next += BEAT / 4;
      }
    };
    this.timer = setInterval(schedule, 45);
    this.levels(); schedule();
  }
}
