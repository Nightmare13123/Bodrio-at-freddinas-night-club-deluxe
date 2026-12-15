import { useCallback, useEffect, useRef, useState } from 'react';
import { AssetStudio } from './components/AssetStudioModal';
import { CameraMonitor } from './components/CameraMonitor';
import { CustomNightView } from './components/CustomNightView';
import { GameOverView, JumpscareView, NightWinView } from './components/JumpscareAndEndScreens';
import { OfficeView } from './components/OfficeView';
import { TitleMenu } from './components/TitleMenu';
import { VhsOverlay } from './components/VhsOverlay';
import { NIGHT_PRESETS } from './data/gameData';
import { useFnaf2Simulation } from './engine/useFnaf2Simulation';
import {
  clearAllCustomAssets,
  createEmptyOverrides,
  deleteCustomAsset,
  loadAllCustomAssets,
  loadSaveData,
  persistSaveData,
  revokeOverrideUrls,
  saveCustomAsset,
} from './services/assetStorage';
import { audioEngine } from './services/audioEngine';
import type {
  AiLevels,
  AssetSlotType,
  CharacterId,
  CustomAssetOverrides,
  GameScreen,
  NightConfig,
  SaveData,
  SimulationState,
} from './types/game';

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE_MENU');
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [overrides, setOverrides] = useState<CustomAssetOverrides>(() => createEmptyOverrides());
  const overridesRef = useRef<CustomAssetOverrides>(overrides);
  overridesRef.current = overrides;

  const [customAi, setCustomAi] = useState<AiLevels>({
    tung: 8,
    homero: 8,
    dud: 8,
    donas: 8,
    bart: 8,
  });

  const [nightConfig, setNightConfig] = useState<NightConfig>({
    nightNumber: 1,
    label: 'Noche 1',
    aiLevels: NIGHT_PRESETS[1].ai,
    fastClock: save.fastClock,
  });

  const [killer, setKiller] = useState<CharacterId>('tung');
  const [deathReason, setDeathReason] = useState<string>('');
  const [lastSim, setLastSim] = useState<SimulationState | null>(null);

  // Load persisted custom MP3/PNG overrides from IndexedDB on mount
  useEffect(() => {
    let mounted = true;
    loadAllCustomAssets().then((loaded) => {
      if (!mounted) {
        revokeOverrideUrls(loaded);
        return;
      }
      setOverrides(loaded);
      audioEngine.setAssetOverrides(loaded);
    });
    return () => {
      mounted = false;
      revokeOverrideUrls(overridesRef.current);
      audioEngine.stopGameplayAmbience();
      audioEngine.stopPreview();
    };
  }, []);

  // Sync volume & overrides into the audio engine
  useEffect(() => {
    audioEngine.setVolume(save.masterVolume);
  }, [save.masterVolume]);

  useEffect(() => {
    audioEngine.setAssetOverrides(overrides);
  }, [overrides]);

  const updateSave = useCallback((patch: Partial<SaveData>) => {
    setSave((prev) => {
      const next = { ...prev, ...patch };
      persistSaveData(next);
      return next;
    });
  }, []);

  const handleUploadAsset = useCallback(
    async (target: CharacterId | 'mask', slot: AssetSlotType, file: File) => {
      const newUrl = await saveCustomAsset(target, slot, file);
      setOverrides((prev) => {
        const next: CustomAssetOverrides = {
          ...prev,
          tung: { ...prev.tung },
          homero: { ...prev.homero },
          dud: { ...prev.dud },
          donas: { ...prev.donas },
          bart: { ...prev.bart },
        };
        if (target === 'mask' && slot === 'image') {
          if (prev.maskImageUrl) URL.revokeObjectURL(prev.maskImageUrl);
          next.maskImageUrl = newUrl;
          next.maskImageName = file.name;
        } else if (target !== 'mask') {
          const item = next[target];
          if (slot === 'image') {
            if (item.imageUrl) URL.revokeObjectURL(item.imageUrl);
            item.imageUrl = newUrl;
            item.imageName = file.name;
          } else if (slot === 'proximityAudio') {
            if (item.proximityAudioUrl) URL.revokeObjectURL(item.proximityAudioUrl);
            item.proximityAudioUrl = newUrl;
            item.proximityAudioName = file.name;
          } else if (slot === 'jumpscareAudio') {
            if (item.jumpscareAudioUrl) URL.revokeObjectURL(item.jumpscareAudioUrl);
            item.jumpscareAudioUrl = newUrl;
            item.jumpscareAudioName = file.name;
          }
        }
        return next;
      });
    },
    []
  );

  const handleResetSlot = useCallback(
    async (target: CharacterId | 'mask', slot: AssetSlotType) => {
      await deleteCustomAsset(target, slot);
      setOverrides((prev) => {
        const next: CustomAssetOverrides = {
          ...prev,
          tung: { ...prev.tung },
          homero: { ...prev.homero },
          dud: { ...prev.dud },
          donas: { ...prev.donas },
          bart: { ...prev.bart },
        };
        if (target === 'mask' && slot === 'image') {
          if (prev.maskImageUrl) URL.revokeObjectURL(prev.maskImageUrl);
          delete next.maskImageUrl;
          delete next.maskImageName;
        } else if (target !== 'mask') {
          const item = next[target];
          if (slot === 'image') {
            if (item.imageUrl) URL.revokeObjectURL(item.imageUrl);
            delete item.imageUrl;
            delete item.imageName;
          } else if (slot === 'proximityAudio') {
            if (item.proximityAudioUrl) URL.revokeObjectURL(item.proximityAudioUrl);
            delete item.proximityAudioUrl;
            delete item.proximityAudioName;
          } else if (slot === 'jumpscareAudio') {
            if (item.jumpscareAudioUrl) URL.revokeObjectURL(item.jumpscareAudioUrl);
            delete item.jumpscareAudioUrl;
            delete item.jumpscareAudioName;
          }
        }
        return next;
      });
    },
    []
  );

  const handleResetAllAssets = useCallback(async () => {
    await clearAllCustomAssets();
    setOverrides((prev) => {
      revokeOverrideUrls(prev);
      return createEmptyOverrides();
    });
  }, []);

  const startStandardNight = useCallback(
    (nightNumber: number) => {
      const preset = NIGHT_PRESETS[nightNumber] ?? NIGHT_PRESETS[1];
      setNightConfig({
        nightNumber,
        label: preset.label,
        aiLevels: { ...preset.ai },
        fastClock: save.fastClock,
      });
      setLastSim(null);
      setScreen('PLAYING');
    },
    [save.fastClock]
  );

  const startCustomNight = useCallback(() => {
    setNightConfig({
      nightNumber: 6,
      label: `Custom (${customAi.tung}/${customAi.homero}/${customAi.dud}/${customAi.donas}/${customAi.bart})`,
      aiLevels: { ...customAi },
      fastClock: save.fastClock,
    });
    setLastSim(null);
    setScreen('PLAYING');
  }, [customAi, save.fastClock]);

  const handleJumpscare = useCallback(
    (by: CharacterId, reason: string, simSnapshot: SimulationState) => {
      setKiller(by);
      setDeathReason(reason);
      setLastSim(simSnapshot);
      setScreen('JUMPSCARE');
    },
    []
  );

  // Transition from Jumpscare animation to Game Over screen after 1.35s
  useEffect(() => {
    if (screen !== 'JUMPSCARE') return;
    const timer = window.setTimeout(() => {
      setScreen('GAME_OVER');
    }, 1350);
    return () => window.clearTimeout(timer);
  }, [screen]);

  const handleNightWin = useCallback(
    (simSnapshot: SimulationState) => {
      setLastSim(simSnapshot);
      setScreen('NIGHT_WIN');

      if (nightConfig.nightNumber >= 1 && nightConfig.nightNumber <= 5) {
        setSave((prev) => {
          const completed = prev.completedNights.includes(nightConfig.nightNumber)
            ? prev.completedNights
            : [...prev.completedNights, nightConfig.nightNumber];
          const nextUnlocked = Math.min(5, Math.max(prev.unlockedNight, nightConfig.nightNumber + 1));
          const updated: SaveData = {
            ...prev,
            completedNights: completed,
            unlockedNight: nextUnlocked,
          };
          persistSaveData(updated);
          return updated;
        });
      }
    },
    [nightConfig.nightNumber]
  );

  const {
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
  } = useFnaf2Simulation({
    active: screen === 'PLAYING',
    config: nightConfig,
    onJumpscare: handleJumpscare,
    onNightWin: handleNightWin,
  });

  // Keyboard controls during active gameplay
  useEffect(() => {
    if (screen !== 'PLAYING') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat && (e.code === 'KeyM' || e.code === 'KeyC')) return;
      if (e.code === 'KeyM') {
        e.preventDefault();
        toggleMask();
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        toggleMonitor();
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (sim.isMonitorOpen) {
          setCamLight(true);
        } else {
          setHallLight(true);
        }
      } else if (e.code === 'KeyQ') {
        setLeftVentLight(true);
      } else if (e.code === 'KeyE') {
        setRightVentLight(true);
      } else if (e.code === 'KeyW') {
        setWinding(true);
      } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        setOfficePanX(-1);
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        setOfficePanX(1);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setHallLight(false);
        setCamLight(false);
      } else if (e.code === 'KeyQ') {
        setLeftVentLight(false);
      } else if (e.code === 'KeyE') {
        setRightVentLight(false);
      } else if (e.code === 'KeyW') {
        setWinding(false);
      } else if (
        e.code === 'KeyA' ||
        e.code === 'ArrowLeft' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowRight'
      ) {
        setOfficePanX(0);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    screen,
    sim.isMonitorOpen,
    toggleMask,
    toggleMonitor,
    setHallLight,
    setCamLight,
    setLeftVentLight,
    setRightVentLight,
    setWinding,
    setOfficePanX,
  ]);

  // Compute global VHS danger distortion level
  const dangerLevel =
    screen === 'PLAYING'
      ? Math.max(
          sim.enemies.donas.location === 'ESCAPED'
            ? 1
            : sim.musicBoxLevel < 25
              ? 0.72
              : 0,
          sim.enemies.homero.location === 'OFFICE_BLACKOUT' ? 0.95 : 0,
          sim.enemies.dud.location === 'OFFICE_SLIDE' ? 0.85 : 0,
          sim.enemies.bart.location === 'OFFICE_BB_TAUNT' ? 0.65 : 0,
          sim.enemies.tung.location === 'HALLWAY' ? 0.55 : 0
        )
      : 0;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090A0F]">
      {screen === 'TITLE_MENU' && (
        <TitleMenu
          save={save}
          overrides={overrides}
          onStartNight={startStandardNight}
          onOpenCustomNight={() => setScreen('CUSTOM_NIGHT')}
          onOpenAssetStudio={() => setScreen('ASSET_STUDIO')}
          onUpdateSave={updateSave}
        />
      )}

      {screen === 'CUSTOM_NIGHT' && (
        <CustomNightView
          aiLevels={customAi}
          fastClock={save.fastClock}
          overrides={overrides}
          onChangeAi={setCustomAi}
          onToggleFastClock={(fast) => updateSave({ fastClock: fast })}
          onStart={startCustomNight}
          onBack={() => setScreen('TITLE_MENU')}
        />
      )}

      {screen === 'ASSET_STUDIO' && (
        <AssetStudio
          overrides={overrides}
          onUploadAsset={handleUploadAsset}
          onResetSlot={handleResetSlot}
          onResetAll={handleResetAllAssets}
          onBack={() => setScreen('TITLE_MENU')}
        />
      )}

      {screen === 'PLAYING' && (
        <>
          <OfficeView
            sim={sim}
            config={nightConfig}
            overrides={overrides}
            reducedVhs={save.reducedVhs}
            onPanX={setOfficePanX}
            onHallLight={setHallLight}
            onLeftVentLight={setLeftVentLight}
            onRightVentLight={setRightVentLight}
            onToggleMask={toggleMask}
            onToggleMonitor={toggleMonitor}
            onExitToMenu={() => setScreen('TITLE_MENU')}
          />
          <CameraMonitor
            sim={sim}
            overrides={overrides}
            reducedVhs={save.reducedVhs}
            masterVolume={save.masterVolume}
            onSelectCam={selectCamera}
            onSetWinding={setWinding}
            onSetCamLight={setCamLight}
          />
        </>
      )}

      {screen === 'JUMPSCARE' && (
        <JumpscareView
          killer={killer}
          overrides={overrides}
          reducedVhs={save.reducedVhs}
        />
      )}

      {screen === 'GAME_OVER' && (
        <GameOverView
          killer={killer}
          reason={deathReason}
          config={nightConfig}
          lastSim={lastSim}
          overrides={overrides}
          onRetry={() => {
            // Re-trigger fresh NightConfig object identity so hook resets cleanly
            setNightConfig((prev) => ({ ...prev, aiLevels: { ...prev.aiLevels } }));
            setScreen('PLAYING');
          }}
          onMenu={() => setScreen('TITLE_MENU')}
        />
      )}

      {screen === 'NIGHT_WIN' && (
        <NightWinView
          config={nightConfig}
          lastSim={lastSim}
          hasNextNight={nightConfig.nightNumber >= 1 && nightConfig.nightNumber < 5}
          onNextNight={() => startStandardNight(nightConfig.nightNumber + 1)}
          onMenu={() => setScreen('TITLE_MENU')}
        />
      )}

      {/* Persistent CRT / VHS Overlay */}
      <VhsOverlay
        reducedVhs={save.reducedVhs}
        dangerLevel={dangerLevel}
        staticOpacity={screen === 'PLAYING' && sim.isMonitorOpen ? 0.14 : 0}
      />
    </div>
  );
}
