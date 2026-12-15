interface VhsOverlayProps {
  reducedVhs?: boolean;
  dangerLevel?: number; // 0..1 increases distortion/static slightly
  staticOpacity?: number; // 0..1 explicit static burst
}

export function VhsOverlay({
  reducedVhs = false,
  dangerLevel = 0,
  staticOpacity = 0,
}: VhsOverlayProps) {
  const effectiveStatic = Math.min(0.88, Math.max(staticOpacity, dangerLevel * 0.16));

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      {/* CRT horizontal scanlines */}
      <div className="vhs-scanlines absolute inset-0 opacity-55" />

      {/* Dark edge vignette */}
      <div className="vhs-vignette absolute inset-0" />

      {/* Moving VHS tracking bar */}
      {!reducedVhs && (
        <div
          className="animate-vhs-tracking absolute left-0 right-0 h-14 bg-gradient-to-b from-transparent via-white/10 to-transparent"
          style={{ filter: 'blur(1px)' }}
        />
      )}

      {/* Subtle chromatic / static snow burst */}
      {effectiveStatic > 0.02 && (
        <div
          className="vhs-static-pattern absolute inset-0 transition-opacity duration-100"
          style={{ opacity: reducedVhs ? effectiveStatic * 0.45 : effectiveStatic }}
        />
      )}

      {/* Red danger edge pulse when critical */}
      {dangerLevel > 0.65 && (
        <div
          className="absolute inset-0 transition-opacity duration-150"
          style={{
            boxShadow: 'inset 0 0 90px rgba(239, 68, 68, 0.35)',
            opacity: reducedVhs ? 0.4 : 0.85,
          }}
        />
      )}
    </div>
  );
}
