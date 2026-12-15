import {
  AUDIO_ADRIANA_SFX_URL,
  AUDIO_ARDILLA_PUTA_URL,
  AUDIO_DONAS_URL,
  AUDIO_DUD_URL,
  AUDIO_HOMERO_CANTA_URL,
  AUDIO_HOMERO_ROCHAS_URL,
  AUDIO_TUNG_URL,
} from '../data/gameData';
import type { CharacterId, CustomAssetOverrides } from '../types/game';

const ALL_CHARACTERS: CharacterId[] = ['tung', 'homero', 'dud', 'donas', 'bart'];

/**
 * Real-Meme Audio Engine for Five Nights at Shitpost's 2.
 * Uses the user's actual MP3 tracks cleanly (raw/unmodified for songs,
 * plus a true Web Audio pitch-shifted chipmunk filter ("voz de ardilla")
 * on "que_chingados_estas_haciendo__PUTAA__.mp3" for Prepucio Lopez).
 * Any custom MP3/MP4 uploaded in Estudio de Memes overrides the defaults seamlessly.
 */
class FnafAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume = 0.75;
  private overrides: CustomAssetOverrides | null = null;

  // Subtle office ambience (desk fan + flashlight hum)
  private fanNode: AudioBufferSourceNode | null = null;
  private fanGain: GainNode | null = null;
  private lightHumOsc: OscillatorNode | null = null;
  private lightHumGain: GainNode | null = null;

  // Raw looping HTMLAudioElements per character (unmodified songs!)
  private loopTracks: Partial<Record<CharacterId, HTMLAudioElement>> = {};
  private activePreviewAudio: HTMLAudioElement | null = null;
  private activeOneShotSources: Set<AudioBufferSourceNode> = new Set();

  // Decoded Web Audio buffer cache (used for chipmunk filter, clip slicing & jumpscare FX)
  private bufferCache: Map<string, AudioBuffer> = new Map();
  private bufferLoads: Map<string, Promise<AudioBuffer | null>> = new Map();
  private distortionCurveCache: Map<number, Float32Array<ArrayBuffer>> = new Map();
  private previewToken = 0;

  // Cooldown trackers for Prepucio Lopez one-shot meme lines
  private lastBartVentLineAt = 0;
  private lastBartOfficeLineAt = 0;
  private wasBartInOffice = false;

  private isGameplayActive = false;

  public setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
    Object.values(this.loopTracks).forEach((audio) => {
      if (audio) {
        const activeFlag = audio.dataset.active === '1';
        audio.volume = activeFlag ? this.volume : 0;
      }
    });
    if (this.activePreviewAudio) {
      this.activePreviewAudio.volume = this.volume;
    }
  }

  public setAssetOverrides(overrides: CustomAssetOverrides): void {
    this.overrides = overrides;
    ALL_CHARACTERS.forEach((id) => {
      const existing = this.loopTracks[id];
      const nextUrl = this.resolveProximityLoopUrl(id);
      if (existing && existing.dataset.srcUrl !== nextUrl) {
        existing.pause();
        delete this.loopTracks[id];
      }
    });
  }

  private resolveProximityLoopUrl(id: CharacterId): string | null {
    const custom = this.overrides?.[id]?.proximityAudioUrl;
    if (custom) return custom;
    switch (id) {
      case 'donas':
        return AUDIO_DONAS_URL;
      case 'tung':
        return AUDIO_TUNG_URL;
      case 'homero':
        return AUDIO_HOMERO_ROCHAS_URL;
      case 'dud':
        return AUDIO_DUD_URL;
      case 'bart':
        // Prepucio Lopez uses sliced meme clips & chipmunk voice by default unless overridden
        return null;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private preloadBuffers(): void {
    void this.loadAudioBuffer(AUDIO_ARDILLA_PUTA_URL);
    void this.loadAudioBuffer(AUDIO_ADRIANA_SFX_URL);
    void this.loadAudioBuffer(AUDIO_HOMERO_CANTA_URL);
    void this.loadAudioBuffer(AUDIO_DONAS_URL);
    void this.loadAudioBuffer(AUDIO_DUD_URL);
  }

  private getDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
    const key = Math.round(amount);
    const cached = this.distortionCurveCache.get(key);
    if (cached) return cached;

    const k = Math.max(0, amount);
    const samples = 44100;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    this.distortionCurveCache.set(key, curve);
    return curve;
  }

  private async loadAudioBuffer(url: string): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(url);
    if (cached) return cached;

    const inFlight = this.bufferLoads.get(url);
    if (inFlight) return inFlight;

    const ctx = this.ensureContext();
    if (!ctx) return null;

    const promise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.bufferCache.set(url, decoded);
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        this.bufferLoads.delete(url);
      });

    this.bufferLoads.set(url, promise);
    return promise;
  }

  /**
   * Plays an AudioBuffer slice through Web Audio API with optional pitch/speed shift,
   * bass boost, and shitpost overdrive distortion.
   */
  private playBufferClip(
    url: string,
    opts: {
      offset?: number;
      duration?: number;
      playbackRate?: number;
      gain?: number;
      distortion?: number;
      bassBoostDb?: number;
      token?: number;
    } = {}
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const startPlayback = (buffer: AudioBuffer | null) => {
      if (!buffer || !this.ctx || !this.masterGain) return;
      if (opts.token !== undefined && opts.token !== this.previewToken) return;
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.playbackRate.value = opts.playbackRate ?? 1.0;

        const nodesToCleanup: AudioNode[] = [src];
        let tail: AudioNode = src;

        if (opts.bassBoostDb && opts.bassBoostDb > 0) {
          const lowShelf = this.ctx.createBiquadFilter();
          lowShelf.type = 'lowshelf';
          lowShelf.frequency.value = 185;
          lowShelf.gain.value = opts.bassBoostDb;
          tail.connect(lowShelf);
          tail = lowShelf;
          nodesToCleanup.push(lowShelf);
        }

        if (opts.distortion && opts.distortion > 0) {
          const shaper = this.ctx.createWaveShaper();
          shaper.curve = this.getDistortionCurve(opts.distortion);
          shaper.oversample = '2x';
          tail.connect(shaper);
          tail = shaper;
          nodesToCleanup.push(shaper);

          const limiter = this.ctx.createDynamicsCompressor();
          limiter.threshold.value = -10;
          limiter.knee.value = 6;
          limiter.ratio.value = 12;
          limiter.attack.value = 0.003;
          limiter.release.value = 0.12;
          tail.connect(limiter);
          tail = limiter;
          nodesToCleanup.push(limiter);
        }

        const g = this.ctx.createGain();
        g.gain.value = opts.gain ?? 1.0;
        tail.connect(g);
        g.connect(this.masterGain);
        nodesToCleanup.push(g);

        this.activeOneShotSources.add(src);
        src.onended = () => {
          this.activeOneShotSources.delete(src);
          nodesToCleanup.forEach((node) => {
            try {
              node.disconnect();
            } catch {
              // ignore
            }
          });
        };

        const offset = Math.max(0, Math.min(buffer.duration - 0.05, opts.offset ?? 0));
        if (opts.duration && opts.duration > 0) {
          const safeDur = Math.min(opts.duration, buffer.duration - offset);
          src.start(0, offset, safeDur);
        } else {
          src.start(0, offset);
        }
      } catch {
        // ignore decode/playback edge cases
      }
    };

    const cached = this.bufferCache.get(url);
    if (cached) {
      startPlayback(cached);
    } else {
      void this.loadAudioBuffer(url).then(startPlayback);
    }
  }

  /**
   * Plays "¿Qué chingados estás haciendo, puta?!" with authentic chipmunk ("voz de ardilla") filter!
   * Clips 0.0s–7.25s (the voice + slaps) at 1.68x pitch/speed (~4.3s chipmunk clip).
   */
  public playChipmunkPutaClip(token?: number): void {
    this.playBufferClip(AUDIO_ARDILLA_PUTA_URL, {
      offset: 0,
      duration: 7.25,
      playbackRate: 1.68,
      gain: 1.05,
      token,
    });
  }

  /** Real Vine Boom sliced cleanly from 7.55s–10.4s of the uploaded clip */
  public playVineBoom(token?: number): void {
    const cached = this.bufferCache.get(AUDIO_ARDILLA_PUTA_URL);
    if (cached) {
      this.playBufferClip(AUDIO_ARDILLA_PUTA_URL, {
        offset: 7.55,
        duration: 2.6,
        playbackRate: 1.0,
        gain: 0.95,
        token,
      });
      return;
    }
    // Kick off preload and play quick bass impact fallback on very first frame
    void this.loadAudioBuffer(AUDIO_ARDILLA_PUTA_URL);
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  /** Plays "¿Qué significa el bro respeta?" slice (2.25s–6.35s) for Prepucio Lopez approaching */
  public playBroRespetaClip(token?: number): void {
    this.playBufferClip(AUDIO_ADRIANA_SFX_URL, {
      offset: 2.25,
      duration: 4.1,
      playbackRate: 1.0,
      gain: 0.95,
      token,
    });
  }

  /** Plays "¡ADRIANA SALTE!" scream slice (0.0s–2.2s) with mild jumpscare punch */
  public playAdrianaSalteClip(token?: number): void {
    this.playBufferClip(AUDIO_ADRIANA_SFX_URL, {
      offset: 0,
      duration: 2.2,
      playbackRate: 1.0,
      gain: 1.0,
      distortion: 26,
      bassBoostDb: 8,
      token,
    });
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 2): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public startGameplayAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.stopGameplayAmbience();
    this.isGameplayActive = true;
    this.wasBartInOffice = false;
    this.lastBartVentLineAt = 0;
    this.lastBartOfficeLineAt = 0;
    this.preloadBuffers();

    // Very subtle desk fan so the meme MP3s stay completely clear
    const noiseBuffer = this.createNoiseBuffer(ctx, 2.5);
    const fanSource = ctx.createBufferSource();
    fanSource.buffer = noiseBuffer;
    fanSource.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 170;
    filter.Q.value = 1.6;

    const fanGain = ctx.createGain();
    fanGain.gain.value = 0.04;

    fanSource.connect(filter);
    filter.connect(fanGain);
    fanGain.connect(this.masterGain);
    fanSource.start();

    this.fanNode = fanSource;
    this.fanGain = fanGain;

    const humOsc = ctx.createOscillator();
    humOsc.type = 'sawtooth';
    humOsc.frequency.value = 60;
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 180;
    const humGain = ctx.createGain();
    humGain.gain.value = 0;

    humOsc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(this.masterGain);
    humOsc.start();

    this.lightHumOsc = humOsc;
    this.lightHumGain = humGain;
  }

  public stopGameplayAmbience(): void {
    this.isGameplayActive = false;
    this.wasBartInOffice = false;
    try {
      this.fanNode?.stop();
      this.fanNode?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.lightHumOsc?.stop();
      this.lightHumOsc?.disconnect();
    } catch {
      // ignore
    }
    this.fanNode = null;
    this.fanGain = null;
    this.lightHumOsc = null;
    this.lightHumGain = null;

    Object.values(this.loopTracks).forEach((audio) => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
        audio.dataset.active = '0';
      }
    });

    this.stopOneShotSources();
  }

  private stopOneShotSources(): void {
    this.activeOneShotSources.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    });
    this.activeOneShotSources.clear();
  }

  public stopPreview(): void {
    this.previewToken += 1;
    this.stopOneShotSources();
    if (this.activePreviewAudio) {
      this.activePreviewAudio.pause();
      this.activePreviewAudio.currentTime = 0;
      this.activePreviewAudio = null;
    }
  }

  /**
   * Syncs raw unmodified meme MP3 tracks per character during gameplay:
   * - Donas ("DONAS PRUEBA YA O TE ARREPENTIRÁS"): plays while winding CAM 11 (or when escaped!)
   * - Tung ("Tung Tung Tung Sahur"): plays while in Main Hall / Center Hallway
   * - Homero ("Sin las rochas y sin las chetas"): plays while near Left Vent / Office Blackout
   * - The Dud ("you got the dud"): plays while in Right Vent / Office Slide
   * - Prepucio Lopez (Bart): plays "¿Qué significa el bro respeta?" in Left Vent,
   *   and blasts chipmunk "¿Qué chingados estás haciendo, puta?!" when stealing your batteries!
   */
  public updateGameplayAudio(params: {
    nowMs: number;
    isMaskOn: boolean;
    anyLightOn: boolean;
    isMonitorOpen: boolean;
    viewingPrizeCorner: boolean;
    isWinding: boolean;
    musicBoxLevel: number;
    donasEscaped: boolean;
    tungProximity: number;
    homeroProximity: number;
    dudProximity: number;
    dudSliding: boolean;
    bartProximity: number;
    bartInOffice: boolean;
    blackoutActive: boolean;
  }): void {
    if (!this.isGameplayActive) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (this.fanGain) {
      this.fanGain.gain.setTargetAtTime(params.isMaskOn ? 0.02 : 0.04, ctx.currentTime, 0.08);
    }
    if (this.lightHumGain) {
      this.lightHumGain.gain.setTargetAtTime(params.anyLightOn ? 0.035 : 0, ctx.currentTime, 0.03);
    }

    // 1. DONAS: plays exact "DONAS PRUEBA YA O TE ARREPENTIRÁS" when winding CAM 11 or escaped
    const donasActive =
      params.donasEscaped || (params.isWinding && params.viewingPrizeCorner);
    this.syncLoopTrack('donas', donasActive);

    // 2. TUNG: plays exact "Tung Tung Tung Sahur" when close (Main Hall / Hallway)
    this.syncLoopTrack('tung', params.tungProximity >= 0.45);

    // 3. HOMERO: plays exact "Sin las rochas y sin las chetas" in Left Vent / Office Blackout
    this.syncLoopTrack('homero', params.blackoutActive || params.homeroProximity >= 0.55);

    // 4. THE DUD: plays exact "you got the dud" in Right Vent / Office Slide
    this.syncLoopTrack('dud', params.dudSliding || params.dudProximity >= 0.65);

    // 5. PREPUCIO LOPEZ (BART)
    if (this.overrides?.bart?.proximityAudioUrl) {
      this.syncLoopTrack('bart', params.bartInOffice || params.bartProximity >= 0.55);
    } else if (params.bartInOffice) {
      // Just entered office -> immediately blast chipmunk "¿Qué chingados estás haciendo, puta?!"
      if (!this.wasBartInOffice || params.nowMs - this.lastBartOfficeLineAt > 5600) {
        this.lastBartOfficeLineAt = params.nowMs;
        this.playChipmunkPutaClip();
      }
    } else if (params.bartProximity >= 0.7 && params.nowMs - this.lastBartVentLineAt > 7200) {
      this.lastBartVentLineAt = params.nowMs;
      this.playBroRespetaClip();
    }
    this.wasBartInOffice = params.bartInOffice;
  }

  /** Plays the raw MP3 untouched (exact original song, no distortion or volume muffling) */
  private syncLoopTrack(id: CharacterId, active: boolean): void {
    const url = this.resolveProximityLoopUrl(id);
    if (!url) return;

    let audio = this.loopTracks[id];
    if (!audio) {
      audio = new Audio(url);
      audio.loop = true;
      audio.dataset.srcUrl = url;
      audio.dataset.active = '0';
      this.loopTracks[id] = audio;
    }

    audio.dataset.active = active ? '1' : '0';
    audio.volume = active ? this.volume : 0;

    if (active) {
      if (audio.paused) {
        audio.play().catch(() => {});
      }
    } else if (!audio.paused) {
      audio.pause();
    }
  }

  /** Classic Cartoon Wooden BONK when Tung retreats from flashlight stun */
  public playBonk(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(390, now + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.38, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playHallwaySting(): void {
    this.playVineBoom();
  }

  public playClick(high = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(high ? 880 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(high ? 440 : 190, now + 0.04);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playMaskToggle(puttingOn: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(puttingOn ? 320 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(puttingOn ? 115 : 410, now + 0.14);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playStaticBurst(duration = 0.11): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, duration + 0.04);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  private playHtmlClip(url: string, startSec = 0, autoStopMs?: number): void {
    this.stopPreview();
    const audio = new Audio(url);
    audio.volume = Math.min(1, this.volume);
    this.activePreviewAudio = audio;
    const kickOff = () => {
      if (startSec > 0) {
        try {
          audio.currentTime = startSec;
        } catch {
          // ignore
        }
      }
      audio.play().catch(() => {});
    };
    if (startSec > 0) {
      audio.addEventListener('loadedmetadata', kickOff, { once: true });
      audio.load();
    } else {
      kickOff();
    }

    if (autoStopMs) {
      window.setTimeout(() => {
        if (this.activePreviewAudio === audio) {
          audio.pause();
        }
      }, autoStopMs);
    }
  }

  public playJumpscare(character: CharacterId): void {
    this.stopPreview();
    const token = this.previewToken;
    this.preloadBuffers();

    const customUrl = this.overrides?.[character]?.jumpscareAudioUrl;
    if (customUrl) {
      this.playHtmlClip(customUrl, 0, 3200);
      return;
    }

    if (character === 'bart') {
      // Chipmunk ("voz de ardilla") "¿Qué chingados estás haciendo, puta?!"
      this.playChipmunkPutaClip(token);
    } else if (character === 'tung') {
      // "¡ADRIANA SALTE!" scream + Vine Boom punch
      this.playVineBoom(token);
      this.playAdrianaSalteClip(token);
    } else if (character === 'homero') {
      // Replaced Nene Malo jumpscare: chaotic bass-boosted "¡HOMERO! ¡D'OH! ¡CERVEZA!" shout + Vine Boom
      this.playVineBoom(token);
      this.playBufferClip(AUDIO_HOMERO_CANTA_URL, {
        offset: 13.3,
        duration: 3.4,
        playbackRate: 1.15,
        distortion: 42,
        bassBoostDb: 12,
        gain: 0.92,
        token,
      });
    } else if (character === 'dud') {
      // Modified jumpscare (distinct from calm raw proximity): cursed slowed-down deep bass + warped dissonant layer + Vine Boom
      this.playVineBoom(token);
      this.playBufferClip(AUDIO_DUD_URL, {
        offset: 1.0,
        duration: 3.6,
        playbackRate: 0.58,
        distortion: 68,
        bassBoostDb: 14,
        gain: 0.9,
        token,
      });
      this.playBufferClip(AUDIO_DUD_URL, {
        offset: 1.0,
        duration: 2.8,
        playbackRate: 1.88,
        distortion: 55,
        gain: 0.36,
        token,
      });
    } else if (character === 'donas') {
      // Modified jumpscare (distinct from calm CAM 11 music box): frantic sped-up distorted earrape + Vine Boom
      this.playVineBoom(token);
      this.playBufferClip(AUDIO_DONAS_URL, {
        offset: 0.08,
        duration: 3.4,
        playbackRate: 1.48,
        distortion: 58,
        bassBoostDb: 11,
        gain: 0.92,
        token,
      });
    }
  }

  /** 6:00 AM Victory Celebration: plays "Homero sí canta" right at the iconic drop! */
  public playNightWinChimes(): void {
    this.playHtmlClip(AUDIO_HOMERO_CANTA_URL, 21.5, 7500);
  }

  public previewCharacterSound(character: CharacterId, type: 'proximity' | 'jumpscare'): void {
    this.stopPreview();
    const token = this.previewToken;
    this.preloadBuffers();
    if (type === 'jumpscare') {
      this.playJumpscare(character);
      return;
    }

    const customUrl = this.overrides?.[character]?.proximityAudioUrl;
    if (customUrl) {
      this.playHtmlClip(customUrl, 0, 5000);
      return;
    }

    if (character === 'bart') {
      this.playBroRespetaClip(token);
      return;
    }

    const defaultLoopUrl = this.resolveProximityLoopUrl(character);
    if (defaultLoopUrl) {
      this.playHtmlClip(defaultLoopUrl, 0, 5000);
    }
  }
}

export const audioEngine = new FnafAudioEngine();
