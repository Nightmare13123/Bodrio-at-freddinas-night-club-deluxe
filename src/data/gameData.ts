import type { AiLevels, CameraId, CharacterId } from '../types/game';

export const OFFICE_IMAGE_PATH = '/src/assets/images/office_fnaf2_vhs_1797290502727.jpg';
export const CCTV_ROOM_IMAGE_PATH = '/src/assets/images/cctv_room_vhs_1797290503910.jpg';
export const TUNG_DEFAULT_IMAGE = '/src/assets/images/tung_sahur_recortado_1797291590289.jpg';
export const DUD_DEFAULT_IMAGE = '/assets/aistudio/image_3ddc64cd.png';
export const DONAS_DEFAULT_IMAGE = '/src/assets/images/shitpost_donas_rin_png_1797291038529.jpg';
export const BART_DEFAULT_IMAGE = '/assets/aistudio/image_6398b748.png';

// Real uploaded meme MP3 tracks (used directly without serious horror fillers)
export const AUDIO_DONAS_URL =
  '/assets/aistudio/DONAS_PRUEBA_YA_O_TE_ARREPENTIR_S_1cfbe905.mp3';
export const AUDIO_TUNG_URL =
  '/assets/aistudio/Tung_Tung_Tung_Sahur__Instrumental___Clean_Audio__31170518.mp3';
export const AUDIO_DUD_URL = '/assets/aistudio/you_got_the_dud_7f27c7c6.mp3';
export const AUDIO_HOMERO_ROCHAS_URL =
  '/assets/aistudio/Sin_las_rochas_y_sin_las_chetas_nene_malo_pierde_la_corneta_5b84096f.mp3';
export const AUDIO_HOMERO_DONDE_URL =
  '/assets/aistudio/donde_esta_nene_malo_ft_gangnam_style_14bdf768.mp3';
export const AUDIO_HOMERO_CANTA_URL = '/assets/aistudio/Homero_si_canta_7e261770.mp3';
export const AUDIO_ARDILLA_PUTA_URL =
  '/assets/aistudio/que_chingados_estas_haciendo__PUTAA___37d4339d.mp3';
export const AUDIO_ADRIANA_SFX_URL =
  '/assets/aistudio/Adriana_salte___qu__significa_el_bro_respeta___random_Sound_Effect__adrianasalte__brorespeta_b446990e.mp3';

export interface CharacterMeta {
  id: CharacterId;
  name: string;
  shortName: string;
  fnafRole: string;
  audioVibe: string;
  accentHex: string;
  mechanicSummary: string;
  deathHint: string;
}

export const CHARACTERS: Record<CharacterId, CharacterMeta> = {
  tung: {
    id: 'tung',
    name: 'Tung Tung Tung Sahur',
    shortName: 'Tung Sahur',
    fnafRole: 'Pasillo Central (Withered Foxy)',
    audioVibe: 'Tung Tung Tung Sahur (Audio Original)',
    accentHex: '#F59E0B',
    mechanicSummary:
      'Avanza por el Pasillo Central. IGNORA la Máscara: alúmbralo repetidamente con la Linterna Central (Espacio o clic) para hacerlo retroceder.',
    deathHint:
      'Tung Tung Tung Sahur ignora la Máscara. Cuando escuches su audio o lo veas en el Pasillo Central, dale varias ráfagas de Linterna Central.',
  },
  homero: {
    id: 'homero',
    name: 'Homero (Nene Malo x Gangnam)',
    shortName: 'Homero',
    fnafRole: 'Ducto Izquierdo y Oficina',
    audioVibe: 'Sin las rochas (acercamiento) + ¡Homero D\'oh! Distorsionado (jumpscare)',
    accentHex: '#EAB308',
    mechanicSummary:
      'Gatea hacia el Ducto Izquierdo con el remix de Nene Malo × Gangnam Style. Revísalo con la Luz Izquierda y ponte la Máscara; si entra con apagón, ponte la Máscara de inmediato.',
    deathHint:
      'Homero entró por el Ducto Izquierdo. Revisa la Luz Izquierda o ponte la Máscara al instante en cuanto las luces empiecen a parpadear en la oficina.',
  },
  dud: {
    id: 'dud',
    name: 'The Dud',
    shortName: 'The Dud',
    fnafRole: 'Ducto Derecho (Toy Bonnie)',
    audioVibe: 'You got the dud (original) + Versión distorsionada/grave (jumpscare)',
    accentHex: '#38BDF8',
    mechanicSummary:
      'Se asoma en el Ducto Derecho. Al verlo con la Luz Derecha, ponte la Máscara y mantenla puesta mientras se desliza frente a tu escritorio.',
    deathHint:
      'The Dud te atrapó desde el Ducto Derecho. Cuando lo veas asomado en el ducto derecho, ponte la Máscara y no te la quites hasta que termine de deslizarse.',
  },
  donas: {
    id: 'donas',
    name: 'Rin — Donas Prueba Ya (Puppet)',
    shortName: 'Rin Donas',
    fnafRole: 'Caja de Música (CAM 11)',
    audioVibe: 'DONAS PRUEBA YA (original) + Versión acelerada saturada (jumpscare)',
    accentHex: '#FB923C',
    mechanicSummary:
      'Vive en CAM 11 (Prize Corner). Mantén presionado "Dar Cuerda" en el monitor antes de que llegue a 0%. Si escapa, ignora la Máscara y ataca directo.',
    deathHint:
      'La Caja de Música de "Donas prueba ya" llegó a 0% en CAM 11. Abre el monitor regularmente y mantén presionado "Dar Cuerda" (o tecla W) en Prize Corner.',
  },
  bart: {
    id: 'bart',
    name: 'Prepucio Lopez (Bart)',
    shortName: 'Prepucio',
    fnafRole: 'Ducto Izquierdo / Roba Pilas (Balloon Boy)',
    audioVibe: '¿Qué chingados estás haciendo...? (Voz de Ardilla) + Bro Respeta',
    accentHex: '#F97316',
    mechanicSummary:
      'Avanza desde Game Area (CAM 10) por el Ducto Izquierdo. Ponte la Máscara al verlo en el ducto; si entra a robar tus pilas, ponerte la Máscara lo echa más rápido (~3s).',
    deathHint:
      'Prepucio Lopez te robó las pilas de la linterna. Revisa el Ducto Izquierdo y ponte la Máscara para frenarlo antes de que entre o para echarlo más rápido.',
  },
};

