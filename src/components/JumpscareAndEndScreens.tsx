import { ArrowRight, Home, RotateCcw, Skull, Trophy } from 'lucide-react';
import { CHARACTERS } from '../data/gameData';
import type { CharacterId, CustomAssetOverrides, NightConfig, SimulationState } from '../types/game';
import { CharacterSprite } from './PixelSprites';

interface JumpscareViewProps {
  killer: CharacterId;
  overrides: CustomAssetOverrides;
  reducedVhs: boolean;
}

export function JumpscareView({ killer, overrides, reducedVhs }: JumpscareViewProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-hidden bg-black">
      {/* Strobe flash backdrop */}
      <div
        className={`absolute inset-0 ${
          reducedVhs ? 'bg-red-950/60' : 'bg-red-600/35 animate-pulse'
        }`}
      />
      <div className="vhs-static-pattern absolute inset-0 opacity-45" />

      {/* Violent zoomed character sprite */}
      <div className={reducedVhs ? 'scale-110' : 'animate-jumpscare'}>
        <CharacterSprite
          id={killer}
          overrides={overrides}
          blendDark
          smileIntensity={1}
          className="h-[82vh] w-[82vh] max-h-[700px] max-w-[700px] drop-shadow-[0_0_50px_rgba(239,68,68,0.8)]"
        />
      </div>

      {/* Bottom shitpost VHS glitch caption */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-black/85 border-2 border-red-500 px-5 py-2 font-display text-lg sm:text-2xl text-red-400 chromatic-text whitespace-nowrap">
        {CHARACTERS[killer].name.toUpperCase()}
      </div>
    </div>
  );
}

interface GameOverViewProps {
  killer: CharacterId;
  reason: string;
  config: NightConfig;
  lastSim: SimulationState | null;
  overrides: CustomAssetOverrides;
  onRetry: () => void;
  onMenu: () => void;
}

export function GameOverView({
  killer,
  reason,
  config,
  lastSim,
  overrides,
  onRetry,
  onMenu,
}: GameOverViewProps) {
  const hourStr = lastSim ? (lastSim.currentHour === 0 ? '12:00 AM' : `${lastSim.currentHour}:00 AM`) : '12:00 AM';

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#090A0F] px-6 py-10 overflow-y-auto">
      <div className="vhs-static-pattern pointer-events-none absolute inset-0 opacity-20" />

      <div className="relative z-10 w-full max-w-xl border border-zinc-800 bg-[#12141c]/95 p-8">
        <div className="flex items-center gap-3 text-red-500">
          <Skull className="h-6 w-6 shrink-0" />
          <span className="font-mono text-xs font-semibold tracking-wider text-red-400">
            SEÑAL PERDIDA · {config.label} · {hourStr}
          </span>
        </div>

        <h1 className="mt-3 font-display text-3xl sm:text-4xl text-white chromatic-text">
          GAME OVER
        </h1>

        <div className="mt-6 flex flex-col sm:flex-row items-center gap-5 border-y border-zinc-800 py-5">
          <div className="flex h-28 w-28 shrink-0 items-center justify-center border border-zinc-700 bg-black p-2">
            <CharacterSprite
              id={killer}
              overrides={overrides}
              blendDark
              smileIntensity={0.95}
              className="h-full w-full"
            />
          </div>
          <div className="space-y-1.5 text-left">
            <div className="font-display text-base text-amber-300">
              Te atrapó: {CHARACTERS[killer].name}
            </div>
            <p className="text-sm leading-relaxed text-zinc-300">{reason}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="flex min-h-[46px] flex-1 items-center justify-center gap-2 bg-red-600 px-5 py-2.5 font-display text-xs sm:text-sm text-white whitespace-nowrap transition-colors hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-white"
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            <span>Reintentar Noche</span>
          </button>

          <button
            type="button"
            onClick={onMenu}
            className="flex min-h-[46px] items-center justify-center gap-2 border border-zinc-700 bg-zinc-900 px-5 py-2.5 font-sans text-sm font-semibold text-zinc-200 whitespace-nowrap transition-colors hover:border-zinc-500 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            <Home className="h-4 w-4 shrink-0" />
            <span>Menú Principal</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface NightWinViewProps {
  config: NightConfig;
  lastSim: SimulationState | null;
  hasNextNight: boolean;
  onNextNight: () => void;
  onMenu: () => void;
}

export function NightWinView({
  config,
  lastSim,
  hasNextNight,
  onNextNight,
  onMenu,
}: NightWinViewProps) {
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#090A0F] px-6 py-10">
      <div className="relative z-10 w-full max-w-lg border border-zinc-800 bg-[#12141c] p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center border border-emerald-500/50 bg-emerald-500/15 text-emerald-400">
          <Trophy className="h-6 w-6" />
        </div>

        <div className="mt-5 font-display text-5xl sm:text-6xl text-white tabular-nums chromatic-text">
          6:00 AM
        </div>
        <p className="mt-2 font-mono text-sm text-emerald-400">
          SOBREVIVISTE A {config.label.toUpperCase()}
        </p>

        {lastSim && (
          <div className="mt-6 grid grid-cols-3 gap-3 border-y border-zinc-800 py-4 font-mono text-xs">
            <div>
              <div className="text-zinc-500">Batería</div>
              <div className="mt-1 text-base font-bold tabular-nums text-white">
                {Math.round(lastSim.flashlightBattery)}%
              </div>
            </div>
            <div>
              <div className="text-zinc-500">Destellos</div>
              <div className="mt-1 text-base font-bold tabular-nums text-amber-300">
                {lastSim.flashesUsed}
              </div>
            </div>
            <div>
              <div className="text-zinc-500">Máscara</div>
              <div className="mt-1 text-base font-bold tabular-nums text-cyan-300">
                {lastSim.maskEquips}x
              </div>
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {hasNextNight && (
            <button
              type="button"
              onClick={onNextNight}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 bg-emerald-600 px-5 py-2.5 font-display text-xs sm:text-sm text-white whitespace-nowrap transition-colors hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-white"
            >
              <span>Siguiente Noche</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={onMenu}
            className="flex min-h-[46px] items-center justify-center gap-2 border border-zinc-700 bg-zinc-900 px-5 py-2.5 font-sans text-sm font-semibold text-zinc-200 whitespace-nowrap transition-colors hover:border-zinc-500 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            <Home className="h-4 w-4 shrink-0" />
            <span>Menú Principal</span>
          </button>
        </div>
      </div>
    </div>
  );
}
