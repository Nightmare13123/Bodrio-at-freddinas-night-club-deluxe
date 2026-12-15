import { useEffect, useId, useState } from 'react';
import {
  BART_DEFAULT_IMAGE,
  CHARACTERS,
  DONAS_DEFAULT_IMAGE,
  DUD_DEFAULT_IMAGE,
  TUNG_DEFAULT_IMAGE,
} from '../data/gameData';
import { stripWhiteBackgroundLightly } from '../services/pngCutout';
import type { CharacterId, CustomAssetOverrides } from '../types/game';

interface CharacterSpriteProps {
  id: CharacterId;
  overrides: CustomAssetOverrides;
  className?: string;
  blendDark?: boolean;
  smileIntensity?: number;
  animateMotion?: boolean;
  animateCumbia?: boolean;
  alt?: string;
}

/**
 * Full-body early-2000s PS2 low-poly 3D T-pose Homero sprite matching the user's
 * attached meme ("DURA" T-pose render) — completely clean with ZERO letters and full
 * outstretched arms, hands, legs, and glossy black shoes visible.
 */
function FullBodyHomeroSprite({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `${uid}_${name}`;

  return (
    <svg
      viewBox="0 0 360 350"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      role="img"
      aria-label="Homero T-Pose 3D"
    >
      <defs>
        {/* 3D Gouraud yellow head gradient (upper-left key light, dark olive-black right rim) */}
        <radialGradient id={id('Head')} cx="34%" cy="28%" r="72%" fx="28%" fy="22%">
          <stop offset="0%" stopColor="#fff766" />
          <stop offset="35%" stopColor="#f2d613" />
          <stop offset="68%" stopColor="#b89b06" />
          <stop offset="90%" stopColor="#4c3f05" />
          <stop offset="100%" stopColor="#1b1604" />
        </radialGradient>

        {/* 3D cylindrical yellow arms (top specular highlight -> dark olive underside) */}
        <linearGradient id={id('Arm')} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff45c" />
          <stop offset="28%" stopColor="#f0d20e" />
          <stop offset="72%" stopColor="#b09105" />
          <stop offset="100%" stopColor="#4a3b04" />
        </linearGradient>

        {/* 3D yellow neck cylinder */}
        <linearGradient id={id('Neck')} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#d9ba0a" />
          <stop offset="55%" stopColor="#9c8004" />
          <stop offset="100%" stopColor="#2b2303" />
        </linearGradient>

        {/* 3D glossy bulbous white eyeball */}
        <radialGradient id={id('Eye')} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#e5e7eb" />
          <stop offset="86%" stopColor="#9ca3af" />
          <stop offset="100%" stopColor="#4b5563" />
        </radialGradient>

        {/* 3D yellow bulbous nose */}
        <radialGradient id={id('Nose')} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fff566" />
          <stop offset="50%" stopColor="#e3c20b" />
          <stop offset="85%" stopColor="#856b04" />
          <stop offset="100%" stopColor="#3b2f04" />
        </radialGradient>

        {/* 3D rounded brown muzzle / beard */}
        <radialGradient id={id('Muzzle')} cx="32%" cy="28%" r="76%">
          <stop offset="0%" stopColor="#a67c52" />
          <stop offset="45%" stopColor="#7a5330" />
          <stop offset="80%" stopColor="#452c16" />
          <stop offset="100%" stopColor="#1c1108" />
        </radialGradient>

        {/* 3D pear-shaped chunky white polo shirt */}
        <radialGradient id={id('Shirt')} cx="36%" cy="32%" r="74%" fx="30%" fy="24%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#e4e4e7" />
          <stop offset="78%" stopColor="#a1a1aa" />
          <stop offset="94%" stopColor="#52525b" />
          <stop offset="100%" stopColor="#27272a" />
        </radialGradient>

        {/* 3D puffy marshmallow sleeves */}
        <radialGradient id={id('Sleeve')} cx="38%" cy="26%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#d4d4d8" />
          <stop offset="88%" stopColor="#71717a" />
          <stop offset="100%" stopColor="#3f3f46" />
        </radialGradient>

        {/* 3D boxy blue pants */}
        <linearGradient id={id('Pants')} x1="10%" y1="0%" x2="95%" y2="10%">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="32%" stopColor="#2563eb" />
          <stop offset="68%" stopColor="#1d4ed8" />
          <stop offset="90%" stopColor="#102a63" />
          <stop offset="100%" stopColor="#071330" />
        </linearGradient>

        {/* 3D inner leg shadow */}
        <linearGradient id={id('LegShade')} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="55%" stopColor="#173da6" />
          <stop offset="100%" stopColor="#081636" />
        </linearGradient>

        {/* 3D glossy black PS2 shoes */}
        <radialGradient id={id('Shoe')} cx="36%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#52525b" />
          <stop offset="32%" stopColor="#1f2937" />
          <stop offset="72%" stopColor="#09090b" />
          <stop offset="100%" stopColor="#000000" />
        </radialGradient>

        {/* Subtle 3D model softness */}
        <filter id={id('Drop')} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.35" />
        </filter>
      </defs>

      <g filter={`url(#${id('Drop')})`}>
        {/* === FULL GLOSSY BLACK 3D SHOES (ZERO TEXT!) === */}
        {/* Back/left foot */}
        <path
          d="M112,314 C96,317 82,327 88,337 C95,345 130,344 152,338 C160,335 162,322 158,314 Z"
          fill={`url(#${id('Shoe')})`}
        />
        {/* Front/right foot */}
        <path
          d="M174,316 C158,319 144,330 151,341 C159,349 198,348 220,340 C228,336 227,322 221,314 Z"
          fill={`url(#${id('Shoe')})`}
        />

        {/* === FULL BOXY 3D BLUE PANTS === */}
        {/* Pelvis / hip band */}
        <path
          d="M115,222 C136,246 218,246 238,220 L236,248 C218,266 134,266 116,248 Z"
          fill={`url(#${id('Pants')})`}
        />
        {/* Left leg cylinder */}
        <path
          d="M118,242 L170,248 L164,322 C152,328 130,328 120,321 Z"
          fill={`url(#${id('Pants')})`}
        />
        {/* Right leg cylinder */}
        <path
          d="M174,248 L234,240 L226,322 C214,329 186,329 175,323 Z"
          fill={`url(#${id('LegShade')})`}
        />
        {/* Deep 3D crease between legs */}
        <path
          d="M170,252 L168,322"
          stroke="#061029"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Shadow cast by belly over waist */}
        <path
          d="M116,224 C144,248 212,248 238,222 C214,238 144,238 116,224 Z"
          fill="#061230"
          opacity="0.6"
        />

        {/* === FULL OUTSTRETCHED T-POSE ARMS & HANDS === */}
        {/* Left arm (extending straight left to full hand) */}
        <path
          d="M114,142 L34,132 C26,133 24,151 33,154 L112,168 Z"
          fill={`url(#${id('Arm')})`}
        />
        {/* Left 3D chubby hand & fingers */}
        <ellipse cx="26" cy="143" rx="14" ry="11" fill={`url(#${id('Nose')})`} />
        <ellipse cx="14" cy="139" rx="8" ry="3.8" fill={`url(#${id('Arm')})`} />
        <ellipse cx="12" cy="145" rx="8.5" ry="3.8" fill={`url(#${id('Arm')})`} />
        <ellipse cx="15" cy="150" rx="7.5" ry="3.5" fill={`url(#${id('Arm')})`} />
        <ellipse cx="28" cy="134" rx="5.5" ry="3.5" transform="rotate(-25 28 134)" fill={`url(#${id('Arm')})`} />

        {/* Right arm (extending straight right to full hand) */}
        <path
          d="M236,144 L326,147 C334,149 334,167 325,170 L234,174 Z"
          fill={`url(#${id('Arm')})`}
        />
        {/* Right 3D chubby hand & fingers */}
        <ellipse cx="334" cy="159" rx="14" ry="11.5" fill={`url(#${id('Nose')})`} />
        <ellipse cx="346" cy="155" rx="8" ry="3.8" fill={`url(#${id('Arm')})`} />
        <ellipse cx="348" cy="161" rx="8.5" ry="3.8" fill={`url(#${id('Arm')})`} />
        <ellipse cx="345" cy="166" rx="7.5" ry="3.5" fill={`url(#${id('Arm')})`} />
        <ellipse cx="332" cy="149" rx="5.5" ry="3.5" transform="rotate(25 332 149)" fill={`url(#${id('Arm')})`} />

        {/* === PUFFY 3D WHITE SLEEVES === */}
        <ellipse cx="114" cy="152" rx="22" ry="17" transform="rotate(-12 114 152)" fill={`url(#${id('Sleeve')})`} />
        <ellipse cx="234" cy="156" rx="24" ry="18" transform="rotate(10 234 156)" fill={`url(#${id('Sleeve')})`} />

        {/* === ROUND PEAR-SHAPED 3D WHITE POLO SHIRT === */}
        <path
          d="M126,128 C116,158 92,190 95,212 C100,238 148,252 192,250 C236,248 256,230 250,204 C244,178 232,152 218,128 Z"
          fill={`url(#${id('Shirt')})`}
        />
        {/* Chunky 3D collar ring */}
        <path
          d="M126,126 C126,118 214,118 216,126 C218,136 204,144 190,144 L154,144 C138,144 126,136 126,126 Z"
          fill={`url(#${id('Sleeve')})`}
        />
        {/* V-slit in polo collar */}
        <polygon points="145,127 160,127 152,145" fill={`url(#${id('Neck')})`} />

        {/* === SHORT YELLOW NECK === */}
        <path
          d="M140,104 L198,104 L200,130 C186,138 154,138 140,130 Z"
          fill={`url(#${id('Neck')})`}
        />

        {/* === TWO THIN WIRE HAIRS ON TOP OF BALD HEAD === */}
        <path
          d="M148,22 C154,5 182,4 185,20"
          fill="none"
          stroke="#4b5563"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M162,21 C172,7 198,10 198,25"
          fill="none"
          stroke="#374151"
          strokeWidth="2.1"
          strokeLinecap="round"
        />

        {/* === SIDE WIRE "M" HAIR ABOVE EAR === */}
        <path
          d="M196,76 L202,60 L207,74 L214,58 L216,74"
          fill="none"
          stroke="#6b7280"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* === CYLINDRICAL 3D YELLOW HEAD DOME === */}
        <path
          d="M132,108 C126,78 124,36 144,20 C164,8 196,12 206,32 C214,50 212,86 202,114 Z"
          fill={`url(#${id('Head')})`}
        />

        {/* === SMALL 3D YELLOW EAR ON RIGHT SIDE === */}
        <ellipse cx="204" cy="84" rx="9" ry="7.5" fill={`url(#${id('Nose')})`} />
        <path
          d="M201,82 C205,82 206,86 202,87"
          fill="none"
          stroke="#6b5504"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* === 3D BROWN ROUNDED BEARD MUZZLE === */}
        {/* Chin / under-muzzle */}
        <ellipse cx="160" cy="112" rx="34" ry="15" fill={`url(#${id('Muzzle')})`} />
        {/* Upper protruding muzzle dome */}
        <path
          d="M112,96 C110,82 132,76 156,78 C180,80 198,90 196,104 C194,116 172,118 148,116 C122,114 113,108 112,96 Z"
          fill={`url(#${id('Muzzle')})`}
        />
        {/* Shaded blank 3D mouth slit */}
        <path
          d="M126,112 C142,116 168,116 184,110"
          fill="none"
          stroke="#140b04"
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* === BULGING 3D SPHERICAL EYES (LOOKING SLIGHTLY LEFT) === */}
        {/* Left eye sphere */}
        <ellipse cx="131" cy="64" rx="15" ry="15.5" fill={`url(#${id('Eye')})`} />
        {/* Right eye sphere */}
        <ellipse cx="163" cy="65" rx="19" ry="17" fill={`url(#${id('Eye')})`} />
        {/* Tiny blank staring dot pupils */}
        <circle cx="123" cy="64" r="3" fill="#09090b" />
        <circle cx="154" cy="65" r="3.4" fill="#09090b" />

        {/* === 3D BULBOUS YELLOW NOSE === */}
        <ellipse
          cx="132"
          cy="76"
          rx="14"
          ry="8.5"
          transform="rotate(-4 132 76)"
          fill={`url(#${id('Nose')})`}
        />
      </g>
    </svg>
  );
}