export const CHARACTER_ORDER: CharacterId[] = ['tung', 'homero', 'dud', 'donas', 'bart'];

export interface CameraMeta {
  id: CameraId;
  code: string;
  name: string;
  /** Map position in percentages for the FNAF 2 floorplan */
  mapX: number;
  mapY: number;
  /** Visual framing/tint variation over the CCTV room backdrop */
  bgFilter: string;
  bgTransform: string;
  isPrizeCorner?: boolean;
  isVent?: boolean;
}

export const CAMERAS: Record<CameraId, CameraMeta> = {
  CAM_01: {
    id: 'CAM_01',
    code: 'CAM 01',
    name: 'Party Room 1',
    mapX: 14,
    mapY: 56,
    bgFilter: 'brightness(0.75) contrast(1.25) hue-rotate(-10deg)',
    bgTransform: 'scale(1.06) translateX(-2%)',
  },
  CAM_02: {
    id: 'CAM_02',
    code: 'CAM 02',
    name: 'Party Room 2',
    mapX: 46,
    mapY: 56,
    bgFilter: 'brightness(0.78) contrast(1.2) hue-rotate(15deg)',
    bgTransform: 'scale(1.08) scaleX(-1)',
  },
  CAM_03: {
    id: 'CAM_03',
    code: 'CAM 03',
    name: 'Party Room 3',
    mapX: 14,
    mapY: 36,
    bgFilter: 'brightness(0.7) contrast(1.3) saturate(0.75)',
    bgTransform: 'scale(1.12) translateY(-2%)',
  },
  CAM_04: {
    id: 'CAM_04',
    code: 'CAM 04',
    name: 'Party Room 4',
    mapX: 46,
    mapY: 36,
    bgFilter: 'brightness(0.72) contrast(1.28) hue-rotate(30deg)',
    bgTransform: 'scale(1.1) scaleX(-1) translateX(2%)',
  },
  CAM_05: {
    id: 'CAM_05',
    code: 'CAM 05',
    name: 'Left Air Vent',
    mapX: 14,
    mapY: 76,
    bgFilter: 'brightness(0.58) contrast(1.5) grayscale(0.65)',
    bgTransform: 'scale(1.35) translateY(8%)',
    isVent: true,
  },
  CAM_06: {
    id: 'CAM_06',
    code: 'CAM 06',
    name: 'Right Air Vent',
    mapX: 46,
    mapY: 76,
    bgFilter: 'brightness(0.58) contrast(1.5) grayscale(0.65)',
    bgTransform: 'scale(1.35) scaleX(-1) translateY(8%)',
    isVent: true,
  },
  CAM_07: {
    id: 'CAM_07',
    code: 'CAM 07',
    name: 'Main Hall',
    mapX: 30,
    mapY: 42,
    bgFilter: 'brightness(0.8) contrast(1.35)',
    bgTransform: 'scale(1.02)',
  },
  CAM_08: {
    id: 'CAM_08',
    code: 'CAM 08',
    name: 'Parts / Service',
    mapX: 14,
    mapY: 16,
    bgFilter: 'brightness(0.55) contrast(1.45) sepia(0.25)',
    bgTransform: 'scale(1.16) translateX(3%)',
  },
  CAM_09: {
    id: 'CAM_09',
    code: 'CAM 09',
    name: 'Show Stage',
    mapX: 74,
    mapY: 16,
    bgFilter: 'brightness(0.84) contrast(1.22) hue-rotate(-25deg)',
    bgTransform: 'scale(1.05) scaleX(-1)',
  },
  CAM_10: {
    id: 'CAM_10',
    code: 'CAM 10',
    name: 'Game Area',
    mapX: 68,
    mapY: 44,
    bgFilter: 'brightness(0.82) contrast(1.25) saturate(1.2)',
    bgTransform: 'scale(1.08) translateX(-3%)',
  },
  CAM_11: {
    id: 'CAM_11',
    code: 'CAM 11',
    name: 'Prize Corner',
    mapX: 84,
    mapY: 66,
    bgFilter: 'brightness(0.76) contrast(1.32) hue-rotate(140deg) saturate(0.85)',
    bgTransform: 'scale(1.1) scaleX(-1)',
    isPrizeCorner: true,
  },
};

