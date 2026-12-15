import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Flashlight, Music, Radio } from 'lucide-react';
import { CAMERA_LIST, CAMERAS, CCTV_ROOM_IMAGE_PATH } from '../data/gameData';
import type { CameraId, CharacterId, CustomAssetOverrides, SimulationState } from '../types/game';
import { CharacterSprite } from './PixelSprites';

const DANCING_CAT_VIDEO_PATH = '/assets/aistudio/1st_Cat_Dancing_Daily_def127c8.mp4';

interface CameraMonitorProps {
  sim: SimulationState;
  overrides: CustomAssetOverrides;
  reducedVhs: boolean;
  masterVolume: number;
  onSelectCam: (cam: CameraId) => void;
  onSetWinding: (on: boolean) => void;
  onSetCamLight: (on: boolean) => void;
}

export function CameraMonitor({
  sim,
  overrides,
  reducedVhs,
  masterVolume,
  onSelectCam,
  onSetWinding,
  onSetCamLight,
}: CameraMonitorProps) {
  const [roomImgFailed, setRoomImgFailed] = useState(false);
  const catVideoRef = useRef<HTMLVideoElement | null>(null);
  const showDancingCat = sim.isMonitorOpen && sim.dancingCatTimer > 0;

  useEffect(() => {
    const vid = catVideoRef.current;
    if (!vid) return;
    vid.volume = Math.min(1, Math.max(0, masterVolume));
    if (showDancingCat) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
      vid.currentTime = 0;
    }
  }, [showDancingCat, masterVolume]);

  if (!sim.isMonitorOpen) return null;

  const cam = CAMERAS[sim.activeCam];
  const bartInOffice = sim.enemies.bart.location === 'OFFICE_BB_TAUNT';
  const presentCharacters = (['tung', 'homero', 'dud', 'donas', 'bart'] as CharacterId[]).filter(
    (id) => sim.enemies[id].location === sim.activeCam
  );

  const musicPct = Math.round(sim.musicBoxLevel);
  const donasEscaped = sim.enemies.donas.location === 'ESCAPED';
  const musicStatus = donasEscaped
    ? 'ESCAPÓ'
    : musicPct < 15
      ? 'CRÍTICA'
      : musicPct < 35
        ? 'BAJA'
        : 'ESTABLE';

  // Circular progress math for the iconic FNAF 2 Music Box ring
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - sim.musicBoxLevel / 100);

  const handleFeedPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, [data-no-camlight="true"]')) return;
    onSetCamLight(true);
  };

  return (
    <div className="fixed inset-0 z-25 bg-[#090A0F] overflow-hidden">
      {/* CCTV Room Feed — hold anywhere on the feed to shine the camera flashlight */}
      <div
        onPointerDown={handleFeedPointerDown}
        onPointerUp={() => onSetCamLight(false)}
        onPointerCancel={() => onSetCamLight(false)}
        onPointerLeave={() => onSetCamLight(false)}
        className="relative h-full w-full overflow-hidden cursor-pointer select-none"
      >
        {!roomImgFailed ? (
          <img
            src={CCTV_ROOM_IMAGE_PATH}
            alt={`Cámara ${cam.code} ${cam.name}`}
            referrerPolicy="no-referrer"
            onError={() => setRoomImgFailed(true)}
            className="pixelated h-full w-full object-cover transition-transform duration-300"
            style={{
              filter: sim.camLightOn
                ? `${cam.bgFilter} brightness(1.45)`
                : `${cam.bgFilter} grayscale(0.45)`,
              transform: cam.bgTransform,
            }}
          />
        ) : (
          <div className="h-full w-full bg-zinc-950" />
        )}

        {/* Night-vision green tint */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: sim.camLightOn
              ? 'radial-gradient(circle at 50% 48%, rgba(254,249,195,0.18) 0%, rgba(0,0,0,0.45) 75%)'
              : 'radial-gradient(circle at 50% 50%, rgba(34,197,94,0.08) 0%, rgba(0,0,0,0.68) 85%)',
          }}
        />

        {/* Characters present in this camera room */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-6 px-12 pb-16">
          {presentCharacters.map((id, idx) => {
            // In CAM 11, Donas gradually emerges from the Prize Box as music box drains!
            const isDonasInBox = id === 'donas' && sim.activeCam === 'CAM_11';
            const donasOpacity = isDonasInBox
              ? Math.max(0.28, 1 - sim.musicBoxLevel / 110)
              : sim.camLightOn
                ? 0.96
                : 0.72;
            const donasScale = isDonasInBox ? 0.72 + (1 - sim.musicBoxLevel / 100) * 0.45 : 1;

            return (
              <div
                key={id}
                className="flex flex-col items-center transition-all duration-200"
                style={{
                  opacity: donasOpacity,
                  transform: `translateY(${idx % 2 === 0 ? 0 : -14}px) scale(${donasScale})`,
                }}
              >
                <CharacterSprite
                  id={id}
                  overrides={overrides}
                  animateMotion={!reducedVhs}
                  smileIntensity={id === 'dud' ? 0.65 : 0.7}
                  className="h-[42vh] w-[42vh] max-h-[340px] max-w-[340px] drop-shadow-[0_0_20px_rgba(0,0,0,0.9)]"
                />
              </div>
            );
          })}
        </div>

        {/* RARE 5-SECOND DANCING CAT VIDEO EASTER EGG WITH ITS ORIGINAL MUSIC */}
        {showDancingCat && (
          <div className="pointer-events-none absolute inset-0 z-5 flex items-center justify-center bg-black/45">
            <div className="relative flex flex-col items-center">
              <video
                ref={catVideoRef}
                src={DANCING_CAT_VIDEO_PATH}
                autoPlay
                loop
                playsInline
                className="h-[62vh] max-h-[520px] w-auto border-2 border-zinc-300/70 shadow-[0_0_50px_rgba(255,255,255,0.28)]"
              />
              <div className="mt-2 bg-black/85 border border-amber-400/80 px-3 py-1 font-mono text-xs font-bold tabular-nums text-amber-300">
                SEÑAL INTERCEPTADA · {sim.dancingCatTimer.toFixed(1)}s
              </div>
            </div>
          </div>
        )}

        {/* Camera switch static burst */}
        {sim.camStaticBurst > 0.05 && (
          <div
            className="vhs-static-pattern pointer-events-none absolute inset-0 bg-zinc-900/75"
            style={{ opacity: reducedVhs ? sim.camStaticBurst * 0.45 : sim.camStaticBurst }}
          />
        )}

        {/* CCTV Frame Border & Live Recording Header */}
        <div className="pointer-events-none absolute inset-4 border-2 border-zinc-400/35" />

        <div className="absolute top-24 left-8 flex flex-wrap items-center gap-3 bg-black/75 border border-zinc-700 px-3.5 py-2">
          <div className="flex items-center gap-2 font-mono text-xs font-bold text-red-400">
            <Radio className="h-4 w-4" />
            <span>REC</span>
          </div>
          <span className="text-zinc-600">·</span>
          <span className="font-display text-sm text-white">{cam.code}</span>
          <span className="text-zinc-600">/</span>
          <span className="font-mono text-xs text-zinc-200">{cam.name}</span>
        </div>

        {/* Camera Flashlight Button (for brightening dark rooms) */}
        <div className="absolute top-24 right-8">
          <button
            type="button"
            disabled={sim.flashlightBattery <= 0 || bartInOffice}
            onPointerDown={() => onSetCamLight(true)}
            onPointerUp={() => onSetCamLight(false)}
            onPointerLeave={() => onSetCamLight(false)}
            className={`flex min-h-[48px] cursor-pointer items-center gap-2 border-2 px-4 py-2 font-mono text-xs font-bold whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-white ${
              sim.camLightOn
                ? 'border-zinc-100 bg-zinc-200 text-zinc-950 shadow-[0_0_16px_rgba(255,255,255,0.3)]'
                : 'border-zinc-300/85 bg-zinc-800/95 text-white shadow-[0_6px_16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.2)] hover:border-white hover:bg-zinc-700'
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <Flashlight className="h-4 w-4 shrink-0" />
            <span>LUZ CÁMARA</span>
            <kbd className="border border-current/40 bg-black/30 px-1.5 py-0.5 text-[10px]">
              ESPACIO
            </kbd>
          </button>
        </div>

        {/* PRIZE CORNER (CAM 11) MUSIC BOX WIND-UP CONTROL */}
        {sim.activeCam === 'CAM_11' && (
          <div
            data-no-camlight="true"
            className="absolute bottom-24 left-8 z-10 flex items-center gap-4 bg-[#090A0F]/92 border-2 border-zinc-700 p-4 shadow-xl cursor-default"
          >
            {/* Circular gauge */}
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
              <svg className="h-16 w-16 -rotate-90" viewBox="0 0 68 68">
                <circle
                  cx="34"
                  cy="34"
                  r={radius}
                  fill="none"
                  stroke="#27272a"
                  strokeWidth="6"
                />
                <circle
                  cx="34"
                  cy="34"
                  r={radius}
                  fill="none"
                  stroke={
                    donasEscaped || musicPct < 15
                      ? '#ef4444'
                      : musicPct < 35
                        ? '#f59e0b'
                        : '#22c55e'
                  }
                  strokeWidth="6"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="square"
                />
              </svg>
              <span className="absolute font-mono text-xs font-bold tabular-nums text-white">
                {musicPct}%
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 font-mono text-xs">
                <Music className="h-3.5 w-3.5 text-cyan-400" />
                <span className="text-zinc-300">Caja de Donas</span>
                <span className="text-zinc-600">·</span>
                <span
                  className={
                    donasEscaped || musicPct < 15
                      ? 'font-bold text-red-400'
                      : musicPct < 35
                        ? 'font-bold text-amber-400'
                        : 'text-emerald-400'
                  }
                >
                  {musicStatus}
                </span>
              </div>

              <button
                type="button"
                disabled={donasEscaped}
                onPointerDown={() => onSetWinding(true)}
                onPointerUp={() => onSetWinding(false)}
                onPointerLeave={() => onSetWinding(false)}
                className={`flex min-h-[50px] cursor-pointer items-center justify-center gap-2 border-2 px-4 py-2 font-display text-xs whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-white ${
                  sim.isWinding
                    ? 'border-zinc-100 bg-zinc-200 text-zinc-950 shadow-[0_0_16px_rgba(255,255,255,0.28)]'
                    : 'border-zinc-300/90 bg-zinc-800/95 text-white shadow-[0_4px_14px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.22)] hover:border-white hover:bg-zinc-700'
                } disabled:cursor-not-allowed disabled:border-red-700 disabled:bg-red-950/80 disabled:text-red-300`}
              >
                <span>
                  {donasEscaped
                    ? 'DEMASIADO TARDE'
                    : sim.isWinding
                      ? 'DANDO CUERDA...'
                      : 'MANTENER: DAR CUERDA'}
                </span>
                {!donasEscaped && (
                  <kbd className="border border-current/40 bg-black/30 px-1.5 py-0.5 font-mono text-[10px]">
                    W
                  </kbd>
                )}
              </button>
            </div>
          </div>
        )}

        {/* INTERACTIVE FNAF 2 FLOORPLAN CAMERA MAP (Bottom-Right) */}
        <div
          data-no-camlight="true"
          className="absolute bottom-24 right-8 z-10 w-[330px] sm:w-[370px] bg-[#090A0F]/92 border-2 border-zinc-700 p-3 cursor-default"
        >
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-zinc-400">
            <span>MAPA DE SEGURIDAD (11 CÁMARAS)</span>
            <span className="text-emerald-400">{cam.code}</span>
          </div>

          <div className="relative h-[200px] w-full border border-zinc-800 bg-[#10131b]">
            {/* Minimal schematic corridors */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
            >
              <rect x="26" y="34" width="18" height="44" fill="none" stroke="#94a3b8" strokeWidth="1" />
              <rect x="6" y="10" width="88" height="72" fill="none" stroke="#64748b" strokeWidth="0.8" />
              <line x1="20" y1="82" x2="30" y2="90" stroke="#94a3b8" strokeWidth="1.2" />
              <line x1="52" y1="82" x2="40" y2="90" stroke="#94a3b8" strokeWidth="1.2" />
            </svg>

            {/* 11 Clickable Camera Buttons */}
            {CAMERA_LIST.map((camId) => {
              const c = CAMERAS[camId];
              const isSelected = sim.activeCam === camId;
              const isPrizeAlert =
                camId === 'CAM_11' &&
                sim.enemies.donas.aiLevel > 0 &&
                (sim.musicBoxLevel < 28 || donasEscaped);

              return (
                <button
                  key={camId}
                  type="button"
                  onClick={() => onSelectCam(camId)}
                  style={{ left: `${c.mapX}%`, top: `${c.mapY}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 min-h-[32px] min-w-[56px] cursor-pointer border-2 px-2 py-0.5 font-mono text-[11px] font-bold whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-white ${
                    isSelected
                      ? 'border-white bg-zinc-100 text-zinc-950 shadow-[0_0_12px_rgba(255,255,255,0.35)] z-10'
                      : isPrizeAlert
                        ? 'border-red-300 bg-red-900/95 text-white shadow-md'
                        : 'border-zinc-400/80 bg-zinc-800/95 text-zinc-100 shadow-[0_3px_8px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.16)] hover:border-white hover:bg-zinc-700'
                  }`}
                  title={`${c.code} - ${c.name}`}
                >
                  <span className="flex items-center justify-center gap-1">
                    {isPrizeAlert && <AlertTriangle className="h-3 w-3 text-amber-200" />}
                    {camId === 'CAM_11' ? 'C11 ★' : c.code.replace('CAM ', 'C')}
                  </span>
                </button>
              );
            })}

            {/* Player Office Marker */}
            <div className="pointer-events-none absolute bottom-1.5 left-[34%] -translate-x-1/2 border border-zinc-500 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              TÚ (OFICINA)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
