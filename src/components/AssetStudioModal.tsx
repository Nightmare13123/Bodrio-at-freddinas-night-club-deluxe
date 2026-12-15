import { useState } from 'react';
import {
  ArrowLeft,
  Image as ImageIcon,
  Music,
  RotateCcw,
  Trash2,
  Volume2,
} from 'lucide-react';
import { CHARACTER_ORDER, CHARACTERS } from '../data/gameData';
import { audioEngine } from '../services/audioEngine';
import type { AssetSlotType, CharacterId, CustomAssetOverrides } from '../types/game';
import { CharacterSprite } from './PixelSprites';

interface AssetStudioProps {
  overrides: CustomAssetOverrides;
  onUploadAsset: (target: CharacterId | 'mask', slot: AssetSlotType, file: File) => Promise<void>;
  onResetSlot: (target: CharacterId | 'mask', slot: AssetSlotType) => Promise<void>;
  onResetAll: () => Promise<void>;
  onBack: () => void;
}

export function AssetStudio({
  overrides,
  onUploadAsset,
  onResetSlot,
  onResetAll,
  onBack,
}: AssetStudioProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileChange = async (
    target: CharacterId | 'mask',
    slot: AssetSlotType,
    file: File | undefined
  ) => {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!file) return;

    const isImage = slot === 'image';
    if (isImage && !file.type.startsWith('image/')) {
      setErrorMessage('Formato inválido: sube una imagen PNG, JPG, WEBP o GIF.');
      return;
    }
    if (!isImage && !file.type.startsWith('audio/') && !file.type.startsWith('video/')) {
      setErrorMessage('Formato inválido: sube un archivo MP3, WAV, OGG o video MP4.');
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      setErrorMessage('Archivo demasiado grande (máximo 30 MB por clip).');
      return;
    }

    await onUploadAsset(target, slot, file);
    setStatusMessage(`Guardado localmente: ${file.name}`);
  };

  return (
    <div className="relative flex h-full w-full flex-col overflow-y-auto bg-[#090A0F] px-6 py-8">
      <div className="mx-auto w-full max-w-6xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                audioEngine.stopPreview();
                onBack();
              }}
              className="flex min-h-[44px] items-center gap-2 border border-zinc-700 bg-[#141720] px-4 py-2 text-sm font-semibold text-zinc-200 whitespace-nowrap hover:border-zinc-500 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span>Volver</span>
            </button>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl text-white chromatic-text">
                Estudio de Memes (MP3 y PNG)
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-zinc-400">
                Tus imágenes PNG/JPG se usan tal cual (sin filtros extra). También puedes cargar tus
                MP3 exactos como &quot;Nene Malo vs PSY - Rochas y Chetas Bailan el Gangnam Style&quot;
                o &quot;DONAS PRUEBA YA O TE ARREPENTIRÁS 1 HORA&quot;.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              audioEngine.stopPreview();
              await onResetAll();
              setStatusMessage('Todos los assets se restauraron a los valores por defecto.');
            }}
            className="flex min-h-[44px] items-center gap-2 border border-red-900/80 bg-red-950/50 px-4 py-2 text-xs font-semibold text-red-200 whitespace-nowrap hover:border-red-600 hover:bg-red-900/60"
          >
            <Trash2 className="h-4 w-4 shrink-0" />
            <span>Restaurar Todo</span>
          </button>
        </div>

        {/* Status / Validation Feedback */}
        {errorMessage && (
          <div className="mt-4 border border-red-500/70 bg-red-950/60 px-4 py-2.5 text-xs font-semibold text-red-200">
            {errorMessage}
          </div>
        )}
        {statusMessage && (
          <div className="mt-4 border border-emerald-500/70 bg-emerald-950/50 px-4 py-2.5 text-xs font-semibold text-emerald-200">
            {statusMessage}
          </div>
        )}

        {/* 4 Character Asset Cards */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {CHARACTER_ORDER.map((cid) => {
            const ch = CHARACTERS[cid];
            const custom = overrides[cid];

            return (
              <div
                key={cid}
                className="flex flex-col gap-4 border border-zinc-800 bg-[#12151e] p-5"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-24 w-24 shrink-0 items-center justify-center border border-zinc-800 bg-black p-2">
                    <CharacterSprite
                      id={cid}
                      overrides={overrides}
                      blendDark
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-base text-white">{ch.name}</h2>
                    <div className="mt-0.5 font-mono text-xs text-amber-400">{ch.fnafRole}</div>
                    <p className="mt-1 text-xs text-zinc-400">
                      Audio por defecto: {ch.audioVibe}
                    </p>
                  </div>
                </div>

                {/* Slot 1: Sprite Image */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 pt-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                      <ImageIcon className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                      <span>Imagen / Sprite (PNG, JPG, GIF)</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-zinc-400 truncate max-w-[260px]">
                      {custom.imageName ? `Cargado: ${custom.imageName}` : 'Usando recorte PNG shitpost'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="flex min-h-[38px] cursor-pointer items-center border border-zinc-600 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-100 whitespace-nowrap hover:border-cyan-400">
                      <span>Subir Imagen</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          void handleFileChange(cid, 'image', e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {custom.imageUrl && (
                      <button
                        type="button"
                        onClick={() => void onResetSlot(cid, 'image')}
                        className="flex h-[38px] w-[38px] items-center justify-center border border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-red-500 hover:text-red-300"
                        title="Restaurar imagen por defecto"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Slot 2: Proximity / Theme Audio */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                      <Music className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      <span>
                        {cid === 'donas'
                          ? 'Audio Caja de Música (MP3/WAV)'
                          : 'Audio de Acercamiento (MP3/WAV)'}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-zinc-400 truncate max-w-[260px]">
                      {custom.proximityAudioName
                        ? `Cargado: ${custom.proximityAudioName}`
                        : 'Audio MP3 meme integrado'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => audioEngine.previewCharacterSound(cid, 'proximity')}
                      className="flex h-[38px] items-center gap-1 border border-zinc-700 bg-zinc-900 px-2.5 text-xs text-zinc-200 hover:border-amber-400"
                      title="Escuchar audio"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Probar</span>
                    </button>
                    <label className="flex min-h-[38px] cursor-pointer items-center border border-zinc-600 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-100 whitespace-nowrap hover:border-amber-400">
                      <span>Subir MP3/MP4</span>
                      <input
                        type="file"
                        accept="audio/*,video/mp4,video/webm"
                        className="sr-only"
                        onChange={(e) => {
                          void handleFileChange(cid, 'proximityAudio', e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {custom.proximityAudioUrl && (
                      <button
                        type="button"
                        onClick={() => void onResetSlot(cid, 'proximityAudio')}
                        className="flex h-[38px] w-[38px] items-center justify-center border border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-red-500 hover:text-red-300"
                        title="Restaurar audio por defecto"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Slot 3: Jumpscare Audio */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/80 pt-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                      <Volume2 className="h-3.5 w-3.5 text-red-400 shrink-0" />
                      <span>Audio de Jumpscare (MP3/WAV/MP4)</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-zinc-400 truncate max-w-[260px]">
                      {custom.jumpscareAudioName
                        ? `Cargado: ${custom.jumpscareAudioName}`
                        : 'Audio meme integrado'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => audioEngine.previewCharacterSound(cid, 'jumpscare')}
                      className="flex h-[38px] items-center gap-1 border border-zinc-700 bg-zinc-900 px-2.5 text-xs text-zinc-200 hover:border-red-400"
                      title="Escuchar jumpscare"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Probar</span>
                    </button>
                    <label className="flex min-h-[38px] cursor-pointer items-center border border-zinc-600 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-100 whitespace-nowrap hover:border-red-400">
                      <span>Subir MP3/MP4</span>
                      <input
                        type="file"
                        accept="audio/*,video/mp4,video/webm"
                        className="sr-only"
                        onChange={(e) => {
                          void handleFileChange(cid, 'jumpscareAudio', e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {custom.jumpscareAudioUrl && (
                      <button
                        type="button"
                        onClick={() => void onResetSlot(cid, 'jumpscareAudio')}
                        className="flex h-[38px] w-[38px] items-center justify-center border border-zinc-700 bg-zinc-950 text-zinc-400 hover:border-red-500 hover:text-red-300"
                        title="Restaurar jumpscare por defecto"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Optional Custom Mask Overlay Upload */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border border-zinc-800 bg-[#12151e] p-5">
          <div>
            <h2 className="font-display text-sm text-white">Máscara de Disfraz (Opcional)</h2>
            <p className="mt-1 text-xs text-zinc-400">
              {overrides.maskImageName
                ? `Imagen personalizada cargada: ${overrides.maskImageName}`
                : 'Usa un PNG con agujeros transparentes para los ojos o deja la máscara FNAF 2 integrada.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex min-h-[40px] cursor-pointer items-center border border-zinc-600 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-100 whitespace-nowrap hover:border-zinc-400">
              <span>Subir PNG de Máscara</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  void handleFileChange('mask', 'image', e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            {overrides.maskImageUrl && (
              <button
                type="button"
                onClick={() => void onResetSlot('mask', 'image')}
                className="flex h-[40px] items-center gap-1 border border-zinc-700 bg-zinc-950 px-3 text-xs text-zinc-300 hover:border-red-500 hover:text-red-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restaurar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
