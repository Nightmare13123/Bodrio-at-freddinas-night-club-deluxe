import { ArrowLeft, Minus, Play, Plus } from 'lucide-react';
import { CHARACTER_ORDER, CHARACTERS, CUSTOM_CHALLENGES } from '../data/gameData';
import type { AiLevels, CharacterId, CustomAssetOverrides } from '../types/game';
import { CharacterSprite } from './PixelSprites';

interface CustomNightViewProps {
  aiLevels: AiLevels;
  fastClock: boolean;
  overrides: CustomAssetOverrides;
  onChangeAi: (next: AiLevels) => void;
  onToggleFastClock: (fast: boolean) => void;
  onStart: () => void;
  onBack: () => void;
}

export function CustomNightView({
  aiLevels,
  fastClock,
  overrides,
  onChangeAi,
  onToggleFastClock,
  onStart,
  onBack,
}: CustomNightViewProps) {
  const adjust = (id: CharacterId, delta: number) => {
    const nextVal = Math.min(20, Math.max(0, aiLevels[id] + delta));
    onChangeAi({ ...aiLevels, [id]: nextVal });
  };

  const totalScore =
    aiLevels.tung + aiLevels.homero + aiLevels.dud + aiLevels.donas + aiLevels.bart;
  const difficultyLabel =
    totalScore === 0
      ? 'Paseo Tranquilo'
      : totalScore <= 25
        ? 'Turno Normal'
        : totalScore <= 55
          ? 'Tensión Alta'
          : totalScore <= 85
            ? 'Pesadilla VHS'
            : 'Caos Shitpost 20/20';

  return (
    <div className="relative flex h-full w-full flex-col overflow-y-auto bg-[#090A0F] px-6 py-8">
      <div className="mx-auto w-full max-w-6xl">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBack}
              className="flex min-h-[44px] items-center gap-2 border border-zinc-700 bg-[#141720] px-4 py-2 text-sm font-semibold text-zinc-200 whitespace-nowrap hover:border-zinc-500 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span>Volver</span>
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl text-white chromatic-text">
                Custom Night
              </h1>
              <div className="mt-0.5 flex items-center gap-2 font-mono text-xs text-zinc-400">
                <span>Nivel Total: {totalScore}/100</span>
                <span>·</span>
                <span className="text-amber-400">{difficultyLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={fastClock}
                onChange={(e) => onToggleFastClock(e.target.checked)}
                className="h-4 w-4 accent-amber-500"
              />
              <span>Turno rápido (3 min)</span>
            </label>

            <button
              type="button"
              onClick={onStart}
              className="flex min-h-[46px] items-center gap-2 bg-red-600 px-6 py-2.5 font-display text-xs sm:text-sm text-white whitespace-nowrap hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-white"
            >
              <Play className="h-4 w-4 fill-current shrink-0" />
              <span>Iniciar Noche</span>
            </button>
          </div>
        </div>

        {/* 5 Character AI Level Tuners */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {CHARACTER_ORDER.map((id) => {
            const ch = CHARACTERS[id];
            const level = aiLevels[id];

            return (
              <div
                key={id}
                className="flex flex-col justify-between border border-zinc-800 bg-[#12151e] p-4"
              >
                <div>
                  <div className="flex h-40 items-center justify-center border border-zinc-800 bg-black p-3">
                    <CharacterSprite
                      id={id}
                      overrides={overrides}
                      blendDark
                      smileIntensity={0.4 + (level / 20) * 0.6}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="mt-3 font-display text-sm text-white">{ch.shortName}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-zinc-400">{ch.fnafRole}</div>
                </div>

                {/* 0 - 20 Stepper Controls */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-800 pt-3">
                  <button
                    type="button"
                    onClick={() => adjust(id, -1)}
                    disabled={level <= 0}
                    className="flex h-11 w-11 items-center justify-center border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500 hover:text-white disabled:opacity-35"
                    aria-label={`Reducir IA de ${ch.name}`}
                  >
                    <Minus className="h-4 w-4" />
                  </button>

                  <div className="text-center">
                    <div className="font-mono text-2xl font-bold tabular-nums text-white">
                      {level}
                    </div>
                    <div className="font-mono text-[10px] text-zinc-500">NIVEL IA</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => adjust(id, 1)}
                    disabled={level >= 20}
                    className="flex h-11 w-11 items-center justify-center border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500 hover:text-white disabled:opacity-35"
                    aria-label={`Aumentar IA de ${ch.name}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Presets Bar */}
        <div className="mt-7 border-t border-zinc-800 pt-5">
          <div className="font-mono text-xs font-semibold text-zinc-400">
            DESAFÍOS PREDEFINIDOS
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {CUSTOM_CHALLENGES.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeAi({ ...preset.ai })}
                className="flex flex-col items-start border border-zinc-800 bg-[#12151e] p-3.5 text-left transition-colors hover:border-amber-500/70 hover:bg-[#181c28] focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <span className="font-display text-xs text-amber-300">{preset.name}</span>
                <span className="mt-1 text-xs text-zinc-400">{preset.description}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
