import { useCallback, useEffect, useRef, useState } from 'react';
import { CHARACTERS } from '../data/gameData';
import { audioEngine } from '../services/audioEngine';
import type {
  CameraId,
  CharacterId,
  EnemyState,
  LocationNode,
  NightConfig,
  SimulationState,
} from '../types/game';

const TUNG_PATH: LocationNode[] = ['CAM_09', 'CAM_07', 'HALLWAY'];
const HOMERO_PATH: LocationNode[] = ['CAM_08', 'CAM_01', 'CAM_03', 'CAM_05', 'LEFT_VENT_BLIND'];
const DUD_PATH: LocationNode[] = ['CAM_09', 'CAM_10', 'CAM_02', 'CAM_04', 'CAM_06', 'RIGHT_VENT_BLIND'];
const BART_PATH: LocationNode[] = ['CAM_10', 'CAM_05', 'LEFT_VENT_BLIND'];

function randomCooldown(aiLevel: number, baseMin: number, baseMax: number): number {
  if (aiLevel <= 0) return 9999;
  // Curved AI scaling: AI 1-4 is calm and forgiving; AI 10 is classic FNAF 2; AI 20 is intense chaos
  const norm = Math.min(20, aiLevel) / 20;
  const speedScale = 2.15 - Math.pow(norm, 0.72) * 1.62; // ~2.0x slower at AI 1, ~1.0x at AI 10, ~0.53x at AI 20
  const min = Math.max(2.2, baseMin * speedScale);
  const max = Math.max(3.6, baseMax * speedScale);
  return min + Math.random() * (max - min);
}

function createEnemy(id: CharacterId, aiLevel: number, startNode: LocationNode): EnemyState {
  // Generous opening grace period on low AI so enemies stagger their first moves instead of rushing at 12:00 AM
  const openingMin = id === 'bart' ? 14 : id === 'tung' ? 12 : 10;
  const openingMax = id === 'bart' ? 22 : id === 'tung' ? 19 : 17;
  return {
    id,
    aiLevel,
    location: startNode,
    dangerTimer: 0,
    maskHoldTimer: 0,
    flashExposure: 0,
    slideProgress: 0,
    moveCooldown: randomCooldown(aiLevel, openingMin, openingMax),
  };
}

function createInitialState(config: NightConfig): SimulationState {
  const totalNightSeconds = config.fastClock ? 180 : 360;
  return {
    clockSeconds: 0,
    totalNightSeconds,
    currentHour: 0,
    flashlightBattery: 100,
    musicBoxLevel: 100,
    isWinding: false,
    isMaskOn: false,
    isMonitorOpen: false,
    activeCam: 'CAM_11',
    camStaticBurst: 0,
    dancingCatTimer: 0,
    hallLightOn: false,
    leftVentLightOn: false,
    rightVentLightOn: false,
    camLightOn: false,
    officePanX: 0,
    blackoutIntensity: 0,
    enemies: {
      tung: createEnemy('tung', config.aiLevels.tung, 'CAM_09'),
      homero: createEnemy('homero', config.aiLevels.homero, 'CAM_08'),
      dud: createEnemy('dud', config.aiLevels.dud, 'CAM_09'),
      donas: createEnemy('donas', config.aiLevels.donas, 'CAM_11'),
      bart: createEnemy('bart', config.aiLevels.bart, 'CAM_10'),
    },
    jumpscareBy: null,
    deathReason: '',
    flashesUsed: 0,
    maskEquips: 0,
  };
}

function computeProximity(loc: LocationNode, path: LocationNode[]): number {
  if (
    loc === 'OFFICE_BLACKOUT' ||
    loc === 'OFFICE_SLIDE' ||
    loc === 'OFFICE_BB_TAUNT' ||
    loc === 'ESCAPED'
  ) {
    return 1;
  }
  if (loc === 'HALLWAY' || loc === 'LEFT_VENT_BLIND' || loc === 'RIGHT_VENT_BLIND') return 0.85;
  const idx = path.indexOf(loc);
  if (idx <= 0) return 0;
  return Math.min(0.65, (idx / path.length) * 0.72);
}

