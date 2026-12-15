export type CharacterId = 'tung' | 'homero' | 'dud' | 'donas' | 'bart';

export type CameraId =
  | 'CAM_01'
  | 'CAM_02'
  | 'CAM_03'
  | 'CAM_04'
  | 'CAM_05'
  | 'CAM_06'
  | 'CAM_07'
  | 'CAM_08'
  | 'CAM_09'
  | 'CAM_10'
  | 'CAM_11';

export type LocationNode =
  | CameraId
  | 'HALLWAY'
  | 'LEFT_VENT_BLIND'
  | 'RIGHT_VENT_BLIND'
  | 'OFFICE_BLACKOUT'
  | 'OFFICE_SLIDE'
  | 'OFFICE_BB_TAUNT'
  | 'ESCAPED';

export type GameScreen =
  | 'TITLE_MENU'
  | 'CUSTOM_NIGHT'
  | 'ASSET_STUDIO'
  | 'PLAYING'
  | 'JUMPSCARE'
  | 'NIGHT_WIN'
  | 'GAME_OVER';

export interface AiLevels {
  tung: number;
  homero: number;
  dud: number;
  donas: number;
  bart: number;
}

export interface NightConfig {
  nightNumber: number; // 1-5, or 6 for Custom Night
  label: string;
  aiLevels: AiLevels;
  fastClock: boolean; // false = 360s (60s/hr), true = 180s (30s/hr)
}

export interface EnemyState {
  id: CharacterId;
  aiLevel: number;
  location: LocationNode;
  /** Progress towards next attack or retreat in current danger node */
  dangerTimer: number;
  /** Time mask has been held while this enemy is in blind spot or office */
  maskHoldTimer: number;
  /** Cumulative flashlight stun time for Tung in Hallway */
  flashExposure: number;
  /** 0..1 animation progress for The Dud's office slide */
  slideProgress: number;
  /** Move cooldown countdown in seconds */
  moveCooldown: number;
}

export interface SimulationState {
  clockSeconds: number;
  totalNightSeconds: number;
  currentHour: number; // 0 = 12 AM, 1..5 = 1-5 AM, 6 = 6 AM
  flashlightBattery: number; // 0..100
  musicBoxLevel: number; // 0..100
  isWinding: boolean;
  isMaskOn: boolean;
  isMonitorOpen: boolean;
  activeCam: CameraId;
  camStaticBurst: number; // 0..1 transient static when switching cams
  dancingCatTimer: number; // >0 while the rare dancing cat video plays on CCTV (5s)
  hallLightOn: boolean;
  leftVentLightOn: boolean;
  rightVentLightOn: boolean;
  camLightOn: boolean;
  officePanX: number; // -1 (left) to +1 (right)
  blackoutIntensity: number; // 0..1 flicker during office intrusion
  enemies: Record<CharacterId, EnemyState>;
  jumpscareBy: CharacterId | null;
  deathReason: string;
  flashesUsed: number;
  maskEquips: number;
}

export type AssetSlotType = 'image' | 'proximityAudio' | 'jumpscareAudio';

export interface CharacterCustomAssets {
  imageUrl?: string;
  imageName?: string;
  proximityAudioUrl?: string;
  proximityAudioName?: string;
  jumpscareAudioUrl?: string;
  jumpscareAudioName?: string;
}

export interface CustomAssetOverrides {
  tung: CharacterCustomAssets;
  homero: CharacterCustomAssets;
  dud: CharacterCustomAssets;
  donas: CharacterCustomAssets;
  bart: CharacterCustomAssets;
  maskImageUrl?: string;
  maskImageName?: string;
}

export interface SaveData {
  unlockedNight: number; // 1..5
  completedNights: number[];
  customNightClears: string[];
  reducedVhs: boolean;
  fastClock: boolean;
  masterVolume: number; // 0..1
}
