import { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  FolderUp,
  Lock,
  Play,
  Sliders,
  Volume2,
  X,
} from 'lucide-react';
import {
  CHARACTER_ORDER,
  CHARACTERS,
  NIGHT_PRESETS,
  OFFICE_IMAGE_PATH,
} from '../data/gameData';
import type { CharacterId, CustomAssetOverrides, SaveData } from '../types/game';
import { CharacterSprite } from './PixelSprites';

interface TitleMenuProps {
  save: SaveData;
  overrides: CustomAssetOverrides;
  onStartNight: (nightNumber: number) => void;
  onOpenCustomNight: () => void;
  onOpenAssetStudio: () => void;
  onUpdateSave: (patch: Partial<SaveData>) => void;
}

export function TitleMenu({
  save,
  overrides,
  onStartNight,
  onOpenCustomNight,
  onOpenAssetStudio,
  onUpdateSave,
}: TitleMenuProps) {
  const [selectedNight, setSelectedNight] = useState<number>(save.unlockedNight);
  const [featuredIdx, setFeaturedIdx] = useState(0);
  const [showGuide, setShowGuide] = useState(false);

  // Sync selected night when unlockedNight changes
  useEffect(() => {
    setSelectedNight(save.unlockedNight);
  }, [save.unlockedNight]);

  // Cycle the eerie VHS monitor spotlight between the 4 cast members
  useEffect(() => {
    const id = window.setInterval(() => {
      setFeaturedIdx((prev) => (prev + 1) % CHARACTER_ORDER.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, []);

  const featuredId: CharacterId = CHARACTER_ORDER[featuredIdx];
  const featuredChar = CHARACTERS[featuredId];
  const nightInfo = NIGHT_PRESETS[selectedNight] ?? NIGHT_PRESETS[1];

  const customAssetCount =
    CHARACTER_ORDER.reduce((acc, cid) => {
      const c = overrides[cid];
      return (
        acc +
        (c.imageUrl ? 1 : 0) +
        (c.proximityAudioUrl ? 1 : 0) +
        (c.jumpscareAudioUrl ? 1 : 0)
      );
    }, 0) + (overrides.maskImageUrl ? 1 : 0);

  return (
    <div className="relative flex h-full w-full flex-col overflow-y-auto bg-[#090A0F]">
      {/* Subtle dark office background behind menu */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-20">
        <img
          src={OFFICE_IMAGE_PATH}
          alt=""
          referrerPolicy="no-referrer"
          className="pixelated h-full w-full object-cover grayscale contrast-125"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090A0F] via-[#090A0F]/85 to-[#090A0F]/60" />
      </div>

      {/* Main Content Container (Desktop 1440px presence, 2-column stretch) */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-8 lg:px-10">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* LEFT COLUMN: Title, Night Selector, Primary Actions */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex items-center gap-2 font-mono text-xs text-zinc-400">
                <span>CINTA VHS-02</span>
                <span aria-hidden="true">·</span>
                <span>12:00 AM – 6:00 AM</span>
                <span aria-hidden="true">·</span>
                <span>{save.completedNights.length}/5 Noches Completadas</span>
              </div>

              <h1
                className="mt-3 font-display text-3xl leading-tight text-white sm:text-5xl chromatic-text"
                style={{ textWrap: 'balance' }}
              >
                Five Nights at Shitpost&apos;s 2
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                Simulación exacta de FNAF 2 sin puertas: controla la linterna del pasillo, las
                luces de ambos ductos, la Máscara y la Caja de Música de Donas en CAM 11.
              </p>

              {/* Night 1-5 Selector Strip */}
              <div className="mt-7">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-semibold text-zinc-200">Seleccionar Turno</span>
                  <span className="font-mono">{nightInfo.subtitle}</span>
                </div>

                <div className="mt-2.5 grid grid-cols-5 gap-2">
                  {[1, 2, 3, 4, 5].map((n) => {
                    const unlocked = n <= save.unlockedNight;
                    const completed = save.completedNights.includes(n);
                    const isSelected = selectedNight === n;

                    return (
                      <button
                        key={n}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => setSelectedNight(n)}
                        className={`flex min-h-[48px] flex-col items-center justify-center border px-2 py-2 font-mono text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-white ${
                          isSelected
                            ? 'border-red-500 bg-red-600/25 text-white font-bold'
                            : unlocked
                              ? 'border-zinc-700 bg-[#141720] text-zinc-300 hover:border-zinc-500 hover:text-white'
                              : 'border-zinc-800/80 bg-zinc-950/60 text-zinc-600 cursor-not-allowed'
                        }`}
                      >
                        <span className="flex items-center gap-1">
                          {!unlocked && <Lock className="h-3 w-3" />}
                          {completed && <Check className="h-3 w-3 text-emerald-400" />}
                          <span>N{n}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary CTA + Secondary Modes */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onStartNight(selectedNight)}
                  className="flex min-h-[50px] items-center justify-center gap-2.5 bg-red-600 px-6 py-3 font-display text-sm text-white whitespace-nowrap shrink-0 transition-colors hover:bg-red-500 focus-visible:outline-2 focus-visible:outline-white"
                >
                  <Play className="h-4 w-4 fill-current shrink-0" />
                  <span>Iniciar {nightInfo.label}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenCustomNight}
                  className="flex min-h-[50px] items-center justify-center gap-2 border border-zinc-700 bg-[#161922] px-5 py-3 font-sans text-sm font-semibold text-zinc-100 whitespace-nowrap shrink-0 transition-colors hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-white"
                >
                  <Sliders className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>Custom Night</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenAssetStudio}
                  className="flex min-h-[50px] items-center justify-center gap-2 border border-zinc-700 bg-[#161922] px-5 py-3 font-sans text-sm font-semibold text-zinc-100 whitespace-nowrap shrink-0 transition-colors hover:border-cyan-500/70 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-white"
                >
                  <FolderUp className="h-4 w-4 shrink-0 text-cyan-400" />
                  <span>
                    Estudio de Memes{customAssetCount > 0 ? ` (${customAssetCount})` : ''}
                  </span>
                </button>
              </div>
            </div>

            {/* Settings & Quick Guide Footer Row */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800/90 pt-5 text-xs text-zinc-300">
              <div className="flex flex-wrap items-center gap-5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Volume2 className="h-4 w-4 text-zinc-400" />
                  <span className="font-mono text-zinc-400">Vol</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(save.masterVolume * 100)}
                    onChange={(e) =>
                      onUpdateSave({ masterVolume: Number(e.target.value) / 100 })
                    }
                    className="w-24 accent-red-500"
                    aria-label="Volumen general"
                  />
                  <span className="font-mono tabular-nums w-8 text-zinc-200">
                    {Math.round(save.masterVolume * 100)}%
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={save.fastClock}
                    onChange={(e) => onUpdateSave({ fastClock: e.target.checked })}
                    className="h-4 w-4 accent-amber-500"
                  />
                  <span>Turno rápido (3 min)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={save.reducedVhs}
                    onChange={(e) => onUpdateSave({ reducedVhs: e.target.checked })}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span>VHS suave</span>
                </label>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(true)}
                className="flex min-h-[40px] items-center gap-1.5 text-zinc-300 underline-offset-4 hover:text-white hover:underline whitespace-nowrap shrink-0"
              >
                <BookOpen className="h-4 w-4" />
                <span>Guía de Supervivencia</span>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: VHS Monitor Cast Showcase */}
          <div className="flex flex-col border border-zinc-800 bg-[#12151e] p-5 lg:col-span-5">
            <div className="flex items-center justify-between font-mono text-xs text-zinc-400">
              <span>EXPEDIENTE DE AMENAZAS</span>
              <span className="tabular-nums text-zinc-300">
                0{featuredIdx + 1} / 0{CHARACTER_ORDER.length}
              </span>
            </div>

            {/* CRT Preview Screen */}
            <div className="relative mt-3 flex flex-1 min-h-[240px] flex-col items-center justify-center overflow-hidden border border-zinc-800 bg-black p-4">
              <div className="vhs-scanlines pointer-events-none absolute inset-0 opacity-45" />
              <CharacterSprite
                id={featuredId}
                overrides={overrides}
                animateMotion={!save.reducedVhs}
                smileIntensity={featuredId === 'dud' ? 0.85 : 0.7}
                className="h-48 w-48 sm:h-56 sm:w-56"
              />
            </div>

            {/* Character Role Metadata */}
            <div className="mt-4">
              <div className="font-display text-base text-white">{featuredChar.name}</div>
              <div className="mt-1 font-mono text-xs text-amber-400">
                {featuredChar.fnafRole}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                {featuredChar.mechanicSummary}
              </p>
            </div>

            {/* Manual Cast Switcher */}
            <div className="mt-4 grid grid-cols-5 gap-1.5 border-t border-zinc-800 pt-3">
              {CHARACTER_ORDER.map((cid, idx) => (
                <button
                  key={cid}
                  type="button"
                  onClick={() => setFeaturedIdx(idx)}
                  className={`min-h-[36px] border px-2 py-1 font-mono text-[11px] truncate transition-colors ${
                    idx === featuredIdx
                      ? 'border-zinc-300 bg-zinc-200 text-zinc-950 font-bold'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  {CHARACTERS[cid].shortName}
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* SURVIVAL MANUAL MODAL */}
      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto border border-zinc-700 bg-[#12151e] p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <h2 className="font-display text-xl text-white">Guía de Supervivencia</h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-10 w-10 items-center justify-center border border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-white"
                aria-label="Cerrar guía"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CHARACTER_ORDER.map((cid) => {
                  const ch = CHARACTERS[cid];
                  return (
                    <div key={cid} className="border border-zinc-800 bg-[#0c0e14] p-3.5">
                      <div className="font-display text-xs text-amber-300">{ch.name}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-zinc-400">
                        {ch.fnafRole}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                        {ch.mechanicSummary}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-zinc-800 pt-4">
                <h3 className="font-mono text-xs font-bold text-zinc-200">
                  Atajos de Teclado (también puedes usar solo ratón)
                </h3>
                <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-xs text-zinc-300 sm:grid-cols-3">
                  <div>
                    <span className="text-white font-bold">M</span> — Máscara
                  </div>
                  <div>
                    <span className="text-white font-bold">C</span> — Monitor CCTV
                  </div>
                  <div>
                    <span className="text-white font-bold">Espacio</span> — Linterna
                  </div>
                  <div>
                    <span className="text-white font-bold">Q / E</span> — Luces Ductos
                  </div>
                  <div>
                    <span className="text-white font-bold">W</span> — Dar Cuerda (CAM 11)
                  </div>
                  <div>
                    <span className="text-white font-bold">A / D</span> — Mirar Izq / Der
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