interface UseFnaf2SimulationOptions {
  active: boolean;
  config: NightConfig;
  onJumpscare: (by: CharacterId, reason: string, state: SimulationState) => void;
  onNightWin: (state: SimulationState) => void;
}

export function useFnaf2Simulation({
  active,
  config,
  onJumpscare,
  onNightWin,
}: UseFnaf2SimulationOptions) {
  const [sim, setSim] = useState<SimulationState>(() => createInitialState(config));
  const stateRef = useRef<SimulationState>(sim);
  const finishedRef = useRef(false);
  const tungStingPlayedRef = useRef(false);
  const onJumpscareRef = useRef(onJumpscare);
  const onNightWinRef = useRef(onNightWin);

  onJumpscareRef.current = onJumpscare;
  onNightWinRef.current = onNightWin;

  // Reset simulation whenever a new night starts
  useEffect(() => {
    if (!active) {
      audioEngine.stopGameplayAmbience();
      return;
    }
    const fresh = createInitialState(config);
    stateRef.current = fresh;
    finishedRef.current = false;
    tungStingPlayedRef.current = false;
    setSim(fresh);
    audioEngine.startGameplayAmbience();

    return () => {
      audioEngine.stopGameplayAmbience();
    };
  }, [active, config]);

  // Main 60fps simulation loop
  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    let lastTime = performance.now();
    let lastUiSync = 0;

    const triggerDeath = (by: CharacterId) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const s = stateRef.current;
      s.jumpscareBy = by;
      s.deathReason = CHARACTERS[by].deathHint;
      s.isMonitorOpen = false;
      s.isMaskOn = false;
      s.hallLightOn = false;
      s.leftVentLightOn = false;
      s.rightVentLightOn = false;
      audioEngine.stopGameplayAmbience();
      audioEngine.playJumpscare(by);
      setSim({ ...s });
      onJumpscareRef.current(by, s.deathReason, { ...s });
    };

    const step = (now: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;

      // 1. Advance Night Clock
      s.clockSeconds += dt;
      const hourProgress = (s.clockSeconds / s.totalNightSeconds) * 6;
      s.currentHour = Math.min(6, Math.floor(hourProgress));
      if (s.clockSeconds >= s.totalNightSeconds) {
        finishedRef.current = true;
        audioEngine.stopGameplayAmbience();
        audioEngine.playNightWinChimes();
        setSim({ ...s, currentHour: 6 });
        onNightWinRef.current({ ...s, currentHour: 6 });
        return;
      }

      // 2. Decay camera static burst & dancing cat 5-second hallucination timer
      if (s.camStaticBurst > 0) {
        s.camStaticBurst = Math.max(0, s.camStaticBurst - dt * 5.2);
      }
      if (s.dancingCatTimer > 0) {
        s.dancingCatTimer = s.isMonitorOpen ? Math.max(0, s.dancingCatTimer - dt) : 0;
      }

      // 3. Flashlight battery drain (Hallway flashlight & Camera light only — fairer drain rate)
      const usingBattery =
        !s.isMaskOn &&
        ((s.hallLightOn && !s.isMonitorOpen) || (s.camLightOn && s.isMonitorOpen));
      if (usingBattery && s.flashlightBattery > 0) {
        s.flashlightBattery = Math.max(0, s.flashlightBattery - dt * 1.25);
        if (s.flashlightBattery <= 0) {
          s.hallLightOn = false;
          s.camLightOn = false;
        }
      }

      // Coordinated Director flags so enemies take turns fairly instead of stacking unavoidable deaths
      const donas = s.enemies.donas;
      const tung = s.enemies.tung;
      const homero = s.enemies.homero;
      const dud = s.enemies.dud;
      const bart = s.enemies.bart;

      const officeIntrusionActive =
        homero.location === 'OFFICE_BLACKOUT' || dud.location === 'OFFICE_SLIDE';
      const catGraceFactor = s.dancingCatTimer > 0 ? 0.35 : 1;

      // 4. DONAS (Puppet - CAM 11 Music Box)
      if (donas.aiLevel > 0) {
        const canWind = s.isMonitorOpen && s.activeCam === 'CAM_11' && s.isWinding;
        if (donas.location !== 'ESCAPED') {
          if (canWind) {
            s.musicBoxLevel = Math.min(100, s.musicBoxLevel + dt * 32);
          } else {
            // Smooth drain scaling: gentle at low AI, classic FNAF 2 pace at high AI
            const baseDrain = 0.52 + donas.aiLevel * 0.125;
            // Slow music box drain while player is forced to handle an office intruder or watching the dancing cat
            const contextFactor = officeIntrusionActive ? 0.35 : catGraceFactor;
            s.musicBoxLevel = Math.max(0, s.musicBoxLevel - dt * baseDrain * contextFactor);
          }
          if (s.musicBoxLevel <= 0) {
            donas.location = 'ESCAPED';
            donas.dangerTimer = Math.max(3.8, 6.8 - donas.aiLevel * 0.14);
            audioEngine.playHallwaySting();
          }
        } else {
          // Donas escaped — rushes office ignoring mask!
          donas.dangerTimer -= dt;
          if (donas.dangerTimer <= 0) {
            triggerDeath('donas');
            return;
          }
        }
      }

      // 5. TUNG TUNG TUNG SAHUR (Center Hallway - Withered Foxy)
      if (tung.aiLevel > 0) {
        if (tung.location !== 'HALLWAY') {
          // Don't advance into the hallway while player is locked in an office blackout/slide
          if (!officeIntrusionActive) {
            tung.moveCooldown -= dt * catGraceFactor;
          }
          if (tung.moveCooldown <= 0) {
            const idx = TUNG_PATH.indexOf(tung.location);
            const nextLoc = TUNG_PATH[Math.min(TUNG_PATH.length - 1, idx + 1)];
            tung.location = nextLoc;
            tung.dangerTimer = 0;
            tung.flashExposure = 0;
            tung.moveCooldown = randomCooldown(tung.aiLevel, 8.5, 14.5);
            if (nextLoc === 'HALLWAY') {
              tungStingPlayedRef.current = false;
            }
          }
        } else {
          // Tung is in the Center Hallway!
          const beingFlashed =
            !s.isMonitorOpen &&
            !s.isMaskOn &&
            s.hallLightOn &&
            s.flashlightBattery > 0 &&
            bart.location !== 'OFFICE_BB_TAUNT';
          if (beingFlashed) {
            if (!tungStingPlayedRef.current) {
              tungStingPlayedRef.current = true;
              audioEngine.playHallwaySting();
            }
            tung.flashExposure += dt;
            tung.dangerTimer = Math.max(0, tung.dangerTimer - dt * 1.9);
            if (tung.flashExposure >= 1.15) {
              // Stunned! Cartoon BONK and retreats to Main Hall
              tung.location = 'CAM_07';
              tung.flashExposure = 0;
              tung.dangerTimer = 0;
              tung.moveCooldown = randomCooldown(tung.aiLevel, 9.0, 15.5);
              tungStingPlayedRef.current = false;
              audioEngine.playBonk();
            }
          } else if (officeIntrusionActive) {
            // Fair group behavior: Tung pauses his attack while Homero/Dud forces the Mask on you!
            tung.dangerTimer = Math.max(0, tung.dangerTimer - dt * 0.25);
          } else {
            const bbSlowdown = bart.location === 'OFFICE_BB_TAUNT' ? 0.35 : 1;
            const pressure =
              (0.28 + tung.aiLevel * 0.044) *
              (s.isMonitorOpen ? 1.15 : 1) *
              bbSlowdown *
              catGraceFactor;
            tung.dangerTimer += dt * pressure;
            if (tung.dangerTimer >= 15.5) {
              triggerDeath('tung');
              return;
            }
          }
        }
      }

      // 6. HOMERO (Left Air Vent + Office Blackout)
      if (homero.aiLevel > 0) {
        if (homero.location === 'OFFICE_BLACKOUT') {
          // Homero forced an office blackout!
          if (s.isMaskOn) {
            homero.maskHoldTimer += dt;
            if (homero.maskHoldTimer >= 1.85) {
              // Fooled by the mask! Retreats
              homero.location = 'CAM_08';
              homero.dangerTimer = 0;
              homero.maskHoldTimer = 0;
              homero.moveCooldown = randomCooldown(homero.aiLevel, 10.0, 16.5);
            }
          } else {
            homero.dangerTimer += dt;
            const graceLimit = Math.max(1.85, 3.6 - homero.aiLevel * 0.085);
            if (homero.dangerTimer >= graceLimit) {
              triggerDeath('homero');
              return;
            }
          }
        } else if (homero.location === 'LEFT_VENT_BLIND') {
          if (s.isMaskOn) {
            homero.maskHoldTimer += dt;
            if (homero.maskHoldTimer >= 1.55) {
              // Retreats cleanly from left vent blind spot
              homero.location = 'CAM_01';
              homero.dangerTimer = 0;
              homero.maskHoldTimer = 0;
              homero.moveCooldown = randomCooldown(homero.aiLevel, 9.0, 15.0);
            }
          } else if (!officeIntrusionActive && bart.location !== 'OFFICE_BB_TAUNT') {
            // Wait turn if Dud is sliding or Prepucio is in the office
            homero.dangerTimer += dt * (s.isMonitorOpen ? 1.45 : 1) * catGraceFactor;
            const enterThreshold = Math.max(5.5, 13.5 - homero.aiLevel * 0.38);
            if (homero.dangerTimer >= enterThreshold) {
              // Enters the office -> Blackout encounter!
              homero.location = 'OFFICE_BLACKOUT';
              homero.dangerTimer = 0;
              homero.maskHoldTimer = 0;
              s.isMonitorOpen = false;
              s.isWinding = false;
              s.hallLightOn = false;
              s.leftVentLightOn = false;
              s.rightVentLightOn = false;
              audioEngine.playVineBoom();
            }
          }
        } else {
          homero.moveCooldown -= dt * catGraceFactor;
          if (homero.moveCooldown <= 0) {
            const idx = HOMERO_PATH.indexOf(homero.location);
            const nextLoc = HOMERO_PATH[Math.min(HOMERO_PATH.length - 1, idx + 1)];
            // Avoid stacking Homero & Prepucio in Left Vent at once on low/mid AI
            const leftVentBusy =
              nextLoc === 'LEFT_VENT_BLIND' &&
              bart.location === 'LEFT_VENT_BLIND' &&
              homero.aiLevel < 15;
            if (leftVentBusy) {
              homero.moveCooldown = 4.0;
            } else {
              homero.location = nextLoc;
              homero.dangerTimer = 0;
              homero.maskHoldTimer = 0;
              homero.moveCooldown = randomCooldown(homero.aiLevel, 7.5, 13.0);
            }
          }
        }
      }

      // 7. THE DUD (Right Air Vent - Toy Bonnie Slide)
      if (dud.aiLevel > 0) {
        if (dud.location === 'OFFICE_SLIDE') {
          if (!s.isMaskOn) {
            // Small reaction grace window before Dud jumpscares if mask flickered off
            dud.dangerTimer += dt;
            if (dud.dangerTimer >= 0.45) {
              triggerDeath('dud');
              return;
            }
          } else {
            dud.dangerTimer = 0;
            dud.slideProgress = Math.min(1, dud.slideProgress + dt / 2.45);
            if (dud.slideProgress >= 1) {
              dud.location = 'CAM_02';
              dud.slideProgress = 0;
              dud.dangerTimer = 0;
              dud.moveCooldown = randomCooldown(dud.aiLevel, 9.5, 16.0);
            }
          }
        } else if (dud.location === 'RIGHT_VENT_BLIND') {
          if (s.isMaskOn && homero.location !== 'OFFICE_BLACKOUT') {
            // Starts the iconic Dud slow-smile slide across the office!
            dud.location = 'OFFICE_SLIDE';
            dud.slideProgress = 0;
            dud.dangerTimer = 0;
            audioEngine.playVineBoom();
          } else if (!officeIntrusionActive && bart.location !== 'OFFICE_BB_TAUNT') {
            dud.dangerTimer += dt * (s.isMonitorOpen ? 1.45 : 1) * catGraceFactor;
            const attackThreshold = Math.max(5.5, 14.0 - dud.aiLevel * 0.4);
            if (dud.dangerTimer >= attackThreshold) {
              triggerDeath('dud');
              return;
            }
          }
        } else {
          dud.moveCooldown -= dt * catGraceFactor;
          if (dud.moveCooldown <= 0) {
            const idx = DUD_PATH.indexOf(dud.location);
            const nextLoc = DUD_PATH[Math.min(DUD_PATH.length - 1, idx + 1)];
            dud.location = nextLoc;
            dud.dangerTimer = 0;
            dud.slideProgress = 0;
            dud.moveCooldown = randomCooldown(dud.aiLevel, 7.5, 13.0);
          }
        }
      }

      // 7.5. PREPUCIO LOPEZ / BART (Balloon Boy - Left Vent Battery Thief!)
      if (bart.aiLevel > 0) {
        if (bart.location === 'OFFICE_BB_TAUNT') {
          // Jams flashlight & vent lights while laughing/blasting chipmunk audio!
          // Wearing the Mask now speeds up kicking him out (3.2s with mask, or 8.5s automatically)
          s.hallLightOn = false;
          s.leftVentLightOn = false;
          s.rightVentLightOn = false;
          s.camLightOn = false;
          bart.dangerTimer += dt * (s.isMaskOn ? 2.65 : 1);
          if (bart.dangerTimer >= 8.5) {
            bart.location = 'CAM_10';
            bart.dangerTimer = 0;
            bart.maskHoldTimer = 0;
            bart.moveCooldown = randomCooldown(bart.aiLevel, 13.0, 20.0);
          }
        } else if (bart.location === 'LEFT_VENT_BLIND') {
          if (s.isMaskOn) {
            bart.maskHoldTimer += dt;
            if (bart.maskHoldTimer >= 1.55) {
              bart.location = 'CAM_10';
              bart.dangerTimer = 0;
              bart.maskHoldTimer = 0;
              bart.moveCooldown = randomCooldown(bart.aiLevel, 10.5, 17.0);
            }
          } else if (!officeIntrusionActive) {
            bart.dangerTimer += dt * (s.isMonitorOpen ? 1.4 : 1) * catGraceFactor;
            const enterThreshold = Math.max(5.8, 14.2 - bart.aiLevel * 0.4);
            if (bart.dangerTimer >= enterThreshold) {
              bart.location = 'OFFICE_BB_TAUNT';
              bart.dangerTimer = 0;
              bart.maskHoldTimer = 0;
              s.hallLightOn = false;
              s.leftVentLightOn = false;
              s.rightVentLightOn = false;
              s.camLightOn = false;
            }
          }
        } else {
          bart.moveCooldown -= dt * catGraceFactor;
          if (bart.moveCooldown <= 0) {
            const idx = BART_PATH.indexOf(bart.location);
            const nextLoc = BART_PATH[Math.min(BART_PATH.length - 1, idx + 1)];
            // Avoid stacking Prepucio & Homero in Left Vent at once on low/mid AI
            const leftVentBusy =
              nextLoc === 'LEFT_VENT_BLIND' &&
              homero.location === 'LEFT_VENT_BLIND' &&
              bart.aiLevel < 15;
            if (leftVentBusy) {
              bart.moveCooldown = 4.5;
            } else {
              bart.location = nextLoc;
              bart.dangerTimer = 0;
              bart.maskHoldTimer = 0;
              bart.moveCooldown = randomCooldown(bart.aiLevel, 9.5, 16.0);
            }
          }
        }
      }

      // 8. Blackout flicker intensity
      const blackoutActive =
        homero.location === 'OFFICE_BLACKOUT' || dud.location === 'OFFICE_SLIDE';
      if (blackoutActive) {
        s.blackoutIntensity = Math.random() > 0.35 ? 0.85 : 0.22;
      } else {
        s.blackoutIntensity = 0;
      }

      // 9. Update dynamic meme audio engine
      const anyLightOn =
        !s.isMaskOn &&
        ((!s.isMonitorOpen && (s.hallLightOn || s.leftVentLightOn || s.rightVentLightOn)) ||
          (s.isMonitorOpen && s.camLightOn));
      audioEngine.updateGameplayAudio({
        nowMs: now,
        isMaskOn: s.isMaskOn,
        anyLightOn,
        isMonitorOpen: s.isMonitorOpen,
        viewingPrizeCorner: s.isMonitorOpen && s.activeCam === 'CAM_11',
        isWinding: s.isWinding && s.isMonitorOpen && s.activeCam === 'CAM_11',
        musicBoxLevel: s.musicBoxLevel,
        donasEscaped: donas.location === 'ESCAPED',
        tungProximity: computeProximity(tung.location, TUNG_PATH),
        homeroProximity: computeProximity(homero.location, HOMERO_PATH),
        dudProximity: computeProximity(dud.location, DUD_PATH),
        dudSliding: dud.location === 'OFFICE_SLIDE',
        bartProximity: computeProximity(bart.location, BART_PATH),
        bartInOffice: bart.location === 'OFFICE_BB_TAUNT',
        blackoutActive,
      });

      // 10. Sync React UI (~25fps for crisp meters & smooth slide without excessive renders)
      if (now - lastUiSync >= 38) {
        lastUiSync = now;
        setSim({
          ...s,
          enemies: {
            tung: { ...s.enemies.tung },
            homero: { ...s.enemies.homero },
            dud: { ...s.enemies.dud },
            donas: { ...s.enemies.donas },
            bart: { ...s.enemies.bart },
          },
        });
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [active]);

  // Interactive controls with authentic FNAF 2 mutual exclusion
  const toggleMask = useCallback(() => {
    if (finishedRef.current) return;
    const s = stateRef.current;
    const next = !s.isMaskOn;
    s.isMaskOn = next;
    if (next) {
      s.isMonitorOpen = false;
      s.isWinding = false;
      s.hallLightOn = false;
      s.leftVentLightOn = false;
      s.rightVentLightOn = false;
      s.camLightOn = false;
      s.maskEquips += 1;
    }
    audioEngine.playMaskToggle(next);
    setSim({ ...s });
  }, []);

  const toggleMonitor = useCallback(() => {
    if (finishedRef.current) return;
    const s = stateRef.current;
    // Cannot open monitor during office blackout or Dud slide!
    if (
      !s.isMonitorOpen &&
      (s.enemies.homero.location === 'OFFICE_BLACKOUT' ||
        s.enemies.dud.location === 'OFFICE_SLIDE')
    ) {
      audioEngine.playClick(false);
      return;
    }
    const next = !s.isMonitorOpen;
    s.isMonitorOpen = next;
    s.isWinding = false;
    s.camLightOn = false;
    if (next) {
      if (s.isMaskOn) {
        s.isMaskOn = false;
      }
      s.hallLightOn = false;
      s.leftVentLightOn = false;
      s.rightVentLightOn = false;
      s.camStaticBurst = 1;
      if (s.dancingCatTimer <= 0 && Math.random() < 0.16) {
        s.dancingCatTimer = 5;
      }
      audioEngine.playStaticBurst(0.16);
    } else {
      s.dancingCatTimer = 0;
      audioEngine.playClick(false);
    }
    setSim({ ...s });
  }, []);

  const selectCamera = useCallback((cam: CameraId) => {
    if (finishedRef.current) return;
    const s = stateRef.current;
    if (s.activeCam === cam) return;
    s.activeCam = cam;
    s.isWinding = false;
    s.camStaticBurst = 1;
    if (s.dancingCatTimer <= 0 && Math.random() < 0.16) {
      s.dancingCatTimer = 5;
    }
    audioEngine.playClick(true);
    audioEngine.playStaticBurst(0.11);
    setSim({ ...s });
  }, []);

  const setHallLight = useCallback((on: boolean) => {
    if (finishedRef.current) return;
    const s = stateRef.current;
    const lightsJammed = s.enemies.bart.location === 'OFFICE_BB_TAUNT';
    if (on && (s.isMaskOn || s.isMonitorOpen || s.flashlightBattery <= 0 || lightsJammed)) {
      if (on && lightsJammed) audioEngine.playClick(false);
      return;
    }
    if (on && !s.hallLightOn) {
      s.flashesUsed += 1;
      audioEngine.playClick(true);
    }
    s.hallLightOn = on;
    if (on) {
      s.leftVentLightOn = false;
      s.rightVentLightOn = false;
    }
    setSim({ ...s });
  }, []);

  const setLeftVentLight = useCallback((on: boolean) => {
    if (finishedRef.current) return;
    const s = stateRef.current;
    const lightsJammed = s.enemies.bart.location === 'OFFICE_BB_TAUNT';
    if (on && (s.isMaskOn || s.isMonitorOpen || lightsJammed)) {
      if (on && lightsJammed) audioEngine.playClick(false);
      return;
    }
    if (on && !s.leftVentLightOn) {
      if (
        s.enemies.homero.location === 'LEFT_VENT_BLIND' ||
        s.enemies.bart.location === 'LEFT_VENT_BLIND'
      ) {
        audioEngine.playVineBoom();
      } else {
        audioEngine.playClick(false);
      }
    }
    s.leftVentLightOn = on;
    if (on) {
      s.hallLightOn = false;
      s.rightVentLightOn = false;
    }
    setSim({ ...s });
  }, []);

  const setRightVentLight = useCallback((on: boolean) => {
    if (finishedRef.current) return;
    const s = stateRef.current;
    const lightsJammed = s.enemies.bart.location === 'OFFICE_BB_TAUNT';
    if (on && (s.isMaskOn || s.isMonitorOpen || lightsJammed)) {
      if (on && lightsJammed) audioEngine.playClick(false);
      return;
    }
    if (on && !s.rightVentLightOn) {
      if (s.enemies.dud.location === 'RIGHT_VENT_BLIND') {
        audioEngine.playVineBoom();
      } else {
        audioEngine.playClick(false);
      }
    }
    s.rightVentLightOn = on;
    if (on) {
      s.hallLightOn = false;
      s.leftVentLightOn = false;
    }
    setSim({ ...s });
  }, []);

  const setCamLight = useCallback((on: boolean) => {
    if (finishedRef.current) return;
    const s = stateRef.current;
    const lightsJammed = s.enemies.bart.location === 'OFFICE_BB_TAUNT';
    if (on && (!s.isMonitorOpen || s.flashlightBattery <= 0 || lightsJammed)) return;
    s.camLightOn = on;
    setSim({ ...s });
  }, []);

  const setWinding = useCallback((on: boolean) => {
    if (finishedRef.current) return;
    const s = stateRef.current;
    if (on && (!s.isMonitorOpen || s.activeCam !== 'CAM_11')) return;
    s.isWinding = on;
    setSim({ ...s });
  }, []);

  const setOfficePanX = useCallback((pan: number) => {
    const clamped = Math.min(1, Math.max(-1, pan));
    stateRef.current.officePanX = clamped;
    setSim((prev) => (Math.abs(prev.officePanX - clamped) > 0.015 ? { ...prev, officePanX: clamped } : prev));
  }, []);

  return {
    sim,
    toggleMask,
    toggleMonitor,
    selectCamera,
    setHallLight,
    setLeftVentLight,
    setRightVentLight,
    setCamLight,
    setWinding,
    setOfficePanX,
  };
}