export const CAMERA_LIST: CameraId[] = [
  'CAM_01',
  'CAM_02',
  'CAM_03',
  'CAM_04',
  'CAM_05',
  'CAM_06',
  'CAM_07',
  'CAM_08',
  'CAM_09',
  'CAM_10',
  'CAM_11',
];

export const NIGHT_PRESETS: Record<number, { label: string; subtitle: string; ai: AiLevels }> = {
  1: {
    label: 'Noche 1',
    subtitle: 'Turno de inducción — Ritmo tranquilo para aprender luces, máscara y CAM 11',
    ai: { tung: 1, homero: 2, dud: 2, donas: 3, bart: 1 },
  },
  2: {
    label: 'Noche 2',
    subtitle: 'Se escucha madera en el pasillo y Prepucio ronda CAM 10',
    ai: { tung: 4, homero: 4, dud: 5, donas: 5, bart: 3 },
  },
  3: {
    label: 'Noche 3',
    subtitle: 'Actividad media en ambos ductos y caja de música más rápida',
    ai: { tung: 7, homero: 8, dud: 8, donas: 8, bart: 6 },
  },
  4: {
    label: 'Noche 4',
    subtitle: 'Reflejos rápidos de Máscara obligatorios contra Homero y Prepucio',
    ai: { tung: 11, homero: 12, dud: 11, donas: 12, bart: 10 },
  },
  5: {
    label: 'Noche 5',
    subtitle: 'El turno final — Caos coordinado en todo el edificio',
    ai: { tung: 15, homero: 16, dud: 15, donas: 16, bart: 14 },
  },
};

export interface CustomNightChallenge {
  id: string;
  name: string;
  description: string;
  ai: AiLevels;
}

export const CUSTOM_CHALLENGES: CustomNightChallenge[] = [
  {
    id: 'clasico',
    name: 'Clásico 5/5/5/5/5',
    description: 'Ritmo equilibrado con los 5 personajes para calentar.',
    ai: { tung: 5, homero: 5, dud: 5, donas: 5, bart: 5 },
  },
  {
    id: 'familia_amarilla',
    name: 'Familia Amarilla',
    description: 'Homero, The Dud y Prepucio Lopez al máximo por los ductos.',
    ai: { tung: 6, homero: 20, dud: 18, donas: 10, bart: 20 },
  },
  {
    id: 'duelo_pasillo',
    name: 'Sin Pilas Sahur',
    description: 'Prepucio roba pilas mientras Tung acecha el pasillo y Donas corre.',
    ai: { tung: 20, homero: 4, dud: 4, donas: 18, bart: 18 },
  },
  {
    id: 'caos_20',
    name: 'Modo Shitpost 20/20/20/20/20',
    description: 'Los 5 al nivel 20. Solo para veteranos de FNAF 2.',
    ai: { tung: 20, homero: 20, dud: 20, donas: 20, bart: 20 },
  },
];
