import { useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  BatteryLow,
  BatteryWarning,
  Flashlight,
  LogOut,
  Monitor,
  Shield,
} from 'lucide-react';
import { OFFICE_IMAGE_PATH } from '../data/gameData';
import type { CustomAssetOverrides, NightConfig, SimulationState } from '../types/game';
import { CharacterSprite } from './PixelSprites';

interface OfficeViewProps {
  sim: SimulationState;
  config: NightConfig;
  overrides: CustomAssetOverrides;
  reducedVhs: boolean;
  onPanX: (pan: number) => void;
  onHallLight: (on: boolean) => void;
  onLeftVentLight: (on: boolean) => void;
  onRightVentLight: (on: boolean) => void;
  onToggleMask: () => void;
  onToggleMonitor: () => void;
  onExitToMenu: () => void;
}

function formatHour(hour: number): string {
  if (hour <= 0) return '12:00 AM';
  return `${hour}:00 AM`;
}

export function OfficeView({
  sim,
  config,
  overrides,
  reducedVhs,
  onPanX,
  onHallLight,
  onLeftVentLight,
  onRightVentLight,
  onToggleMask,
  onToggleMonitor,
  onExitToMenu,
}: OfficeViewProps) {
  const [officeImgFailed, setOfficeImgFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (sim.isMonitorOpen) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const norm = ((e.clientX - rect.left) / rect.width) * 2 - 1; // -1..+1
    // Deadzone in the center so controls stay steady
    const mapped = Math.abs(norm) < 0.14 ? 0 : Math.sign(norm) * ((Math.abs(norm) - 0.14) / 0.86);
    onPanX(mapped);
  };

  const tungInHall = sim.enemies.tung.location === 'HALLWAY';
  const homeroInLeftVent = sim.enemies.homero.location === 'LEFT_VENT_BLIND';
  const homeroInOffice = sim.enemies.homero.location === 'OFFICE_BLACKOUT';
  const dudInRightVent = sim.enemies.dud.location === 'RIGHT_VENT_BLIND';
  const dudSliding = sim.enemies.dud.location === 'OFFICE_SLIDE';
  const bartInLeftVent = sim.enemies.bart.location === 'LEFT_VENT_BLIND';
  const bartInOffice = sim.enemies.bart.location === 'OFFICE_BB_TAUNT';
  const donasEscaped = sim.enemies.donas.location === 'ESCAPED';

  const musicBoxLow = sim.musicBoxLevel < 28 && sim.enemies.donas.aiLevel > 0;
  const batteryPct = Math.round(sim.flashlightBattery);
  const batteryBars = Math.ceil(sim.flashlightBattery / 20);
  const batteryStatus = bartInOffice
    ? 'ROBADAS'
    : batteryPct <= 0
      ? 'SIN PILA'
      : batteryPct <= 25
        ? 'BAJA'
        : 'OK';

  // Subtle horizontal pan offset (-6% to +6%) so both Left & Right Vents stay clearly visible on screen
  const panShiftPct = -sim.officePanX * 6;

  // Blackout flicker overlay opacity
  const blackoutDim =
    sim.blackoutIntensity > 0
      ? reducedVhs
        ? 0.62
        : sim.blackoutIntensity
      : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative h-full w-full overflow-hidden bg-[#090A0F] select-none"
    >
      {/* Pannable Wide Office Stage */}
      <div
        className="relative h-full w-[114%] -ml-[7%] transition-transform duration-150 ease-out will-change-transform"
        style={{
          transform: `translate3d(${panShiftPct}%, 0, 0)`,
        }}
      >
        {/* Office Background */}
        {!officeImgFailed ? (
          <img
            src={OFFICE_IMAGE_PATH}
            alt="Oficina de seguridad FNAF 2"
            referrerPolicy="no-referrer"
            onError={() => setOfficeImgFailed(true)}
            className="pixelated h-full w-full object-cover brightness-[0.68] contrast-[1.16]"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-b from-zinc-900 via-[#11131a] to-black" />
        )}

        {/* Base dim darkness layer */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-100"
          style={{
            background:
              'radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0.22) 15%, rgba(0,0,0,0.72) 85%)',
          }}
        />

        {/* CENTER HALLWAY INTERACTIVE ZONE & FLASHLIGHT CONE */}
        <div
          onPointerDown={() => onHallLight(true)}
          onPointerUp={() => onHallLight(false)}
          onPointerLeave={() => onHallLight(false)}
          className="group absolute left-[35%] top-[24%] h-[42%] w-[30%] cursor-pointer"
          title="Mantén presionado para alumbrar el Pasillo Central"
        >
          {/* Pitch black corridor when flashlight is OFF */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-75"
            style={{
              background: sim.hallLightOn
                ? 'radial-gradient(circle at 50% 48%, rgba(254, 243, 199, 0.28) 0%, rgba(245, 158, 11, 0.12) 48%, rgba(0,0,0,0.82) 82%)'
                : 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.92) 45%, rgba(0,0,0,0.4) 100%)',
            }}
          />

          {/* Subtle industrial corner brackets so player clearly sees the hallway is clickable */}
          <div className="pointer-events-none absolute inset-2 border border-zinc-400/25 transition-colors group-hover:border-zinc-200/55">
            <span className="absolute -top-0.5 -left-0.5 h-3.5 w-3.5 border-t-2 border-l-2 border-zinc-300/75" />
            <span className="absolute -top-0.5 -right-0.5 h-3.5 w-3.5 border-t-2 border-r-2 border-zinc-300/75" />
            <span className="absolute -bottom-0.5 -left-0.5 h-3.5 w-3.5 border-b-2 border-l-2 border-zinc-300/75" />
            <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 border-b-2 border-r-2 border-zinc-300/75" />
          </div>

          {!sim.hallLightOn && !sim.isMaskOn && !bartInOffice && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 border border-zinc-400/50 bg-zinc-900/85 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wide text-zinc-200 whitespace-nowrap shadow-md group-hover:border-zinc-200 group-hover:text-white">
              PASILLO · CLIC / [ESPACIO]
            </div>
          )}

          {/* Tung Tung Tung Sahur standing in the Center Hallway! */}
          {tungInHall && sim.hallLightOn && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-4">
              <CharacterSprite
                id="tung"
                overrides={overrides}
                animateMotion={!reducedVhs}
                className="h-[88%] w-auto drop-shadow-[0_0_24px_rgba(245,158,11,0.45)]"
              />
              {/* Flash stun feedback */}
              <div className="mt-1 bg-black/85 border border-amber-400/80 px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-amber-200">
                ATURDIENDO {Math.min(100, Math.round((sim.enemies.tung.flashExposure / 1.15) * 100))}%
              </div>
            </div>
          )}

          {/* Faint eyes glint in dark hallway if Tung is close & flashlight off */}
          {tungInHall && !sim.hallLightOn && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="flex gap-5 opacity-55">
                <span className="h-2 w-2 bg-amber-200 shadow-[0_0_8px_#fde68a]" />
                <span className="h-2 w-2 bg-amber-200 shadow-[0_0_8px_#fde68a]" />
              </div>
            </div>
          )}
        </div>

        {/* LEFT AIR VENT ZONE + CLEARLY VISIBLE TACTILE LIGHT BUTTON */}
        <div className="absolute left-[7.5%] top-[18%] h-[42%] w-[15.5%] min-w-[138px]">
          <div
            className="pointer-events-none relative h-full w-full overflow-hidden border-2 border-zinc-500/80 shadow-[inset_0_0_20px_rgba(0,0,0,0.85)] transition-colors duration-75"
            style={{
              background: sim.leftVentLightOn
                ? 'radial-gradient(circle at 50% 55%, rgba(250, 204, 21, 0.25) 0%, rgba(15, 18, 26, 0.9) 85%)'
                : 'rgba(5, 6, 10, 0.9)',
            }}
          >
            <div className="absolute top-1.5 left-1.5 border border-zinc-600/80 bg-zinc-900/90 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-zinc-300">
              DUCTO IZQ
            </div>
            {sim.leftVentLightOn && (homeroInLeftVent || bartInLeftVent) && (
              <div className="flex h-full w-full items-center justify-center gap-1 p-2 pt-6">
                {homeroInLeftVent && (
                  <CharacterSprite
                    id="homero"
                    overrides={overrides}
                    animateMotion={!reducedVhs}
                    className={`${
                      bartInLeftVent ? 'h-[82%] w-[48%]' : 'h-[92%] w-[92%]'
                    } drop-shadow-[0_0_16px_rgba(234,179,8,0.5)]`}
                  />
                )}
                {bartInLeftVent && (
                  <CharacterSprite
                    id="bart"
                    overrides={overrides}
                    animateMotion={!reducedVhs}
                    className={`${
                      homeroInLeftVent ? 'h-[82%] w-[48%]' : 'h-[92%] w-[92%]'
                    } drop-shadow-[0_0_16px_rgba(249,115,22,0.55)]`}
                  />
                )}
              </div>
            )}
            {sim.leftVentLightOn && !homeroInLeftVent && !bartInLeftVent && (
              <div className="flex h-full w-full items-end justify-center pb-2">
                <span className="font-mono text-[10px] text-zinc-300">DUCTO VACÍO</span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={sim.isMaskOn || sim.isMonitorOpen || bartInOffice}
            onPointerDown={() => onLeftVentLight(true)}
            onPointerUp={() => onLeftVentLight(false)}
            onPointerLeave={() => onLeftVentLight(false)}
            className={`mt-2.5 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 border-2 px-3 py-2 font-mono text-xs font-bold tracking-wide whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-white ${
              sim.leftVentLightOn
                ? 'border-zinc-100 bg-zinc-200 text-zinc-950 shadow-[0_0_16px_rgba(255,255,255,0.3)]'
                : 'border-zinc-300/85 bg-zinc-800/95 text-white shadow-[0_6px_16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.22)] hover:border-white hover:bg-zinc-700'
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <Flashlight className="h-4 w-4 shrink-0" />
            <span>LUZ IZQ</span>
            <kbd className="border border-current/40 bg-black/25 px-1.5 py-0.5 text-[10px]">Q</kbd>
          </button>
        </div>

        {/* RIGHT AIR VENT ZONE + CLEARLY VISIBLE TACTILE LIGHT BUTTON */}
        <div className="absolute right-[7.5%] top-[18%] h-[42%] w-[15.5%] min-w-[138px]">
          <div
            className="pointer-events-none relative h-full w-full overflow-hidden border-2 border-zinc-500/80 shadow-[inset_0_0_20px_rgba(0,0,0,0.85)] transition-colors duration-75"
            style={{
              background: sim.rightVentLightOn
                ? 'radial-gradient(circle at 50% 55%, rgba(56, 189, 248, 0.24) 0%, rgba(15, 18, 26, 0.9) 85%)'
                : 'rgba(5, 6, 10, 0.9)',
            }}
          >
            <div className="absolute top-1.5 right-1.5 border border-zinc-600/80 bg-zinc-900/90 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-zinc-300">
              DUCTO DER
            </div>
            {sim.rightVentLightOn && dudInRightVent && (
              <div className="flex h-full w-full items-center justify-center p-2 pt-6">
                <CharacterSprite
                  id="dud"
                  overrides={overrides}
                  animateMotion={!reducedVhs}
                  smileIntensity={0.78}
                  className="h-[92%] w-[92%] drop-shadow-[0_0_16px_rgba(56,189,248,0.45)]"
                />
              </div>
            )}
            {sim.rightVentLightOn && !dudInRightVent && (
              <div className="flex h-full w-full items-end justify-center pb-2">
                <span className="font-mono text-[10px] text-zinc-300">DUCTO VACÍO</span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={sim.isMaskOn || sim.isMonitorOpen || bartInOffice}
            onPointerDown={() => onRightVentLight(true)}
            onPointerUp={() => onRightVentLight(false)}
            onPointerLeave={() => onRightVentLight(false)}
            className={`mt-2.5 flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 border-2 px-3 py-2 font-mono text-xs font-bold tracking-wide whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-white ${
              sim.rightVentLightOn
                ? 'border-zinc-100 bg-zinc-200 text-zinc-950 shadow-[0_0_16px_rgba(255,255,255,0.3)]'
                : 'border-zinc-300/85 bg-zinc-800/95 text-white shadow-[0_6px_16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.22)] hover:border-white hover:bg-zinc-700'
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <Flashlight className="h-4 w-4 shrink-0" />
            <span>LUZ DER</span>
            <kbd className="border border-current/40 bg-black/25 px-1.5 py-0.5 text-[10px]">E</kbd>
          </button>
        </div>

        {/* OFFICE INTRUSION: HOMERO BLACKOUT ENCOUNTER */}
        {homeroInOffice && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="flex flex-col items-center">
              <CharacterSprite
                id="homero"
                overrides={overrides}
                animateMotion={!reducedVhs}
                className="h-[54vh] w-[54vh] max-h-[430px] max-w-[430px] drop-shadow-[0_0_36px_rgba(239,68,68,0.55)]"
              />
              {!sim.isMaskOn && (
                <div className="mt-2 bg-red-600 px-3 py-1 font-display text-xs tracking-wider text-white">
                  ¡PONTE LA MÁSCARA [M]!
                </div>
              )}
            </div>
          </div>
        )}

        {/* OFFICE INTRUSION: THE DUD SLOW-SMILE SLIDE (Exact Toy Bonnie Mechanic) */}
        {dudSliding && (
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            <div
              className="absolute top-[16%] transition-transform duration-75 will-change-transform"
              style={{
                left: '50%',
                transform: `translate3d(${(0.55 - sim.enemies.dud.slideProgress * 1.15) * 90}vw, 0, 0)`,
              }}
            >
              <CharacterSprite
                id="dud"
                overrides={overrides}
                animateMotion={!reducedVhs}
                smileIntensity={0.45 + sim.enemies.dud.slideProgress * 0.55}
                className="h-[54vh] w-[54vh] max-h-[440px] max-w-[440px] drop-shadow-[0_0_32px_rgba(56,189,248,0.45)]"
              />
            </div>
          </div>
        )}

        {/* OFFICE INTRUSION: PREPUCIO LOPEZ (BALLOON BOY BATTERY THIEF) */}
        {bartInOffice && (
          <div className="pointer-events-none absolute left-[19%] bottom-[16%] z-10 flex flex-col items-center">
            <CharacterSprite
              id="bart"
              overrides={overrides}
              animateMotion={!reducedVhs}
              className="h-[46vh] w-[46vh] max-h-[360px] max-w-[360px] drop-shadow-[0_0_28px_rgba(249,115,22,0.55)]"
            />
            <div className="mt-1 bg-zinc-900/95 border-2 border-zinc-300 px-3 py-1 font-mono text-[11px] font-bold tracking-wide text-amber-200 shadow-lg">
              ¡PREPUCIO ROBÓ TUS PILAS! · MÁSCARA [M] PARA ECHARLO ({Math.max(1, Math.ceil(8.5 - sim.enemies.bart.dangerTimer))}s)
            </div>
          </div>
        )}

        {/* Blackout Flicker Veil */}
        {blackoutDim > 0 && (
          <div
            className="pointer-events-none absolute inset-0 z-15 bg-black transition-opacity duration-75"
            style={{ opacity: blackoutDim }}
          />
        )}
      </div>

      {/* FREDDY-STYLE MASK OVERLAY (With genuinely transparent eye holes!) */}
      <div
        className={`pointer-events-none fixed inset-0 z-20 transition-transform duration-150 ease-out will-change-transform ${
          sim.isMaskOn ? 'translate-y-0' : '-translate-y-full'
        }`}
        aria-hidden={!sim.isMaskOn}
      >
        {overrides.maskImageUrl ? (
          <img
            src={overrides.maskImageUrl}
            alt="Máscara personalizada"
            referrerPolicy="no-referrer"
            className="pixelated h-full w-full object-cover opacity-95"
          />
        ) : (
          <svg
            viewBox="0 0 1600 900"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            <defs>
              <mask id="fnaf2-eye-cutouts">
                <rect x="0" y="0" width="1600" height="900" fill="white" />
                {/* Left ragged eye cutout */}
                <ellipse cx="520" cy="410" rx="235" ry="155" fill="black" />
                {/* Right ragged eye cutout */}
                <ellipse cx="1080" cy="410" rx="235" ry="155" fill="black" />
              </mask>
              <radialGradient id="maskFabric" cx="50%" cy="45%" r="65%">
                <stop offset="0%" stopColor="#3b2616" />
                <stop offset="65%" stopColor="#1e130b" />
                <stop offset="100%" stopColor="#090604" />
              </radialGradient>
            </defs>
            {/* Hollowed mask shell */}
            <rect
              x="0"
              y="0"
              width="1600"
              height="900"
              fill="url(#maskFabric)"
              mask="url(#fnaf2-eye-cutouts)"
            />
            {/* Gritty inner rim around eye cutouts */}
            <ellipse
              cx="520"
              cy="410"
              rx="238"
              ry="158"
              fill="none"
              stroke="#090604"
              strokeWidth="22"
            />
            <ellipse
              cx="1080"
              cy="410"
              rx="238"
              ry="158"
              fill="none"
              stroke="#090604"
              strokeWidth="22"
            />
            {/* Nose bridge bump */}
            <rect x="755" y="470" width="90" height="58" rx="18" fill="#120b07" />
          </svg>
        )}
        {sim.isMaskOn && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-black/75 border border-zinc-700 px-3 py-1 font-mono text-xs text-zinc-300">
            MÁSCARA PUESTA · RESPIRANDO (NO PROTEGE DE TUNG NI DONAS)
          </div>
        )}
      </div>

      {/* TOP HUD BAR (Unobtrusive, tabular numerals, non-hue-only state) */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-start justify-between gap-4 px-5 py-4">
        {/* Top-Left: Battery + Music Box Alert */}
        <div className="flex flex-col gap-2">
          <div className="bg-[#090A0F]/85 border border-zinc-800 px-3.5 py-2 backdrop-blur-xs">
            <div className="flex items-center gap-2 font-mono text-xs text-zinc-300">
              {batteryPct <= 0 ? (
                <BatteryWarning className="h-4 w-4 text-red-500" />
              ) : batteryPct <= 25 ? (
                <BatteryLow className="h-4 w-4 text-amber-400" />
              ) : (
                <BatteryCharging className="h-4 w-4 text-emerald-400" />
              )}
              <span>Linterna</span>
              <span className="tabular-nums font-bold text-white">{batteryPct}%</span>
              <span className="text-zinc-500">·</span>
              <span
                className={
                  bartInOffice || batteryPct <= 0
                    ? 'text-red-400 font-semibold'
                    : batteryPct <= 25
                      ? 'text-amber-400 font-semibold'
                      : 'text-emerald-400'
                }
              >
                {batteryStatus}
              </span>
            </div>
            <div className="mt-1.5 flex gap-1">
              {[1, 2, 3, 4, 5].map((seg) => (
                <div
                  key={seg}
                  className={`h-2.5 w-7 border ${
                    bartInOffice
                      ? 'border-red-600 bg-red-950'
                      : seg <= batteryBars
                        ? batteryPct <= 25
                          ? 'border-amber-400 bg-amber-400'
                          : 'border-emerald-400 bg-emerald-400'
                        : 'border-zinc-700 bg-zinc-900'
                  }`}
                />
              ))}
            </div>
          </div>

          {bartInOffice && (
            <div className="flex items-center gap-2 border border-orange-500 bg-orange-950/90 px-3 py-1.5 font-mono text-xs font-bold text-orange-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>PREPUCIO LOPEZ DESACTIVÓ TUS LUCES</span>
            </div>
          )}

          {/* FNAF 2 Authentic Music Box Warning (visible even outside Monitor!) */}
          {(musicBoxLow || donasEscaped) && (
            <div
              className={`flex items-center gap-2 border px-3 py-1.5 font-mono text-xs font-bold ${
                donasEscaped || sim.musicBoxLevel < 12
                  ? 'border-red-500 bg-red-950/90 text-red-200'
                  : 'border-amber-500 bg-amber-950/90 text-amber-200'
              }`}
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                {donasEscaped
                  ? 'DONAS ESCAPÓ DE CAM 11'
                  : `CAJA CAM 11: ${Math.round(sim.musicBoxLevel)}%`}
              </span>
            </div>
          )}
        </div>

        {/* Top-Right: Clock, Night Label, Exit */}
        <div className="pointer-events-auto flex items-start gap-3">
          <div className="bg-[#090A0F]/85 border border-zinc-800 px-4 py-2 text-right backdrop-blur-xs">
            <div className="font-display text-xl sm:text-2xl tracking-wide text-white tabular-nums chromatic-text">
              {formatHour(sim.currentHour)}
            </div>
            <div className="mt-0.5 flex items-center justify-end gap-2 font-mono text-xs text-zinc-400">
              <span>{config.label}</span>
              <span>·</span>
              <span>{config.fastClock ? 'Modo Rápido' : 'Turno Normal'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitToMenu}
            className="flex min-h-[44px] items-center gap-1.5 border border-zinc-700 bg-[#090A0F]/90 px-3 py-2 font-sans text-xs font-semibold text-zinc-300 whitespace-nowrap hover:border-zinc-500 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
            title="Salir al menú principal"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </div>

      {/* BOTTOM FNAF 2 ACTION DOCK (Clear, tactile, understated industrial controls) */}
      <div className="fixed bottom-3 left-3 right-3 z-30 flex items-center justify-between gap-3 bg-[#090A0F]/80 border border-zinc-600/75 p-2.5 shadow-[0_-6px_24px_rgba(0,0,0,0.8)] backdrop-blur-xs">
        {/* Left: Mask Toggle Bar */}
        <button
          type="button"
          onClick={onToggleMask}
          className={`flex min-h-[54px] flex-1 max-w-[320px] cursor-pointer items-center justify-center gap-2 border-2 px-4 py-2.5 font-display text-xs sm:text-sm whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-white ${
            sim.isMaskOn
              ? 'border-red-300 bg-red-800/95 text-white shadow-[0_0_16px_rgba(239,68,68,0.35)]'
              : 'border-red-300/75 bg-zinc-800/95 text-red-100 shadow-[0_4px_12px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.18)] hover:border-red-200 hover:bg-red-950/90'
          }`}
        >
          <Shield className="h-4 w-4 shrink-0" />
          <span>{sim.isMaskOn ? 'Quitar Máscara' : 'Máscara'}</span>
          <kbd className="border border-current/40 bg-black/30 px-1.5 py-0.5 font-mono text-[11px]">M</kbd>
        </button>

        {/* Center: Hallway Flashlight Hold Button */}
        {!sim.isMonitorOpen && (
          <button
            type="button"
            disabled={sim.isMaskOn || batteryPct <= 0 || bartInOffice}
            onPointerDown={() => onHallLight(true)}
            onPointerUp={() => onHallLight(false)}
            onPointerLeave={() => onHallLight(false)}
            className={`flex min-h-[54px] cursor-pointer items-center justify-center gap-2 border-2 px-5 py-2.5 font-mono text-xs sm:text-sm font-bold whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-white ${
              sim.hallLightOn
                ? 'border-zinc-100 bg-zinc-200 text-zinc-950 shadow-[0_0_16px_rgba(255,255,255,0.3)]'
                : 'border-zinc-300/85 bg-zinc-800/95 text-white shadow-[0_4px_12px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.2)] hover:border-white hover:bg-zinc-700'
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <Flashlight className="h-4 w-4 shrink-0" />
            <span>{bartInOffice ? 'Linterna Bloqueada' : 'Linterna'}</span>
            {!bartInOffice && (
              <kbd className="border border-current/40 bg-black/30 px-1.5 py-0.5 text-[11px]">
                ESPACIO
              </kbd>
            )}
          </button>
        )}

        {/* Right: Monitor CCTV Toggle Bar */}
        <button
          type="button"
          onClick={onToggleMonitor}
          className={`flex min-h-[54px] flex-1 max-w-[320px] cursor-pointer items-center justify-center gap-2 border-2 px-4 py-2.5 font-display text-xs sm:text-sm whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-white ${
            sim.isMonitorOpen
              ? 'border-zinc-100 bg-zinc-200 text-zinc-950 shadow-[0_0_16px_rgba(255,255,255,0.28)]'
              : 'border-zinc-300/85 bg-zinc-800/95 text-white shadow-[0_4px_12px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.2)] hover:border-white hover:bg-zinc-700'
          }`}
        >
          <Monitor className="h-4 w-4 shrink-0" />
          <span>{sim.isMonitorOpen ? 'Bajar Monitor' : 'Monitor CCTV'}</span>
          <kbd className="border border-current/40 bg-black/30 px-1.5 py-0.5 font-mono text-[11px]">C</kbd>
        </button>
      </div>
    </div>
  );
}