function getMotionClass(id: CharacterId, active: boolean): string {
  if (!active) return '';
  switch (id) {
    case 'tung':
      return 'animate-png-tung';
    case 'homero':
      return 'animate-png-homero';
    case 'dud':
      return 'animate-png-dud';
    case 'donas':
      return 'animate-png-donas';
    case 'bart':
      return 'animate-png-bart';
  }
}

export function CharacterSprite({
  id,
  overrides,
  className = '',
  animateMotion = true,
  animateCumbia = false,
  alt,
}: CharacterSpriteProps) {
  const [imgError, setImgError] = useState(false);
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);

  const customUrl = overrides[id]?.imageUrl ?? null;

  // Tung, The Dud, Rin Donas, and Prepucio Lopez sit on flat white backgrounds
  // -> cleanly strip outer white (and Prepucio's thin dark screenshot border) so they float transparently!
  const defaultSrc =
    id === 'tung'
      ? TUNG_DEFAULT_IMAGE
      : id === 'dud'
        ? DUD_DEFAULT_IMAGE
        : id === 'donas'
          ? DONAS_DEFAULT_IMAGE
          : id === 'bart'
            ? BART_DEFAULT_IMAGE
            : null;

  const needsWhiteStrip = !customUrl && Boolean(defaultSrc);
  const trimDarkFrame = id === 'bart';

  useEffect(() => {
    setImgError(false);
    if (!needsWhiteStrip || !defaultSrc) {
      setCutoutUrl(null);
      return;
    }
    let alive = true;
    stripWhiteBackgroundLightly(defaultSrc, { trimDarkFrame }).then((url) => {
      if (alive) setCutoutUrl(url);
    });
    return () => {
      alive = false;
    };
  }, [needsWhiteStrip, defaultSrc, trimDarkFrame]);

  const label = alt ?? CHARACTERS[id].name;
  const shouldMove = animateMotion || animateCumbia;
  const motionClass = getMotionClass(id, shouldMove);

  // 1. User-uploaded original image from Estudio de Memes (used untouched!)
  if (customUrl && !imgError) {
    return (
      <img
        src={customUrl}
        alt={label}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`object-contain ${motionClass} ${className}`}
      />
    );
  }

  // 2. Cleanly cut-out Tung, The Dud, Rin Donas, and Prepucio Lopez PNGs
  if (defaultSrc && !imgError) {
    return (
      <img
        src={cutoutUrl ?? defaultSrc}
        alt={label}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`object-contain ${motionClass} ${className}`}
      />
    );
  }

  // 3. Full-body classic cel-shaded Homero sprite
  if (id === 'homero') {
    return <FullBodyHomeroSprite className={`${motionClass} ${className}`} />;
  }

  return (
    <div
      className={`flex items-center justify-center bg-zinc-900/80 border border-zinc-700 text-center p-2 ${className}`}
    >
      <span className="font-display text-xs text-amber-400">{CHARACTERS[id].shortName}</span>
    </div>
  );
}
